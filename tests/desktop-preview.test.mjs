// OpenAI-Codex
// OpenAI-Codex_Responsible: Website

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import test from 'node:test';

import { assertInlineCssAssets } from '../src/scripts/remake/desktop/css-policy.mjs';
import { renderDesktopPreviewDocument } from '../src/scripts/remake/desktop/desktop-shell.mjs';
import { DESKTOP_PREVIEW_LABELS, SUPPORTED_LOCALES } from '../src/scripts/remake/assets/i18n.mjs';
import { desktopPreviewHref } from '../src/scripts/remake/assets/routes.mjs';

const source = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('desktop CSS permits quoted and unquoted embedded data assets only', () => {
  assert.equal(assertInlineCssAssets('a{background:url("data:image/svg+xml,%3Csvg%3E")}'), 1);
  assert.equal(assertInlineCssAssets('b{src:url(data:font/woff2;base64,AA)}'), 1);
  assert.equal(assertInlineCssAssets('c{color:#123}'), 0);
  assert.throws(() => assertInlineCssAssets('a{background:url("/assets/picture.svg")}'), /non-inline/);
  assert.throws(() => assertInlineCssAssets('a{background:url(https://example.invalid/font.woff2)}'), /non-inline/);
});

test('opaque-origin app document blocks network, forms, popups, and external scripts', () => {
  const html = renderDesktopPreviewDocument('window.__desktopPreviewLoaded = true;');
  assert.match(html, /default-src 'none'/);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /form-action 'none'/);
  assert.match(html, /frame-src 'none'/);
  assert.match(html, /clipboard-read=\(\), clipboard-write=\(\)/);
  assert.doesNotMatch(html, /<script\s+[^>]*src=/i);
  assert.doesNotMatch(html, /<link\s+[^>]*rel=["']stylesheet/i);
  assert.match(html, /window\.fetch = \(\) => block\(copy\)/);
  assert.match(html, /Object\.defineProperty\(navigator, 'clipboard'/);
  assert.match(html, /scope\.disabled = true/);
  assert.match(html, /event\.target\.disabled = true/);
  assert.match(html, /Object\.defineProperty\(window, 'open'/);
  assert.match(html, /__desktopPreviewLoaded = true/);

  const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map((match) => match[1]);
  assert.equal(inlineScripts.length, 2);
  for (const code of inlineScripts) new Script(code);
});

test('embedded script end tags cannot escape the single-file document', () => {
  const html = renderDesktopPreviewDocument('const value = "</script>";');
  assert.match(html, /<\\\/script>/i);
  assert.equal([...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].length, 2);
});

test('desktop shell reserves viewport space for the safety notice and confines overlays', () => {
  const html = renderDesktopPreviewDocument('window.__desktopPreviewLoaded = true;');
  assert.match(html, /<div id="preview-safety-note" role="note" aria-live="polite"><\/div>/);
  assert.match(html, /body \{ display: grid; grid-template-rows: auto minmax\(0, 1fr\); height: 100vh; height: 100dvh; \}/);
  assert.match(html, /#root \{ position: relative; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; \}/);
  assert.match(html, /html body #root > \.app \{ height: 100%; min-height: 0; \}/);
  assert.match(html, /#root \.fullscreen,[\s\S]*?#root \.toast \{ position: absolute; \}/);
});

test('desktop preview labels cover every public interface locale', () => {
  assert.deepEqual(Object.keys(DESKTOP_PREVIEW_LABELS).sort(), [...SUPPORTED_LOCALES].sort());
  assert.equal(Object.values(DESKTOP_PREVIEW_LABELS).length, 18);
  assert.ok(Object.values(DESKTOP_PREVIEW_LABELS).every((label) => typeof label === 'string' && label.trim()));
});

test('dynamic homepage keeps the desktop entry after replacing the shell', async () => {
  const app = await source('../src/scripts/remake/assets/app.mjs');
  assert.match(app, /shell\.innerHTML = buildSite\(locale, unsupportedNotice\)/);
  assert.match(app, /DESKTOP_PREVIEW_LABELS\[locale\]/);
  assert.match(app, /buildDesktopPreviewHref\(basePath\(\), locale\)/);
  assert.equal(desktopPreviewHref('/GTAV_Mods_Manager/', 'zh-TW'), '/GTAV_Mods_Manager/desktop/?lang=zh-TW');
  assert.equal(desktopPreviewHref('/GTAV_Mods_Manager/', 'en'), '/GTAV_Mods_Manager/en/desktop/?lang=en');
  assert.equal(desktopPreviewHref('/GTAV_Mods_Manager/', 'ja'), '/GTAV_Mods_Manager/en/desktop/?lang=en');
  assert.match(app, /class=\\?"not-content demo-stage/);
  assert.match(app, /id=\\?"demo-root\\?" class=\\?"not-content/);
});

test('desktop route defers app code to the isolated sandbox and keeps bilingual SEO', async () => {
  const page = await source('../src/components/DesktopPreview.astro');
  assert.match(page, /sandbox="allow-scripts"/);
  assert.doesNotMatch(page, /allow-same-origin|allow-forms|allow-popups/);
  assert.match(page, /referrerpolicy="no-referrer"/);
  assert.match(page, /GTAVMM_DESKTOP_PREVIEW/);
  assert.match(page, /9d18595b638855102b63222c84c87d5698f33301/);
  assert.match(page, /canonical/);
  assert.match(page, /hreflang="zh-TW"/);
  assert.match(page, /hreflang="en"/);
  assert.match(page, /rel="sitemap" href=\{base \+ 'sitemap-index\.xml'\}/);
});

test('desktop builder loads Vite before the React plugin and uses production defines', async () => {
  const builder = await source('../scripts/build-site.mjs');
  assert.match(builder, /const viteModule = await import\(pathToFileURL\(vitePath\)\.href\);\s*const reactModule = await import\(pathToFileURL\(reactPluginPath\)\.href\);/);
  assert.doesNotMatch(builder, /Promise\.all\s*\(\s*\[\s*import/);
  assert.match(builder, /const react = typeof reactModule\.default === 'function'[\s\S]*?reactModule\.default\?\.default \?\? reactModule\.react/);
  assert.match(builder, /'process\.env\.NODE_ENV': JSON\.stringify\('production'\)/);
});

test('localized 404 renders all UI locales and points to the real legal route', async () => {
  const notFound = await source('../src/scripts/remake/assets/not-found.mjs');
  const page = await source('../src/pages/404.astro');
  const astroConfig = await source('../astro.config.mjs');
  assert.match(notFound, /legal\/\?lang=/);
  assert.doesNotMatch(notFound, /legal\.html/);
  assert.match(page, /renderNotFound\(root, locale\.locale, locale\.unsupported\)/);
  assert.match(notFound, /id="not-found-main"[^>]*tabindex="-1"/);
  assert.match(page, /id="not-found-main" class="not-found-card" tabindex="-1"/);
  assert.match(page, /id="not-found-skip"/);
  assert.match(page, /import \{ localeFromCurrentUrl, renderNotFound \}/);
  assert.match(astroConfig, /disable404Route:\s*true/);
  assert.equal(Object.keys((await import('../src/scripts/remake/assets/i18n.mjs')).LOCALE_NAMES).length, 18);
});

test('workflow checks out only the pinned frontend and never deploys pull requests', async () => {
  const workflow = await source('../.github/workflows/site-build.yml');
  assert.match(workflow, /ref: 9d18595b638855102b63222c84c87d5698f33301/);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /sparse-checkout: crates\/gtavmm-app\/\*\*/);
  assert.match(workflow, /GTAVMM_REQUIRE_DESKTOP_PREVIEW: '1'/);
  assert.match(workflow, /run: node scripts\/build-site\.mjs/);
  assert.match(workflow, /- name: Run offline unit tests on pull requests\s+if: github\.event_name == 'pull_request'\s+run: node --test tests\/\*\.test\.mjs/);
  assert.match(workflow, /- name: Run isolated hosted Chrome checks on pull requests\s+if: github\.event_name == 'pull_request'\s+run: node scripts\/hosted-browser-check\.mjs/);
  assert.match(workflow, /if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/GTAV_Mods_Manager_Website'/);
  assert.doesNotMatch(workflow, /actions\/deploy-pages[^\n]*\n\s+with:/);
});

test('hosted browser clicks require a stable visible hit target and remain native WebDriver clicks', async () => {
  const browserCheck = await source('../scripts/hosted-browser-check.mjs');
  assert.match(browserCheck, /scrollIntoView\(\{ block: "nearest", inline: "nearest", behavior: "instant" \}\)/);
  assert.match(browserCheck, /scrollIntoView\(\{ block: "center", inline: "nearest", behavior: "instant" \}\)/);
  assert.match(browserCheck, /await waitForStableFrame\(frame\);\s*await command\('\/frame', \{ id: frame \}\)/);
  assert.match(browserCheck, /rect\.top >= 0 && rect\.bottom <= innerHeight/);
  assert.equal([...browserCheck.matchAll(/if \(!a \|\| !b\) return false;/g)].length, 2);
  assert.match(browserCheck, /document\.elementFromPoint\(center\.x, center\.y\)/);
  assert.match(browserCheck, /document\.querySelectorAll\('\.sidebar \.sub-tabs'\)/);
  assert.match(browserCheck, /animation\.transitionProperty === 'max-height'/);
  assert.match(browserCheck, /last\.activeMaxHeightTransitions\.length === 0/);
  assert.match(browserCheck, /await waitForClickTarget\(preflightTarget, tagName === 'option' \? css \+ ' select control' : css\);\s*await command\('\/element\/' \+ encodeURIComponent\(id\) \+ '\/click'\);/);
  assert.match(browserCheck, /tagName === 'option'[\s\S]*?closest\("select"\)/);
  assert.match(browserCheck, /inputsEnabled: 2, buttonsEnabled: 2/);
  assert.equal([...browserCheck.matchAll(/await command\('\/element\/' \+ encodeURIComponent\(id\) \+ '\/click'\)/g)].length, 1);
  assert.doesNotMatch(browserCheck, /\.click\s*\(/);
});

test('mobile demo hides the breadcrumb from layout and isolates Starlight markdown styles', async () => {
  const styles = await source('../src/styles/desktop-demo.css');
  const home = await source('../src/components/RemakeHome.astro');
  assert.match(styles, /@media \(max-width: 360px\)[\s\S]*?\.demo-topbar \{[\s\S]*?display: grid/);
  assert.match(styles, /\.demo-crumb \{ position: absolute; width: 1px/);
  assert.match(styles, /\.demo-search input \{[\s\S]*?border: 0/);
  assert.match(home, /class="not-content demo-stage/);
  assert.match(home, /id="demo-root" class="not-content"/);
});
