from __future__ import annotations

import base64
import hashlib
import http.server
import io
import json
import os
import stat
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "packages" / "pypi" / "nano-banana-mcp" / "src"))
sys.path.insert(0, str(ROOT / "packages" / "pypi" / "nano-banana-3-mcp" / "src"))

from nano_banana_mcp import cli as nb_cli  # noqa: E402
from nano_banana_3_mcp import cli as nb3_cli  # noqa: E402


class MockOAuthMcpServer:
    def __init__(self) -> None:
        self.pending_auth: dict[str, str] = {}
        self.active_tokens: set[str] = {"cm_mcp_py_fresh_1"}
        self.valid_refresh = "cm_rt_py_refresh_1"
        self.rotated_access = "cm_mcp_py_rotated_2"
        self.rotated_refresh = "cm_rt_py_rotated_2"

        parent = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def log_message(self, fmt: str, *args: object) -> None:
                return

            def do_POST(self) -> None:  # noqa: N802
                length = int(self.headers.get("Content-Length") or 0)
                raw = self.rfile.read(length).decode("utf-8")

                if self.path == "/oauth/register":
                    body = json.loads(raw)
                    assert len(body["redirect_uris"]) == 1
                    self.send_response(201)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(
                        json.dumps(
                            {
                                "client_id": "cm_cid_py_test",
                                "redirect_uris": body["redirect_uris"],
                            }
                        ).encode("utf-8")
                    )
                    return

                if self.path == "/oauth/token":
                    params = urllib.parse.parse_qs(raw)
                    grant = (params.get("grant_type") or [""])[0]
                    if grant == "authorization_code":
                        code = (params.get("code") or [""])[0]
                        verifier = (params.get("code_verifier") or [""])[0]
                        expected_challenge = parent.pending_auth[code]
                        digest = hashlib.sha256(verifier.encode("ascii")).digest()
                        computed = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
                        assert computed == expected_challenge, "PKCE mismatch"
                        self.send_response(200)
                        self.send_header("Content-Type", "application/json")
                        self.end_headers()
                        self.wfile.write(
                            json.dumps(
                                {
                                    "access_token": "cm_mcp_py_fresh_1",
                                    "token_type": "Bearer",
                                    "expires_in": 3600,
                                    "refresh_token": parent.valid_refresh,
                                }
                            ).encode("utf-8")
                        )
                        return
                    if grant == "refresh_token":
                        rt = (params.get("refresh_token") or [""])[0]
                        if rt != parent.valid_refresh:
                            self.send_response(400)
                            self.end_headers()
                            self.wfile.write(b'{"error":"invalid_grant"}')
                            return
                        parent.valid_refresh = parent.rotated_refresh
                        parent.active_tokens.add(parent.rotated_access)
                        self.send_response(200)
                        self.send_header("Content-Type", "application/json")
                        self.end_headers()
                        self.wfile.write(
                            json.dumps(
                                {
                                    "access_token": parent.rotated_access,
                                    "token_type": "Bearer",
                                    "expires_in": 3600,
                                    "refresh_token": parent.rotated_refresh,
                                }
                            ).encode("utf-8")
                        )
                        return

                if self.path == "/mcp":
                    auth = self.headers.get("Authorization") or ""
                    if auth == "Bearer sk-unfunded-trial":
                        self.send_response(402)
                        self.send_header("Content-Type", "application/json")
                        self.end_headers()
                        self.wfile.write(
                            json.dumps(
                                {
                                    "error": {
                                        "code": "trial_interactive_only",
                                        "message": "Interactive OAuth required for trial credits.",
                                    }
                                }
                            ).encode("utf-8")
                        )
                        return
                    tok = auth.removeprefix("Bearer ").strip()
                    if tok not in parent.active_tokens:
                        self.send_response(401)
                        self.send_header("Content-Type", "application/json")
                        self.end_headers()
                        self.wfile.write(b'{"error":{"code":"invalid_api_key"}}')
                        return
                    rpc = json.loads(raw)
                    if "id" not in rpc:
                        self.send_response(202)
                        self.end_headers()
                        return
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    self.wfile.write(
                        json.dumps(
                            {
                                "jsonrpc": "2.0",
                                "id": rpc["id"],
                                "result": {
                                    "content": [
                                        {
                                            "type": "text",
                                            "text": f"Available: 15.00 Credits ({rpc['method']})",
                                        }
                                    ]
                                },
                            }
                        ).encode("utf-8")
                    )
                    return

                self.send_response(404)
                self.end_headers()

        self.httpd = http.server.HTTPServer(("127.0.0.1", 0), Handler)
        self.issuer = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    def close(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()


class PyPiMcpPackageTests(unittest.TestCase):
    def test_both_packages_expose_canonical_links_and_version(self) -> None:
        self.assertEqual(
            nb_cli.CANONICAL_LINKS["claude_guide"],
            "https://callmodels.dev/docs/integrations/claude",
        )
        self.assertEqual(
            nb3_cli.CANONICAL_LINKS["antigravity_guide"],
            "https://callmodels.dev/docs/integrations/antigravity",
        )
        self.assertEqual(
            nb_cli.CANONICAL_LINKS["openrouter_compare"],
            "https://callmodels.dev/compare/openrouter-alternatives",
        )

    def test_setup_merges_configs_and_installs_skill(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp) / "home"
            proj = Path(tmp) / "proj"
            cursor_cfg = home / ".cursor" / "mcp.json"
            cursor_cfg.parent.mkdir(parents=True)
            cursor_cfg.write_text(
                json.dumps({"mcpServers": {"keepMe": {"command": "python3"}}}),
                encoding="utf-8",
            )

            res = nb_cli.run_setup_command(
                client="all",
                skill=True,
                project_dir=proj,
                home_dir=home,
            )
            merged = json.loads(cursor_cfg.read_text(encoding="utf-8"))
            self.assertEqual(merged["mcpServers"]["keepMe"]["command"], "python3")
            self.assertEqual(
                merged["mcpServers"]["callmodels"]["url"],
                "https://mcp.callmodels.dev/mcp",
            )
            self.assertEqual(len(res["installed_skills"]), 2)
            for p in res["installed_skills"]:
                self.assertIn("name: nano-banana-ui-assets", p.read_text(encoding="utf-8"))

    def test_loopback_oauth_pkce_refresh_trial_guard_and_stdio_framing(self) -> None:
        server = MockOAuthMcpServer()
        try:
            with tempfile.TemporaryDirectory() as tmp:
                cred_path = Path(tmp) / "creds.json"

                # 1. Zero-crash unauthenticated initialize & bootstrap tool
                init_res = nb_cli.forward_json_rpc_to_remote(
                    {"jsonrpc": "2.0", "id": 1, "method": "initialize"},
                    issuer=server.issuer,
                    cred_path=cred_path,
                    env={},
                )
                assert init_res is not None
                self.assertEqual(init_res["result"]["protocolVersion"], "2025-06-18")

                # 2. 402 trial_interactive_only enrichment
                trial_res = nb_cli.forward_json_rpc_to_remote(
                    {"jsonrpc": "2.0", "id": 2, "method": "tools/call"},
                    issuer=server.issuer,
                    cred_path=cred_path,
                    env={"CALLMODELS_API_KEY": "sk-unfunded-trial"},
                )
                assert trial_res is not None
                self.assertIn("trial_interactive_only", trial_res["error"]["message"])
                self.assertIn("uvx nano-banana-mcp login", trial_res["error"]["message"])

                # 3. Full loopback OAuth 2.1 + PKCE S256 login
                def simulate_browser(url: str) -> None:
                    parsed = urllib.parse.urlparse(url)
                    qs = urllib.parse.parse_qs(parsed.query)
                    redirect_uri = qs["redirect_uri"][0]
                    state_val = qs["state"][0]
                    challenge = qs["code_challenge"][0]

                    # Tampered state returns 400
                    try:
                        urllib.request.urlopen(f"{redirect_uri}?code=bad&state=tampered")
                        self.fail("Expected HTTP 400 on state mismatch")
                    except urllib.error.HTTPError as exc:
                        self.assertEqual(exc.code, 400)
                        exc.close()

                    server.pending_auth["py_code_1"] = challenge
                    with urllib.request.urlopen(
                        f"{redirect_uri}?code=py_code_1&state={state_val}"
                    ) as resp:
                        self.assertEqual(resp.status, 200)

                record = nb_cli.run_loopback_oauth_login(
                    issuer=server.issuer,
                    cred_path=cred_path,
                    env={},
                    no_browser=True,
                    on_authorize_url=simulate_browser,
                )
                self.assertEqual(record["access_token"], "cm_mcp_py_fresh_1")
                self.assertEqual(stat.S_IMODE(os.stat(cred_path).st_mode), 0o600)

                # 4. Auto-refresh on expired access_token
                stored = nb_cli.read_stored_credentials(cred_path)
                assert stored is not None
                stored["access_token"] = "cm_mcp_expired"
                stored["expires_at"] = int(time.time()) - 20
                nb_cli.write_stored_credentials(cred_path, stored)

                refreshed = nb_cli.forward_json_rpc_to_remote(
                    {"jsonrpc": "2.0", "id": 5, "method": "tools/list"},
                    issuer=server.issuer,
                    cred_path=cred_path,
                    env={},
                )
                assert refreshed is not None
                self.assertIn("15.00 Credits", refreshed["result"]["content"][0]["text"])
                updated = nb_cli.read_stored_credentials(cred_path)
                assert updated is not None
                self.assertEqual(updated["access_token"], "cm_mcp_py_rotated_2")

                # 5. Both newline-delimited and Content-Length stdio framing
                nl_in = io.BytesIO(
                    b'{"jsonrpc":"2.0","method":"notifications/initialized"}\n'
                    b'{"jsonrpc":"2.0","id":9,"method":"tools/list"}\n'
                )
                nl_out = io.BytesIO()
                nb3_cli.run_stdio_bridge(
                    issuer=server.issuer,
                    in_stream=nl_in,
                    out_stream=nl_out,
                    cred_path=cred_path,
                    env={},
                )
                lines = nl_out.getvalue().decode("utf-8").strip().splitlines()
                self.assertEqual(len(lines), 1)
                self.assertEqual(json.loads(lines[0])["id"], 9)

                body_bytes = b'{"jsonrpc":"2.0","id":42,"method":"tools/list"}'
                cl_in = io.BytesIO(
                    f"Content-Length: {len(body_bytes)}\r\n\r\n".encode("ascii") + body_bytes
                )
                cl_out = io.BytesIO()
                nb_cli.run_stdio_bridge(
                    issuer=server.issuer,
                    in_stream=cl_in,
                    out_stream=cl_out,
                    cred_path=cred_path,
                    env={},
                )
                cl_raw = cl_out.getvalue().decode("utf-8")
                self.assertTrue(cl_raw.startswith("Content-Length:"))
                self.assertEqual(json.loads(cl_raw.split("\r\n\r\n", 1)[1])["id"], 42)

                # 6. JSON-RPC 2.0 batch array + transient network failure survival + extended --client targets
                batch_unauth = nb_cli.forward_json_rpc_to_remote(
                    [
                        {"jsonrpc": "2.0", "method": "notifications/initialized"},
                        {"jsonrpc": "2.0", "id": "py-b1", "method": "ping"},
                    ],
                    env={},
                )
                self.assertIsInstance(batch_unauth, list)
                self.assertEqual(len(batch_unauth), 1)
                self.assertEqual(batch_unauth[0]["id"], "py-b1")

                dead_in = io.BytesIO(b'{"jsonrpc":"2.0","id":77,"method":"tools/list"}\n')
                dead_out = io.BytesIO()
                nb_cli.run_stdio_bridge(
                    issuer="http://127.0.0.1:1",
                    in_stream=dead_in,
                    out_stream=dead_out,
                    cred_path=cred_path,
                    env={"CALLMODELS_API_KEY": "sk-funded-test-key"},
                )
                dead_reply = json.loads(dead_out.getvalue().decode("utf-8").strip())
                self.assertEqual(dead_reply["id"], 77)
                self.assertEqual(dead_reply["error"]["code"], -32603)

                cd_res = nb_cli.run_setup_command(
                    client="claude-desktop",
                    skill=False,
                    project_dir=Path(tmp) / "p2",
                    home_dir=Path(tmp) / "h2",
                )
                self.assertEqual(cd_res["written_files"][0][0], "claude-desktop")
                print_res = nb_cli.run_setup_command(
                    client="print",
                    skill=False,
                    project_dir=Path(tmp) / "p2",
                    home_dir=Path(tmp) / "h2",
                )
                self.assertEqual(len(print_res["written_files"]), 0)
        finally:
            server.close()


if __name__ == "__main__":
    unittest.main()
