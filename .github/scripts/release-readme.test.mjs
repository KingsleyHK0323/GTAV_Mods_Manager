// OpenAI-Codex: Validate release README updates using synthetic metadata only.
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderLatestReleaseBlock, updateRelease } from './release-readme.mjs';

const release = { tag_name: 'v1.2.3-beta.1', draft: false, published_at: '2026-12-01T12:30:00Z' };
const markers = '<before>\n<!-- gtavmm-latest-release:start -->\nold content\n<!-- gtavmm-latest-release:end -->\n<after>';

test('updates only the marked block with safely derived published release metadata', () => {
  const updated = updateRelease(markers, release);
  assert.match(updated, /\[v1\.2\.3-beta\.1\]\(https:\/\/github\.com\/KingsleyHK0323\/GTAV_Mods_Manager\/releases\/tag\/v1\.2\.3-beta\.1\)/);
  assert.match(updated, /Published: 2026-12-01/);
  assert.ok(updated.startsWith('<before>\n<!-- gtavmm-latest-release:start -->'));
  assert.ok(updated.endsWith('<!-- gtavmm-latest-release:end -->\n<after>'));
});

test('rejects drafts, invalid tags, dates and repository values', () => {
  assert.throws(() => renderLatestReleaseBlock({ ...release, draft: true }, 'owner/repo'), /metadata is invalid/);
  assert.throws(() => renderLatestReleaseBlock({ ...release, tag_name: 'bad ](url)' }, 'owner/repo'), /metadata is invalid/);
  assert.throws(() => renderLatestReleaseBlock({ ...release, published_at: 'invalid' }, 'owner/repo'), /metadata is invalid/);
  assert.throws(() => renderLatestReleaseBlock(release, 'owner/repo@evil'), /repository is invalid/);
});

test('requires exactly one ordered marker pair', () => {
  assert.throws(() => updateRelease('no markers', release), /exactly once/);
  assert.throws(() => updateRelease(markers + '<!-- gtavmm-latest-release:start -->', release), /exactly once/);
  assert.throws(() => updateRelease('<!-- gtavmm-latest-release:end -->\n<!-- gtavmm-latest-release:start -->', release), /order is invalid/);
});

test('only a safe numeric count is rendered and regeneration is idempotent', () => {
  const data = { ...release, asset_count: 3 };
  const once = updateRelease(markers, data);
  assert.ok(once.includes('[Release assets](https://github.com/KingsleyHK0323/GTAV_Mods_Manager/releases/tag/v1.2.3-beta.1): 3'));
  assert.equal(updateRelease(once, data), once);
  for (const count of [-1, 3.5, '3', null, Infinity]) {
    assert.throws(() => updateRelease(markers, { ...data, asset_count: count }), /metadata/);
  }
});
