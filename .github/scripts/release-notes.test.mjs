// OpenAI-Codex: Exercise release-period notes with synthetic API pages only.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCommitNotesMarkdown, selectLatestPublishedRelease } from './release-notes.mjs';

const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const baseSha = 'a'.repeat(40);
const headSha = 'b'.repeat(40);
const targetTag = 'v1.2.3';

function release(id, tag_name, published_at, overrides = {}) {
  return { id, tag_name, draft: false, prerelease: tag_name.includes('-'), published_at, ...overrides };
}

function commit(number, title) {
  return { sha: number.toString(16).padStart(40, '0'), commit: { message: title } };
}

function comparisonPage(base, head, total, items, page) {
  return {
    base_commit: { sha: base },
    head_commit: { sha: head },
    status: total === 0 ? 'identical' : 'ahead',
    ahead_by: total,
    behind_by: 0,
    total_commits: total,
    commits: items,
    page,
  };
}

function apiFor(overrides = {}) {
  const calls = { resolved: [], comparisons: [], pullRequests: [] };
  return {
    calls,
    async resolveTagCommit(tag) {
      calls.resolved.push(tag);
      return tag === targetTag ? headSha : baseSha;
    },
    async compareCommits(base, head, page) {
      calls.comparisons.push({ base, head, page });
      return overrides.compare?.(base, head, page);
    },
    async listCommitPullRequests(sha, page) {
      calls.pullRequests.push({ sha, page });
      return overrides.pullRequests?.(sha, page) ?? [];
    },
  };
}

test('selects the most recently published release and ignores newer drafts', () => {
  const releases = [
    release(5, 'v9.0.0', null, { draft: true }),
    release(4, 'v1.0.0-beta', '2026-11-15T08:00:00Z'),
    release(3, 'v0.9.0', '2026-10-01T00:00:00Z'),
  ];
  assert.equal(selectLatestPublishedRelease(releases, targetTag).tag_name, 'v1.0.0-beta');
  assert.equal(selectLatestPublishedRelease([], targetTag), null);
  assert.throws(() => selectLatestPublishedRelease([
    release(1, 'v1.0.0', '2026-11-15T08:00:00Z'),
    release(2, 'v1.0.1', '2026-11-15T08:00:00Z'),
  ], targetTag), /ambiguous/);
});

test('writes full-SHA source scope, all explicit comparison pages, commit titles, and deduplicated merged PR titles', async () => {
  const commits = Array.from({ length: 101 }, (_, index) => commit(index + 1, `Commit ${index + 1}`));
  commits[0].commit.message = 'Fix [click](https://evil.example) @here ::warning::\nInjected body';
  const mergedPr = {
    number: 56,
    title: 'Repair [link](https://evil.example) @all ::notice::',
    state: 'closed',
    merged_at: '2026-12-01T09:00:00Z',
    base: { ref: 'Source_Code', repo: { full_name: repository } },
  };
  const api = apiFor({
    compare: (_base, _head, page) => page === 1
      ? comparisonPage(baseSha, headSha, 101, commits.slice(0, 100), page)
      : comparisonPage(baseSha, headSha, 101, commits.slice(100), page),
    pullRequests: sha => sha === commits[0].sha || sha === commits[1].sha ? [mergedPr] : [],
  });
  const result = await createCommitNotesMarkdown({
    api,
    repository,
    targetTag,
    headSha,
    publishedReleases: [
      release(9, 'v9.0.0', null, { draft: true }),
      release(8, 'v1.0.0-beta', '2026-11-15T08:00:00Z'),
    ],
  });
  const markdown = result.data.toString('utf8');
  assert.deepEqual(api.calls.resolved, [targetTag, 'v1.0.0-beta']);
  assert.deepEqual(api.calls.comparisons, [
    { base: baseSha, head: headSha, page: 1 },
    { base: baseSha, head: headSha, page: 2 },
  ]);
  assert.equal(result.name, 'CHANGELOG-COMMITS.md');
  assert.equal(result.baselineTag, 'v1.0.0-beta');
  assert.equal(result.baselineSha, baseSha);
  assert.equal(result.targetSha, headSha);
  assert.equal(result.commitCount, 101);
  assert.equal(result.pullRequestCount, 1);
  assert.match(markdown, /Comparison range: `a{40}\.\.\.b{40}`/);
  assert.match(markdown, /Commit titles \(101\)/);
  assert.match(markdown, /Merged pull-request titles \(1\)/);
  assert.match(markdown, /#56/);
  assert.match(markdown, /&#64;here/);
  assert.match(markdown, /&#58;&#58;warning&#58;&#58;/);
  assert.match(markdown, /&#91;click&#93;&#40;https&#58;&#47;&#47;evil&#46;example&#41;/);
  assert.doesNotMatch(markdown, /@here|@all|::warning::|::notice::|\]\(https:\/\/evil\.example/);
  assert.doesNotMatch(markdown, /Injected body/);
});

test('first release explicitly omits comparison and PR titles without using drafts as a baseline', async () => {
  const api = apiFor({ compare: () => { throw new Error('Comparison must not run.'); } });
  const result = await createCommitNotesMarkdown({
    api,
    repository,
    targetTag,
    headSha,
    publishedReleases: [release(7, 'v8.0.0', null, { draft: true })],
  });
  const markdown = result.data.toString('utf8');
  assert.equal(result.baselineTag, null);
  assert.equal(result.commitCount, null);
  assert.match(markdown, /No earlier published release is available/);
  assert.match(markdown, /No commit comparison or associated pull-request title list was generated/);
  assert.deepEqual(api.calls.comparisons, []);
  assert.deepEqual(api.calls.pullRequests, []);
});

test('stops on incomplete pages, stale SHAs, duplicate commits, and comparison limits without truncating', async () => {
  const publishedReleases = [release(1, 'v1.0.0-beta', '2026-11-15T08:00:00Z')];
  const cases = [
    (_base, _head, page) => page === 1
      ? comparisonPage(baseSha, headSha, 101, Array.from({ length: 100 }, (_, i) => commit(i + 1, 'title')), page)
      : comparisonPage(baseSha, headSha, 101, [], page),
    (_base, _head, page) => comparisonPage('c'.repeat(40), headSha, 1, [commit(1, 'title')], page),
    (_base, _head, page) => comparisonPage(baseSha, headSha, 2, [commit(1, 'title'), commit(1, 'duplicate')], page),
    (_base, _head, page) => comparisonPage(baseSha, headSha, 251, [], page),
  ];
  for (const compare of cases) {
    const api = apiFor({ compare });
    await assert.rejects(createCommitNotesMarkdown({ api, repository, targetTag, headSha, publishedReleases }));
  }
});

test('rejects an unmerged or different-base pull request from the explicit title section', async () => {
  const api = apiFor({
    compare: (_base, _head, page) => comparisonPage(baseSha, headSha, 1, [commit(1, 'Safe title')], page),
    pullRequests: () => [
      { number: 2, title: 'Closed but not merged', state: 'closed', merged_at: null, base: { ref: 'Source_Code', repo: { full_name: repository } } },
      { number: 3, title: 'Merged elsewhere', state: 'closed', merged_at: '2026-12-01T00:00:00Z', base: { ref: 'main', repo: { full_name: repository } } },
    ],
  });
  const result = await createCommitNotesMarkdown({
    api, repository, targetTag, headSha,
    publishedReleases: [release(1, 'v1.0.0-beta', '2026-11-15T08:00:00Z')],
  });
  assert.equal(result.pullRequestCount, 0);
  assert.match(result.data.toString('utf8'), /No merged pull requests targeting/);
});

test('requires the target tag to resolve to the exact full build SHA', async () => {
  const api = apiFor();
  api.resolveTagCommit = async () => 'c'.repeat(40);
  await assert.rejects(createCommitNotesMarkdown({ api, repository, targetTag, headSha, publishedReleases: [] }), /Target release tag no longer resolves/);
});
