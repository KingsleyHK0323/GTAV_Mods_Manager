// OpenAI-Codex: Read published release metadata for an unprivileged maintenance preview.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
const REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
const PAGE_SIZE = 100;

export function selectLatestPublishedReleaseForRead(releases) {
  if (!Array.isArray(releases)) throw new Error('GitHub release list is invalid.');
  const seen = new Set();
  const published = [];
  for (const release of releases) {
    if (!release || !Number.isSafeInteger(release.id) || release.id < 1 ||
        typeof release.draft !== 'boolean' || seen.has(release.id)) {
      throw new Error('GitHub release metadata is invalid or duplicated.');
    }
    seen.add(release.id);
    if (release.draft) continue;
    if (typeof release.tag_name !== 'string' || !RELEASE_TAG.test(release.tag_name)) {
      throw new Error('Published release tag is invalid.');
    }
    if (typeof release.published_at !== 'string' || !Number.isFinite(Date.parse(release.published_at))) {
      throw new Error('Published release date is invalid.');
    }
    const selected = { id: release.id, tag_name: release.tag_name, draft: false, published_at: release.published_at };
    if (release.assets !== undefined) {
      if (!Array.isArray(release.assets) || release.assets.some(asset =>
        !Number.isSafeInteger(asset?.id) || asset.id <= 0 || asset.state !== 'uploaded') ||
        new Set(release.assets.map(asset => asset.id)).size !== release.assets.length) {
        throw new Error('Published release asset metadata is incomplete or duplicated.');
      }
      selected.asset_count = release.assets.length;
    }
    published.push(selected);
  }
  published.sort((left, right) => Date.parse(right.published_at) - Date.parse(left.published_at));
  if (published.length > 1 && Date.parse(published[0].published_at) === Date.parse(published[1].published_at)) {
    throw new Error('Latest published release is ambiguous.');
  }
  if (!published.length) throw new Error('No published release is available.');
  return published[0];
}

export async function readLatestPublishedRelease({
  repository,
  token,
  apiUrl = 'https://api.github.com',
  fetchImpl = globalThis.fetch,
}) {
  if (repository !== REPOSITORY || typeof token !== 'string' || !token || typeof fetchImpl !== 'function') {
    throw new Error('Release metadata read context is invalid.');
  }
  const root = new URL(apiUrl);
  if (root.href !== 'https://api.github.com/') throw new Error('Unexpected GitHub API origin.');
  const releases = [];
  for (let page = 1; page <= 100; page += 1) {
    const url = new URL('/repos/' + repository + '/releases', root);
    url.searchParams.set('per_page', String(PAGE_SIZE));
    url.searchParams.set('page', String(page));
    let response;
    try {
      response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error('GitHub release metadata request failed.');
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error('GitHub release metadata request returned HTTP ' + response.status + '.');
    }
    let body;
    try { body = await response.json(); } catch { throw new Error('GitHub release metadata response is invalid.'); }
    if (!Array.isArray(body) || body.length > PAGE_SIZE) throw new Error('GitHub release page is invalid.');
    releases.push(...body);
    if (body.length < PAGE_SIZE) return selectLatestPublishedReleaseForRead(releases);
  }
  throw new Error('GitHub release pagination exceeded its limit.');
}

export async function writeReleaseInput(pathname, release) {
  if (typeof pathname !== 'string' || !path.isAbsolute(pathname)) throw new Error('Release input path must be absolute.');
  await writeFile(pathname, JSON.stringify(release) + '\n', { encoding: 'utf8', flag: 'wx' });
  return pathname;
}

async function main(env = process.env) {
  const temp = env.RUNNER_TEMP || '';
  if (!path.isAbsolute(temp)) throw new Error('Runner temporary directory is unavailable.');
  const release = await readLatestPublishedRelease({
    repository: env.GITHUB_REPOSITORY,
    token: env.GITHUB_TOKEN,
    apiUrl: env.GITHUB_API_URL || 'https://api.github.com',
  });
  await writeReleaseInput(path.join(temp, 'latest-release.json'), release);
  console.log('Read the latest published release metadata.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error('Release metadata read stopped safely: ' + error.message);
    process.exitCode = 1;
  });
}
