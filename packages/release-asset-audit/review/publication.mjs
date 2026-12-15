// OpenAI-Codex_Release & DevOps Manager
// This file stays outside the CLI package. Only a reviewed, SHA-256 pinned copy may publish.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const REPO = 'KingsleyHK0323/GTAV_Mods_Manager';
const BRANCH = 'refs/heads/Source_Code';
const NAME = '@kingsleyhk0323/gtavmm-release-assets';
const NPM = 'https://npm.pkg.github.com';
const IMAGE = 'kingsleyhk0323/gtavmm-release-assets';
const STABLE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const DIGEST = /^sha256:[a-f0-9]{64}$/;

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

export function publicationPlan(env, version) {
  requireValue(env.GITHUB_REPOSITORY === REPO && /^[a-f0-9]{40}$/.test(env.GITHUB_SHA) &&
    typeof version === 'string' && STABLE.test(version), 'Invalid repository, commit or tool version.');
  const manual = env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  if (manual) {
    requireValue(env.GITHUB_REF === BRANCH && env.EXPECTED_SHA === env.GITHUB_SHA &&
      ['true', 'false'].includes(env.DRY_RUN), 'Manual verification requires an exact Source_Code commit and an explicit mode.');
  } else {
    requireValue(env.GITHUB_EVENT_NAME === 'push' && env.GITHUB_REF === 'refs/tags/v' + version &&
      env.STABLE_TAGS === 'true' && env.NEW_TAG === 'true', 'Expected a new, enabled stable tag matching the tool version.');
  }
  const dryRun = manual && env.DRY_RUN === 'true';
  const targets = ['npm', 'ghcr'].filter(key => dryRun || env['ENABLE_' + key.toUpperCase()] === 'true');
  requireValue(dryRun || (env.ENABLE_PUBLISH === 'true' && targets.length > 0), 'Publication is disabled.');
  return { dryRun, targets };
}

export function stagedManifest(pkg) {
  requireValue(pkg?.name === NAME && pkg.private === true && STABLE.test(pkg.version) &&
    pkg.license === 'PolyForm-Noncommercial-1.0.0' &&
    pkg.repository?.url === 'https://github.com/' + REPO + '.git' &&
    pkg.publishConfig?.registry === NPM && Object.keys(pkg.publishConfig).length === 1 &&
    !pkg.scripts && !pkg.dependencies && !pkg.optionalDependencies && !pkg.devDependencies,
  'Unexpected release asset tool metadata.');
  // The tracked package is always private. Build a separate manifest from a fixed allowlist.
  return {
    name: NAME, version: pkg.version, private: false, type: 'module',
    description: pkg.description, license: pkg.license, author: pkg.author,
    repository: pkg.repository, publishConfig: { registry: NPM }, engines: { node: '>=22' },
    bin: { 'gtavmm-release-assets': 'bin/gtavmm-release-assets.mjs' },
    files: ['bin/gtavmm-release-assets.mjs', 'lib/release-assets.mjs', 'README.md', 'LICENSE'],
    _codex_signature: pkg._codex_signature,
  };
}

export function checkSource(env, refs) {
  const rows = new Map();
  for (const line of refs.trim().split('\n')) {
    const [sha, ref] = line.split('\t');
    requireValue(/^[0-9a-f]{40}$/.test(sha) && ref && !rows.has(ref), 'Unexpected remote reference.');
    rows.set(ref, sha);
  }
  requireValue(rows.get(BRANCH) === env.GITHUB_SHA, 'Source_Code has moved. Review its new commit.');
  if (env.GITHUB_EVENT_NAME === 'push') {
    const tag = env.GITHUB_REF;
    requireValue(rows.has(tag) && (rows.get(tag + '^{}') ?? rows.get(tag)) === env.GITHUB_SHA,
      'The stable tag does not identify the reviewed source.');
  }
}

export function verifyRemoteSource(env) {
  const names = env.GITHUB_EVENT_NAME === 'push' ? [BRANCH, env.GITHUB_REF, env.GITHUB_REF + '^{}'] : [BRANCH];
  const refs = execFileSync('git', ['ls-remote', '--exit-code', 'https://github.com/' + REPO + '.git', ...names],
    { encoding: 'utf8', timeout: 30_000, env: { PATH: process.env.PATH, GIT_TERMINAL_PROMPT: '0' } });
  checkSource(env, refs);
}

async function digest(file, algorithm, encoding) {
  const hash = createHash(algorithm);
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest(encoding);
}

const IMAGE_TYPES = [
  'application/vnd.oci.image.manifest.v1+json',
  'application/vnd.docker.distribution.manifest.v2+json',
];
const INDEX_TYPES = [
  'application/vnd.oci.image.index.v1+json',
  'application/vnd.docker.distribution.manifest.list.v2+json',
];
const CONFIG_TYPES = [
  'application/vnd.oci.image.config.v1+json',
  'application/vnd.docker.container.image.v1+json',
];
const LAYER_TYPE = /^application\/vnd\.(?:oci\.image\.layer\.v1\.tar(?:\+gzip|\+zstd)?|docker\.image\.rootfs\.diff\.tar(?:\.gzip)?)$/;
const BLOB = /^blobs\/sha256\/([0-9a-f]{64})$/;
const MAX_METADATA = 4 * 1024 * 1024;
const sha256 = data => 'sha256:' + createHash('sha256').update(data).digest('hex');

function validDescriptor(item) {
  return DIGEST.test(item?.digest) && Number.isSafeInteger(item.size) && item.size > 0 &&
    item.urls === undefined && item.data === undefined;
}

function validManifest(manifest) {
  return manifest?.schemaVersion === 2 && IMAGE_TYPES.includes(manifest.mediaType) &&
    !manifest.manifests && validDescriptor(manifest.config) && CONFIG_TYPES.includes(manifest.config.mediaType) &&
    Array.isArray(manifest.layers) && manifest.layers.length > 0 &&
    manifest.layers.every(layer => validDescriptor(layer) && LAYER_TYPE.test(layer.mediaType));
}

// Inspect metadata on stdout only. No archive paths are extracted to the host.
function readTar(member) {
  const args = member === undefined ? ['--list'] : ['--extract', '--to-stdout', '--no-recursion'];
  args.push('--file', 'audit.tar', '--quoting-style=escape');
  if (member !== undefined) args.push('--', member);
  return execFileSync('tar', args, { maxBuffer: MAX_METADATA, timeout: 60_000, env: { PATH: process.env.PATH } });
}

function verifySavedIndex(read, configDigest, configSize, layers) {
  let index = JSON.parse(read('index.json'));
  for (let depth = 0; depth < 3; depth++) {
    requireValue(index?.schemaVersion === 2 && Array.isArray(index.manifests) && index.manifests.length === 1,
      'Expected a single saved image descriptor.');
    const ref = index.manifests[0];
    requireValue(validDescriptor(ref) && (!ref.platform ||
      (ref.platform.os === 'linux' && ref.platform.architecture === 'amd64')), 'Unexpected saved platform.');
    const bytes = read('blobs/sha256/' + ref.digest.slice(7));
    requireValue(bytes.length === ref.size && sha256(bytes) === ref.digest, 'Saved descriptor digest mismatch.');
    index = JSON.parse(bytes);
    if (INDEX_TYPES.includes(ref.mediaType)) continue;
    requireValue(IMAGE_TYPES.includes(ref.mediaType) && validManifest(index) && index.mediaType === ref.mediaType &&
      index.config.digest === configDigest && index.config.size === configSize && index.layers.length === layers.length &&
      index.layers.every((layer, i) => layers[i] === 'blobs/sha256/' + layer.digest.slice(7)),
    'Saved image manifest does not match the selected image.');
    return;
  }
  throw new Error('Saved image has excessive index nesting.');
}

// Docker's local image ID can identify a manifest or index on a containerd-backed host.
// Use the raw saved config bytes, including their original serialization, on both hosts.
export function savedImageIdentity(version, commit, reader = readTar) {
  requireValue(STABLE.test(version) && /^[a-f0-9]{40}$/.test(commit), 'Invalid saved image context.');
  const members = reader().toString('utf8').trimEnd().split('\n');
  const files = new Set(members);
  requireValue(files.size === members.length && files.has('manifest.json') &&
    members.every(name => ['manifest.json', 'index.json', 'oci-layout', 'repositories', 'blobs/', 'blobs/sha256/'].includes(name) ||
      BLOB.test(name) || /^[a-f0-9]{64}(?:\.json|\/(?:json|VERSION|layer\.tar)?)$/.test(name)),
  'Duplicate, missing or unexpected Docker archive member.');
  const read = name => {
    requireValue(files.has(name), 'Docker archive metadata is missing.');
    const bytes = reader(name);
    requireValue(Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= MAX_METADATA, 'Invalid Docker metadata size.');
    return bytes;
  };
  const manifest = JSON.parse(read('manifest.json'));
  requireValue(Array.isArray(manifest) && manifest.length === 1, 'Expected exactly one saved image.');
  const item = manifest[0];
  const image = 'ghcr.io/' + IMAGE + ':' + version;
  requireValue(Array.isArray(item?.RepoTags) && item.RepoTags.length === 1 && item.RepoTags[0] === image &&
    Array.isArray(item.Layers) && item.Layers.length > 0 && item.Layers.every(name => files.has(name) &&
      (BLOB.test(name) || /^[a-f0-9]{64}\/layer\.tar$/.test(name))), 'Unexpected image tag or layer list.');
  const id = BLOB.exec(item.Config)?.[1] ?? /^([0-9a-f]{64})\.json$/.exec(item.Config)?.[1];
  requireValue(id && !item.Layers.includes(item.Config), 'Invalid saved config path.');
  const bytes = read(item.Config);
  const configDigest = sha256(bytes);
  requireValue(configDigest === 'sha256:' + id, 'Saved config digest mismatch.');
  const config = JSON.parse(bytes);
  const labels = config?.config?.Labels;
  requireValue(config?.os === 'linux' && config.architecture === 'amd64' &&
    labels?.['org.opencontainers.image.source'] === 'https://github.com/' + REPO &&
    labels['org.opencontainers.image.version'] === version && labels['org.opencontainers.image.revision'] === commit &&
    config.config.User === 'node' && JSON.stringify(config.config.Entrypoint) ===
      '["node","/opt/gtavmm-release-assets/bin/gtavmm-release-assets.mjs"]' &&
    config.rootfs?.type === 'layers' && Array.isArray(config.rootfs.diff_ids) &&
    config.rootfs.diff_ids.length === item.Layers.length && config.rootfs.diff_ids.every(id => DIGEST.test(id)),
  'Saved image platform, source, entry point or layers do not match.');
  if (files.has('index.json')) verifySavedIndex(read, configDigest, bytes.length, item.Layers);
  return { image, configDigest, configSize: bytes.length, layerCount: item.Layers.length };
}

function get(url, authorization, accept = 'application/json') {
  return fetch(url, {
    headers: { authorization, accept }, redirect: 'error', signal: AbortSignal.timeout(20_000),
  });
}

export async function inspectNpm(version, token, request = get) {
  const auth = 'Bearer ' + token;
  const response = await request(NPM + '/' + NAME.replaceAll('/', '%2f'), auth);
  if (response.status === 404) return null;
  requireValue(response.status === 200, 'GitHub Packages metadata is unavailable.');
  const metadata = await response.json();
  requireValue(metadata.name === NAME && metadata.versions && typeof metadata.versions === 'object' &&
    !Array.isArray(metadata.versions), 'Unexpected GitHub Packages metadata.');
  if (!Object.hasOwn(metadata.versions, version)) return null;
  const record = metadata.versions[version];
  requireValue(record?.name === NAME && record.version === version && record.dist, 'Unexpected registry version.');
  if (record.dist.integrity !== undefined) {
    requireValue(typeof record.dist.integrity === 'string' && /^sha512-[A-Za-z0-9+/]{86}==$/.test(record.dist.integrity),
      'Invalid npm SHA-512 integrity value.');
    return record.dist.integrity;
  }
  // Some registries omit SRI. Only request an authenticated archive from the same registry.
  const url = new URL(record.dist.tarball);
  requireValue(url.origin === NPM && !url.username && !url.password && url.pathname.startsWith('/download/'),
    'Unexpected package archive origin.');
  const archive = await request(url.href, auth, 'application/octet-stream');
  requireValue(archive.status === 200 && archive.body, 'Cannot verify the published package bytes.');
  const hash = createHash('sha512');
  let bytes = 0;
  for await (const chunk of archive.body) {
    bytes += chunk.length;
    requireValue(bytes <= 4 * 1024 * 1024, 'Unexpected package size.');
    hash.update(chunk);
  }
  return 'sha512-' + hash.digest('base64');
}

async function explicitGhcrAbsence(response) {
  if (response.status !== 404) return false;
  const body = await response.json();
  requireValue(Array.isArray(body?.errors) && body.errors.length > 0 &&
    body.errors.every(item => ['NAME_UNKNOWN', 'MANIFEST_UNKNOWN'].includes(item?.code)), 'Ambiguous GHCR lookup.');
  return true;
}

export async function inspectGhcr(version, token, actor, request = get) {
  requireValue(STABLE.test(version) && token && actor, 'Missing GHCR read context.');
  const auth = 'Basic ' + Buffer.from(actor + ':' + token).toString('base64');
  const grant = await request('https://ghcr.io/token?service=ghcr.io&scope=repository:' + IMAGE + ':pull', auth);
  if (await explicitGhcrAbsence(grant)) return null;
  requireValue(grant.status === 200, 'GHCR read authorization failed.');
  const { token: bearer } = await grant.json();
  requireValue(typeof bearer === 'string' && bearer.length > 0, 'GHCR did not supply a registry token.');
  const response = await request('https://ghcr.io/v2/' + IMAGE + '/manifests/' + version, 'Bearer ' + bearer,
    IMAGE_TYPES.join(', '));
  if (await explicitGhcrAbsence(response)) return null;
  requireValue(response.status === 200, 'Cannot check the GHCR tag.');
  const bytes = Buffer.from(await response.arrayBuffer());
  const manifestDigest = sha256(bytes);
  const manifest = JSON.parse(bytes.toString('utf8'));
  requireValue(bytes.length <= MAX_METADATA && response.headers.get('docker-content-digest') === manifestDigest &&
    validManifest(manifest), 'Unexpected GHCR image manifest.');
  return { manifestDigest, configDigest: manifest.config.digest,
    configSize: manifest.config.size, layerCount: manifest.layers.length };
}

export async function publishOnce({ expected, inspect, recheck, write, wait = delay }) {
  requireValue(typeof expected === 'string' && expected.length > 0, 'Missing publication identity.');
  const verifyExisting = async () => {
    const current = await inspect();
    if (current === null) return false;
    requireValue(current === expected, 'Version already exists with different content. Choose a new version.');
    return true;
  };
  if (await verifyExisting()) return 'existing version verified';
  await recheck();
  // Check again after source lookup and login. External writers still require separate access controls.
  if (await verifyExisting()) return 'existing version verified';
  await write();
  for (const ms of [0, 2000, 5000, 10000, 20000]) {
    if (ms) await wait(ms);
    const actual = await inspect();
    if (actual === null) continue;
    requireValue(actual === expected, 'Published content failed readback verification.');
    return 'published and verified';
  }
  throw new Error('Published version not visible yet. Inspect the registry before retrying.');
}

export async function publishArtifact(env) {
  const { GITHUB_TOKEN: token, GITHUB_ACTOR: actor, TARGET: target, VERSION: version } = env;
  const plan = publicationPlan(env, version);
  requireValue(!plan.dryRun && plan.targets.includes(target) && token && actor &&
    env.GITHUB_ACTIONS === 'true' && env.GITHUB_JOB === 'publish' &&
    env.GITHUB_WORKFLOW_REF === REPO + '/.github/workflows/publish-release-audit.yml@' + env.GITHUB_REF,
  'Publication requires an enabled, protected repository job.');
  const file = target === 'npm' ? 'audit.tgz' : 'audit.tar';
  const sum = await digest(file, 'sha256', 'hex');
  requireValue(sum === env.ARCHIVE_SHA256, 'Transferred archive checksum mismatch.');
  verifyRemoteSource(env);
  let expected, inspect, write, remote, authorize;
  if (target === 'npm') {
    expected = 'sha512-' + await digest(file, 'sha512', 'base64');
    inspect = () => inspectNpm(version, token);
    write = () => execFileSync('npm', ['publish', file, '--ignore-scripts', '--registry', NPM],
      { stdio: 'inherit', env: { ...process.env, NODE_AUTH_TOKEN: token } });
  } else {
    const saved = savedImageIdentity(version, env.GITHUB_SHA);
    expected = saved.configDigest;
    requireValue(expected === env.CONFIG_DIGEST, 'Transferred image configuration mismatch.');
    inspect = async () => {
      remote = await inspectGhcr(version, token, actor);
      if (!remote) return null;
      requireValue(remote.configSize === saved.configSize && remote.layerCount === saved.layerCount,
        'Registry image configuration size or layer count mismatch.');
      return remote.configDigest;
    };
    authorize = () => {
      execFileSync('docker', ['load', '--input', file], { stdio: 'inherit' });
      execFileSync('docker', ['login', 'ghcr.io', '--username', actor, '--password-stdin'], { input: token + '\n' });
    };
    write = () => execFileSync('docker', ['push', '--platform', 'linux/amd64', saved.image], { stdio: 'inherit' });
  }
  const recheck = () => {
    authorize?.();
    verifyRemoteSource(env);
  };
  const status = await publishOnce({ expected, inspect, recheck, write });
  const evidence = target === 'npm' ? 'npm SHA-512 integrity = ' + expected :
    'registry manifest digest = ' + remote.manifestDigest + ', config digest = ' + remote.configDigest;
  return target + ' ' + version + ' at ' + env.GITHUB_SHA + ' — ' + status + ' (' + evidence + ')';
}
