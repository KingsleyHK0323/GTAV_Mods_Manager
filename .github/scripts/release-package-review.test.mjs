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
import {
  checkSource, inspectGhcr, inspectNpm, publicationPlan, publishArtifact, publishOnce, stagedManifest,
} from '../../packages/release-asset-audit/review/publication.mjs';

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

test('the original review example stays unregistered with separate package permissions', async () => {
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

const commit = 'a'.repeat(40);
const manual = {
  GITHUB_REPOSITORY: 'KingsleyHK0323/GTAV_Mods_Manager', GITHUB_EVENT_NAME: 'workflow_dispatch',
  GITHUB_REF: 'refs/heads/Source_Code', GITHUB_SHA: commit, EXPECTED_SHA: commit, DRY_RUN: 'true',
};
const approved = { ...manual, DRY_RUN: 'false', ENABLE_PUBLISH: 'true', ENABLE_NPM: 'true' };
const tagged = {
  ...approved, GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/tags/v1.0.0', STABLE_TAGS: 'true', NEW_TAG: 'true',
};

test('manual audits default to both candidates without publication and reject unauthorized runs', async () => {
  assert.deepEqual(publicationPlan(manual, '1.0.0'), { dryRun: true, targets: ['npm', 'ghcr'] });
  assert.deepEqual(publicationPlan(approved, '1.0.0'), { dryRun: false, targets: ['npm'] });
  assert.deepEqual(publicationPlan({ ...approved, ENABLE_GHCR: 'true' }, '1.0.0').targets, ['npm', 'ghcr']);
  assert.deepEqual(publicationPlan({ ...approved, ENABLE_GHCR: 'true', ENABLE_NPM: '' }, '1.0.0').targets, ['ghcr']);
  for (const change of [{ GITHUB_REPOSITORY: 'other/project' }, { GITHUB_REF: 'refs/heads/review' },
    { GITHUB_EVENT_NAME: 'pull_request' }, { DRY_RUN: '' }, { EXPECTED_SHA: 'b'.repeat(40) },
    { ENABLE_PUBLISH: 'TRUE' }, { ENABLE_NPM: 'false' }]) {
    assert.throws(() => publicationPlan({ ...approved, ...change }, '1.0.0'));
  }
  await assert.rejects(publishArtifact({ ...manual, VERSION: '1.0.0' }), /protected repository job/);
  await assert.rejects(publishArtifact({ ...approved, VERSION: '1.0.0', TARGET: 'ghcr' }), /protected repository job/);
});

test('only a new matching stable tag on the verified Source_Code tip can publish', () => {
  assert.deepEqual(publicationPlan(tagged, '1.0.0'), { dryRun: false, targets: ['npm'] });
  for (const change of [{ STABLE_TAGS: 'false' }, { NEW_TAG: 'false' }, { GITHUB_REF: 'refs/tags/v1.0.0-beta' },
    { GITHUB_REF: 'refs/tags/v1.0.1' }, { GITHUB_REF: 'refs/heads/Source_Code' }]) {
    assert.throws(() => publicationPlan({ ...tagged, ...change }, '1.0.0'));
  }
  for (const version of ['1.0.0-rc.1', '01.0.0', '1.0.0+build']) assert.throws(() => publicationPlan(approved, version));
  const main = commit + '\t' + manual.GITHUB_REF;
  const light = commit + '\t' + tagged.GITHUB_REF;
  const annotated = 'b'.repeat(40) + '\t' + tagged.GITHUB_REF;
  checkSource(manual, main);
  checkSource(tagged, [main, light].join('\n'));
  checkSource(tagged, [main, annotated, light + '^{}'].join('\n'));
  assert.throws(() => checkSource(manual, main.replace(commit, 'b'.repeat(40))), /moved/);
  assert.throws(() => checkSource(tagged, main), /stable tag/);
  assert.throws(() => checkSource(tagged, [main, annotated].join('\n')), /stable tag/);
  assert.throws(() => checkSource(tagged, [main, light, annotated + '^{}'].join('\n')), /stable tag/);
});

test('the isolated publish manifest contains only CLI files and leaves the checkout private', async () => {
  const source = JSON.parse(await readFile(new URL('../../packages/release-asset-audit/package.json', import.meta.url)));
  const staged = stagedManifest(source);
  assert.equal(staged.private, false);
  assert.equal(source.private, true);
  assert.deepEqual(staged.files, ['bin/gtavmm-release-assets.mjs', 'lib/release-assets.mjs', 'README.md', 'LICENSE']);
  assert.deepEqual(staged.publishConfig, { registry: 'https://npm.pkg.github.com' });
  for (const change of [{ name: 'alternate' }, { version: '1.0.0-beta' }, { scripts: {} }, { private: false },
    { dependencies: { extra: '*' } }, { publishConfig: { registry: 'https://example.invalid' } }]) {
    assert.throws(() => stagedManifest({ ...source, ...change }));
  }
});

test('a registry write occurs once only after source revalidation and successful readback', async () => {
  const calls = [];
  const probe = values => publishOnce({
    expected: 'expected',
    inspect: async () => { calls.push('inspect'); return values.shift() ?? null; },
    recheck: () => calls.push('source'), write: () => calls.push('write'), wait: () => {},
  });
  assert.equal(await probe(['expected']), 'existing version verified');
  assert.deepEqual(calls.splice(0), ['inspect']);
  await assert.rejects(probe(['mismatch']), /already exists/);
  assert.deepEqual(calls.splice(0), ['inspect']);
  assert.equal(await probe([null, null, 'expected']), 'published and verified');
  assert.deepEqual(calls.splice(0), ['inspect', 'source', 'write', 'inspect', 'inspect']);
  await assert.rejects(probe([null, 'different']), /readback/);
  assert.deepEqual(calls.splice(0), ['inspect', 'source', 'write', 'inspect']);
  await assert.rejects(probe([]), /not visible/);
  assert.equal(calls.splice(0).filter(x => x === 'write').length, 1);
  await assert.rejects(publishOnce({ expected: 'expected', inspect: () => null,
    recheck: () => { throw new Error('moved'); }, write: () => calls.push('write') }), /moved/);
  assert.deepEqual(calls, []);
});

test('GitHub Packages checks package identity, digest, absence and registry origin offline', async () => {
  const name = '@kingsleyhk0323/gtavmm-release-assets';
  const version = '1.0.0';
  const integrity = 'sha512-' + createHash('sha512').update(blob).digest('base64');
  const meta = dist => Response.json({ name, versions: { [version]: { name, version, dist } } });
  const inspect = request => inspectNpm(version, 'fixture', request);
  assert.equal(await inspect(() => meta({ integrity })), integrity);
  assert.equal(await inspect(() => Response.json({ name, versions: {} })), null);
  assert.equal(await inspect(() => new Response(null, { status: 404 })), null);
  await assert.rejects(inspect(() => new Response(null, { status: 403 })), /unavailable/);
  await assert.rejects(inspect(() => meta({ tarball: 'https://example.invalid/download/other' })), /origin/);
  let calls = 0;
  assert.equal(await inspect(() => calls++ ? new Response(blob) :
    meta({ tarball: 'https://npm.pkg.github.com/download/fixture' })), integrity);
  assert.equal(calls, 2);
});

test('GHCR distinguishes an absent image from unauthorized access and verifies the manifest digest offline', async () => {
  const config = 'sha256:' + 'a'.repeat(64);
  const body = JSON.stringify({ schemaVersion: 2, config: { digest: config }, layers: [] });
  const sum = 'sha256:' + createHash('sha256').update(body).digest('hex');
  const inspect = response => inspectGhcr('1.0.0', 'fixture', 'reviewer', url =>
    url.startsWith('https://ghcr.io/token?') ? Response.json({ token: 'sample' }) : response);
  assert.equal(await inspect(new Response(body, { headers: { 'docker-content-digest': sum } })), config);
  const missing = code => Response.json({ errors: [{ code }] }, { status: 404 });
  assert.equal(await inspect(missing('MANIFEST_UNKNOWN')), null);
  assert.equal(await inspect(missing('NAME_UNKNOWN')), null);
  await assert.rejects(inspect(missing('UNAUTHORIZED')), /Ambiguous/);
  await assert.rejects(inspect(new Response(null, { status: 403 })), /Cannot check/);
  await assert.rejects(inspect(new Response(body, { headers: { 'docker-content-digest': config } })), /manifest/);
});

test('the active audit workflow pins the publisher, authorizes protected jobs only and avoids release changes', async () => {
  const read = location => readFile(new URL(location, import.meta.url), 'utf8');
  const workflow = await read('../workflows/publish-release-audit.yml');
  const helper = await read('../../packages/release-asset-audit/review/publication.mjs');
  const sha = createHash('sha256').update(helper.replaceAll('\r\n', '\n')).digest('hex');
  assert.equal(workflow.split(sha).length, 3);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /dry_run:[\s\S]*?default: true/);
  assert.match(workflow, /inputs\.expected_sha == github\.sha/);
  assert.match(workflow, /inputs\.dry_run == false/);
  assert.match(workflow, /GTAVMM_PUBLISH_STABLE_TAGS == 'true'/);
  assert.match(workflow, /!github\.event\.deleted && !github\.event\.forced/);
  assert.match(workflow, /group: gtavmm-release-audit-packages/);
  assert.doesNotMatch(workflow, /pull_request|contents: write|gh release|git push|secrets\.|self-hosted/);
  const [build, publish] = workflow.split('\n  publish:');
  assert.match(build, /persist-credentials: false/);
  assert.match(build, /steps\.plan\.outputs\.publish == 'true'/);
  assert.doesNotMatch(build, /packages: write|github\.token/);
  assert.match(publish, /needs\.package\.outputs\.publish == 'true'/);
  for (const job of [build, publish]) {
    assert.match(job, /github\.actor == github\.repository_owner && github\.triggering_actor == github\.repository_owner/);
    assert.match(job, /github\.event_name != 'workflow_dispatch' \|\| github\.ref_protected/);
  }
  assert.match(publish, /environment: release-package-publishing/);
  assert.match(publish, /packages: write/);
  assert.doesNotMatch(publish, /actions\/checkout|docker run|npm install/);
  assert(publish.indexOf('sha256sum --check') < publish.indexOf('GITHUB_TOKEN:'));
  const pins = [...workflow.matchAll(/uses:[ \t]+(\S+)/g)].map(match => match[1]);
  assert.equal(pins.length, 5);
  assert(pins.every(pin => /^actions\/[a-z-]+@[a-f0-9]{40}$/.test(pin)));
});
