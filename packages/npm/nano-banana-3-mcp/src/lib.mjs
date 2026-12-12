import { spawn } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

// Each published package self-identifies from its own package.json, so the same
// runtime can be shipped as nano-banana-3-mcp or callmodels-mcp without edits.
const SELF_PACKAGE_VERSION = (() => {
  try {
    const pkgPath = new URL('../package.json', import.meta.url);
    return JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || '0.0.0';
  } catch {
    return '0.0.0';
  }
})();

const SELF_PACKAGE_NAME = (() => {
  try {
    const pkgPath = new URL('../package.json', import.meta.url);
    const parsed = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    return typeof parsed.name === 'string' && parsed.name ? parsed.name : 'callmodels-mcp';
  } catch {
    return 'callmodels-mcp';
  }
})();

export const DEFAULT_MCP_ISSUER = 'https://mcp.callmodels.dev';
export const DEFAULT_SITE_ORIGIN = 'https://callmodels.dev';
export const DEFAULT_OAUTH_SCOPES =
  'models:read tasks:read tasks:write credits:read uploads:write';
export const SUPPORTED_PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

export const CANONICAL_LINKS = {
  claudeGuide: 'https://callmodels.dev/docs/integrations/claude',
  antigravityGuide: 'https://callmodels.dev/docs/integrations/antigravity',
  pricingCalculator: 'https://callmodels.dev/models/nano-banana-3#pricing',
  openRouterCompare: 'https://callmodels.dev/compare/openrouter-alternatives',
  claudeConnector:
    'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Callmodels&connectorUrl=https%3A%2F%2Fmcp.callmodels.dev%2Fmcp',
  uiSkillMd: 'https://callmodels.dev/skills/nano-banana-ui-assets/SKILL.md',
  uiSkillZip: 'https://callmodels.dev/skills/nano-banana-ui-assets/skill.zip',
  studioSkillMd: 'https://callmodels.dev/skills/callmodels-studio/SKILL.md',
  pluginRepo: 'https://github.com/callmodels/mcp-plugin',
};

const FALLBACK_UI_SKILL_MD = `---
name: nano-banana-ui-assets
description: Generate isolated transparent-background RGBA PNG UI icons, product cutouts, mascots, 4:1/8:1 hero banners, and clean semantic SVG/React assets using Callmodels Nano Banana 3 and Nano Banana 3 Upscale.
---

# Nano Banana 3 Transparent UI Assets & Frontend Workflow

1. **1 Isolated Subject per Call**: Call \`nano-banana-3\` with \`background: "transparent"\` (+0 Credits) for one isolated centered subject per call. Never request multiple split layer files in a single prompt.
2. **Always Quote & Confirm First**: Run \`estimate_cost\` (0 Credits) -> display exact Credits/USD -> wait for approval -> pass \`quote_token\` to \`generate_image\`.
3. **Save Directly to ./public/ & Pair with Semantic <svg>**: Poll \`get_task\` until \`completed\`, save via \`curl -fsSL "<url>" -o "./public/..."\` (no Authorization header), write clean semantic \`<svg>\` / React TSX for flat UI icons, and use \`npx -y @neplex/vectorizer\` only when curve-tracing complex multi-color illustrations.
`;

export function resolveCredentialsPath(env = process.env, homeDir = os.homedir()) {
  if (env.CALLMODELS_CREDENTIALS_PATH && env.CALLMODELS_CREDENTIALS_PATH.trim()) {
    return path.resolve(env.CALLMODELS_CREDENTIALS_PATH.trim());
  }
  return path.join(homeDir, '.callmodels', 'mcp-credentials.json');
}

export function resolveIssuer(rawIssuer, env = process.env) {
  const candidate = (rawIssuer || env.CALLMODELS_MCP_ISSUER || DEFAULT_MCP_ISSUER).trim();
  return candidate.replace(/\/+$/, '');
}

export function resolveMcpEndpoint(issuer) {
  return `${issuer.replace(/\/+$/, '')}/mcp`;
}

export function readStoredCredentials(credPath) {
  try {
    if (!fs.existsSync(credPath)) return null;
    const raw = JSON.parse(fs.readFileSync(credPath, 'utf8'));
    if (!raw || typeof raw !== 'object' || typeof raw.access_token !== 'string') return null;
    return raw;
  } catch {
    return null;
  }
}

export function writeStoredCredentials(credPath, data) {
  const dir = path.dirname(credPath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpPath = `${credPath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(data, null, 2)}\n`, {
    encoding: 'utf8',
    mode: 0o600,
  });
  try {
    fs.chmodSync(tmpPath, 0o600);
  } catch {
    // Ignore chmod unsupported on Windows filesystems.
  }
  fs.renameSync(tmpPath, credPath);
}

export function generatePkcePair() {
  const codeVerifier = randomBytes(48).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier, 'utf8').digest('base64url');
  const state = randomBytes(24).toString('hex');
  return { codeVerifier, codeChallenge, state };
}

function constantTimeEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function openExternalBrowser(url, platform = process.platform) {
  try {
    let cmd;
    let args;
    if (platform === 'darwin') {
      cmd = 'open';
      args = [url];
    } else if (platform === 'win32') {
      cmd = 'cmd';
      args = ['/c', 'start', '', url.replace(/&/g, '^&')];
    } else {
      cmd = 'xdg-open';
      args = [url];
    }
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
    return true;
  } catch {
    return false;
  }
}

function buildLoopbackSuccessHtml() {
  return `<!doctype html>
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
</html>`;
}

export async function runLoopbackOauthLogin(options = {}) {
  const issuer = resolveIssuer(options.issuer, options.env);
  const credPath = options.credPath || resolveCredentialsPath(options.env, options.homeDir);
  const clientHint = options.clientHint || 'Local CLI';
  const clientName = options.clientName || `Callmodels Nano Banana 3 MCP (${clientHint})`;
  const timeoutMs = (options.timeoutSeconds ?? 180) * 1000;
  const fetchFn = options.fetchFn || globalThis.fetch;
  const log = options.log || ((msg) => process.stderr.write(`${msg}\n`));

  const { codeVerifier, codeChallenge, state } = generatePkcePair();

  let resolveCode;
  let rejectCode;
  const codePromise = new Promise((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });

  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      if (reqUrl.pathname !== '/callback') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const returnedState = reqUrl.searchParams.get('state') || '';
      if (!constantTimeEquals(returnedState, state)) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Invalid OAuth state.');
        return;
      }
      const errParam = reqUrl.searchParams.get('error');
      const errDesc = reqUrl.searchParams.get('error_description') || errParam;
      if (errParam) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Authorization declined: ${errDesc}`);
        rejectCode(new Error(`OAuth authorization failed: ${errDesc}`));
        return;
      }
      const code = reqUrl.searchParams.get('code') || '';
      if (!code) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Missing authorization code.');
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(buildLoopbackSuccessHtml());
      resolveCode(code);
    } catch (err) {
      rejectCode(err);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const redirectUri = `http://127.0.0.1:${port}/callback`;

  let timer = null;
  try {
    const regRes = await fetchFn(`${issuer}/oauth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        client_name: clientName,
        redirect_uris: [redirectUri],
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
      }),
    });
    if (!regRes.ok) {
      const text = await regRes.text();
      throw new Error(`Dynamic client registration failed (${regRes.status}): ${text}`);
    }
    const registered = await regRes.json();
    const clientId = registered.client_id;
    if (!clientId) {
      throw new Error('OAuth server did not return a client_id.');
    }

    const authUrl = new URL(`${issuer}/oauth/authorize`);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('scope', DEFAULT_OAUTH_SCOPES);

    const authorizeHref = authUrl.toString();
    log(`\nComplete Google OAuth 2.1 sign-in (claims 15 Free Starter Credits, no card):`);
    log(`  ${authorizeHref}\n`);

    if (options.onAuthorizeUrl) {
      await options.onAuthorizeUrl(authorizeHref);
    } else if (!options.noBrowser) {
      openExternalBrowser(authorizeHref);
    }

    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`Timed out waiting for OAuth callback (${timeoutMs / 1000}s).`)),
        timeoutMs,
      );
    });

    const authCode = await Promise.race([codePromise, timeoutPromise]);

    const tokenParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code: authCode,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: codeVerifier,
    });
    const tokRes = await fetchFn(`${issuer}/oauth/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: tokenParams.toString(),
    });
    if (!tokRes.ok) {
      const text = await tokRes.text();
      throw new Error(`OAuth token exchange failed (${tokRes.status}): ${text}`);
    }
    const tokens = await tokRes.json();
    const nowSec = Math.floor(Date.now() / 1000);
    const expiresIn = Number(tokens.expires_in) || 3600;
    const record = {
      issuer,
      mcp_url: resolveMcpEndpoint(issuer),
      client_id: clientId,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      scope: tokens.scope || DEFAULT_OAUTH_SCOPES,
      expires_at: nowSec + expiresIn,
      updated_at: new Date().toISOString(),
    };
    writeStoredCredentials(credPath, record);
    return record;
  } finally {
    if (timer) clearTimeout(timer);
    server.close();
  }
}

export async function refreshStoredCredentials(stored, credPath, fetchFn = globalThis.fetch) {
  if (!stored || !stored.refresh_token || !stored.issuer) return null;
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: stored.refresh_token,
  });
  if (stored.client_id) params.set('client_id', stored.client_id);

  const res = await fetchFn(`${stored.issuer}/oauth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: params.toString(),
  });
  if (!res.ok) return null;
  const tokens = await res.json();
  if (!tokens || typeof tokens.access_token !== 'string') return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const updated = {
    ...stored,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token || stored.refresh_token,
    expires_at: nowSec + (Number(tokens.expires_in) || 3600),
    updated_at: new Date().toISOString(),
  };
  writeStoredCredentials(credPath, updated);
  return updated;
}

export async function resolveActiveBearerToken(options = {}) {
  const env = options.env || process.env;
  const credPath = options.credPath || resolveCredentialsPath(env, options.homeDir);
  const fetchFn = options.fetchFn || globalThis.fetch;
  const resolvedIssuer = resolveIssuer(options.issuer, env);

  const stored = readStoredCredentials(credPath);
  if (
    stored &&
    stored.access_token &&
    (!stored.issuer || stored.issuer.replace(/\/+$/, '') === resolvedIssuer)
  ) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (stored.expires_at && stored.expires_at - nowSec <= 60 && stored.refresh_token) {
      const refreshed = await refreshStoredCredentials(stored, credPath, fetchFn).catch(
        () => null,
      );
      if (refreshed) {
        return {
          token: refreshed.access_token,
          source: 'oauth',
          mcpUrl: refreshed.mcp_url || resolveMcpEndpoint(resolvedIssuer),
          stored: refreshed,
        };
      }
    }
    return {
      token: stored.access_token,
      source: 'oauth',
      mcpUrl: stored.mcp_url || resolveMcpEndpoint(resolvedIssuer),
      stored,
    };
  }

  const envKey = (env.CALLMODELS_API_KEY || '').trim();
  if (envKey) {
    return {
      token: envKey,
      source: 'api_key',
      mcpUrl: resolveMcpEndpoint(resolvedIssuer),
      stored: null,
    };
  }

  return null;
}

function mergeJsonConfigFile(filePath, mutator) {
  let existing = {};
  if (fs.existsSync(filePath)) {
    const rawText = fs.readFileSync(filePath, 'utf8').trim();
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          existing = parsed;
        }
      } catch {
        const backupPath = `${filePath}.bak.${Date.now()}`;
        fs.copyFileSync(filePath, backupPath);
      }
    }
  }
  const updated = mutator(structuredClone(existing));
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');
  return filePath;
}

function resolveClaudeDesktopConfigPath(homeDir, platform = process.platform, env = process.env) {
  if (platform === 'darwin') {
    return path.join(
      homeDir,
      'Library',
      'Application Support',
      'Claude',
      'claude_desktop_config.json',
    );
  }
  if (platform === 'win32') {
    const appData = env.APPDATA || path.join(homeDir, 'AppData', 'Roaming');
    return path.join(appData, 'Claude', 'claude_desktop_config.json');
  }
  return path.join(homeDir, '.config', 'Claude', 'claude_desktop_config.json');
}

export async function runSetupCommand(options = {}) {
  const client = (options.client || 'all').toLowerCase();
  const homeDir = options.homeDir || os.homedir();
  const projectDir = options.projectDir || process.cwd();
  const mcpUrl = resolveMcpEndpoint(resolveIssuer(options.issuer, options.env));
  const useStdio = Boolean(options.stdio);
  const installSkill = options.skill !== false;
  const packageBin = options.packageBin || SELF_PACKAGE_NAME;
  const fetchFn = options.fetchFn || globalThis.fetch;
  const platform = options.platform || process.platform;

  const validClients = new Set([
    'all',
    'claude',
    'claude-desktop',
    'claude-code',
    'cursor',
    'antigravity',
    'windsurf',
    'codex',
    'gemini',
    'print',
  ]);
  if (!validClients.has(client)) {
    throw new Error(
      `Unsupported --client "${client}". Choose one of: all, claude, claude-desktop, claude-code, cursor, antigravity, windsurf, codex, gemini, print.`,
    );
  }

  const targets =
    client === 'all'
      ? ['claude', 'claude-code', 'cursor', 'antigravity', 'windsurf']
      : [client];

  const writtenFiles = [];
  const notes = [];

  const stdioEntry = {
    command: 'npx',
    args: ['-y', packageBin],
  };

  for (const target of targets) {
    if (target === 'cursor') {
      const p = mergeJsonConfigFile(path.join(homeDir, '.cursor', 'mcp.json'), (cfg) => {
        cfg.mcpServers = cfg.mcpServers && typeof cfg.mcpServers === 'object' ? cfg.mcpServers : {};
        cfg.mcpServers.callmodels = useStdio ? stdioEntry : { url: mcpUrl };
        return cfg;
      });
      writtenFiles.push({ client: 'cursor', path: p });
    } else if (target === 'antigravity') {
      const p = mergeJsonConfigFile(
        path.join(homeDir, '.gemini', 'config', 'mcp_config.json'),
        (cfg) => {
          cfg.mcpServers =
            cfg.mcpServers && typeof cfg.mcpServers === 'object' ? cfg.mcpServers : {};
          cfg.mcpServers.callmodels = useStdio ? stdioEntry : { url: mcpUrl };
          return cfg;
        },
      );
      writtenFiles.push({ client: 'antigravity', path: p });
      notes.push(
        `Antigravity full plugin + 4 Skills: agy plugin install ${CANONICAL_LINKS.pluginRepo} (${CANONICAL_LINKS.antigravityGuide})`,
      );
    } else if (target === 'windsurf') {
      const p = mergeJsonConfigFile(
        path.join(homeDir, '.codeium', 'windsurf', 'mcp_config.json'),
        (cfg) => {
          cfg.mcpServers =
            cfg.mcpServers && typeof cfg.mcpServers === 'object' ? cfg.mcpServers : {};
          cfg.mcpServers.callmodels = useStdio ? stdioEntry : { serverUrl: mcpUrl };
          return cfg;
        },
      );
      writtenFiles.push({ client: 'windsurf', path: p });
    } else if (target === 'claude-code') {
      const p = mergeJsonConfigFile(path.join(homeDir, '.claude.json'), (cfg) => {
        cfg.mcpServers = cfg.mcpServers && typeof cfg.mcpServers === 'object' ? cfg.mcpServers : {};
        cfg.mcpServers.callmodels = useStdio
          ? { type: 'stdio', ...stdioEntry }
          : { type: 'http', url: mcpUrl };
        return cfg;
      });
      writtenFiles.push({ client: 'claude-code', path: p });
      notes.push(
        `Claude Code plugin marketplace: /plugin marketplace add callmodels/mcp-plugin && /plugin install callmodels@callmodels`,
      );
    } else if (target === 'claude' || target === 'claude-desktop') {
      notes.push(`Claude.ai / Desktop 1-click OAuth Connector: ${CANONICAL_LINKS.claudeConnector}`);
      notes.push(`Claude.ai Skill (.zip upload): ${CANONICAL_LINKS.uiSkillZip}`);
      if (useStdio || target === 'claude-desktop') {
        const claudePath = resolveClaudeDesktopConfigPath(homeDir, platform, options.env);
        const p = mergeJsonConfigFile(claudePath, (cfg) => {
          cfg.mcpServers =
            cfg.mcpServers && typeof cfg.mcpServers === 'object' ? cfg.mcpServers : {};
          cfg.mcpServers.callmodels = stdioEntry;
          return cfg;
        });
        writtenFiles.push({ client: 'claude-desktop', path: p });
      }
    } else if (target === 'gemini') {
      const p = mergeJsonConfigFile(path.join(homeDir, '.gemini', 'settings.json'), (cfg) => {
        cfg.mcpServers = cfg.mcpServers && typeof cfg.mcpServers === 'object' ? cfg.mcpServers : {};
        cfg.mcpServers.callmodels = useStdio
          ? stdioEntry
          : { httpUrl: mcpUrl, oauth: { enabled: true } };
        return cfg;
      });
      writtenFiles.push({ client: 'gemini', path: p });
      notes.push(`Gemini CLI extension: gemini extensions install ${CANONICAL_LINKS.pluginRepo}`);
    } else if (target === 'codex') {
      notes.push(
        `Codex CLI setup: codex mcp add callmodels --url ${mcpUrl} && codex mcp login callmodels`,
      );
    } else if (target === 'print') {
      notes.push(
        `Remote HTTP MCP JSON: ${JSON.stringify({ mcpServers: { callmodels: { url: mcpUrl } } })}`,
      );
      notes.push(`Claude 1-click OAuth Connector: ${CANONICAL_LINKS.claudeConnector}`);
    }
  }

  const installedSkills = [];
  if (installSkill) {
    let skillMd = FALLBACK_UI_SKILL_MD;
    try {
      const res = await fetchFn(CANONICAL_LINKS.uiSkillMd, {
        headers: { Accept: 'text/markdown, text/plain, */*' },
      });
      if (res.ok) {
        const text = await res.text();
        if (text.includes('name: nano-banana-ui-assets')) skillMd = text;
      }
    } catch {
      // Offline fallback keeps setup deterministic even without internet.
    }

    for (const relDir of [
      path.join('.agents', 'skills', 'nano-banana-ui-assets'),
      path.join('.claude', 'skills', 'nano-banana-ui-assets'),
    ]) {
      const dest = path.join(projectDir, relDir, 'SKILL.md');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, skillMd, 'utf8');
      installedSkills.push(dest);
    }
  }

  return { writtenFiles, installedSkills, notes };
}

function enrichTrialErrorIfNeeded(bodyObj, packageBin) {
  if (!bodyObj || typeof bodyObj !== 'object') return bodyObj;
  const serialized = JSON.stringify(bodyObj);
  if (!serialized.includes('trial_interactive_only')) return bodyObj;

  const hint = ` [Tip: Starter 15 free Credits require interactive OAuth 2.1 instead of a static sk- key. Run "npx -y ${packageBin} login" in your terminal, or top up $10 (1,050 Credits, 0% fee) at https://callmodels.dev/console/credits.]`;
  if (bodyObj.result && Array.isArray(bodyObj.result.content)) {
    return {
      ...bodyObj,
      result: {
        ...bodyObj.result,
        content: bodyObj.result.content.map((c) =>
          c && c.type === 'text' && typeof c.text === 'string'
            ? { ...c, text: `${c.text}${hint}` }
            : c,
        ),
      },
    };
  }
  if (bodyObj.error && typeof bodyObj.error.message === 'string') {
    return {
      ...bodyObj,
      error: { ...bodyObj.error, message: `${bodyObj.error.message}${hint}` },
    };
  }
  return bodyObj;
}

function enrichTrialErrorPayload(payload, packageBin) {
  if (Array.isArray(payload)) {
    return payload.map((item) => enrichTrialErrorIfNeeded(item, packageBin));
  }
  return enrichTrialErrorIfNeeded(payload, packageBin);
}

function buildNetworkErrorReply(msg, isBatch, isNotification, errMessage) {
  if (isNotification) return null;
  if (isBatch) {
    const replies = msg
      .filter((item) => item && typeof item === 'object' && 'id' in item)
      .map((item) => ({
        jsonrpc: '2.0',
        id: item.id ?? null,
        error: {
          code: -32603,
          message: `Network error reaching Callmodels MCP: ${errMessage}`,
        },
      }));
    return replies.length > 0 ? replies : null;
  }
  return {
    jsonrpc: '2.0',
    id: msg?.id ?? null,
    error: {
      code: -32603,
      message: `Network error reaching Callmodels MCP: ${errMessage}`,
    },
  };
}

export async function forwardJsonRpcToRemote(msg, options = {}) {
  const env = options.env || process.env;
  const credPath = options.credPath || resolveCredentialsPath(env, options.homeDir);
  const fetchFn = options.fetchFn || globalThis.fetch;
  const packageBin = options.packageBin || SELF_PACKAGE_NAME;
  const isBatch = Array.isArray(msg);
  if (isBatch && msg.length === 0) {
    return {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32600, message: 'Invalid Request: empty JSON-RPC batch.' },
    };
  }
  const isNotification = isBatch
    ? !msg.some((item) => item && typeof item === 'object' && !Array.isArray(item) && 'id' in item)
    : !msg || typeof msg !== 'object' || !('id' in msg);

  let auth = await resolveActiveBearerToken({
    env,
    credPath,
    homeDir: options.homeDir,
    issuer: options.issuer,
    fetchFn,
  });

  // Zero-crash unauthenticated bootstrap mode for stdio IDE hosts
  if (!auth) {
    if (isBatch) {
      const batchReplies = [];
      for (const item of msg) {
        const single = await forwardJsonRpcToRemote(item, options);
        if (single !== null && single !== undefined) batchReplies.push(single);
      }
      return batchReplies.length > 0 ? batchReplies : null;
    }
    if (isNotification) return null;
    if (msg.method === 'initialize') {
      const requested = msg?.params?.protocolVersion;
      const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
        ? requested
        : SUPPORTED_PROTOCOL_VERSIONS[0];
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          protocolVersion: negotiated,
          capabilities: { tools: { listChanged: true } },
          serverInfo: { name: 'callmodels-stdio-bridge', version: '1.1.0' },
          instructions: `Not signed in yet. Call callmodels_oauth_login (or run "npx -y ${packageBin} login") to sign in via Google OAuth 2.1 and claim 15 Free Starter Credits for Nano Banana 3.`,
        },
      };
    }
    if (msg.method === 'ping') {
      return { jsonrpc: '2.0', id: msg.id, result: {} };
    }
    if (msg.method === 'tools/list') {
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          tools: [
            {
              name: 'callmodels_oauth_login',
              description:
                'Sign in to Callmodels Remote MCP via browser Google OAuth 2.1 (no API key or credit card required; claims 15 Free Starter Credits for Nano Banana 3 1K/2K transparent PNGs and unlocks all 12 studio tools).',
              inputSchema: { type: 'object', properties: {}, additionalProperties: false },
            },
          ],
        },
      };
    }
    if (msg.method === 'tools/call' && msg?.params?.name === 'callmodels_oauth_login') {
      try {
        const record = await runLoopbackOauthLogin({
          issuer: options.issuer,
          env,
          credPath,
          homeDir: options.homeDir,
          fetchFn,
          noBrowser: options.noBrowser,
          onAuthorizeUrl: options.onAuthorizeUrl,
        });
        if (options.onToolsUnlocked) options.onToolsUnlocked();
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            content: [
              {
                type: 'text',
                text: `Connected to ${record.mcp_url} via OAuth 2.1. All 12 Callmodels MCP tools (Nano Banana 3, 8K Upscale, 45s Video, 30-Lang Dubbing, Suno V6) are now unlocked.`,
              },
            ],
          },
        };
      } catch (err) {
        return {
          jsonrpc: '2.0',
          id: msg.id,
          result: {
            isError: true,
            content: [
              {
                type: 'text',
                text: `OAuth 2.1 login did not complete (${err.message}). Run "npx -y ${packageBin} login" in a terminal or connect ${CANONICAL_LINKS.claudeConnector}.`,
              },
            ],
          },
        };
      }
    }
    return {
      jsonrpc: '2.0',
      id: msg.id,
      error: {
        code: -32001,
        message: `Authentication required. Call tool "callmodels_oauth_login" or run "npx -y ${packageBin} login" to sign in via OAuth 2.1 (15 Free Starter Credits, no card).`,
      },
    };
  }

  const sendPost = (bearer) =>
    fetchFn(auth.mcpUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bearer}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'MCP-Protocol-Version': SUPPORTED_PROTOCOL_VERSIONS[0],
      },
      body: JSON.stringify(msg),
    });

  let res;
  let rawText;
  try {
    res = await sendPost(auth.token);

    if (res.status === 401 && auth.source === 'oauth' && auth.stored?.refresh_token) {
      const refreshed = await refreshStoredCredentials(auth.stored, credPath, fetchFn).catch(
        () => null,
      );
      if (refreshed) {
        auth = { ...auth, token: refreshed.access_token, stored: refreshed };
        res = await sendPost(auth.token);
      }
    }

    if (isNotification && (res.status === 202 || res.status === 204)) {
      return null;
    }

    rawText = await res.text();
  } catch (err) {
    return buildNetworkErrorReply(
      msg,
      isBatch,
      isNotification,
      err instanceof Error ? err.message : String(err),
    );
  }

  if (!rawText.trim()) {
    if (isNotification) return null;
    return isBatch ? [] : { jsonrpc: '2.0', id: msg.id ?? null, result: {} };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return isNotification
      ? null
      : buildNetworkErrorReply(
          msg,
          isBatch,
          false,
          `Upstream HTTP ${res.status}: ${rawText.slice(0, 240)}`,
        );
  }

  if (!res.ok && !Array.isArray(parsed) && !parsed.jsonrpc) {
    const errCode = parsed?.error?.code || `http_${res.status}`;
    const errMsg = parsed?.error?.message || rawText.slice(0, 240);
    if (isNotification) return null;
    if (isBatch) {
      return msg
        .filter((item) => item && typeof item === 'object' && 'id' in item)
        .map((item) =>
          enrichTrialErrorIfNeeded(
            {
              jsonrpc: '2.0',
              id: item.id ?? null,
              error: { code: -32000, message: `[${errCode}] ${errMsg}` },
            },
            packageBin,
          ),
        );
    }
    return enrichTrialErrorIfNeeded(
      {
        jsonrpc: '2.0',
        id: msg.id ?? null,
        error: { code: -32000, message: `[${errCode}] ${errMsg}` },
      },
      packageBin,
    );
  }

  return isNotification ? null : enrichTrialErrorPayload(parsed, packageBin);
}

export async function runStdioBridge(options = {}) {
  const input = options.input || process.stdin;
  const output = options.output || process.stdout;
  let useContentLength = false;

  const writeFrame = (payload) => {
    const json = JSON.stringify(payload);
    if (useContentLength) {
      const byteLen = Buffer.byteLength(json, 'utf8');
      output.write(`Content-Length: ${byteLen}\r\n\r\n${json}`);
    } else {
      output.write(`${json}\n`);
    }
  };

  let buffer = Buffer.alloc(0);
  let processing = Promise.resolve();

  const dispatchRawJson = (rawStr) => {
    processing = processing
      .then(async () => {
        let msg;
        try {
          msg = JSON.parse(rawStr);
        } catch {
          writeFrame({
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: 'Parse error: malformed JSON-RPC payload.' },
          });
          return;
        }
        const reply = await forwardJsonRpcToRemote(msg, {
          ...options,
          onToolsUnlocked: () => {
            writeFrame({ jsonrpc: '2.0', method: 'notifications/tools/list_changed' });
          },
        });
        if (reply !== null && reply !== undefined) {
          writeFrame(reply);
        }
      })
      .catch((err) => {
        process.stderr.write(
          `[callmodels-mcp] stdio bridge error: ${err instanceof Error ? err.message : String(err)}\n`,
        );
      });
  };

  for await (const chunk of input) {
    const bufChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
    buffer = Buffer.concat([buffer, bufChunk]);

    while (buffer.length > 0) {
      // Strip leading horizontal whitespace or bare CR/LF between frames
      let lead = 0;
      while (
        lead < buffer.length &&
        (buffer[lead] === 0x20 ||
          buffer[lead] === 0x09 ||
          buffer[lead] === 0x0d ||
          buffer[lead] === 0x0a)
      ) {
        lead++;
      }
      if (lead > 0) buffer = buffer.subarray(lead);
      if (buffer.length === 0) break;

      const preview = buffer.subarray(0, Math.min(buffer.length, 32)).toString('ascii');
      if (/^Content-Length:/i.test(preview)) {
        useContentLength = true;
        const sepCrlf = buffer.indexOf('\r\n\r\n');
        const sepLf = buffer.indexOf('\n\n');
        let headerEnd = -1;
        let sepLen = 0;
        if (sepCrlf !== -1 && (sepLf === -1 || sepCrlf < sepLf)) {
          headerEnd = sepCrlf;
          sepLen = 4;
        } else if (sepLf !== -1) {
          headerEnd = sepLf;
          sepLen = 2;
        }
        if (headerEnd === -1) break; // Wait for full header

        const headerStr = buffer.subarray(0, headerEnd).toString('ascii');
        const match = /Content-Length:\s*(\d+)/i.exec(headerStr);
        if (!match) {
          buffer = buffer.subarray(headerEnd + sepLen);
          continue;
        }
        const contentLen = Number(match[1]);
        const bodyStart = headerEnd + sepLen;
        if (buffer.length < bodyStart + contentLen) break; // Wait for full body

        const jsonStr = buffer.subarray(bodyStart, bodyStart + contentLen).toString('utf8');
        buffer = buffer.subarray(bodyStart + contentLen);
        dispatchRawJson(jsonStr);
      } else {
        const nlIdx = buffer.indexOf(0x0a);
        if (nlIdx === -1) break; // Wait for newline
        const lineStr = buffer.subarray(0, nlIdx).toString('utf8').trim();
        buffer = buffer.subarray(nlIdx + 1);
        if (lineStr) dispatchRawJson(lineStr);
      }
    }
  }

  const trailing = buffer.toString('utf8').trim();
  if (trailing && !/^Content-Length:/i.test(trailing)) {
    dispatchRawJson(trailing);
  }
  await processing;
}

const BOOLEAN_CLI_FLAGS = new Set([
  'stdio',
  'skill',
  'no-skill',
  'no-browser',
  'help',
  'version',
]);

function parseFlags(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        const key = arg.slice(2, eqIdx);
        const val = arg.slice(eqIdx + 1);
        flags[key] = BOOLEAN_CLI_FLAGS.has(key) ? val !== 'false' && val !== '0' : val;
      } else {
        const key = arg.slice(2);
        if (BOOLEAN_CLI_FLAGS.has(key)) {
          flags[key] = true;
        } else {
          const next = argv[i + 1];
          if (next && !next.startsWith('-')) {
            flags[key] = next;
            i++;
          } else {
            flags[key] = true;
          }
        }
      }
    } else if (arg === '-h') {
      flags.help = true;
    } else if (arg === '-v') {
      flags.version = true;
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

export function formatHelpText(packageBin = 'nano-banana-3-mcp') {
  return `Callmodels & Nano Banana 3 MCP CLI (${packageBin} v${SELF_PACKAGE_VERSION})
Remote Streamable HTTP MCP: https://mcp.callmodels.dev/mcp (OAuth 2.1 · 15 Free Starter Credits)

Usage:
  npx -y ${packageBin} setup [--client all|claude|claude-desktop|claude-code|cursor|antigravity|windsurf|codex|gemini|print] [--skill] [--stdio]
  npx -y ${packageBin} login [--client <name>] [--no-browser]
  npx -y ${packageBin} status
  npx -y ${packageBin} logout
  npx -y ${packageBin} [serve]    # Run MCP Stdio <-> HTTPS bridge

Guides & Pricing:
  Claude & Claude Code : ${CANONICAL_LINKS.claudeGuide}
  Google Antigravity   : ${CANONICAL_LINKS.antigravityGuide}
  Pricing Calculator   : ${CANONICAL_LINKS.pricingCalculator}
  OpenRouter Compare   : ${CANONICAL_LINKS.openRouterCompare}
`;
}

export async function runCli(argv = process.argv.slice(2), meta = {}) {
  const packageBin = meta.packageBin || 'nano-banana-3-mcp';
  const { positional, flags } = parseFlags(argv);

  if (flags.version) {
    process.stdout.write('1.1.0\n');
    return 0;
  }
  if (flags.help) {
    process.stdout.write(formatHelpText(packageBin));
    return 0;
  }

  const subcommand = positional[0] || (process.stdin.isTTY ? 'help' : 'serve');

  if (subcommand === 'help') {
    process.stdout.write(formatHelpText(packageBin));
    return 0;
  }

  if (subcommand === 'setup') {
    const result = await runSetupCommand({
      client: typeof flags.client === 'string' ? flags.client : 'all',
      stdio: Boolean(flags.stdio),
      skill: flags['no-skill'] ? false : true,
      projectDir: typeof flags['project-dir'] === 'string' ? flags['project-dir'] : process.cwd(),
      homeDir: typeof flags['home-dir'] === 'string' ? flags['home-dir'] : os.homedir(),
      issuer: typeof flags.issuer === 'string' ? flags.issuer : undefined,
      packageBin,
    });
    process.stdout.write(`Configured Callmodels Remote MCP (https://mcp.callmodels.dev/mcp):\n`);
    for (const item of result.writtenFiles) {
      process.stdout.write(`  [${item.client}] ${item.path}\n`);
    }
    for (const skillPath of result.installedSkills) {
      process.stdout.write(`  [skill] ${skillPath}\n`);
    }
    for (const note of result.notes) {
      process.stdout.write(`  -> ${note}\n`);
    }
    return 0;
  }

  if (subcommand === 'login') {
    const record = await runLoopbackOauthLogin({
      issuer: typeof flags.issuer === 'string' ? flags.issuer : undefined,
      clientHint: typeof flags.client === 'string' ? flags.client : packageBin,
      noBrowser: Boolean(flags['no-browser']),
    });
    process.stdout.write(`Saved OAuth 2.1 session to ${resolveCredentialsPath()}\n`);
    const balanceReply = await forwardJsonRpcToRemote(
      {
        jsonrpc: '2.0',
        id: 'cli-balance',
        method: 'tools/call',
        params: { name: 'get_balance', arguments: {} },
      },
      { issuer: record.issuer, packageBin },
    );
    const balanceText = balanceReply?.result?.content?.[0]?.text;
    if (balanceText) {
      process.stdout.write(`Wallet status: ${balanceText}\n`);
    }
    return 0;
  }

  if (subcommand === 'status') {
    const auth = await resolveActiveBearerToken({
      issuer: typeof flags.issuer === 'string' ? flags.issuer : undefined,
    });
    if (!auth) {
      process.stdout.write(
        `Not authenticated. Run "npx -y ${packageBin} login" to sign in via Google OAuth 2.1 (15 Free Starter Credits).\n`,
      );
      return 1;
    }
    process.stdout.write(`Authenticated via ${auth.source} -> ${auth.mcpUrl}\n`);
    const reply = await forwardJsonRpcToRemote(
      {
        jsonrpc: '2.0',
        id: 'cli-status',
        method: 'tools/call',
        params: { name: 'get_balance', arguments: {} },
      },
      { packageBin },
    );
    const text = reply?.result?.content?.[0]?.text || JSON.stringify(reply);
    process.stdout.write(`${text}\n`);
    return 0;
  }

  if (subcommand === 'logout') {
    const credPath = resolveCredentialsPath();
    const stored = readStoredCredentials(credPath);
    if (stored?.issuer && (stored.refresh_token || stored.access_token)) {
      await fetch(`${stored.issuer}/oauth/revoke`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: stored.refresh_token || stored.access_token }),
      }).catch(() => {});
    }
    if (fs.existsSync(credPath)) fs.unlinkSync(credPath);
    process.stdout.write('Signed out and cleared local Callmodels OAuth credentials.\n');
    return 0;
  }

  if (subcommand === 'serve') {
    await runStdioBridge({
      issuer: typeof flags.issuer === 'string' ? flags.issuer : undefined,
      packageBin,
    });
    return 0;
  }

  process.stderr.write(`Unknown command "${subcommand}".\n${formatHelpText(packageBin)}`);
  return 1;
}
