// OpenAI-Codex_QA
// Run only after the website build in a GitHub-hosted Linux PR job. No browser attachment.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const env = process.env;
assert.ok(env.GITHUB_ACTIONS === 'true' && env.RUNNER_ENVIRONMENT === 'github-hosted' &&
  env.GITHUB_REPOSITORY === 'KingsleyHK0323/GTAV_Mods_Manager' && env.GITHUB_EVENT_NAME === 'pull_request' &&
  env.RUNNER_OS === 'Linux' && process.platform === 'linux' && isAbsolute(env.RUNNER_TEMP || ''),
  'This check requires a GitHub-hosted Linux pull request job.');
const dist = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
assert.equal(await realpath(dist), dist);
const prefix = '/GTAV_Mods_Manager/';
const temp = await mkdtemp(join(env.RUNNER_TEMP, 'gtavmm-browser-'));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};

// Chrome uses this listener as its rejecting proxy too. Only direct GETs under the
// site's exact origin and path are served. Never forward an HTTP request or CONNECT.
const site = createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0];
    if (req.method !== 'GET' || req.headers.host !== host || !path.startsWith(prefix)) {
      return res.writeHead(403).end();
    }
    const name = path.slice(prefix.length) + (path.endsWith('/') ? 'index.html' : '');
    const type = types[extname(name)];
    if (!type || !name.split('/').every(part => /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(part))) {
      return res.writeHead(404).end();
    }
    const file = join(dist, name);
    if (!file.startsWith(dist + sep) || await realpath(file) !== file) return res.writeHead(403).end();
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});
site.on('connect', (_, socket) => socket.destroy());
site.on('upgrade', (_, socket) => socket.destroy());
site.listen(0, '127.0.0.1');
await once(site, 'listening');
const host = '127.0.0.1:' + site.address().port;
const origin = 'http://' + host;
const base = origin + prefix;
const sampleUrl = base + 'desktop/app.html?lang=zh-TW&theme=light&firstRun=true';
const driver = spawn(join(env.CHROMEWEBDRIVER || '/usr/local/share/chromedriver-linux64', 'chromedriver'), ['--port=0'], {
  cwd: temp, env: { HOME: temp, TMPDIR: temp, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

// Discover the port allocated by this child, never an existing WebDriver endpoint.
function started() {
  return new Promise((ok, fail) => {
    const limit = setTimeout(() => fail(new Error('ChromeDriver startup timed out')), 15000);
    driver.once('error', fail);
    driver.once('exit', code => fail(new Error('ChromeDriver exited with code ' + code)));
    for (const stream of [driver.stdout, driver.stderr]) {
      let log = '';
      stream.on('data', bytes => {
        log = (log + bytes).slice(-4096);
        const match = /started successfully on port (\d+)[.\s]/i.exec(log);
        if (match) { clearTimeout(limit); ok('http://127.0.0.1:' + Number(match[1])); }
      });
    }
  });
}

async function checkBrowser(endpoint, mobile) {
  async function request(path, data = {}, method = 'POST') {
    const response = await fetch(endpoint + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(45000),
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify(data) : undefined,
    });
    const { value } = await response.json();
    if (!response.ok) throw new Error(path + ': ' + value.error + ' - ' + value.message);
    return value;
  }
  const profile = await mkdtemp(join(temp, 'profile-'));
  const options = { args: [
    '--headless=new', '--remote-debugging-pipe', '--window-size=1440,1100', '--user-data-dir=' + profile,
    '--no-first-run', '--disable-background-networking', '--disable-sync', '--disable-quic',
    '--proxy-server=' + origin, '--proxy-bypass-list=<-loopback>;' + host,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
  ] };
  if (mobile) options.mobileEmulation = {
    deviceMetrics: { width: 320, height: 840, pixelRatio: 1, mobile: true, touch: true },
    clientHints: { platform: 'Android', mobile: true },
  };
  const session = await request('/session', { capabilities: { alwaysMatch: {
    browserName: 'chrome', 'goog:chromeOptions': options, timeouts: { implicit: 10000, pageLoad: 30000 },
  } } });
  const command = (path, data, method) => request('/session/' + encodeURIComponent(session.sessionId) + path, data, method);
  const element = css => command('/element', { using: 'css selector', value: css });
  const inspect = (script, ...args) => command('/execute/sync', { script, args });
  async function click(css) {
    const id = (await element(css))['element-6066-11e4-a52e-4f735466cecf'];
    await command('/element/' + encodeURIComponent(id) + '/click');
  }
  async function enterSample() {
    const frame = await element('iframe.desktop-preview-frame[sandbox="allow-scripts"]');
    assert.equal(await inspect('return arguments[0].src', frame), sampleUrl);
    await command('/frame', { id: frame });
    await element('.terms-gate #terms-tab[aria-selected="true"]');
    // Refuse to interact with a native, persistent, connected, or unmarked document.
    assert.equal(await inspect([
      'const policy = document.querySelector(\'meta[http-equiv="Content-Security-Policy"]\').content;',
      'return self.origin === "null" && !window.__TAURI_INTERNALS__ && !window.__TAURI__ &&',
      'location.href === arguments[0] && policy.includes("connect-src \'none\'") && policy.includes("form-action \'none\'") &&',
      'document.querySelector("#preview-safety-note").textContent.includes("純記憶體預覽") &&',
      'document.querySelector(".terms-gate h1").textContent === "開始之前" &&',
      '!document.querySelector("#terms-agreement").checked && document.querySelector(".terms-gate-continue").disabled;',
    ].join('\n'), sampleUrl), true, 'Expected isolated first-run sample');
  }
  try {
    if (mobile) {
      await command('/url', { url: base });
      await element('#site-language option[value="ja"]');
      assert.deepEqual(await inspect('return [innerWidth, document.documentElement.lang, document.querySelector("#site-language").length]'),
        [320, 'zh-TW', 18]);
      await click('#site-language option[value="ja"]');
      await element('html[lang="ja"] #site-language option[value="ja"]:checked');
      assert.equal(await inspect('return document.querySelector("#site-shell h1").textContent'), '流れを確かめてから、Mod を管理。');
      assert.equal(await inspect('return document.documentElement.scrollWidth <= innerWidth && new URL(location.href).searchParams.get("lang") === "ja"'), true);
      console.log('Rendered the 320px homepage and switched to Japanese.');
      return;
    }
    await command('/url', { url: base + 'desktop/' });
    await enterSample();
    await click('#privacy-tab');
    await element('#legal-panel[aria-labelledby="privacy-tab"]');
    await click('#terms-tab');
    await element('#legal-panel[aria-labelledby="terms-tab"]');
    console.log('Verified the isolated first-run screen and privacy and terms tabs.');
    // Only the verified opaque-origin in-memory fixture receives these UI events.
    await click('.terms-gate .agree-label');
    await click('.terms-gate-continue:enabled');
    await element('.detect-card[data-state="found"]');
    assert.equal(await inspect('return document.querySelector(".detect-card .mono").textContent'), 'C:\\Sample\\Legacy');
    await click('.fullscreen .btn-primary:enabled');
    await element('.app[data-mode="legacy"] .mode-group[data-mode="enhanced"] .mode-btn:disabled');
    await click('.sidebar [data-mode="fivem"] .mode-btn');
    await element('.app[data-mode="fivem"] .path-picker input:enabled');
    await element('.sidebar [data-mode="fivem"] .sub-btn:disabled');
    await click('.sidebar [data-mode="fivem"] .sub-btn:last-child');
    await element('.sidebar [data-mode="fivem"] .sub-btn:last-child[data-active="true"]');
    await click('.sidebar-foot .settings-btn:last-child');
    await click('.setting-card:has(use[href="#i-bot"])');
    await click('[role="dialog"] .radio-card:nth-child(3)');
    await element('input[type="password"]:disabled[aria-disabled="true"][autocomplete="off"]');
    await command('/frame', { id: null });
    await command('/refresh');
    await enterSample();
    console.log('Verified sandbox tabs, sample workspace, disabled modes, blocked password input and reload reset.');
  } finally {
    await command('', undefined, 'DELETE');
  }
}

try {
  const endpoint = await started();
  const failures = [];
  for (const mobile of [false, true]) {
    try { await checkBrowser(endpoint, mobile); }
    catch (error) { failures.push(error); }
  }
  if (failures.length) throw new AggregateError(failures, 'Hosted browser checks failed');
} finally {
  driver.kill();
  site.closeAllConnections();
  site.close();
}
