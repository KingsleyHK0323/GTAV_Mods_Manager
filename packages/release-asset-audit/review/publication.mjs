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

function get(url, authorization, accept = 'application/json') {
  return fetch(url, {
    headers: { authorization, accept }, redirect: 'error', signal: AbortSignal.timeout(20_000),
  });
}

export async function inspectNpm(version, token, request = get) {
  const auth = 'Bearer ' + token;
  const response = await request(NPM + '/' + NAME.replace('/', '%2f'), auth);
  if (response.status === 404) return null;
  requireValue(response.status === 200, 'GitHub Packages metadata is unavailable.');
  const metadata = await response.json();
  requireValue(metadata.name === NAME && metadata.versions && typeof metadata.versions === 'object' &&
    !Array.isArray(metadata.versions), 'Unexpected GitHub Packages metadata.');
  if (!Object.hasOwn(metadata.versions, version)) return null;
  const record = metadata.versions[version];
  requireValue(record?.name === NAME && record.version === version && record.dist, 'Unexpected registry version.');
  if (/^sha512-[A-Za-z0-9+/]{86}==$/.test(record.dist.integrity)) return record.dist.integrity;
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

export async function inspectGhcr(version, token, actor, request = get) {
  const auth = 'Basic ' + Buffer.from(actor + ':' + token).toString('base64');
  const grant = await request('https://ghcr.io/token?service=ghcr.io&scope=repository:' + IMAGE + ':pull', auth);
  requireValue(grant.status === 200, 'GHCR read authorization failed.');
  const { token: bearer } = await grant.json();
  requireValue(typeof bearer === 'string' && bearer.length > 0, 'GHCR did not supply a registry token.');
  const response = await request('https://ghcr.io/v2/' + IMAGE + '/manifests/' + version, 'Bearer ' + bearer,
    'application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json');
  if (response.status === 404) {
    const { errors } = await response.json();
    requireValue(Array.isArray(errors) && errors.length > 0 &&
      errors.every(item => ['NAME_UNKNOWN', 'MANIFEST_UNKNOWN'].includes(item.code)), 'Ambiguous GHCR lookup.');
    return null;
  }
  requireValue(response.status === 200, 'Cannot check the GHCR tag.');
  const bytes = Buffer.from(await response.arrayBuffer());
  const sum = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
  const manifest = JSON.parse(bytes.toString('utf8'));
  requireValue(response.headers.get('docker-content-digest') === sum && manifest.schemaVersion === 2 &&
    DIGEST.test(manifest.config?.digest) && Array.isArray(manifest.layers), 'Unexpected GHCR image manifest.');
  return manifest.config.digest;
}

export async function publishOnce({ expected, inspect, recheck, write, wait = delay }) {
  requireValue(typeof expected === 'string' && expected.length > 0, 'Missing publication identity.');
  const current = await inspect();
  if (current !== null) {
    requireValue(current === expected, 'Version already exists with different content. Choose a new version.');
    return 'existing version verified';
  }
  await recheck();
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
  const recheck = () => verifyRemoteSource(env);
  recheck();
  let expected, inspect, write;
  if (target === 'npm') {
    expected = 'sha512-' + await digest(file, 'sha512', 'base64');
    inspect = () => inspectNpm(version, token);
    write = () => execFileSync('npm', ['publish', file, '--ignore-scripts', '--registry', NPM],
      { stdio: 'inherit', env: { ...process.env, NODE_AUTH_TOKEN: token } });
  } else {
    const image = 'ghcr.io/' + IMAGE + ':' + version;
    execFileSync('docker', ['load', '--input', file], { stdio: 'inherit' });
    expected = execFileSync('docker', ['image', 'inspect', '--format', '{{.Id}}', image], { encoding: 'utf8' }).trim();
    requireValue(DIGEST.test(expected) && expected === env.IMAGE_ID, 'Container ID mismatch.');
    inspect = () => inspectGhcr(version, token, actor);
    write = () => {
      execFileSync('docker', ['login', 'ghcr.io', '--username', actor, '--password-stdin'], { input: token + '\n' });
      execFileSync('docker', ['push', image], { stdio: 'inherit' });
    };
  }
  const status = await publishOnce({ expected, inspect, recheck, write });
  return target + ' ' + version + ' at ' + env.GITHUB_SHA + ' — ' + status + ' (' + expected + ')';
}
