// OpenAI-Codex
import assert from 'node:assert/strict';
import test from 'node:test';
import { RELEASE_TAG, verifyPublishedRelease } from './send-release-dispatch.mjs';
import { BASE_REF, OWNER, OWNER_ID, SOURCE_ID } from './source-policy.mjs';

const SOURCE_REPOSITORY = OWNER + '/GTAV_Mods_Manager';
const sha = 'a'.repeat(40);

function fixture() {
  const owner = { login: OWNER, id: OWNER_ID };
  const release = {
    id: 445702174,
    tag_name: RELEASE_TAG,
    draft: false,
    prerelease: false,
    published_at: '2026-11-15T00:29:08Z',
  };
  const repository = {
    owner,
    id: SOURCE_ID,
    full_name: SOURCE_REPOSITORY,
    default_branch: 'Source_Code',
  };
  const env = {
    GITHUB_REPOSITORY: SOURCE_REPOSITORY,
    GITHUB_ACTOR: OWNER,
    GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_SHA: sha,
    GITHUB_REF: BASE_REF,
    GTAVMM_CHECKOUT_SHA: sha,
    GTAVMM_REPOSITORY_ID: String(SOURCE_ID),
    GTAVMM_OWNER_ID: String(OWNER_ID),
    GTAVMM_TRIGGERING_ACTOR: OWNER,
  };
  const event = {
    repository,
    sender: { ...owner },
    inputs: { release_tag: RELEASE_TAG },
  };
  const requests = [];
  const head = { ref: BASE_REF, object: { type: 'commit', sha } };
  const source = {
    path(suffix) { return '/repos/' + SOURCE_REPOSITORY + '/' + suffix; },
    async request(path) {
      requests.push(path);
      if (path === '/repos/' + SOURCE_REPOSITORY + '/releases/tags/' + RELEASE_TAG) return release;
      if (path === '/repos/' + SOURCE_REPOSITORY + '/git/ref/heads/Source_Code') return head;
      throw new Error('Unexpected source API request.');
    },
  };
  return { env, event, release, repository, source, head, requests };
}

test('owner-only verification reads the fixed beta and current protected source revision', async () => {
  const input = fixture();
  const result = await verifyPublishedRelease(input);
  assert.deepEqual(result, {
    status: 'verified',
    releaseTag: RELEASE_TAG,
    releaseId: 445702174,
    sourceSha: sha,
  });
  assert.deepEqual(input.requests, [
    '/repos/' + SOURCE_REPOSITORY + '/releases/tags/' + RELEASE_TAG,
    '/repos/' + SOURCE_REPOSITORY + '/git/ref/heads/Source_Code',
  ]);
  assert.equal(typeof input.source.dispatch, 'undefined');
});

test('untrusted events, actors, repositories, refs and extra modes are rejected before API reads', async () => {
  const changes = [
    item => { item.env.GITHUB_EVENT_NAME = 'release'; },
    item => { item.env.GITHUB_ACTOR = 'other'; },
    item => { item.env.GTAVMM_TRIGGERING_ACTOR = 'other'; },
    item => { item.event.sender.id++; },
    item => { item.event.sender.login = 'other'; },
    item => { item.event.repository.id++; },
    item => { item.event.repository.owner.id++; },
    item => { item.event.repository.default_branch = 'main'; },
    item => { item.env.GITHUB_REPOSITORY = 'other/repository'; },
    item => { item.env.GTAVMM_REPOSITORY_ID = '1'; },
    item => { item.env.GTAVMM_OWNER_ID = '1'; },
    item => { item.env.GITHUB_REF = 'refs/tags/' + RELEASE_TAG; },
    item => { item.env.GITHUB_SHA = 'b'.repeat(40); },
    item => { item.env.GTAVMM_CHECKOUT_SHA = ''; },
    item => { item.event.inputs.release_tag = 'v2.0.0'; },
    item => { item.event.inputs.mode = 'dispatch'; },
  ];
  for (const change of changes) {
    const input = fixture();
    change(input);
    await assert.rejects(verifyPublishedRelease(input));
    assert.deepEqual(input.requests, []);
  }
});

test('release metadata must match the fixed, published beta', async () => {
  for (const change of [
    release => { release.id++; },
    release => { release.tag_name = 'v2.0.0'; },
    release => { release.draft = true; },
    release => { release.prerelease = true; },
    release => { release.published_at = null; },
    release => { release.published_at = 'not-a-date'; },
  ]) {
    const input = fixture();
    change(input.release);
    await assert.rejects(verifyPublishedRelease(input));
    assert.deepEqual(input.requests, [
      '/repos/' + SOURCE_REPOSITORY + '/releases/tags/' + RELEASE_TAG,
    ]);
  }
});

test('verification stops when Source_Code moves after the release lookup', async () => {
  const input = fixture();
  input.head.object.sha = 'b'.repeat(40);
  await assert.rejects(verifyPublishedRelease(input), /Source_Code changed/);
  assert.deepEqual(input.requests, [
    '/repos/' + SOURCE_REPOSITORY + '/releases/tags/' + RELEASE_TAG,
    '/repos/' + SOURCE_REPOSITORY + '/git/ref/heads/Source_Code',
  ]);
});
