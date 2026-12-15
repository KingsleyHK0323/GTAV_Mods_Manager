// OpenAI-Codex: Exercise release metadata paging with synthetic responses only.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readLatestPublishedRelease, selectLatestPublishedReleaseForRead } from './read-latest-release-input.mjs';

const record = (id, tag_name, published_at, draft = false) => ({ id, tag_name, published_at, draft });
const response = (status, value) => ({ status, async json() { return value; } });

test('selects the latest published release and excludes drafts', () => {
  assert.deepEqual(selectLatestPublishedReleaseForRead([
    record(1, 'v1.0.0-beta', '2026-11-15T00:00:00Z'),
    record(2, 'v9.9.9', null, true),
    record(3, 'v1.1.0', '2026-12-02T00:00:00Z'),
  ]), record(3, 'v1.1.0', '2026-12-02T00:00:00Z'));
});

test('reads explicit read-only pages and never selects a draft', async () => {
  const calls = [];
  const selected = await readLatestPublishedRelease({
    repository: 'KingsleyHK0323/GTAV_Mods_Manager',
    token: 'synthetic-token',
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      return response(200, [record(5, 'v2.0.0', '2026-12-03T00:00:00Z'), record(6, 'v3.0.0', null, true)]);
    },
  });
  assert.equal(selected.tag_name, 'v2.0.0');
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /per_page=100&page=1/);
  assert.equal(calls[0].options.method, 'GET');
  assert.equal(calls[0].options.redirect, 'error');
});

test('continues exact pages, rejects malformed pages and missing context', async () => {
  const calls = [];
  const selected = await readLatestPublishedRelease({
    repository: 'KingsleyHK0323/GTAV_Mods_Manager', token: 'synthetic',
    fetchImpl: async url => {
      calls.push(String(url));
      const page = new URL(url).searchParams.get('page');
      return response(200, page === '1'
        ? Array.from({ length: 100 }, (_, i) => record(i + 1, `v1.${i}.0`, `2026-01-${String((i % 28) + 1).padStart(2, '0')}T00:00:00Z`))
        : [record(101, 'v2.0.0', '2026-12-12T00:00:00Z')]);
    },
  });
  assert.equal(selected.tag_name, 'v2.0.0');
  assert.equal(calls.length, 2);
  await assert.rejects(readLatestPublishedRelease({ repository: 'other/repo', token: 'x' }), /context is invalid/);
  await assert.rejects(readLatestPublishedRelease({
    repository: 'KingsleyHK0323/GTAV_Mods_Manager', token: 'x', fetchImpl: async () => response(200, {})
  }), /page is invalid/);
  await assert.rejects(readLatestPublishedRelease({
    repository: 'KingsleyHK0323/GTAV_Mods_Manager', token: 'x', fetchImpl: async () => response(500, [])
  }), /HTTP 500/);
});

test('review drafts cannot replace the published release or block asset counts', async () => {
  const release = record(8, 'v1.0.0-beta', '2026-11-15T00:29:08Z');
  const result = selectLatestPublishedReleaseForRead([
    record(9, 'review-' + 'a'.repeat(40), null, true),
    { ...release, assets: [{ id: 1, state: 'uploaded', name: 'raw title' }, { id: 2, state: 'uploaded' }] },
  ]);
  assert.deepEqual(result, { ...release, asset_count: 2 });
  const duplicate = { id: 8, state: 'uploaded' };
  for (const assets of [null, [duplicate, duplicate], [{ id: 7, state: 'new' }], [null]]) {
    assert.throws(() => selectLatestPublishedReleaseForRead([{ ...release, assets }]), /asset metadata/);
  }
  assert.throws(() => selectLatestPublishedReleaseForRead([{ ...release, tag_name: 'review-invalid' }]), /tag/);
  await assert.rejects(readLatestPublishedRelease({
    repository: 'KingsleyHK0323/GTAV_Mods_Manager', token: 'synthetic', apiUrl: 'https://example.org/',
    fetchImpl: async () => assert.fail('unexpected request'),
  }), /origin/);
});
