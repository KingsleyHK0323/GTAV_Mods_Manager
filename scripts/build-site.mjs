// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Build the Astro site and optionally bundle the pinned React App into memory.

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { renderDesktopPreviewDocument } from '../src/scripts/remake/desktop/desktop-shell.mjs';
import { assertInlineCssAssets } from '../src/scripts/remake/desktop/css-policy.mjs';

const SITE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TRUSTED_APP_SHA = '9d18595b638855102b63222c84c87d5698f33301';
const requireSite = createRequire(join(SITE_ROOT, 'package.json'));

function run(command, args, options = {}) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, args, { cwd: SITE_ROOT, stdio: 'inherit', ...options });
    child.once('error', rejectRun);
    child.once('exit', (code, signal) => {
      if (code === 0) resolveRun();
      else rejectRun(new Error(`${command} exited with ${signal || code}.`));
    });
  });
}

function inlineCssPlugin() {
  return {
    name: 'gtavmm-inline-desktop-css',
    enforce: 'post',
    generateBundle(_outputOptions, output) {
      const styles = Object.values(output).filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'));
      const scripts = Object.values(output).filter((item) => item.type === 'chunk');
      if (styles.length !== 1 || scripts.length !== 1) {
        throw new Error(`Expected one App script and one compiled stylesheet; found ${scripts.length} scripts and ${styles.length} stylesheets.`);
      }
      const cssAsset = styles[0];
      const css = typeof cssAsset.source === 'string'
        ? cssAsset.source
        : Buffer.from(cssAsset.source).toString('utf8');
      assertInlineCssAssets(css);
      scripts[0].code = `(() => { const style = document.createElement('style'); style.textContent = ${JSON.stringify(css)}; document.head.append(style); })();\n${scripts[0].code}`;
      delete output[cssAsset.fileName];
    },
  };
}

async function buildPinnedDesktopBundle(appRoot) {
  const manifestPath = join(appRoot, 'package.json');
  const lockPath = join(appRoot, 'package-lock.json');
  const appEntry = join(appRoot, 'src', 'main.tsx');
  const noticesPath = join(appRoot, 'src', 'legal', 'THIRD_PARTY_NOTICES.txt');
  for (const path of [manifestPath, lockPath, appEntry, noticesPath]) {
    if (!existsSync(path)) throw new Error(`Required pinned App input is missing: ${path}`);
  }
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (manifest.name !== 'gtavmm-app') throw new Error('GTAVMM_DESKTOP_APP_ROOT must point to crates/gtavmm-app.');

  let commit;
  try {
    const chunks = [];
    await new Promise((resolveExec, rejectExec) => {
      const child = spawn('git', ['-C', appRoot, 'rev-parse', 'HEAD'], { stdio: ['ignore', 'pipe', 'pipe'] });
      child.stdout.on('data', (data) => chunks.push(data));
      child.stderr.on('data', () => {});
      child.once('error', rejectExec);
      child.once('exit', (code) => code === 0 ? resolveExec() : rejectExec(new Error('Git revision check failed.')));
    });
    commit = Buffer.concat(chunks).toString('utf8').trim();
  } catch {
    throw new Error('Unable to verify the pinned App checkout revision.');
  }
  if (commit !== TRUSTED_APP_SHA) throw new Error(`The desktop preview requires App commit ${TRUSTED_APP_SHA}.`);

  const requireApp = createRequire(manifestPath);
  let vitePath;
  let reactPluginPath;
  try {
    vitePath = requireApp.resolve('vite');
    reactPluginPath = requireApp.resolve('@vitejs/plugin-react');
  } catch {
    throw new Error('Pinned App build dependencies are missing. Install the dependencies from the App crate package-lock.json before building the desktop preview.');
  }
  const viteModule = await import(pathToFileURL(vitePath).href);
  const reactModule = await import(pathToFileURL(reactPluginPath).href);
  const build = viteModule.build;
  const react = typeof reactModule.default === 'function'
    ? reactModule.default
    : reactModule.default?.default ?? reactModule.react;
  if (typeof build !== 'function' || typeof react !== 'function') throw new Error('The pinned App Vite toolchain could not be loaded.');

  const aliasCore = join(SITE_ROOT, 'src', 'scripts', 'remake', 'desktop', 'tauri-core.mjs');
  const aliasDialog = join(SITE_ROOT, 'src', 'scripts', 'remake', 'desktop', 'plugin-dialog.mjs');
  const aliasTheme = join(SITE_ROOT, 'src', 'scripts', 'remake', 'desktop', 'theme.mjs');
  const output = await build({
    configFile: false,
    root: appRoot,
    base: './',
    publicDir: false,
    plugins: [react(), inlineCssPlugin()],
    resolve: {
      alias: [
        { find: /^@tauri-apps\/api\/core$/, replacement: aliasCore },
        { find: /^@tauri-apps\/plugin-dialog$/, replacement: aliasDialog },
        { find: /^(?:\.\.\/|\.\/)+lib\/theme$/, replacement: aliasTheme },
      ],
    },
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      write: false,
      target: 'es2020',
      lib: { entry: appEntry, name: 'GTAVMMDesktopPreview', formats: ['iife'], fileName: () => 'desktop-preview.js' },
      cssCodeSplit: false,
      assetsInlineLimit: 10_000_000,
      sourcemap: false,
      minify: 'esbuild',
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  });
  const outputs = Array.isArray(output) ? output : [output];
  const scripts = outputs.flatMap((item) => item.output).filter((item) => item.type === 'chunk');
  if (scripts.length !== 1) throw new Error(`Expected one self-contained App script; found ${scripts.length}.`);
  return { bundle: scripts[0].code, noticesPath };
}

const appRootValue = process.env.GTAVMM_DESKTOP_APP_ROOT?.trim();
const mustBuildDesktop = process.env.GTAVMM_REQUIRE_DESKTOP_PREVIEW === '1' || process.env.GITHUB_ACTIONS === 'true';
if (!appRootValue && mustBuildDesktop) {
  throw new Error('Hosted builds require the pinned App checkout at GTAVMM_DESKTOP_APP_ROOT.');
}

let desktopBundle = null;
let noticesPath = null;
if (appRootValue) {
  const appRoot = resolve(SITE_ROOT, appRootValue);
  ({ bundle: desktopBundle, noticesPath } = await buildPinnedDesktopBundle(appRoot));
}

const astroPackage = requireSite.resolve('astro/package.json');
const astroCli = join(dirname(astroPackage), 'bin', 'astro.mjs');
if (!existsSync(astroCli)) throw new Error(`Astro's local CLI is missing: ${astroCli}`);
await run(process.execPath, [astroCli, 'build'], {
  env: {
    ...process.env,
    ASTRO_TELEMETRY_DISABLED: '1',
    GTAVMM_DESKTOP_PREVIEW: desktopBundle ? '1' : '0',
  },
});

if (desktopBundle) {
  const desktopOutput = join(SITE_ROOT, 'dist', 'desktop');
  await mkdir(desktopOutput, { recursive: true });
  await writeFile(join(desktopOutput, 'app.html'), renderDesktopPreviewDocument(desktopBundle), 'utf8');
  await writeFile(
    join(desktopOutput, 'third-party-notices.txt'),
    await readFile(noticesPath),
  );
}
