// OpenAI-Codex_Release & DevOps Manager
// Asset bytes and directory entries are synthetic. No registry or container access.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  buildReleaseAssetManifest, compareReleaseAssets, executeCli, validateManifest,
} from '../../packages/release-asset-audit/lib/release-assets.mjs';

const files = ['mac.dmg', 'linux.AppImage', 'linux.deb', 'linux.rpm', 'program.tar.gz', 'app.exe', 'win.msi'];
const blob = Buffer.from('synthetic fixture for manifest validation');
const digest = createHash('sha256').update(blob).digest('hex');
const folder = path.join('assets', 'nested');
const entry = (name, dir = false, link = false) => ({
  name, isDirectory: () => dir, isSymbolicLink: () => link,
});

function memory(names = files) {
  return {
    async lstat(file) {
      const dir = ['assets', folder].includes(file);
      return { ...entry(file, dir), isFile: () => !dir, size: blob.length, mtimeMs: 1 };
    },
    async readdir(file) {
      if (file === 'assets') return [entry('nested', true), entry('README.md')];
      assert.equal(file, folder);
      return names.map(name => entry(name));
    },
    async *createReadStream(file) {
      assert.equal(path.dirname(file), folder);
      yield blob.subarray(0, 8);
      yield blob.subarray(8);
    },
  };
}

test('offline CLI produces portable digests for supported release formats and verifies a BOM manifest', async () => {
  const io = memory();
  const json = await executeCli(['manifest', '--directory', 'assets'], io);
  const manifest = JSON.parse(json);
  assert.deepEqual(manifest.assets, [...files].sort().map(name => ({ name, size: blob.length, sha256: digest })));
  io.readFile = async file => {
    assert.equal(file, 'expected.json');
    return '\uFEFF' + json;
  };
  const args = ['verify', '--directory', 'assets', '--manifest', 'expected.json'];
  assert.equal(await executeCli(args, io), 'Verified 7 release assets.');
  assert.equal(compareReleaseAssets({ ...manifest, assets: [...manifest.assets].reverse() }, manifest), 7);
});

test('invalid manifests and incomplete, renamed or changed release inventories fail closed', async () => {
  const manifest = await buildReleaseAssetManifest('assets', memory());
  const [first, ...rest] = manifest.assets;
  for (const change of [{ size: 1 }, { sha256: '0'.repeat(64) }, { name: first.name.toUpperCase() }]) {
    assert.throws(() => compareReleaseAssets({ ...manifest, assets: [{ ...first, ...change }, ...rest] }, manifest), /differ/);
  }
  assert.throws(() => compareReleaseAssets({ ...manifest, assets: rest }, manifest), /differ/);
  assert.throws(() => compareReleaseAssets(manifest, { ...manifest, assets: rest }), /differ/);
  for (const change of [{ name: '../app.exe' }, { name: 'NUL.exe' }, { name: 'text.log' }, { size: 0 },
    { path: '/private' }, { size: 1.1 }, { sha256: 'BAD' }]) {
    assert.throws(() => validateManifest({ schemaVersion: 1, assets: [{ ...first, ...change }] }));
  }
  assert.throws(() => validateManifest({ ...manifest, schemaVersion: 2 }));
  assert.throws(() => validateManifest({ ...manifest, extra: 'unexpected' }));
});

test('verification rejects ambiguous, linked, empty or changing inputs', async () => {
  const scan = io => buildReleaseAssetManifest('assets', io);
  await assert.rejects(scan(memory([])), /nonempty/);
  await assert.rejects(scan(memory(['app.exe', 'APP.EXE'])), /Duplicate/);
  await assert.rejects(scan({ ...memory(), readdir: async () => [entry('linked', true, true)] }), /links/);
  const io = memory(['app.exe']);
  await assert.rejects(scan({ ...io, lstat: async () => entry('assets', true, true) }), /directory/);
  await assert.rejects(scan({ ...io, lstat: async file => ({ ...await io.lstat(file), size: 0 }) }), /nonempty/);
  await assert.rejects(scan({ ...io, createReadStream: () => [Buffer.alloc(blob.length + 1)] }), /grew/);
  await assert.rejects(scan({ ...io, createReadStream: () => [Buffer.alloc(1)] }), /changed/);
});

test('CLI rejects unknown commands and malformed options before reading release data', async () => {
  for (const args of [['publish'], ['verify', '--directory', 'assets'],
    ['manifest', '--directory', 'assets', '--directory', 'other'], ['manifest', '--directory'],
    ['manifest', '--directory', 'assets', '--other', 'value']]) {
    await assert.rejects(executeCli(args, {}), /command|option/);
  }
});

test('package and GHCR remain disabled with review-only, separated publication permissions', async () => {
  const read = location => readFile(new URL(location, import.meta.url), 'utf8');
  const pkg = JSON.parse(await read('../../packages/release-asset-audit/package.json'));
  assert.equal(pkg.private, true);
  assert.equal(pkg.name, '@kingsleyhk0323/gtavmm-release-assets');
  assert.equal(pkg.publishConfig.registry, 'https://npm.pkg.github.com');
  assert.equal(pkg.scripts, undefined);
  assert.equal(pkg.dependencies, undefined);
  const docker = await read('../../packages/release-asset-audit/Dockerfile');
  assert.match(docker, /^USER node\r?$/m);
  assert.doesNotMatch(docker, /^RUN\b/m);
  const example = await read('../examples/publish-private-release-audit.yml.example');
  const active = await readdir(new URL('../workflows/', import.meta.url));
  assert(!active.some(file => /^publish-private-release-audit\.ya?ml$/.test(file)));
  assert.match(example, /types: \[published\]/);
  assert.doesNotMatch(example, /^\s*(?:push|pull_request|workflow_dispatch|schedule):/m);
  assert.match(example, /github\.event\.release\.prerelease == false/);
  assert.match(example, /github\.event\.release\.draft == false/);
  assert.match(example, /git merge-base --is-ancestor/);
  assert.match(example, /assert\.equal\(pkg\.private, false\)/);
  assert.match(example, /NODE_IMAGE=node:24-alpine@\$NODE_DIGEST/);
  assert.equal((example.match(/^[ \t]+packages:[ \t]*write[ \t]*\r?$/gm) || []).length, 2);
  for (const match of example.matchAll(/uses:[ \t]+(\S+)/g)) assert.match(match[1], /^actions\/[-a-z]+@[0-9a-f]{40}$/);
  for (const [target, command] of [['npm', 'npm publish'], ['ghcr', 'docker push']]) {
    const section = example.split('  publish-' + target + ':')[1].split(/\r?\n  publish-/)[0];
    assert(section.includes("vars.GTAVMM_ENABLE_RELEASE_PACKAGE_PUBLISH == 'true'"));
    assert(section.includes("vars.GTAVMM_PUBLISH_" + target.toUpperCase() + " == 'true'"));
    assert(section.includes("github.repository == 'KingsleyHK0323/GTAV_Mods_Manager'"));
    assert.match(section, /environment: release-package-publishing/);
    assert.match(section, /needs: package/);
    assert.match(section, /packages: write/);
    assert.doesNotMatch(section, /actions\/checkout|npm install|docker run/);
    assert(section.includes('git ls-remote') && section.indexOf('git ls-remote') < section.indexOf(command));
  }
});
