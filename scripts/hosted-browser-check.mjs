// OpenAI-Codex_QA
// OpenAI-Codex_Responsible: Website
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
  async function waitForStableFrame(frame) {
    await inspect('arguments[0].scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });', frame);
    const state = await command('/execute/async', { script: `
      const frame = arguments[0];
      const done = arguments[arguments.length - 1];
      const deadline = performance.now() + 5000;
      let previous = null;
      let stableFrames = 0;
      let last = null;
      const round = value => Math.round(value * 100) / 100;
      function measure() {
        const rect = frame.getBoundingClientRect();
        const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        const inViewport = rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
        const hit = center.x >= 0 && center.x < innerWidth && center.y >= 0 && center.y < innerHeight
          ? document.elementFromPoint(center.x, center.y) : null;
        return {
          visible: getComputedStyle(frame).display !== 'none' && getComputedStyle(frame).visibility !== 'hidden' && inViewport,
          centerReceivesClick: hit === frame,
          rect: { x: round(rect.x), y: round(rect.y), top: round(rect.top), bottom: round(rect.bottom), width: round(rect.width), height: round(rect.height) },
          viewport: { width: innerWidth, height: innerHeight },
          hit: hit ? { tag: hit.tagName.toLowerCase(), classes: [...hit.classList].slice(0, 4) } : null,
        };
      }
      function sameRect(a, b) {
        if (!a || !b) return false;
        return ['x', 'y', 'width', 'height'].every(key => Math.abs(a.rect[key] - b.rect[key]) <= 0.25) &&
          a.viewport.width === b.viewport.width && a.viewport.height === b.viewport.height;
      }
      function nextFrame() {
        last = measure();
        stableFrames = last.visible && last.centerReceivesClick && sameRect(last, previous) ? stableFrames + 1 : 0;
        if (stableFrames >= 1) { done({ ready: true, ...last }); return; }
        if (performance.now() >= deadline) { done({ ready: false, ...last }); return; }
        previous = last;
        requestAnimationFrame(nextFrame);
      }
      requestAnimationFrame(nextFrame);
    `, args: [frame] });
    if (!state.ready) throw new Error('Desktop iframe did not settle fully inside the outer viewport: ' + JSON.stringify(state));
    console.log('Desktop iframe viewport ready: ' + JSON.stringify({ rect: state.rect, viewport: state.viewport, hit: state.hit }));
  }

  async function waitForClickTarget(target, selector) {
    await inspect('arguments[0].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });', target);
    const state = await command('/execute/async', { script: `
        const element = arguments[0];
        const done = arguments[arguments.length - 1];
        const deadline = performance.now() + 5000;
        let previous = null;
        let stableFrames = 0;
        let last = null;
        const round = value => Math.round(value * 100) / 100;
        function measure() {
        const rect = element.getBoundingClientRect();
        const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        const centerInViewport = center.x >= 0 && center.x < innerWidth && center.y >= 0 && center.y < innerHeight;
        const hit = centerInViewport ? document.elementFromPoint(center.x, center.y) : null;
        let hidden = false;
        for (let node = element; node instanceof Element; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) <= 0.01 || node.inert || node.getAttribute('aria-hidden') === 'true') hidden = true;
        }
        const ancestors = [];
        for (let node = element.parentElement; node && ancestors.length < 6; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (/(auto|scroll|hidden|clip)/.test(style.overflowY + style.overflowX)) {
            ancestors.push({ tag: node.tagName.toLowerCase(), classes: [...node.classList].slice(0, 4), top: round(node.scrollTop), left: round(node.scrollLeft), clientHeight: node.clientHeight, scrollHeight: node.scrollHeight });
          }
        }
        const activeMaxHeightTransitions = [];
        for (const node of document.querySelectorAll('.sidebar .sub-tabs')) {
          for (const animation of node.getAnimations()) {
            if (animation.transitionProperty === 'max-height' && animation.playState !== 'finished' && animation.playState !== 'idle') {
              activeMaxHeightTransitions.push({ tag: node.tagName.toLowerCase(), classes: [...node.classList].slice(0, 4), playState: animation.playState });
            }
          }
        }
        return {
          visible: !hidden && element.getClientRects().length > 0 && rect.width > 0 && rect.height > 0,
          enabled: !('disabled' in element) || !element.disabled,
          centerInViewport,
          centerReceivesClick: Boolean(hit && (hit === element || element.contains(hit))),
          rect: { x: round(rect.x), y: round(rect.y), width: round(rect.width), height: round(rect.height) },
          viewport: { width: innerWidth, height: innerHeight },
          hit: hit ? { tag: hit.tagName.toLowerCase(), classes: [...hit.classList].slice(0, 4) } : null,
          scrollAncestors: ancestors,
          activeMaxHeightTransitions,
        };
        }
        function sameGeometry(a, b) {
          if (!a || !b) return false;
          return ['x', 'y', 'width', 'height'].every(key => Math.abs(a.rect[key] - b.rect[key]) <= 0.25) &&
            a.viewport.width === b.viewport.width && a.viewport.height === b.viewport.height &&
            a.scrollAncestors.length === b.scrollAncestors.length &&
            a.scrollAncestors.every((item, index) => item.top === b.scrollAncestors[index].top && item.left === b.scrollAncestors[index].left);
        }
        function nextFrame() {
          last = measure();
          const ready = last.visible && last.enabled && last.centerInViewport && last.centerReceivesClick && last.activeMaxHeightTransitions.length === 0;
          stableFrames = ready && sameGeometry(last, previous) ? stableFrames + 1 : 0;
          if (stableFrames >= 1) { done({ ready: true, ...last }); return; }
          if (performance.now() >= deadline) { done({ ready: false, ...last }); return; }
          previous = last;
          requestAnimationFrame(nextFrame);
        }
        requestAnimationFrame(nextFrame);
      `, args: [target] });
    if (!state.ready) throw new Error('WebDriver click preflight timed out for ' + selector + ': ' + JSON.stringify(state));
    console.log('WebDriver target ready: ' + JSON.stringify({ selector, rect: state.rect, viewport: state.viewport, hit: state.hit, scrollAncestors: state.scrollAncestors }));
  }
  async function click(css) {
    const target = await element(css);
    const id = target['element-6066-11e4-a52e-4f735466cecf'];
    const tagName = await inspect('return arguments[0].tagName.toLowerCase()', target);
    const preflightTarget = tagName === 'option'
      ? await inspect('return arguments[0].closest("select")', target)
      : target;
    if (!preflightTarget) throw new Error('WebDriver select control is missing for ' + css);
    await waitForClickTarget(preflightTarget, tagName === 'option' ? css + ' select control' : css);
    await command('/element/' + encodeURIComponent(id) + '/click');
  }
  async function enterSample() {
    const frame = await element('iframe.desktop-preview-frame[sandbox="allow-scripts"]');
    assert.equal(await inspect('return arguments[0].src', frame), sampleUrl);
    await waitForStableFrame(frame);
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
    const converterPickers = await inspect(`
      const pickers = [...document.querySelectorAll('.app[data-mode="fivem"] .view .path-picker')];
      return { count: pickers.length, inputsEnabled: pickers.filter(item => item.querySelector('input') && !item.querySelector('input').disabled).length,
        buttonsEnabled: pickers.filter(item => item.querySelector('button') && !item.querySelector('button').disabled).length };
    `);
    assert.deepEqual(converterPickers, { count: 2, inputsEnabled: 2, buttonsEnabled: 2 }, 'Both converter path pickers should be available in memory-only mode.');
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
