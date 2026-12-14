// OpenAI-Codex_Release & DevOps Manager
// Read local release artifacts without installing or unpacking their contents.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const fs = { createReadStream, lstat, readFile, readdir };
const supported = /\.(?:exe|msi|dmg|appimage|deb|rpm|tar\.gz)$/i;

function checkName(name) {
  if (typeof name !== 'string' || name.length > 255 ||
      !/^[A-Za-z0-9][A-Za-z0-9 ._-]*$/.test(name) || !supported.test(name) ||
      /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./i.test(name)) {
    throw new Error('Invalid release asset filename.');
  }
}

export function validateManifest(value) {
  if (value?.schemaVersion !== 1 || Object.keys(value).sort().join(',') !== 'assets,schemaVersion' ||
      !Array.isArray(value.assets) || !value.assets.length) {
    throw new Error('Expected a nonempty version 1 asset manifest.');
  }
  const seen = new Set();
  const assets = value.assets.map(item => {
    if (!item || Object.keys(item).sort().join(',') !== 'name,sha256,size') {
      throw new Error('Invalid manifest entry.');
    }
    const { name, size, sha256 } = item;
    checkName(name);
    if (!Number.isSafeInteger(size) || size <= 0 ||
        typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256)) {
      throw new Error('Invalid asset size or SHA-256 digest.');
    }
    const key = name.toLowerCase();
    if (seen.has(key)) throw new Error('Duplicate release asset filename.');
    seen.add(key);
    return { name, size, sha256 };
  });
  assets.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  return { schemaVersion: 1, assets };
}

export async function buildReleaseAssetManifest(directory, io = fs) {
  const assets = [];
  async function visit(folder) {
    const info = await io.lstat(folder);
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error('Invalid release asset directory.');
    for (const entry of await io.readdir(folder, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) throw new Error('Symbolic links are not supported.');
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) {
        await visit(file);
        continue;
      }
      if (!supported.test(entry.name)) continue;
      checkName(entry.name);
      const before = await io.lstat(file);
      if (before.isSymbolicLink() || !before.isFile() || !Number.isSafeInteger(before.size) || before.size <= 0) {
        throw new Error('Expected a nonempty regular file.');
      }
      const hash = createHash('sha256');
      let size = 0;
      for await (const chunk of io.createReadStream(file)) {
        size += chunk.length;
        if (size > before.size) throw new Error('Asset grew while being read.');
        hash.update(chunk);
      }
      const after = await io.lstat(file);
      if (size !== before.size || !after.isFile() || after.isSymbolicLink() ||
          ['dev', 'ino', 'size', 'mtimeMs', 'ctimeMs'].some(key => before[key] !== after[key])) {
        throw new Error('Asset changed while being read.');
      }
      assets.push({ name: entry.name, size, sha256: hash.digest('hex') });
    }
  }
  await visit(directory);
  return validateManifest({ schemaVersion: 1, assets });
}

export function compareReleaseAssets(actual, expected) {
  const left = validateManifest(actual);
  const right = validateManifest(expected);
  if (JSON.stringify(left) !== JSON.stringify(right)) {
    throw new Error('Release asset names, sizes or SHA-256 digests differ.');
  }
  return left.assets.length;
}

export async function executeCli(args, io = fs) {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
    return 'gtavmm-release-assets manifest --directory DIR\n' +
      'gtavmm-release-assets verify --directory DIR --manifest FILE';
  }
  const [command, ...pairs] = args;
  if (!['manifest', 'verify'].includes(command)) throw new Error('Unknown command. See --help.');
  const required = command === 'verify' ? ['--directory', '--manifest'] : ['--directory'];
  const options = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    const [key, value] = pairs.slice(i, i + 2);
    if (!required.includes(key) || options.has(key) || !value || value.startsWith('--')) {
      throw new Error('Invalid or duplicate option. See --help.');
    }
    options.set(key, value);
  }
  if (options.size !== required.length) throw new Error('Missing option. See --help.');
  const directory = options.get('--directory');
  if (command === 'manifest') return JSON.stringify(await buildReleaseAssetManifest(directory, io), null, 2);
  const file = options.get('--manifest');
  const info = await io.lstat(file);
  if (info.isSymbolicLink() || !info.isFile() || info.size > 4194304) {
    throw new Error('Expected a regular manifest file no larger than 4 MiB.');
  }
  const expected = validateManifest(JSON.parse((await io.readFile(file, 'utf8')).replace(/^\uFEFF/, '')));
  const count = compareReleaseAssets(await buildReleaseAssetManifest(directory, io), expected);
  return 'Verified ' + count + ' release assets.';
}
