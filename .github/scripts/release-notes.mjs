// OpenAI-Codex: Build a bounded release-period title attachment from explicit GitHub API pages.
import { createHash } from 'node:crypto';

const FULL_SHA = /^[a-f0-9]{40}$/i;
const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
const MAX_COMPARE_COMMITS = 250;
const PAGE_SIZE = 100;
const MAX_TITLE_CODEPOINTS = 500;
const MAX_MARKDOWN_BYTES = 2 * 1024 * 1024;

function validRepository(repository) {
  return typeof repository === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository);
}

function validReleaseRecord(release) {
  return Boolean(release && Number.isSafeInteger(release.id) && release.id > 0 &&
    typeof release.tag_name === 'string' && RELEASE_TAG.test(release.tag_name) &&
    typeof release.draft === 'boolean');
}

export function selectLatestPublishedRelease(releases, targetTag) {
  if (!Array.isArray(releases) || typeof targetTag !== 'string' || !RELEASE_TAG.test(targetTag)) {
    throw new Error('Release baseline input is invalid.');
  }
  const ids = new Set();
  const published = [];
  for (const release of releases) {
    if (!validReleaseRecord(release) || ids.has(release.id)) {
      throw new Error('Release list contains invalid or duplicate records.');
    }
    ids.add(release.id);
    if (release.draft) continue;
    if (typeof release.published_at !== 'string' || !Number.isFinite(Date.parse(release.published_at))) {
      throw new Error('A published release is missing a valid publication date.');
    }
    if (release.tag_name !== targetTag) published.push(release);
  }
  published.sort((left, right) => Date.parse(right.published_at) - Date.parse(left.published_at));
  if (published.length > 1 && Date.parse(published[0].published_at) === Date.parse(published[1].published_at)) {
    throw new Error('Latest published release baseline is ambiguous.');
  }
  return published[0] ?? null;
}

function safeTitle(value, label) {
  if (typeof value !== 'string') throw new Error(label + ' title is missing.');
  const firstLine = value.normalize('NFC').split(/\r\n|\r|\n/, 1)[0]
    .replace(/[\p{C}\u2028\u2029]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  const codepoints = Array.from(firstLine);
  if (codepoints.length === 0 || codepoints.length > MAX_TITLE_CODEPOINTS) {
    throw new Error(label + ' title is empty or exceeds the safety limit.');
  }
  return codepoints.map(character => /^[A-Za-z0-9 ]$/.test(character)
    ? character
    : '&#' + character.codePointAt(0) + ';').join('');
}

async function collectPages(fetchPage, label) {
  if (typeof fetchPage !== 'function') throw new Error(label + ' page reader is unavailable.');
  const values = [];
  for (let page = 1; page <= 100; page += 1) {
    const response = await fetchPage(page);
    if (!Array.isArray(response) || response.length > PAGE_SIZE) {
      throw new Error(label + ' page response is invalid.');
    }
    values.push(...response);
    if (response.length < PAGE_SIZE) return values;
  }
  throw new Error(label + ' page limit was reached.');
}

function validateComparisonPage(page, baseSha, headSha, expectedTotal) {
  if (!page || !page.base_commit || !page.head_commit ||
      page.base_commit.sha?.toLowerCase() !== baseSha.toLowerCase() ||
      page.head_commit.sha?.toLowerCase() !== headSha.toLowerCase() ||
      page.total_commits !== expectedTotal || !Array.isArray(page.commits) ||
      page.commits.length > PAGE_SIZE || !['ahead', 'identical'].includes(page.status) ||
      !Number.isSafeInteger(page.ahead_by) || page.ahead_by !== expectedTotal ||
      !Number.isSafeInteger(page.behind_by) || page.behind_by !== 0) {
    throw new Error('Commit comparison metadata is incomplete or does not match the requested range.');
  }
}

async function readCompleteComparison(api, baseSha, headSha) {
  if (!FULL_SHA.test(baseSha || '') || !FULL_SHA.test(headSha || '')) {
    throw new Error('Commit comparison requires full 40-character SHAs.');
  }
  if (baseSha.toLowerCase() === headSha.toLowerCase()) {
    return { baseSha: baseSha.toLowerCase(), headSha: headSha.toLowerCase(), commits: [] };
  }
  if (typeof api.compareCommits !== 'function') throw new Error('Commit comparison API is unavailable.');
  const first = await api.compareCommits(baseSha.toLowerCase(), headSha.toLowerCase(), 1);
  const total = first?.total_commits;
  if (!Number.isSafeInteger(total) || total < 0 || total > MAX_COMPARE_COMMITS) {
    throw new Error('Commit comparison is incomplete or exceeds the verified API limit.');
  }
  validateComparisonPage(first, baseSha, headSha, total);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const all = [];
  const seen = new Set();
  for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
    const result = pageNumber === 1 ? first : await api.compareCommits(baseSha.toLowerCase(), headSha.toLowerCase(), pageNumber);
    validateComparisonPage(result, baseSha, headSha, total);
    const expectedSize = Math.min(PAGE_SIZE, Math.max(0, total - ((pageNumber - 1) * PAGE_SIZE)));
    if (result.commits.length !== expectedSize) throw new Error('Commit comparison page is short or overfull.');
    for (const item of result.commits) {
      const sha = item?.sha;
      if (!FULL_SHA.test(sha || '') || typeof item?.commit?.message !== 'string' || seen.has(sha.toLowerCase())) {
        throw new Error('Commit comparison contains a missing, duplicate, or malformed commit.');
      }
      seen.add(sha.toLowerCase());
      all.push({ sha: sha.toLowerCase(), title: safeTitle(item.commit.message, 'Commit') });
    }
  }
  if (all.length !== total) throw new Error('Commit comparison total does not match the paginated commit list.');
  return { baseSha: baseSha.toLowerCase(), headSha: headSha.toLowerCase(), commits: all };
}

async function mergedPullRequestsForCommits(api, repository, commits) {
  if (typeof api.listCommitPullRequests !== 'function') throw new Error('Commit-to-pull-request API is unavailable.');
  const byNumber = new Map();
  for (const commit of commits) {
    const associated = await collectPages(page => api.listCommitPullRequests(commit.sha, page), 'Commit pull-request');
    for (const pr of associated) {
      if (!pr || !Number.isSafeInteger(pr.number) || pr.number < 1 || typeof pr.title !== 'string' ||
          typeof pr.state !== 'string' || (pr.merged_at !== null && typeof pr.merged_at !== 'string') ||
          typeof pr.base?.ref !== 'string' || typeof pr.base?.repo?.full_name !== 'string') {
        throw new Error('Commit-associated pull-request metadata is incomplete.');
      }
      if (pr.state !== 'closed' || !pr.merged_at) continue;
      if (!Number.isFinite(Date.parse(pr.merged_at))) throw new Error('Merged pull-request date is invalid.');
      if (pr.base.repo.full_name !== repository || pr.base.ref !== 'Source_Code') continue;
      const title = safeTitle(pr.title, 'Pull request');
      const prior = byNumber.get(pr.number);
      if (prior && prior.title !== title) throw new Error('A pull-request title changed during comparison.');
      byNumber.set(pr.number, { number: pr.number, title });
    }
  }
  return [...byNumber.values()].sort((left, right) => left.number - right.number);
}

export async function createCommitNotesMarkdown({ api, repository, targetTag, headSha, publishedReleases }) {
  if (!api || !validRepository(repository) || typeof targetTag !== 'string' || !RELEASE_TAG.test(targetTag) ||
      !FULL_SHA.test(headSha || '') || !Array.isArray(publishedReleases) ||
      typeof api.resolveTagCommit !== 'function') {
    throw new Error('Commit notes generation input is invalid.');
  }
  const targetHead = headSha.toLowerCase();
  const resolvedTarget = await api.resolveTagCommit(targetTag);
  if (!FULL_SHA.test(resolvedTarget || '') || resolvedTarget.toLowerCase() !== targetHead) {
    throw new Error('Target release tag no longer resolves to the requested full commit SHA.');
  }
  const baseline = selectLatestPublishedRelease(publishedReleases, targetTag);
  const lines = [
    '# Commit and pull-request titles', '',
    'Repository: `' + repository + '`',
    'Target: `' + targetTag + '` (`' + targetHead + '`)','',
    'This attachment supplements the native GitHub release notes. The native release body is preserved.', '',
  ];
  let range;
  let pullRequests = [];
  if (!baseline) {
    lines.push('No earlier published release is available. No commit comparison or associated pull-request title list was generated.');
  } else {
    const baseSha = await api.resolveTagCommit(baseline.tag_name);
    if (!FULL_SHA.test(baseSha || '')) throw new Error('Previous published release did not resolve to a full commit SHA.');
    range = await readCompleteComparison(api, baseSha, targetHead);
    pullRequests = await mergedPullRequestsForCommits(api, repository, range.commits);
    lines.push(
      'Previous published baseline: `' + baseline.tag_name + '` (`' + range.baseSha + '`) published at `' + new Date(Date.parse(baseline.published_at)).toISOString() + '`.',
      'Comparison range: `' + range.baseSha + '...' + range.headSha + '`.', '',
      '## Commit titles (' + range.commits.length + ')', '',
    );
    if (range.commits.length === 0) lines.push('No commits in this range.');
    else for (const commit of range.commits) {
      lines.push('- [`' + commit.sha.slice(0, 12) + '`](https://github.com/' + repository + '/commit/' + commit.sha + ') — ' + commit.title);
    }
    lines.push('', '## Merged pull-request titles (' + pullRequests.length + ')', '');
    if (pullRequests.length === 0) lines.push('No merged pull requests targeting `Source_Code` were associated with these commits.');
    else for (const pr of pullRequests) {
      lines.push('- [#' + pr.number + '](https://github.com/' + repository + '/pull/' + pr.number + ') — ' + pr.title);
    }
  }
  const markdown = lines.join('\n') + '\n';
  const data = Buffer.from(markdown, 'utf8');
  if (data.length > MAX_MARKDOWN_BYTES) throw new Error('Commit notes attachment exceeds the size limit; no truncation was applied.');
  return {
    name: 'CHANGELOG-COMMITS.md',
    size: data.length,
    sha256: createHash('sha256').update(data).digest('hex'),
    data,
    baselineTag: baseline?.tag_name ?? null,
    baselineSha: range?.baseSha ?? null,
    targetSha: targetHead,
    commitCount: range?.commits.length ?? null,
    pullRequestCount: baseline ? pullRequests.length : null,
  };
}
