// OpenAI-Codex: Verify release-note preview wrapper with synthetic API data only.
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReleaseNotesPreview, ReadOnlyReleaseApi } from './release-notes-preview.mjs';

const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const baseSha = 'a'.repeat(40);
const headSha = 'b'.repeat(40);

function page(base, head, commits) {
  return {
    base_commit: { sha: base }, head_commit: { sha: head }, status: commits.length ? 'ahead' : 'identical',
    ahead_by: commits.length, behind_by: 0, total_commits: commits.length, commits,
  };
}

test('builds a bounded artifact while preserving the native release description', async () => {
  const artifact = await buildReleaseNotesPreview({
    repository,
    targetTag: 'v1.1.0',
    headSha,
    publishedReleases: [{ id: 1, tag_name: 'v1.0.0-beta', draft: false, published_at: '2026-11-15T00:00:00Z' }],
    api: {
      async resolveTagCommit(tag) { return tag === 'v1.0.0-beta' ? baseSha : headSha; },
      async compareCommits(base, head) { return page(base, head, [{ sha: 'c'.repeat(40), commit: { message: 'Add issue flow @here ::warning::\nInjected body' } }]); },
      async listCommitPullRequests() { return [{
        number: 56, title: 'Community automation', state: 'closed', merged_at: '2026-12-01T00:00:00Z',
        base: { ref: 'Source_Code', repo: { full_name: repository } },
      }]; },
    },
  });
  const body = artifact.data.toString('utf8');
  assert.equal(artifact.name, 'CHANGELOG-COMMITS.md');
  assert.equal(artifact.baselineTag, 'v1.0.0-beta');
  assert.match(body, /Add issue flow &#64;here &#58;&#58;warning&#58;&#58;/);
  assert.match(body, /#56/);
  assert.doesNotMatch(body, /Injected body/);
});

test('rejects untrusted repository and HTTP writes or redirects', async () => {
  assert.throws(() => new ReadOnlyReleaseApi({ repository: 'other/repo', token: 'synthetic' }), /not trusted/);
  const methods = [];
  const api = new ReadOnlyReleaseApi({
    repository, token: 'synthetic',
    fetchImpl: async (_url, options) => {
      methods.push(options.method);
      return { status: 302, async text() { return ''; } };
    },
  });
  await assert.rejects(api.listPublishedReleases(), /HTTP 302/);
  assert.deepEqual(methods, ['GET']);
});

test('rejects unsupported tags and short commit identities before API calls', async () => {
  let called = false;
  const api = { async resolveTagCommit() { called = true; } };
  await assert.rejects(buildReleaseNotesPreview({ api, repository, targetTag: 'latest', headSha: 'abc', publishedReleases: [] }), /tag or commit is invalid/);
  assert.equal(called, false);
});
