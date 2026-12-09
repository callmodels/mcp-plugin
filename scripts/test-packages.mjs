import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  CANONICAL_LINKS,
  forwardJsonRpcToRemote,
  readStoredCredentials,
  runCli,
  runLoopbackOauthLogin,
  runSetupCommand,
  runStdioBridge,
  writeStoredCredentials,
} from '../packages/npm/nano-banana-3-mcp/src/lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function startMockCallmodelsServer() {
  const state = {
    registeredClients: new Map(),
    pendingAuth: new Map(),
    activeAccessTokens: new Set(['cm_mcp_fresh_token_1']),
    validRefreshToken: 'cm_rt_initial_refresh_1',
    rotatedAccessToken: 'cm_mcp_rotated_token_2',
    rotatedRefreshToken: 'cm_rt_rotated_refresh_2',
  };

  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const bodyText = Buffer.concat(chunks).toString('utf8');

    if (req.method === 'POST' && u.pathname === '/oauth/register') {
      const body = JSON.parse(bodyText);
      assert.ok(Array.isArray(body.redirect_uris) && body.redirect_uris.length === 1);
      assert.match(body.redirect_uris[0], /^http:\/\/127\.0\.0\.1:\d+\/callback$/);
      const clientId = `cm_cid_test_${state.registeredClients.size + 1}`;
      state.registeredClients.set(clientId, body);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ client_id: clientId, redirect_uris: body.redirect_uris }));
      return;
    }

    if (req.method === 'POST' && u.pathname === '/oauth/token') {
      const params = new URLSearchParams(bodyText);
      const grantType = params.get('grant_type');
      if (grantType === 'authorization_code') {
        const code = params.get('code');
        const verifier = params.get('code_verifier') || '';
        const pending = state.pendingAuth.get(code);
        assert.ok(pending, 'Unknown auth code');
        const computedChallenge = createHash('sha256').update(verifier, 'utf8').digest('base64url');
        assert.equal(computedChallenge, pending.codeChallenge, 'PKCE S256 verification failed');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            access_token: 'cm_mcp_fresh_token_1',
            token_type: 'Bearer',
            expires_in: 3600,
            refresh_token: state.validRefreshToken,
            scope: 'models:read tasks:read tasks:write credits:read uploads:write',
          }),
        );
        return;
      }
      if (grantType === 'refresh_token') {
        const rt = params.get('refresh_token');
        if (rt !== state.validRefreshToken) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'invalid_grant' }));
          return;
        }
        state.validRefreshToken = state.rotatedRefreshToken;
        state.activeAccessTokens.add(state.rotatedAccessToken);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            access_token: state.rotatedAccessToken,
            token_type: 'Bearer',
            expires_in: 3600,
            refresh_token: state.rotatedRefreshToken,
          }),
        );
        return;
      }
    }

    if (req.method === 'POST' && u.pathname === '/mcp') {
      const auth = req.headers.authorization || '';
      if (auth === 'Bearer sk-unfunded-trial-key') {
        res.writeHead(402, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: {
              code: 'trial_interactive_only',
              message: 'Starter trial credits require interactive OAuth MCP or Web Studio.',
            },
          }),
        );
        return;
      }
      const token = auth.replace(/^Bearer\s+/i, '');
      if (!state.activeAccessTokens.has(token)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { code: 'invalid_api_key', message: 'Expired token' } }));
        return;
      }
      const rpc = JSON.parse(bodyText);
      if (!('id' in rpc)) {
        res.writeHead(202);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          jsonrpc: '2.0',
          id: rpc.id,
          result: {
            content: [{ type: 'text', text: `Available: 15.00 Credits (method=${rpc.method})` }],
          },
        }),
      );
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({
        issuer: `http://127.0.0.1:${port}`,
        state,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test('npm lib parity: callmodels-mcp and nano-banana-3-mcp share byte-identical src/lib.mjs', () => {
  const a = fs.readFileSync(
    path.join(ROOT, 'packages/npm/nano-banana-3-mcp/src/lib.mjs'),
    'utf8',
  );
  const b = fs.readFileSync(path.join(ROOT, 'packages/npm/callmodels-mcp/src/lib.mjs'), 'utf8');
  assert.equal(a, b);
  assert.equal(CANONICAL_LINKS.claudeGuide, 'https://callmodels.dev/docs/integrations/claude');
  assert.equal(
    CANONICAL_LINKS.antigravityGuide,
    'https://callmodels.dev/docs/integrations/antigravity',
  );
  assert.equal(
    CANONICAL_LINKS.openRouterCompare,
    'https://callmodels.dev/compare/openrouter-alternatives',
  );
});

test('setup merges configs non-destructively, backs up malformed JSON, and installs UI Skill', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cm-npm-setup-'));
  const homeDir = path.join(tmpDir, 'home');
  const projectDir = path.join(tmpDir, 'proj');

  // Pre-seed existing Cursor server + malformed Antigravity file
  const cursorCfg = path.join(homeDir, '.cursor', 'mcp.json');
  fs.mkdirSync(path.dirname(cursorCfg), { recursive: true });
  fs.writeFileSync(
    cursorCfg,
    JSON.stringify({ mcpServers: { existingServer: { command: 'node' } } }),
  );

  const agyCfg = path.join(homeDir, '.gemini', 'config', 'mcp_config.json');
  fs.mkdirSync(path.dirname(agyCfg), { recursive: true });
  fs.writeFileSync(agyCfg, '{ broken json');

  const res = await runSetupCommand({
    client: 'all',
    skill: true,
    homeDir,
    projectDir,
    fetchFn: async () => new Response('not found', { status: 404 }),
  });

  const mergedCursor = JSON.parse(fs.readFileSync(cursorCfg, 'utf8'));
  assert.equal(mergedCursor.mcpServers.existingServer.command, 'node');
  assert.equal(mergedCursor.mcpServers.callmodels.url, 'https://mcp.callmodels.dev/mcp');

  const mergedAgy = JSON.parse(fs.readFileSync(agyCfg, 'utf8'));
  assert.equal(mergedAgy.mcpServers.callmodels.url, 'https://mcp.callmodels.dev/mcp');
  const backups = fs
    .readdirSync(path.dirname(agyCfg))
    .filter((f) => f.startsWith('mcp_config.json.bak.'));
  assert.equal(backups.length, 1, 'Malformed JSON must be backed up before writing clean config');

  assert.equal(res.installedSkills.length, 2);
  for (const skillFile of res.installedSkills) {
    assert.match(fs.readFileSync(skillFile, 'utf8'), /name: nano-banana-ui-assets/);
  }
});

test('loopback OAuth 2.1 PKCE login, token auto-refresh, trial_interactive_only guard, and dual-framing stdio bridge', async () => {
  const mock = await startMockCallmodelsServer();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cm-npm-oauth-'));
  const credPath = path.join(tmpDir, 'creds.json');

  try {
    // 1. Unauthenticated stdio bootstrap never crashes IDE initialize or notifications
    const initReply = await forwardJsonRpcToRemote(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      { issuer: mock.issuer, credPath, env: {} },
    );
    assert.equal(initReply.result.protocolVersion, '2025-06-18');

    const notifReply = await forwardJsonRpcToRemote(
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { issuer: mock.issuer, credPath, env: {} },
    );
    assert.equal(notifReply, null);

    const bootstrapTools = await forwardJsonRpcToRemote(
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      { issuer: mock.issuer, credPath, env: {} },
    );
    assert.equal(bootstrapTools.result.tools[0].name, 'callmodels_oauth_login');

    // 2. Unfunded static sk- key receives actionable 402 trial_interactive_only guidance
    const trialErr = await forwardJsonRpcToRemote(
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'generate_image', arguments: {} },
      },
      {
        issuer: mock.issuer,
        credPath,
        env: { CALLMODELS_API_KEY: 'sk-unfunded-trial-key' },
      },
    );
    assert.match(trialErr.error.message, /trial_interactive_only/);
    assert.match(trialErr.error.message, /npx -y nano-banana-3-mcp login/);

    // 3. Full loopback OAuth 2.1 + PKCE S256 login flow
    const record = await runLoopbackOauthLogin({
      issuer: mock.issuer,
      credPath,
      env: {},
      noBrowser: true,
      log: () => {},
      onAuthorizeUrl: async (authorizeHref) => {
        const u = new URL(authorizeHref);
        assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
        const redirectUri = u.searchParams.get('redirect_uri');
        const oauthState = u.searchParams.get('state');
        const codeChallenge = u.searchParams.get('code_challenge');

        // Tampered state must be rejected with 400 without completing login
        const badRes = await fetch(`${redirectUri}?code=bad&state=wrong_state`);
        assert.equal(badRes.status, 400);

        mock.state.pendingAuth.set('auth_code_valid_1', { codeChallenge });
        const okRes = await fetch(`${redirectUri}?code=auth_code_valid_1&state=${oauthState}`);
        assert.equal(okRes.status, 200);
      },
    });
    assert.equal(record.access_token, 'cm_mcp_fresh_token_1');
    const statMode = fs.statSync(credPath).mode & 0o777;
    assert.equal(statMode, 0o600);

    // 4. Expired access token triggers automatic refresh_token rotation
    writeStoredCredentials(credPath, {
      ...readStoredCredentials(credPath),
      access_token: 'cm_mcp_expired_token',
      expires_at: Math.floor(Date.now() / 1000) - 10,
    });
    const refreshedCall = await forwardJsonRpcToRemote(
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_balance' } },
      { issuer: mock.issuer, credPath, env: {} },
    );
    assert.match(refreshedCall.result.content[0].text, /15\.00 Credits/);
    assert.equal(readStoredCredentials(credPath).access_token, 'cm_mcp_rotated_token_2');

    // 5. Stdio bridge works over BOTH newline-delimited JSON and Content-Length framing
    const nlIn = new PassThrough();
    const nlOut = new PassThrough();
    let nlCollected = '';
    nlOut.on('data', (d) => {
      nlCollected += d.toString('utf8');
    });
    const nlPromise = runStdioBridge({
      input: nlIn,
      output: nlOut,
      issuer: mock.issuer,
      credPath,
      env: {},
    });
    nlIn.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    nlIn.write('{"jsonrpc":"2.0","id":10,"method":"tools/list"}\n');
    nlIn.end();
    await nlPromise;
    const nlLines = nlCollected.trim().split('\n');
    assert.equal(nlLines.length, 1, 'Notification must not emit a response frame');
    assert.equal(JSON.parse(nlLines[0]).id, 10);

    const clIn = new PassThrough();
    const clOut = new PassThrough();
    let clCollected = '';
    clOut.on('data', (d) => {
      clCollected += d.toString('utf8');
    });
    const clPromise = runStdioBridge({
      input: clIn,
      output: clOut,
      issuer: mock.issuer,
      credPath,
      env: {},
    });
    const reqJson = JSON.stringify({ jsonrpc: '2.0', id: 22, method: 'tools/list' });
    clIn.write(`Content-Length: ${Buffer.byteLength(reqJson)}\r\n\r\n${reqJson}`);
    clIn.end();
    await clPromise;
    assert.match(clCollected, /^Content-Length: \d+\r\n\r\n\{/);
    const bodyPart = clCollected.split('\r\n\r\n')[1];
    assert.equal(JSON.parse(bodyPart).id, 22);
  } finally {
    await mock.close();
  }
});

test('stdio bridge survives transient network failures, supports JSON-RPC batch arrays, boolean flags before subcommand, and Antigravity strict schema', async () => {
  // 1. JSON-RPC 2.0 batch arrays (unauthenticated & authenticated)
  const unauthBatch = await forwardJsonRpcToRemote(
    [
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 'b1', method: 'ping' },
    ],
    { env: {} },
  );
  assert.ok(Array.isArray(unauthBatch) && unauthBatch.length === 1);
  assert.equal(unauthBatch[0].id, 'b1');

  const authBatch = await forwardJsonRpcToRemote(
    [{ jsonrpc: '2.0', id: 'b2', method: 'tools/list' }],
    {
      env: { CALLMODELS_API_KEY: 'sk-funded-test-key' },
      fetchFn: async () =>
        new Response(JSON.stringify([{ jsonrpc: '2.0', id: 'b2', result: { tools: [] } }]), {
          status: 200,
        }),
    },
  );
  assert.ok(Array.isArray(authBatch) && authBatch.length === 1);
  assert.equal(authBatch[0].id, 'b2');

  // 2. Transient network error returns JSON-RPC -32603 without wedging or crashing runStdioBridge
  const inStream = new PassThrough();
  const outStream = new PassThrough();
  let rawOut = '';
  outStream.on('data', (d) => {
    rawOut += d.toString('utf8');
  });

  let callCount = 0;
  const bridgeDone = runStdioBridge({
    input: inStream,
    output: outStream,
    env: { CALLMODELS_API_KEY: 'sk-funded-test-key' },
    fetchFn: async () => {
      callCount++;
      if (callCount === 1) throw new TypeError('fetch failed');
      return new Response(JSON.stringify({ jsonrpc: '2.0', id: 2, result: { recovered: true } }), {
        status: 200,
      });
    },
  });

  inStream.write('{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n');
  inStream.write('{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n');
  inStream.end();
  await bridgeDone;

  const frames = rawOut
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.equal(frames.length, 2);
  assert.equal(frames[0].id, 1);
  assert.equal(frames[0].error.code, -32603);
  assert.match(frames[0].error.message, /fetch failed/);
  assert.equal(frames[1].id, 2);
  assert.equal(frames[1].result.recovered, true);

  // 3. Boolean CLI flags placed before subcommand + extended --client targets (claude-desktop, gemini, codex, print)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cm-cli-flags-'));
  const homeDir = path.join(tmpDir, 'home');
  const projectDir = path.join(tmpDir, 'proj');

  const origStdoutWrite = process.stdout.write.bind(process.stdout);
  let cliOut = '';
  process.stdout.write = (s) => {
    cliOut += String(s);
    return true;
  };
  try {
    const exitCode = await runCli([
      '--no-skill',
      'setup',
      '--client',
      'claude-desktop',
      '--home-dir',
      homeDir,
      '--project-dir',
      projectDir,
    ]);
    assert.equal(exitCode, 0);
  } finally {
    process.stdout.write = origStdoutWrite;
  }
  assert.match(cliOut, /\[claude-desktop\]/);
  assert.equal(fs.existsSync(path.join(projectDir, '.agents')), false);

  const geminiSetup = await runSetupCommand({
    client: 'gemini',
    skill: false,
    homeDir,
    projectDir,
  });
  assert.equal(geminiSetup.writtenFiles[0].client, 'gemini');
  const codexSetup = await runSetupCommand({ client: 'codex', skill: false, homeDir, projectDir });
  assert.ok(codexSetup.notes.some((n) => n.includes('codex mcp add callmodels')));
  const printSetup = await runSetupCommand({ client: 'print', skill: false, homeDir, projectDir });
  assert.equal(printSetup.writtenFiles.length, 0);
  assert.ok(printSetup.notes.some((n) => n.includes('mcpServers')));

  // 4. Antigravity official schema strict property allowlist + named rules/callmodels-mcp.md check
  const agyManifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, '.antigravity-plugin/plugin.json'), 'utf8'),
  );
  const allowedAgyKeys = new Set([
    '$schema',
    'name',
    'displayName',
    'display_name',
    'description',
    'version',
    'disabled',
    'logo',
    'suggestedPrompts',
    'suggested_prompts',
    'skills',
    'author',
    'homepage',
    'repository',
    'license',
    'keywords',
    'extensions',
  ]);
  for (const key of Object.keys(agyManifest)) {
    assert.ok(allowedAgyKeys.has(key), `Forbidden key "${key}" in .antigravity-plugin/plugin.json`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'rules/AGENTS.md')), false);
  assert.match(
    fs.readFileSync(path.join(ROOT, 'rules/callmodels-mcp.md'), 'utf8'),
    /^---\ntrigger:\s*model_decision\n/,
  );
});
