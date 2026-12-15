// OpenAI-Codex: Build a read-only, verifiable release-title attachment.
// OpenAI-Codex_Release & DevOps Manager
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createCommitNotesMarkdown } from './release-notes.mjs';

const REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
const FULL_SHA = /^[a-f0-9]{40}$/i;
const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
const MAX_RESPONSE_BYTES = 8 * 1024 * 1024;

function validateRepository(repository) {
  if (repository !== REPOSITORY) throw new Error('Release preview repository is not trusted.');
}

export async function buildReleaseNotesPreview({ api, repository, targetTag, headSha, publishedReleases }) {
  validateRepository(repository);
  if ((!RELEASE_TAG.test(targetTag || '') && targetTag !== 'review-' + headSha) || !FULL_SHA.test(headSha || '')) {
    throw new Error('Release preview tag or commit is invalid.');
  }
  return createCommitNotesMarkdown({ api, repository, targetTag, headSha, publishedReleases });
}

export class ReadOnlyReleaseApi {
  constructor({ repository, token, apiUrl = 'https://api.github.com', fetchImpl = globalThis.fetch }) {
    validateRepository(repository);
    if (typeof token !== 'string' || !token || typeof fetchImpl !== 'function') {
      throw new Error('Release preview read context is invalid.');
    }
    const root = new URL(apiUrl);
    if (root.href !== 'https://api.github.com/') throw new Error('GitHub API URL is not trusted.');
    this.repository = repository;
    this.token = token;
    this.fetchImpl = fetchImpl;
    this.apiRoot = root.href.endsWith('/') ? root : new URL(root.href + '/');
  }

  async request(route) {
    const url = new URL(route, this.apiRoot);
    if (url.origin !== this.apiRoot.origin || !url.pathname.startsWith('/repos/' + this.repository + '/')) {
      throw new Error('GitHub API route is not trusted.');
    }
    let response;
    try {
      response = await this.fetchImpl(url, {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + this.token,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new Error('GitHub release preview request failed.');
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error('GitHub release preview request returned HTTP ' + response.status + '.');
    }
    let text;
    try { text = await response.text(); } catch { throw new Error('GitHub release preview response is invalid.'); }
    if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) throw new Error('GitHub release preview response exceeded its limit.');
    try { return JSON.parse(text); } catch { throw new Error('GitHub release preview response is not JSON.'); }
  }

  async listPages(route, label) {
    const collected = [];
    for (let page = 1; page <= 100; page += 1) {
      const separator = route.includes('?') ? '&' : '?';
      const response = await this.request(route + separator + 'per_page=100&page=' + page);
      if (!Array.isArray(response) || response.length > 100) throw new Error(label + ' API page is invalid.');
      collected.push(...response);
      if (response.length < 100) return collected;
    }
    throw new Error(label + ' API pagination exceeded its limit.');
  }

  async listPublishedReleases() {
    return this.listPages('/repos/' + this.repository + '/releases', 'Release');
  }

  async resolveTagCommit(tag) {
    if (!RELEASE_TAG.test(tag || '')) throw new Error('Release tag is invalid.');
    let route = '/repos/' + this.repository + '/git/ref/tags/' + encodeURIComponent(tag);
    for (let depth = 0; depth < 4; depth += 1) {
      const ref = await this.request(route);
      if (!ref || typeof ref.object?.sha !== 'string' || !FULL_SHA.test(ref.object.sha)) {
        throw new Error('GitHub tag reference is invalid.');
      }
      if (ref.object.type === 'commit') return ref.object.sha.toLowerCase();
      if (ref.object.type !== 'tag') throw new Error('GitHub tag object type is unsupported.');
      route = '/repos/' + this.repository + '/git/tags/' + encodeURIComponent(ref.object.sha);
    }
    throw new Error('GitHub annotated tag chain exceeded its limit.');
  }

  async compareCommits(baseSha, headSha, page) {
    if (!FULL_SHA.test(baseSha || '') || !FULL_SHA.test(headSha || '') || !Number.isSafeInteger(page) || page < 1) {
      throw new Error('Commit comparison request is invalid.');
    }
    const range = encodeURIComponent(baseSha) + '...' + encodeURIComponent(headSha);
    return this.request('/repos/' + this.repository + '/compare/' + range + '?per_page=100&page=' + page);
  }

  async resolveProtectedSource() {
    const branch = await this.request('/repos/' + this.repository + '/branches/Source_Code');
    if (branch?.name !== 'Source_Code' || branch.protected !== true || !FULL_SHA.test(branch.commit?.sha || '')) {
      throw new Error('Protected Source_Code is unavailable.');
    }
    return branch.commit.sha;
  }

  async listCommits(sha, page) {
    if (!FULL_SHA.test(sha || '') || !Number.isSafeInteger(page) || page < 1 || page > 100) {
      throw new Error('Initial commit history request is invalid.');
    }
    return this.request('/repos/' + this.repository + '/commits?sha=' + sha + '&per_page=100&page=' + page);
  }

  async listClosedPullRequests(page) {
    if (!Number.isSafeInteger(page) || page < 1 || page > 100) throw new Error('Pull request page is invalid.');
    return this.request('/repos/' + this.repository +
      '/pulls?state=closed&base=Source_Code&sort=created&direction=asc&per_page=100&page=' + page);
  }
}

export async function writeReleaseNotesArtifact(pathname, artifact) {
  if (typeof pathname !== 'string' || !path.isAbsolute(pathname) || artifact?.name !== 'CHANGELOG-COMMITS.md' ||
      !Buffer.isBuffer(artifact.data) || artifact.data.length !== artifact.size) {
    throw new Error('Release notes artifact input is invalid.');
  }
  await writeFile(pathname, artifact.data, { flag: 'wx' });
  return pathname;
}

async function main(env = process.env) {
  const review = env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.GITHUB_REF === 'refs/heads/Source_Code' &&
    env.GITHUB_REF_PROTECTED === 'true' && env.GITHUB_ACTOR === 'KingsleyHK0323' &&
    env.GITHUB_TRIGGERING_ACTOR === 'KingsleyHK0323';
  const version = env.GITHUB_REF_TYPE === 'tag' && RELEASE_TAG.test(env.GITHUB_REF_NAME || '');
  if (env.GITHUB_REPOSITORY !== REPOSITORY || (!version && !review) || !FULL_SHA.test(env.GITHUB_SHA || '')) {
    throw new Error('Release preview requires a version tag or protected owner review.');
  }
  const temp = env.RUNNER_TEMP || '';
  if (!path.isAbsolute(temp)) throw new Error('Runner temporary directory is unavailable.');
  const api = new ReadOnlyReleaseApi({
    repository: env.GITHUB_REPOSITORY,
    token: env.GITHUB_TOKEN,
    apiUrl: env.GITHUB_API_URL || 'https://api.github.com',
  });
  const releases = await api.listPublishedReleases();
  const artifact = await buildReleaseNotesPreview({
    api,
    repository: env.GITHUB_REPOSITORY,
    targetTag: review ? 'review-' + env.GITHUB_SHA : env.GITHUB_REF_NAME,
    headSha: env.GITHUB_SHA,
    publishedReleases: releases,
  });
  await writeReleaseNotesArtifact(path.join(temp, artifact.name), artifact);
  console.log('Generated a complete attachment for ' + artifact.commitCount + ' commits and ' +
    artifact.pullRequestCount + ' merged pull requests.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error('Release notes preview stopped safely: ' + error.message);
    process.exitCode = 1;
  });
}
