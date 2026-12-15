// OpenAI-Codex: Prepare and verify release assets without publishing the draft.
// OpenAI-Codex_Release & DevOps Manager
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir, appendFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PAGE_SIZE = 100;
const MAX_PAGES = 100;
const MAX_JSON_BYTES = 16 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 10 * 60 * 1000;
const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const COMMIT_PATTERN = /^[a-f0-9]{40}$/i;
const TAG_PATTERN = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function validateAssetName(name) {
  if (typeof name !== 'string' || name.length > 255 ||
      !/^[A-Za-z0-9](?:[A-Za-z0-9 ._-]*[A-Za-z0-9_-])?$/.test(name)) {
    throw new Error('Invalid or ambiguous release asset filename.');
  }
  return name;
}

function validSize(size) {
  return Number.isSafeInteger(size) && size >= 0;
}

function validId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

export function planAssetChanges(expectedAssets, actualAssets) {
  if (!Array.isArray(expectedAssets) || !Array.isArray(actualAssets)) {
    throw new Error('Asset lists must be arrays.');
  }
  const expectedByName = new Map();
  for (const asset of expectedAssets) {
    if (!asset || typeof asset !== 'object') throw new Error('Invalid expected asset.');
    const name = validateAssetName(asset.name);
    if (!validSize(asset.size) || typeof asset.sha256 !== 'string' || !SHA256_PATTERN.test(asset.sha256)) {
      throw new Error('Invalid expected asset size or digest.');
    }
    const key = name.toLowerCase();
    if (expectedByName.has(key)) throw new Error('Expected asset names are not unique.');
    expectedByName.set(key, asset);
  }

  const actualByName = new Map();
  const ids = new Set();
  for (const asset of actualAssets) {
    if (!asset || typeof asset !== 'object') throw new Error('Invalid existing asset.');
    const name = validateAssetName(asset.name);
    const key = name.toLowerCase();
    if (!validId(asset.id) || ids.has(asset.id) || actualByName.has(key) ||
        asset.state !== 'uploaded' || !validSize(asset.size)) {
      throw new Error('Existing assets have duplicate or invalid metadata.');
    }
    const expected = expectedByName.get(key);
    if (!expected || expected.name !== name || expected.size !== asset.size) {
      throw new Error('An existing asset is unexpected or has a different size or name.');
    }
    ids.add(asset.id);
    actualByName.set(key, asset);
  }

  const existing = [];
  const missing = [];
  for (const expected of expectedAssets) {
    const actual = actualByName.get(expected.name.toLowerCase());
    if (actual) existing.push({ expected, actual });
    else missing.push(expected);
  }
  return { existing, missing };
}

const REVIEW_REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
const REVIEW_OWNER = 'KingsleyHK0323';
const REVIEW_BODY = 'Acceptance review only. Do not publish this draft. All builds are unsigned. ' +
  'See CHANGELOG-COMMITS.md and SHA256SUMS-review.txt for the reviewed source and asset digests.';

function validDraftTag(tag, reviewCommit) {
  if (typeof tag !== 'string') return false;
  if (reviewCommit === undefined) return TAG_PATTERN.test(tag);
  return typeof reviewCommit === 'string' && /^[a-f0-9]{40}$/.test(reviewCommit) && tag === 'review-' + reviewCommit;
}

export function validateRelease(release, expectedId, tag, reviewCommit) {
  if (!validId(expectedId) || !validDraftTag(tag, reviewCommit) ||
      !release || release.id !== expectedId || release.tag_name !== tag ||
      release.draft !== true || release.prerelease === true) {
    throw new Error('Release identity, tag or draft state does not match.');
  }
  if (reviewCommit !== undefined && (release.target_commitish !== reviewCommit || release.prerelease !== false ||
      release.name !== 'GTAV Mods Manager ' + tag || release.body !== REVIEW_BODY ||
      release.published_at !== null || release.author?.login !== 'github-actions[bot]')) {
    throw new Error('Review draft owner, target, body or publication state does not match.');
  }
}

export async function collectPages(fetchPage) {
  if (typeof fetchPage !== 'function') throw new Error('A page reader is required.');
  const results = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const items = await fetchPage(page);
    if (!Array.isArray(items) || items.length > PAGE_SIZE) throw new Error('Invalid paginated API response.');
    results.push(...items);
    if (items.length < PAGE_SIZE) return results;
  }
  throw new Error('The paginated API response exceeded the safety limit.');
}

export function selectDraftRelease(releases, tag, reviewCommit) {
  if (!Array.isArray(releases) || !validDraftTag(tag, reviewCommit)) {
    throw new Error('Invalid release list or tag.');
  }
  const ids = new Set();
  let selected = null;
  for (const release of releases) {
    if (!release || !validId(release.id) || typeof release.tag_name !== 'string' ||
        typeof release.draft !== 'boolean' || ids.has(release.id)) {
      throw new Error('Release listing contains invalid or duplicate records.');
    }
    ids.add(release.id);
    if (reviewCommit !== undefined && release.tag_name !== tag &&
        (release.name === 'GTAV Mods Manager ' + tag || (release.target_commitish === reviewCommit && release.body === REVIEW_BODY))) {
      throw new Error('Another review draft already targets this source commit.');
    }
    if (release.tag_name === tag) {
      if (selected) throw new Error('More than one release uses the requested tag.');
      validateRelease(release, release.id, tag, reviewCommit);
      selected = release;
    }
  }
  return selected;
}

export async function verifyAssetContent(expected, actual, readDigest) {
  const plan = planAssetChanges([expected], [actual]);
  if (plan.existing.length !== 1 || typeof readDigest !== 'function') {
    throw new Error('An existing asset and digest reader are required.');
  }
  const digest = await readDigest(actual.id, expected.size);
  if (!digest || digest.size !== expected.size || digest.sha256 !== expected.sha256) {
    throw new Error('Release asset contents do not match the expected bytes.');
  }
}

export async function reconcileDraftAssets({ releaseId, tag, expectedAssets, api, reviewCommit, allowUpload = true }) {
  if (!api || typeof api.getRelease !== 'function' || typeof api.listAssets !== 'function' ||
      typeof api.getAssetDigest !== 'function' || typeof api.uploadAsset !== 'function' ||
      typeof api.verifyTag !== 'function') {
    throw new Error('The release API is incomplete.');
  }
  validateRelease(await api.getRelease(releaseId), releaseId, tag, reviewCommit);
  await api.verifyTag();
  const current = await collectPages((page) => api.listAssets(releaseId, page));
  const plan = planAssetChanges(expectedAssets, current);
  if (!allowUpload && plan.missing.length) {
    throw new Error('An existing draft is incomplete. It was left untouched for manual review.');
  }
  for (const pair of plan.existing) {
    await verifyAssetContent(pair.expected, pair.actual, api.getAssetDigest);
  }
  for (const asset of plan.missing) {
    validateRelease(await api.getRelease(releaseId), releaseId, tag, reviewCommit);
    await api.verifyTag();
    await api.uploadAsset(releaseId, asset);
  }

  validateRelease(await api.getRelease(releaseId), releaseId, tag, reviewCommit);
  await api.verifyTag();
  const finalAssets = await collectPages((page) => api.listAssets(releaseId, page));
  const finalPlan = planAssetChanges(expectedAssets, finalAssets);
  if (finalPlan.missing.length !== 0) throw new Error('A required release asset is missing.');
  for (const pair of finalPlan.existing) {
    await verifyAssetContent(pair.expected, pair.actual, api.getAssetDigest);
  }
  validateRelease(await api.getRelease(releaseId), releaseId, tag, reviewCommit);
  await api.verifyTag();
  return { releaseId, assets: expectedAssets };
}

async function digestStream(stream, maxSize = Number.MAX_SAFE_INTEGER) {
  if (!stream) throw new Error('Asset data is unavailable.');
  const hash = createHash('sha256');
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (!Number.isSafeInteger(size) || size > maxSize) throw new Error('Asset exceeds its expected size.');
    hash.update(chunk);
  }
  return { size, sha256: hash.digest('hex') };
}

async function collectInstallerFiles(directory, extensions, strict = false) {
  const root = await lstat(directory);
  if (!root.isDirectory() || root.isSymbolicLink()) throw new Error('Installer directory is invalid.');
  const files = [];
  async function visit(current) {
    const entries = await readdir(current, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name, 'en'));
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Installer artifacts contain a symbolic link.');
      if (strict && (!entry.isFile() || !extensions.includes(path.extname(entry.name).toLowerCase()))) {
        throw new Error('Unexpected file or directory in draft artifact.');
      }
      if (entry.isDirectory()) await visit(fullPath);
      else if (entry.isFile() && extensions.includes(path.extname(entry.name).toLowerCase())) {
        const name = validateAssetName(entry.name);
        const stat = await lstat(fullPath);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size <= 0) {
          throw new Error('Installer artifact is invalid or empty.');
        }
        const digest = await digestStream(createReadStream(fullPath), stat.size);
        if (digest.size !== stat.size) throw new Error('Installer size changed during hashing.');
        files.push({ name, path: fullPath, ...digest });
      }
    }
  }
  await visit(directory);
  if (files.length === 0) throw new Error('A platform installer artifact is missing.');
  return files;
}

function checksumAsset(name, installers) {
  const data = Buffer.from(installers.map((asset) => asset.sha256 + '  ' + asset.name + '\n').join(''), 'utf8');
  return { name, size: data.length, sha256: createHash('sha256').update(data).digest('hex'), data };
}

// OpenAI-Codex_release_impl: Collect and verify Windows-only release assets.
export async function collectExpectedAssets(root, collect = collectInstallerFiles) {
  const windows = await collect(path.join(root, 'installers-windows'), ['.msi', '.exe']);
  if (!Array.isArray(windows) || windows.length === 0) throw new Error('A Windows installer artifact is missing.');
  // OpenAI-Codex_release_work: Use stable public names for GitHub uploads and checksums.
  const publicWindows = windows.map((asset) => ({ ...asset, name: validateAssetName(asset.name).replaceAll(' ', '.') }));
  const assets = [...publicWindows, checksumAsset('SHA256SUMS-windows.txt', publicWindows)];
  planAssetChanges(assets, []);
  return assets;
}

export async function collectDraftAssets(root, notesDigest, review, collect = collectInstallerFiles) {
  const notes = await collect(path.join(root, 'titles'), ['.md'], true);
  if (!SHA256_PATTERN.test(notesDigest || '') || notes.length !== 1 || notes[0].name !== 'CHANGELOG-COMMITS.md' ||
      !notes[0].size || notes[0].size > 2 * 1024 * 1024 || notes[0].sha256 !== notesDigest) {
    throw new Error('The commit-title attachment does not match the verified notes job.');
  }
  if (!review) {
    const assets = [...await collectExpectedAssets(root, collect), ...notes];
    planAssetChanges(assets, []);
    return assets;
  }
  const assets = [];
  for (const [folder, suffix] of [['nsis', '.exe'], ['deb', '.deb'], ['dmg', '.dmg'], ['linux', '.tar.gz']]) {
    const files = await collect(path.join(root, folder), [path.extname('file' + suffix)], true);
    if (files.length !== 1 || !files[0].size || !files[0].name.toLowerCase().endsWith(suffix) ||
        (folder === 'linux' && files[0].name !== 'gtavmm-app-linux.tar.gz')) {
      throw new Error('The ' + folder + ' review artifact is missing, unexpected or ambiguous.');
    }
    assets.push({ ...files[0], name: validateAssetName(files[0].name).replaceAll(' ', '.') });
  }
  assets.push(...notes);
  planAssetChanges(assets, []);
  assets.push(checksumAsset('SHA256SUMS-review.txt', assets));
  return assets;
}

export function reviewSource(env) {
  const commit = env.GITHUB_SHA;
  if (env.GITHUB_REPOSITORY !== REVIEW_REPOSITORY || env.GH_REPOSITORY !== REVIEW_REPOSITORY ||
      env.GITHUB_EVENT_NAME !== 'workflow_dispatch' || env.GITHUB_REF !== 'refs/heads/Source_Code' ||
      env.GITHUB_REF_PROTECTED !== 'true' || env.GITHUB_ACTOR !== REVIEW_OWNER ||
      env.GITHUB_TRIGGERING_ACTOR !== REVIEW_OWNER || env.ENABLE_REVIEW_DRAFT !== 'true' ||
      !/^[0-9a-f]{40}$/.test(commit || '') || env.EXPECTED_SHA !== commit) {
    throw new Error('Review requires explicit owner approval of the protected Source_Code head.');
  }
  return commit;
}

function createGithubApi({ repository, token, tag, commit, reviewCommit }) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository) || !token ||
      !validDraftTag(tag, reviewCommit) || !COMMIT_PATTERN.test(commit) ||
      (reviewCommit !== undefined && (commit !== reviewCommit || repository !== REVIEW_REPOSITORY))) {
    throw new Error('Required GitHub release context is invalid.');
  }
  const repoPath = '/repos/' + repository;
  const apiBase = 'https://api.github.com';
  const auth = { Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' };

  async function request(url, options = {}) {
    try {
      return await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch {
      throw new Error('GitHub request failed or timed out.');
    }
  }

  async function json(endpoint, options = {}) {
    const response = await request(apiBase + endpoint, {
      method: options.method || 'GET',
      headers: { ...auth, Accept: 'application/vnd.github+json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    });
    if (!response.ok) throw new Error('GitHub API returned HTTP ' + response.status + '.');
    const parts = [];
    let size = 0;
    if (!response.body) throw new Error('GitHub API returned an empty response.');
    for await (const part of response.body) {
      size += part.length;
      if (size > MAX_JSON_BYTES) throw new Error('GitHub API response exceeded the safety limit.');
      parts.push(Buffer.from(part));
    }
    try { return JSON.parse(Buffer.concat(parts).toString('utf8')); }
    catch { throw new Error('GitHub API returned invalid JSON.'); }
  }

  async function verifyTag() {
    if (reviewCommit !== undefined) {
      const refs = await json(repoPath + '/git/matching-refs/tags/' + tag);
      if (!Array.isArray(refs) || refs.length !== 0) throw new Error('The review tag namespace is already occupied.');
      const branch = await json(repoPath + '/branches/Source_Code');
      if (branch?.name !== 'Source_Code' || branch.protected !== true || branch.commit?.sha !== reviewCommit) {
        throw new Error('Protected Source_Code has moved or is no longer protected.');
      }
      return true;
    }
    let object = (await json(repoPath + '/git/ref/tags/' + encodeURIComponent(tag))).object;
    const seen = new Set();
    for (let depth = 0; depth < 8; depth += 1) {
      if (!object || !COMMIT_PATTERN.test(object.sha) || seen.has(object.sha)) {
        throw new Error('Release tag points to an invalid Git object.');
      }
      if (object.type === 'commit') {
        if (object.sha.toLowerCase() !== commit.toLowerCase()) throw new Error('Release tag no longer points to the build commit.');
        return true;
      }
      if (object.type !== 'tag') throw new Error('Release tag does not point to a commit.');
      seen.add(object.sha);
      object = (await json(repoPath + '/git/tags/' + object.sha)).object;
    }
    throw new Error('Release tag contains too many nested annotated tags.');
  }

  async function getRelease(id) { return json(repoPath + '/releases/' + id); }
  async function listReleases(page) { return json(repoPath + '/releases?per_page=100&page=' + page); }
  async function listAssets(id, page) { return json(repoPath + '/releases/' + id + '/assets?per_page=100&page=' + page); }

  async function getAssetDigest(id, expectedSize) {
    if (!validId(id) || !validSize(expectedSize)) throw new Error('Invalid asset lookup.');
    let response;
    try {
      response = await fetch(apiBase + repoPath + '/releases/assets/' + id, {
        headers: { ...auth, Accept: 'application/octet-stream' }, redirect: 'manual',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch { throw new Error('GitHub asset download failed.'); }
    if (response.status === 302) {
      let destination;
      try { destination = new URL(response.headers.get('location')); }
      catch { throw new Error('GitHub asset redirect is invalid.'); }
      if (destination.protocol !== 'https:' || destination.username || destination.password || destination.hash) {
        throw new Error('GitHub asset redirect is unsafe.');
      }
      response = await request(destination, { headers: { Accept: 'application/octet-stream' } });
    }
    if (response.status !== 200) throw new Error('GitHub asset download returned HTTP ' + response.status + '.');
    return digestStream(response.body, expectedSize);
  }

  async function uploadAsset(id, asset) {
    const release = await getRelease(id);
    validateRelease(release, id, tag, reviewCommit);
    if (typeof release.upload_url !== 'string' || !release.upload_url.endsWith('{?name,label}')) {
      throw new Error('Release upload URL is invalid.');
    }
    let target;
    try { target = new URL(release.upload_url.slice(0, -'{?name,label}'.length)); }
    catch { throw new Error('Release upload URL is invalid.'); }
    const expectedPath = repoPath + '/releases/' + id + '/assets';
    if (target.protocol !== 'https:' || target.hostname !== 'uploads.github.com' ||
        target.port || target.username || target.password || target.pathname.toLowerCase() !== expectedPath.toLowerCase() ||
        target.search || target.hash) throw new Error('Release upload URL is unsafe.');
    target.searchParams.set('name', validateAssetName(asset.name));
    if (reviewCommit !== undefined) await verifyTag();
    const body = asset.data ?? createReadStream(asset.path);
    const response = await request(target, {
      method: 'POST', headers: { ...auth, Accept: 'application/vnd.github+json',
        'Content-Type': 'application/octet-stream', 'Content-Length': String(asset.size) },
      body, ...(asset.data ? {} : { duplex: 'half' }),
    });
    if (response.status !== 201) throw new Error('GitHub asset upload returned HTTP ' + response.status + '.');
    const result = await response.json();
    planAssetChanges([asset], [result]);
  }

  async function createDraft() {
    await verifyTag();
    const release = await json(repoPath + '/releases', { method: 'POST', body: {
      tag_name: tag, name: 'GTAV Mods Manager ' + tag, draft: true, prerelease: false,
      ...(reviewCommit === undefined ? {
        generate_release_notes: true,
        body: 'Windows installers are unsigned and may show a SmartScreen warning on first run. ' +
          'CHANGELOG-COMMITS.md contains the complete commit and merged pull-request titles.',
      } : { target_commitish: reviewCommit, generate_release_notes: false, body: REVIEW_BODY }),
    } });
    validateRelease(release, release.id, tag, reviewCommit);
    return release;
  }

  return { json, verifyTag, getRelease, listReleases, listAssets, getAssetDigest, uploadAsset, createDraft };
}

// OpenAI-Codex_release_work: Verify the created draft by ID, without assuming list visibility or repository permissions metadata.
export async function prepareDraftRelease({ tag, expectedAssets, api, reviewCommit }) {
  planAssetChanges(expectedAssets, []);
  await api.verifyTag();
  const releases = await collectPages(api.listReleases);
  const existing = selectDraftRelease(releases, tag, reviewCommit);
  const release = existing ?? await api.createDraft();
  validateRelease(release, release.id, tag, reviewCommit);
  validateRelease(await api.getRelease(release.id), release.id, tag, reviewCommit);
  const result = await reconcileDraftAssets({
    releaseId: release.id, tag, expectedAssets, api, reviewCommit, allowUpload: !existing,
  });
  validateRelease(await api.getRelease(result.releaseId), result.releaseId, tag, reviewCommit);
  await api.verifyTag();
  return result;
}

async function main() {
  const repository = process.env.GH_REPOSITORY || '';
  const token = process.env.GH_TOKEN || '';
  const reviewCommit = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' ? reviewSource(process.env) : undefined;
  const tag = reviewCommit ? 'review-' + reviewCommit : process.env.RELEASE_TAG || '';
  const commit = process.env.GITHUB_SHA || '';
  const runnerTemp = process.env.RUNNER_TEMP || '';
  if (!path.isAbsolute(runnerTemp)) throw new Error('Runner temporary directory is unavailable.');
  const expectedAssets = await collectDraftAssets(path.join(runnerTemp, 'release-assets'), process.env.NOTES_SHA256, Boolean(reviewCommit));
  const api = createGithubApi({ repository, token, tag, commit, reviewCommit });
  const result = await prepareDraftRelease({ tag, expectedAssets, api, reviewCommit });
  const lines = [
    '## Verified release draft', '',
    (reviewCommit ? 'Draft identifier (no Git tag): ' : 'Tag: ') + tag, 'Commit: ' + commit, 'Release ID: ' + result.releaseId,
    'Run: ' + (process.env.GITHUB_RUN_ID || 'unknown') + ', attempt: ' + (process.env.GITHUB_RUN_ATTEMPT || 'unknown'), '',
    '| Asset | Bytes | SHA-256 |', '| --- | ---: | --- |',
    ...result.assets.map((asset) => '| ' + asset.name + ' | ' + asset.size + ' | ' + asset.sha256 + ' |'),
    '', reviewCommit ? REVIEW_BODY : 'The draft remains unpublished. Recheck its assets before manual publication.', '',
  ];
  const summary = lines.join('\n');
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary, 'utf8');
  console.log(summary);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => { console.error('Release draft preparation failed:', error.message); process.exitCode = 1; });
}

export { createGithubApi };
