from __future__ import annotations

import argparse
import base64
import copy
import hashlib
import hmac
import http.server
import json
import os
import secrets
import shutil
import stat
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

DEFAULT_PACKAGE_BIN = "nano-banana-3-mcp"

DEFAULT_MCP_ISSUER = "https://mcp.callmodels.dev"
DEFAULT_OAUTH_SCOPES = "models:read tasks:read tasks:write credits:read uploads:write"
SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"]

CANONICAL_LINKS = {
    "claude_guide": "https://callmodels.dev/docs/integrations/claude",
    "antigravity_guide": "https://callmodels.dev/docs/integrations/antigravity",
    "pricing_calculator": "https://callmodels.dev/models/nano-banana-3#pricing",
    "openrouter_compare": "https://callmodels.dev/compare/openrouter-alternatives",
    "claude_connector": (
        "https://claude.ai/customize/connectors?modal=add-custom-connector"
        "&connectorName=Callmodels&connectorUrl=https%3A%2F%2Fmcp.callmodels.dev%2Fmcp"
    ),
    "ui_skill_md": "https://callmodels.dev/skills/nano-banana-ui-assets/SKILL.md",
    "ui_skill_zip": "https://callmodels.dev/skills/nano-banana-ui-assets/skill.zip",
    "plugin_repo": "https://github.com/callmodels/mcp-plugin",
}

FALLBACK_UI_SKILL_MD = """---
name: nano-banana-ui-assets
description: Generate isolated transparent-background RGBA PNG UI icons, product cutouts, mascots, 4:1/8:1 hero banners, and clean semantic SVG/React assets using Callmodels Nano Banana 3 and Nano Banana 3 Upscale.
---

# Nano Banana 3 Transparent UI Assets & Frontend Workflow

1. **1 Isolated Subject per Call**: Call `nano-banana-3` with `background: "transparent"` (+0 Credits) for one isolated centered subject per call. Never request multiple split layer files in a single prompt.
2. **Always Quote & Confirm First**: Run `estimate_cost` (0 Credits) -> display exact Credits/USD -> wait for approval -> pass `quote_token` to `generate_image`.
3. **Save Directly to ./public/ & Pair with Semantic <svg>**: Poll `get_task` until `completed`, save via `curl -fsSL "<url>" -o "./public/..."` (no Authorization header), write clean semantic `<svg>` / React TSX for flat UI icons, and use `npx -y @neplex/vectorizer` only when curve-tracing complex multi-color illustrations.
"""

LOOPBACK_SUCCESS_HTML = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Connected to Callmodels MCP</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #071612; color: #F8F5EC; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; }
    .card { max-width: 440px; padding: 32px; border-radius: 16px; background: #0D221C; border: 1px solid rgba(201, 240, 107, 0.34); text-align: center; }
    .pill { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #C9F06B; color: #071612; font-size: 12px; font-weight: 700; margin-bottom: 14px; }
    h1 { margin: 0 0 10px; font-size: 22px; letter-spacing: -0.02em; }
    p { margin: 0; font-size: 14.5px; line-height: 1.6; color: #C7D5C6; }
  </style>
</head>
<body>
  <div class="card">
    <span class="pill">OAuth 2.1 Connected</span>
    <h1>Callmodels MCP is ready</h1>
    <p>Your local OAuth session is active (15 Free Starter Credits unlocked for eligible new accounts). You can close this tab and return to your IDE or terminal.</p>
  </div>
</body>
</html>"""


def resolve_credentials_path(
    env: dict[str, str] | None = None,
    home_dir: Path | None = None,
) -> Path:
    active_env = env if env is not None else dict(os.environ)
    override = active_env.get("CALLMODELS_CREDENTIALS_PATH", "").strip()
    if override:
        return Path(override).expanduser().resolve()
    base_home = home_dir if home_dir is not None else Path.home()
    return base_home / ".callmodels" / "mcp-credentials.json"


def resolve_issuer(raw_issuer: str | None = None, env: dict[str, str] | None = None) -> str:
    active_env = env if env is not None else dict(os.environ)
    candidate = (raw_issuer or active_env.get("CALLMODELS_MCP_ISSUER") or DEFAULT_MCP_ISSUER).strip()
    return candidate.rstrip("/")


def resolve_mcp_endpoint(issuer: str) -> str:
    return f"{issuer.rstrip('/')}/mcp"


def read_stored_credentials(cred_path: Path) -> dict[str, Any] | None:
    try:
        if not cred_path.exists():
            return None
        data = json.loads(cred_path.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("access_token"), str):
            return data
    except Exception:
        return None
    return None


def write_stored_credentials(cred_path: Path, data: dict[str, Any]) -> None:
    cred_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(cred_path.parent, 0o700)
    except OSError:
        pass
    tmp_path = cred_path.with_name(f"{cred_path.name}.tmp.{os.getpid()}.{int(time.time() * 1000)}")
    tmp_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    try:
        os.chmod(tmp_path, stat.S_IRUSR | stat.S_IWUSR)
    except OSError:
        pass
    tmp_path.replace(cred_path)


def generate_pkce_pair() -> tuple[str, str, str]:
    verifier_bytes = secrets.token_bytes(48)
    code_verifier = base64.urlsafe_b64encode(verifier_bytes).rstrip(b"=").decode("ascii")
    digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    code_challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    state = secrets.token_hex(24)
    return code_verifier, code_challenge, state


def _http_request(
    url: str,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    body: bytes | None = None,
    timeout: float = 30.0,
) -> tuple[int, str]:
    req_headers = {"User-Agent": "callmodels-mcp-python/1.1.0", **(headers or {})}
    req = urllib.request.Request(url, data=body, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            status = getattr(resp, "status", 200)
            payload = resp.read().decode("utf-8", errors="replace")
            return status, payload
    except urllib.error.HTTPError as exc:
        try:
            err_body = exc.read().decode("utf-8", errors="replace")
            return exc.code, err_body
        finally:
            exc.close()


def run_loopback_oauth_login(
    issuer: str | None = None,
    cred_path: Path | None = None,
    home_dir: Path | None = None,
    env: dict[str, str] | None = None,
    client_hint: str = "Python CLI",
    no_browser: bool = False,
    timeout_seconds: float = 180.0,
    on_authorize_url: Callable[[str], None] | None = None,
) -> dict[str, Any]:
    resolved_issuer = resolve_issuer(issuer, env)
    resolved_cred_path = cred_path or resolve_credentials_path(env, home_dir)
    code_verifier, code_challenge, expected_state = generate_pkce_pair()

    result_holder: dict[str, str] = {}
    done_event = threading.Event()

    class CallbackHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:  # noqa: A003
            return

        def do_GET(self) -> None:  # noqa: N802
            parsed = urllib.parse.urlparse(self.path)
            if parsed.path != "/callback":
                self.send_response(404)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.end_headers()
                self.wfile.write(b"Not found")
                return

            qs = urllib.parse.parse_qs(parsed.query)
            returned_state = (qs.get("state") or [""])[0]
            if not hmac.compare_digest(returned_state, expected_state):
                self.send_response(400)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.end_headers()
                self.wfile.write(b"Invalid OAuth state.")
                return

            err = (qs.get("error") or [""])[0]
            if err:
                desc = (qs.get("error_description") or [err])[0]
                self.send_response(400)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.end_headers()
                self.wfile.write(f"Authorization declined: {desc}".encode("utf-8"))
                result_holder["error"] = f"OAuth authorization failed: {desc}"
                done_event.set()
                return

            code = (qs.get("code") or [""])[0]
            if not code:
                self.send_response(400)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.end_headers()
                self.wfile.write(b"Missing authorization code.")
                return

            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(LOOPBACK_SUCCESS_HTML.encode("utf-8"))
            result_holder["code"] = code
            done_event.set()

    httpd = http.server.HTTPServer(("127.0.0.1", 0), CallbackHandler)
    port = httpd.server_address[1]
    redirect_uri = f"http://127.0.0.1:{port}/callback"

    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()

    try:
        reg_payload = json.dumps(
            {
                "client_name": f"Callmodels Nano Banana 3 MCP ({client_hint})",
                "redirect_uris": [redirect_uri],
                "grant_types": ["authorization_code", "refresh_token"],
                "response_types": ["code"],
                "token_endpoint_auth_method": "none",
            }
        ).encode("utf-8")
        reg_status, reg_text = _http_request(
            f"{resolved_issuer}/oauth/register",
            method="POST",
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            body=reg_payload,
        )
        if reg_status < 200 or reg_status >= 300:
            raise RuntimeError(f"Dynamic client registration failed ({reg_status}): {reg_text}")

        registered = json.loads(reg_text)
        client_id = registered.get("client_id")
        if not isinstance(client_id, str) or not client_id:
            raise RuntimeError("OAuth server did not return a client_id.")

        auth_query = urllib.parse.urlencode(
            {
                "response_type": "code",
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "code_challenge": code_challenge,
                "code_challenge_method": "S256",
                "state": expected_state,
                "scope": DEFAULT_OAUTH_SCOPES,
            }
        )
        authorize_url = f"{resolved_issuer}/oauth/authorize?{auth_query}"
        sys.stderr.write(
            "\nComplete Google OAuth 2.1 sign-in (claims 15 Free Starter Credits, no card):\n"
            f"  {authorize_url}\n\n"
        )
        sys.stderr.flush()

        if on_authorize_url is not None:
            on_authorize_url(authorize_url)
        elif not no_browser:
            try:
                webbrowser.open(authorize_url)
            except Exception:
                pass

        if not done_event.wait(timeout=timeout_seconds):
            raise TimeoutError(f"Timed out waiting for OAuth callback ({timeout_seconds}s).")

        if "error" in result_holder:
            raise RuntimeError(result_holder["error"])

        auth_code = result_holder["code"]
        token_body = urllib.parse.urlencode(
            {
                "grant_type": "authorization_code",
                "code": auth_code,
                "redirect_uri": redirect_uri,
                "client_id": client_id,
                "code_verifier": code_verifier,
            }
        ).encode("utf-8")
        tok_status, tok_text = _http_request(
            f"{resolved_issuer}/oauth/token",
            method="POST",
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json",
            },
            body=token_body,
        )
        if tok_status < 200 or tok_status >= 300:
            raise RuntimeError(f"OAuth token exchange failed ({tok_status}): {tok_text}")

        tokens = json.loads(tok_text)
        now_sec = int(time.time())
        expires_in = int(tokens.get("expires_in") or 3600)
        record: dict[str, Any] = {
            "issuer": resolved_issuer,
            "mcp_url": resolve_mcp_endpoint(resolved_issuer),
            "client_id": client_id,
            "access_token": tokens["access_token"],
            "refresh_token": tokens.get("refresh_token"),
            "scope": tokens.get("scope") or DEFAULT_OAUTH_SCOPES,
            "expires_at": now_sec + expires_in,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        write_stored_credentials(resolved_cred_path, record)
        return record
    finally:
        httpd.shutdown()
        httpd.server_close()


def refresh_stored_credentials(stored: dict[str, Any], cred_path: Path) -> dict[str, Any] | None:
    refresh_tok = stored.get("refresh_token")
    issuer = stored.get("issuer")
    if not isinstance(refresh_tok, str) or not isinstance(issuer, str):
        return None
    form: dict[str, str] = {
        "grant_type": "refresh_token",
        "refresh_token": refresh_tok,
    }
    if isinstance(stored.get("client_id"), str):
        form["client_id"] = stored["client_id"]
    status, text = _http_request(
        f"{issuer.rstrip('/')}/oauth/token",
        method="POST",
        headers={
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
        },
        body=urllib.parse.urlencode(form).encode("utf-8"),
    )
    if status < 200 or status >= 300:
        return None
    tokens = json.loads(text)
    if not isinstance(tokens.get("access_token"), str):
        return None
    updated = {
        **stored,
        "access_token": tokens["access_token"],
        "refresh_token": tokens.get("refresh_token") or refresh_tok,
        "expires_at": int(time.time()) + int(tokens.get("expires_in") or 3600),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    write_stored_credentials(cred_path, updated)
    return updated


def resolve_active_bearer_token(
    issuer: str | None = None,
    cred_path: Path | None = None,
    home_dir: Path | None = None,
    env: dict[str, str] | None = None,
) -> dict[str, Any] | None:
    active_env = env if env is not None else dict(os.environ)
    resolved_cred_path = cred_path or resolve_credentials_path(active_env, home_dir)
    resolved_issuer = resolve_issuer(issuer, active_env)

    stored = read_stored_credentials(resolved_cred_path)
    stored_issuer = (
        stored.get("issuer", "").rstrip("/")
        if stored and isinstance(stored.get("issuer"), str)
        else ""
    )
    if (
        stored
        and isinstance(stored.get("access_token"), str)
        and (not stored_issuer or stored_issuer == resolved_issuer)
    ):
        expires_at = int(stored.get("expires_at") or 0)
        if expires_at and expires_at - int(time.time()) <= 60 and stored.get("refresh_token"):
            try:
                refreshed = refresh_stored_credentials(stored, resolved_cred_path)
            except Exception:
                refreshed = None
            if refreshed:
                return {
                    "token": refreshed["access_token"],
                    "source": "oauth",
                    "mcp_url": refreshed.get("mcp_url") or resolve_mcp_endpoint(resolved_issuer),
                    "stored": refreshed,
                }
        return {
            "token": stored["access_token"],
            "source": "oauth",
            "mcp_url": stored.get("mcp_url") or resolve_mcp_endpoint(resolved_issuer),
            "stored": stored,
        }

    env_key = active_env.get("CALLMODELS_API_KEY", "").strip()
    if env_key:
        return {
            "token": env_key,
            "source": "api_key",
            "mcp_url": resolve_mcp_endpoint(resolved_issuer),
            "stored": None,
        }
    return None


def _merge_json_config(file_path: Path, mutator: Callable[[dict[str, Any]], dict[str, Any]]) -> Path:
    existing: dict[str, Any] = {}
    if file_path.exists():
        raw_text = file_path.read_text(encoding="utf-8").strip()
        if raw_text:
            try:
                parsed = json.loads(raw_text)
                if isinstance(parsed, dict):
                    existing = parsed
            except Exception:
                backup = file_path.with_name(f"{file_path.name}.bak.{int(time.time())}")
                shutil.copy2(file_path, backup)
    updated = mutator(copy.deepcopy(existing))
    file_path.parent.mkdir(parents=True, exist_ok=True)
    file_path.write_text(json.dumps(updated, indent=2) + "\n", encoding="utf-8")
    return file_path


def _resolve_claude_desktop_config_path(home_dir: Path, platform_name: str = sys.platform) -> Path:
    if platform_name == "darwin":
        return home_dir / "Library" / "Application Support" / "Claude" / "claude_desktop_config.json"
    if platform_name.startswith("win"):
        appdata = os.environ.get("APPDATA")
        base = Path(appdata) if appdata else (home_dir / "AppData" / "Roaming")
        return base / "Claude" / "claude_desktop_config.json"
    return home_dir / ".config" / "Claude" / "claude_desktop_config.json"


def run_setup_command(
    client: str = "all",
    stdio: bool = False,
    skill: bool = True,
    project_dir: Path | None = None,
    home_dir: Path | None = None,
    issuer: str | None = None,
    env: dict[str, str] | None = None,
    package_bin: str = DEFAULT_PACKAGE_BIN,
) -> dict[str, Any]:
    normalized = client.lower().strip()
    valid = {
        "all",
        "claude",
        "claude-desktop",
        "claude-code",
        "cursor",
        "antigravity",
        "windsurf",
        "codex",
        "gemini",
        "print",
    }
    if normalized not in valid:
        raise ValueError(
            f'Unsupported --client "{client}". Choose from: all, claude, claude-desktop, claude-code, cursor, antigravity, windsurf, codex, gemini, print.'
        )

    resolved_home = home_dir if home_dir is not None else Path.home()
    resolved_project = project_dir if project_dir is not None else Path.cwd()
    mcp_url = resolve_mcp_endpoint(resolve_issuer(issuer, env))
    targets = (
        ["claude", "claude-code", "cursor", "antigravity", "windsurf"]
        if normalized == "all"
        else [normalized]
    )

    stdio_entry = {"command": "uvx", "args": [package_bin]}
    written_files: list[tuple[str, Path]] = []
    notes: list[str] = []

    for target in targets:
        if target == "cursor":
            p = _merge_json_config(
                resolved_home / ".cursor" / "mcp.json",
                lambda cfg: {
                    **cfg,
                    "mcpServers": {
                        **(cfg.get("mcpServers") if isinstance(cfg.get("mcpServers"), dict) else {}),
                        "callmodels": stdio_entry if stdio else {"url": mcp_url},
                    },
                },
            )
            written_files.append(("cursor", p))
        elif target == "antigravity":
            p = _merge_json_config(
                resolved_home / ".gemini" / "config" / "mcp_config.json",
                lambda cfg: {
                    **cfg,
                    "mcpServers": {
                        **(cfg.get("mcpServers") if isinstance(cfg.get("mcpServers"), dict) else {}),
                        "callmodels": stdio_entry if stdio else {"url": mcp_url},
                    },
                },
            )
            written_files.append(("antigravity", p))
            notes.append(
                f"Antigravity full plugin + 4 Skills: agy plugin install {CANONICAL_LINKS['plugin_repo']} ({CANONICAL_LINKS['antigravity_guide']})"
            )
        elif target == "windsurf":
            p = _merge_json_config(
                resolved_home / ".codeium" / "windsurf" / "mcp_config.json",
                lambda cfg: {
                    **cfg,
                    "mcpServers": {
                        **(cfg.get("mcpServers") if isinstance(cfg.get("mcpServers"), dict) else {}),
                        "callmodels": stdio_entry if stdio else {"serverUrl": mcp_url},
                    },
                },
            )
            written_files.append(("windsurf", p))
        elif target == "claude-code":
            p = _merge_json_config(
                resolved_home / ".claude.json",
                lambda cfg: {
                    **cfg,
                    "mcpServers": {
                        **(cfg.get("mcpServers") if isinstance(cfg.get("mcpServers"), dict) else {}),
                        "callmodels": (
                            {"type": "stdio", **stdio_entry}
                            if stdio
                            else {"type": "http", "url": mcp_url}
                        ),
                    },
                },
            )
            written_files.append(("claude-code", p))
            notes.append(
                "Claude Code plugin marketplace: /plugin marketplace add callmodels/mcp-plugin && /plugin install callmodels@callmodels"
            )
        elif target in ("claude", "claude-desktop"):
            notes.append(f"Claude.ai / Desktop 1-click OAuth Connector: {CANONICAL_LINKS['claude_connector']}")
            notes.append(f"Claude.ai Skill (.zip upload): {CANONICAL_LINKS['ui_skill_zip']}")
            if stdio or target == "claude-desktop":
                claude_cfg = _resolve_claude_desktop_config_path(resolved_home)
                p = _merge_json_config(
                    claude_cfg,
                    lambda cfg: {
                        **cfg,
                        "mcpServers": {
                            **(cfg.get("mcpServers") if isinstance(cfg.get("mcpServers"), dict) else {}),
                            "callmodels": stdio_entry,
                        },
                    },
                )
                written_files.append(("claude-desktop", p))
        elif target == "gemini":
            p = _merge_json_config(
                resolved_home / ".gemini" / "settings.json",
                lambda cfg: {
                    **cfg,
                    "mcpServers": {
                        **(cfg.get("mcpServers") if isinstance(cfg.get("mcpServers"), dict) else {}),
                        "callmodels": (
                            stdio_entry
                            if stdio
                            else {"httpUrl": mcp_url, "oauth": {"enabled": True}}
                        ),
                    },
                },
            )
            written_files.append(("gemini", p))
            notes.append(f"Gemini CLI extension: gemini extensions install {CANONICAL_LINKS['plugin_repo']}")
        elif target == "codex":
            notes.append(
                f"Codex CLI setup: codex mcp add callmodels --url {mcp_url} && codex mcp login callmodels"
            )
        elif target == "print":
            notes.append(
                f"Remote HTTP MCP JSON: {json.dumps({'mcpServers': {'callmodels': {'url': mcp_url}}})}"
            )
            notes.append(f"Claude 1-click OAuth Connector: {CANONICAL_LINKS['claude_connector']}")

    installed_skills: list[Path] = []
    if skill:
        skill_md = FALLBACK_UI_SKILL_MD
        try:
            status, fetched = _http_request(
                CANONICAL_LINKS["ui_skill_md"],
                headers={"Accept": "text/markdown, text/plain, */*"},
                timeout=8.0,
            )
            if 200 <= status < 300 and "name: nano-banana-ui-assets" in fetched:
                skill_md = fetched
        except Exception:
            pass

        for rel in (
            Path(".agents") / "skills" / "nano-banana-ui-assets" / "SKILL.md",
            Path(".claude") / "skills" / "nano-banana-ui-assets" / "SKILL.md",
        ):
            dest = resolved_project / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(skill_md, encoding="utf-8")
            installed_skills.append(dest)

    return {
        "written_files": written_files,
        "installed_skills": installed_skills,
        "notes": notes,
    }


def _enrich_trial_error(body_obj: Any, package_bin: str) -> Any:
    if isinstance(body_obj, list):
        return [_enrich_trial_error(item, package_bin) for item in body_obj]
    if not isinstance(body_obj, dict):
        return body_obj
    raw = json.dumps(body_obj)
    if "trial_interactive_only" not in raw:
        return body_obj
    hint = (
        f' [Tip: Starter 15 free Credits require interactive OAuth 2.1 instead of a static sk- key. '
        f'Run "uvx {package_bin} login" in your terminal, or top up $10 (1,050 Credits, 0% fee) '
        f"at https://callmodels.dev/console/credits.]"
    )
    out = copy.deepcopy(body_obj)
    if isinstance(out.get("result"), dict) and isinstance(out["result"].get("content"), list):
        for item in out["result"]["content"]:
            if isinstance(item, dict) and item.get("type") == "text" and isinstance(item.get("text"), str):
                item["text"] = item["text"] + hint
    if isinstance(out.get("error"), dict) and isinstance(out["error"].get("message"), str):
        out["error"]["message"] = out["error"]["message"] + hint
    return out


def _build_network_error_reply(msg: Any, is_batch: bool, is_notification: bool, err_msg: str) -> Any:
    if is_notification:
        return None
    if is_batch and isinstance(msg, list):
        replies = [
            {
                "jsonrpc": "2.0",
                "id": item.get("id"),
                "error": {"code": -32603, "message": f"Network error reaching Callmodels MCP: {err_msg}"},
            }
            for item in msg
            if isinstance(item, dict) and "id" in item
        ]
        return replies if replies else None
    msg_id = msg.get("id") if isinstance(msg, dict) else None
    return {
        "jsonrpc": "2.0",
        "id": msg_id,
        "error": {"code": -32603, "message": f"Network error reaching Callmodels MCP: {err_msg}"},
    }


def forward_json_rpc_to_remote(
    msg: Any,
    issuer: str | None = None,
    cred_path: Path | None = None,
    home_dir: Path | None = None,
    env: dict[str, str] | None = None,
    package_bin: str = DEFAULT_PACKAGE_BIN,
    no_browser: bool = False,
    on_authorize_url: Callable[[str], None] | None = None,
    on_tools_unlocked: Callable[[], None] | None = None,
) -> Any:
    is_batch = isinstance(msg, list)
    if is_batch and len(msg) == 0:
        return {
            "jsonrpc": "2.0",
            "id": None,
            "error": {"code": -32600, "message": "Invalid Request: empty JSON-RPC batch."},
        }
    is_notification = (
        not any(isinstance(item, dict) and "id" in item for item in msg)
        if is_batch
        else (not isinstance(msg, dict) or "id" not in msg)
    )
    resolved_cred_path = cred_path or resolve_credentials_path(env, home_dir)
    auth = resolve_active_bearer_token(
        issuer=issuer, cred_path=resolved_cred_path, home_dir=home_dir, env=env
    )

    if auth is None:
        if is_batch:
            replies = []
            for item in msg:
                single = forward_json_rpc_to_remote(
                    item,
                    issuer=issuer,
                    cred_path=resolved_cred_path,
                    home_dir=home_dir,
                    env=env,
                    package_bin=package_bin,
                    no_browser=no_browser,
                    on_authorize_url=on_authorize_url,
                    on_tools_unlocked=on_tools_unlocked,
                )
                if single is not None:
                    replies.append(single)
            return replies if replies else None
        if is_notification:
            return None
        method = msg.get("method")
        if method == "initialize":
            requested = (msg.get("params") or {}).get("protocolVersion")
            negotiated = (
                requested
                if requested in SUPPORTED_PROTOCOL_VERSIONS
                else SUPPORTED_PROTOCOL_VERSIONS[0]
            )
            return {
                "jsonrpc": "2.0",
                "id": msg["id"],
                "result": {
                    "protocolVersion": negotiated,
                    "capabilities": {"tools": {"listChanged": True}},
                    "serverInfo": {"name": "callmodels-stdio-bridge-py", "version": "1.1.0"},
                    "instructions": (
                        f'Not signed in yet. Call callmodels_oauth_login (or run "uvx {package_bin} login") '
                        "to sign in via Google OAuth 2.1 and claim 15 Free Starter Credits for Nano Banana 3."
                    ),
                },
            }
        if method == "ping":
            return {"jsonrpc": "2.0", "id": msg["id"], "result": {}}
        if method == "tools/list":
            return {
                "jsonrpc": "2.0",
                "id": msg["id"],
                "result": {
                    "tools": [
                        {
                            "name": "callmodels_oauth_login",
                            "description": (
                                "Sign in to Callmodels Remote MCP via browser Google OAuth 2.1 "
                                "(no API key or credit card required; claims 15 Free Starter Credits "
                                "for Nano Banana 3 1K/2K transparent PNGs and unlocks all 12 studio tools)."
                            ),
                            "inputSchema": {
                                "type": "object",
                                "properties": {},
                                "additionalProperties": False,
                            },
                        }
                    ]
                },
            }
        if method == "tools/call" and (msg.get("params") or {}).get("name") == "callmodels_oauth_login":
            try:
                record = run_loopback_oauth_login(
                    issuer=issuer,
                    cred_path=resolved_cred_path,
                    home_dir=home_dir,
                    env=env,
                    no_browser=no_browser,
                    on_authorize_url=on_authorize_url,
                )
                if on_tools_unlocked is not None:
                    on_tools_unlocked()
                return {
                    "jsonrpc": "2.0",
                    "id": msg["id"],
                    "result": {
                        "content": [
                            {
                                "type": "text",
                                "text": (
                                    f"Connected to {record['mcp_url']} via OAuth 2.1. "
                                    "All 12 Callmodels MCP tools (Nano Banana 3, 8K Upscale, 45s Video, "
                                    "30-Lang Dubbing, Suno V6) are now unlocked."
                                ),
                            }
                        ]
                    },
                }
            except Exception as exc:
                return {
                    "jsonrpc": "2.0",
                    "id": msg["id"],
                    "result": {
                        "isError": True,
                        "content": [
                            {
                                "type": "text",
                                "text": (
                                    f'OAuth 2.1 login did not complete ({exc}). '
                                    f'Run "uvx {package_bin} login" in a terminal or connect '
                                    f"{CANONICAL_LINKS['claude_connector']}."
                                ),
                            }
                        ],
                    },
                }
        return {
            "jsonrpc": "2.0",
            "id": msg["id"],
            "error": {
                "code": -32001,
                "message": (
                    f'Authentication required. Call tool "callmodels_oauth_login" or run '
                    f'"uvx {package_bin} login" to sign in via OAuth 2.1 (15 Free Starter Credits, no card).'
                ),
            },
        }

    payload_bytes = json.dumps(msg).encode("utf-8")

    def _post(bearer: str) -> tuple[int, str]:
        return _http_request(
            auth["mcp_url"],
            method="POST",
            headers={
                "Authorization": f"Bearer {bearer}",
                "Content-Type": "application/json",
                "Accept": "application/json",
                "MCP-Protocol-Version": SUPPORTED_PROTOCOL_VERSIONS[0],
            },
            body=payload_bytes,
            timeout=60.0,
        )

    try:
        status, raw_text = _post(auth["token"])
        if status == 401 and auth["source"] == "oauth" and isinstance(auth.get("stored"), dict):
            try:
                refreshed = refresh_stored_credentials(auth["stored"], resolved_cred_path)
            except Exception:
                refreshed = None
            if refreshed:
                status, raw_text = _post(refreshed["access_token"])
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        return _build_network_error_reply(msg, is_batch, is_notification, str(exc))

    if is_notification and status in (202, 204):
        return None
    if not raw_text.strip():
        if is_notification:
            return None
        return [] if is_batch else {"jsonrpc": "2.0", "id": msg.get("id"), "result": {}}

    try:
        parsed = json.loads(raw_text)
    except Exception:
        return _build_network_error_reply(
            msg, is_batch, is_notification, f"Upstream HTTP {status}: {raw_text[:240]}"
        )

    if (status < 200 or status >= 300) and not isinstance(parsed, list) and not parsed.get("jsonrpc"):
        if is_notification:
            return None
        err_obj = parsed.get("error") if isinstance(parsed, dict) else None
        err_code = err_obj.get("code") if isinstance(err_obj, dict) else f"http_{status}"
        err_msg = err_obj.get("message") if isinstance(err_obj, dict) else raw_text[:240]
        if is_batch and isinstance(msg, list):
            return [
                _enrich_trial_error(
                    {
                        "jsonrpc": "2.0",
                        "id": item.get("id"),
                        "error": {"code": -32000, "message": f"[{err_code}] {err_msg}"},
                    },
                    package_bin,
                )
                for item in msg
                if isinstance(item, dict) and "id" in item
            ]
        return _enrich_trial_error(
            {
                "jsonrpc": "2.0",
                "id": msg.get("id") if isinstance(msg, dict) else None,
                "error": {"code": -32000, "message": f"[{err_code}] {err_msg}"},
            },
            package_bin,
        )

    return None if is_notification else _enrich_trial_error(parsed, package_bin)


def run_stdio_bridge(
    issuer: str | None = None,
    package_bin: str = DEFAULT_PACKAGE_BIN,
    in_stream: Any | None = None,
    out_stream: Any | None = None,
    cred_path: Path | None = None,
    home_dir: Path | None = None,
    env: dict[str, str] | None = None,
) -> None:
    reader = in_stream if in_stream is not None else sys.stdin.buffer
    writer = out_stream if out_stream is not None else sys.stdout.buffer
    use_content_length = False

    def write_frame(payload: Any) -> None:
        encoded = json.dumps(payload).encode("utf-8")
        if use_content_length:
            header = f"Content-Length: {len(encoded)}\r\n\r\n".encode("ascii")
            writer.write(header + encoded)
        else:
            writer.write(encoded + b"\n")
        writer.flush()

    while True:
        first_line = reader.readline()
        if not first_line:
            break
        stripped = first_line.strip()
        if not stripped:
            continue

        if stripped.lower().startswith(b"content-length:"):
            use_content_length = True
            try:
                length = int(stripped.split(b":", 1)[1].strip())
            except ValueError:
                continue
            while True:
                hdr_line = reader.readline()
                if not hdr_line or hdr_line in (b"\r\n", b"\n"):
                    break
            raw_body = reader.read(length)
            raw_str = raw_body.decode("utf-8", errors="replace")
        else:
            raw_str = stripped.decode("utf-8", errors="replace")

        try:
            msg = json.loads(raw_str)
        except Exception:
            write_frame(
                {
                    "jsonrpc": "2.0",
                    "id": None,
                    "error": {"code": -32700, "message": "Parse error: malformed JSON-RPC payload."},
                }
            )
            continue

        try:
            reply = forward_json_rpc_to_remote(
                msg,
                issuer=issuer,
                cred_path=cred_path,
                home_dir=home_dir,
                env=env,
                package_bin=package_bin,
                on_tools_unlocked=lambda: write_frame(
                    {"jsonrpc": "2.0", "method": "notifications/tools/list_changed"}
                ),
            )
        except Exception as exc:
            sys.stderr.write(f"[callmodels-mcp] stdio bridge error: {exc}\n")
            continue
        if reply is not None:
            write_frame(reply)


def run_cli(argv: list[str] | None = None, package_bin: str = DEFAULT_PACKAGE_BIN) -> int:
    args_list = list(sys.argv[1:] if argv is None else argv)

    parser = argparse.ArgumentParser(
        prog=package_bin,
        description=(
            "Nano Banana 3 & Callmodels Remote MCP CLI (https://mcp.callmodels.dev/mcp) — "
            "OAuth 2.1 login (15 Free Starter Credits), IDE setup, and Stdio bridge."
        ),
    )
    parser.add_argument("-v", "--version", action="version", version="1.1.0")
    subparsers = parser.add_subparsers(dest="command")

    p_setup = subparsers.add_parser("setup", help="Configure Claude, Claude Code, Cursor, Antigravity & Windsurf")
    p_setup.add_argument(
        "--client",
        default="all",
        choices=[
            "all",
            "claude",
            "claude-desktop",
            "claude-code",
            "cursor",
            "antigravity",
            "windsurf",
            "codex",
            "gemini",
            "print",
        ],
    )
    p_setup.add_argument("--stdio", action="store_true", help="Write local uvx stdio bridge instead of remote HTTP URL")
    p_setup.add_argument("--skill", dest="skill", action="store_true", default=True)
    p_setup.add_argument("--no-skill", dest="skill", action="store_false")
    p_setup.add_argument("--project-dir", default=os.getcwd())
    p_setup.add_argument("--home-dir", default=str(Path.home()))
    p_setup.add_argument("--issuer", default=None)

    p_login = subparsers.add_parser("login", help="Sign in via browser OAuth 2.1 (claims 15 Free Starter Credits)")
    p_login.add_argument("--client", default=package_bin)
    p_login.add_argument("--no-browser", action="store_true")
    p_login.add_argument("--issuer", default=None)

    p_status = subparsers.add_parser("status", help="Inspect OAuth session and live Callmodels Credit balance")
    p_status.add_argument("--issuer", default=None)

    subparsers.add_parser("logout", help="Revoke and delete local OAuth session")

    p_serve = subparsers.add_parser("serve", help="Run MCP Stdio <-> Streamable HTTP bridge")
    p_serve.add_argument("--issuer", default=None)

    parsed = parser.parse_args(args_list)
    cmd = parsed.command or ("help" if sys.stdin.isatty() else "serve")

    if cmd == "help":
        parser.print_help()
        sys.stdout.write(
            "\nGuides & Pricing:\n"
            f"  Claude & Claude Code : {CANONICAL_LINKS['claude_guide']}\n"
            f"  Google Antigravity   : {CANONICAL_LINKS['antigravity_guide']}\n"
            f"  Pricing Calculator   : {CANONICAL_LINKS['pricing_calculator']}\n"
            f"  OpenRouter Compare   : {CANONICAL_LINKS['openrouter_compare']}\n"
        )
        return 0

    if cmd == "setup":
        res = run_setup_command(
            client=parsed.client,
            stdio=parsed.stdio,
            skill=parsed.skill,
            project_dir=Path(parsed.project_dir),
            home_dir=Path(parsed.home_dir),
            issuer=parsed.issuer,
            package_bin=package_bin,
        )
        sys.stdout.write("Configured Callmodels Remote MCP (https://mcp.callmodels.dev/mcp):\n")
        for c_name, p in res["written_files"]:
            sys.stdout.write(f"  [{c_name}] {p}\n")
        for sp in res["installed_skills"]:
            sys.stdout.write(f"  [skill] {sp}\n")
        for note in res["notes"]:
            sys.stdout.write(f"  -> {note}\n")
        return 0

    if cmd == "login":
        rec = run_loopback_oauth_login(
            issuer=parsed.issuer,
            client_hint=parsed.client,
            no_browser=parsed.no_browser,
        )
        sys.stdout.write(f"Saved OAuth 2.1 session to {resolve_credentials_path()}\n")
        bal = forward_json_rpc_to_remote(
            {
                "jsonrpc": "2.0",
                "id": "cli-balance",
                "method": "tools/call",
                "params": {"name": "get_balance", "arguments": {}},
            },
            issuer=rec["issuer"],
            package_bin=package_bin,
        )
        text = (((bal or {}).get("result") or {}).get("content") or [{}])[0].get("text")
        if text:
            sys.stdout.write(f"Wallet status: {text}\n")
        return 0

    if cmd == "status":
        auth = resolve_active_bearer_token(issuer=parsed.issuer)
        if not auth:
            sys.stdout.write(
                f'Not authenticated. Run "uvx {package_bin} login" to sign in via Google OAuth 2.1 (15 Free Starter Credits).\n'
            )
            return 1
        sys.stdout.write(f"Authenticated via {auth['source']} -> {auth['mcp_url']}\n")
        bal = forward_json_rpc_to_remote(
            {
                "jsonrpc": "2.0",
                "id": "cli-status",
                "method": "tools/call",
                "params": {"name": "get_balance", "arguments": {}},
            },
            issuer=parsed.issuer,
            package_bin=package_bin,
        )
        text = (((bal or {}).get("result") or {}).get("content") or [{}])[0].get("text") or json.dumps(bal)
        sys.stdout.write(f"{text}\n")
        return 0

    if cmd == "logout":
        cred_path = resolve_credentials_path()
        stored = read_stored_credentials(cred_path)
        if stored and stored.get("issuer"):
            tok = stored.get("refresh_token") or stored.get("access_token")
            if isinstance(tok, str) and tok:
                try:
                    _http_request(
                        f"{stored['issuer'].rstrip('/')}/oauth/revoke",
                        method="POST",
                        headers={"Content-Type": "application/json"},
                        body=json.dumps({"token": tok}).encode("utf-8"),
                        timeout=10.0,
                    )
                except Exception:
                    pass
        if cred_path.exists():
            cred_path.unlink()
        sys.stdout.write("Signed out and cleared local Callmodels OAuth credentials.\n")
        return 0

    if cmd == "serve":
        run_stdio_bridge(
            issuer=getattr(parsed, "issuer", None),
            package_bin=package_bin,
        )
        return 0

    return 1


def main() -> None:
    raise SystemExit(run_cli(package_bin=DEFAULT_PACKAGE_BIN))


if __name__ == "__main__":
    main()
