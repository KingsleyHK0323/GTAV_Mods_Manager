// OpenAI-Codex_CICD
import assert from 'node:assert/strict';
import test from 'node:test';
import { runReleaseNotice } from './send-release-dispatch.mjs';
import { SOURCE_REPOSITORY } from './release-dispatch.mjs';
import { BASE_REF, OWNER, OWNER_ID, SOURCE_ID } from './source-policy.mjs';

const RECEIVER = OWNER + '/example-release-receiver';
const RECEIVER_ID = 83001;
const sha = 'a'.repeat(40);
const tag = 'v1.0.0-beta';
function fixture() {
  const owner = { login: OWNER, id: OWNER_ID };
  const release = {
    id: 445702174, tag_name: tag, draft: false, prerelease: false, published_at: '2026-11-15T00:29:08Z',
  };
  const repository = { owner, id: SOURCE_ID, full_name: SOURCE_REPOSITORY, default_branch: 'Source_Code' };
  const receiver = { owner, id: RECEIVER_ID, private: true, full_name: RECEIVER, default_branch: 'main' };
  const env = {
    GITHUB_REPOSITORY: SOURCE_REPOSITORY, GITHUB_ACTOR: OWNER, GITHUB_TRIGGERING_ACTOR: OWNER,
    GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_SHA: sha, GTAVMM_CHECKOUT_SHA: sha, GITHUB_REF: BASE_REF,
  };
  const event = { repository, sender: { ...owner }, inputs: { mode: 'verify', release_tag: tag } };
  const requests = [];
  const head = { ref: BASE_REF, object: { type: 'commit', sha } };
  const source = {
    path: path => path,
    async request(path) {
      requests.push(path);
      if (path === 'git/ref/heads/Source_Code') return head;
      assert.equal(path, 'releases/tags/' + release.tag_name);
      return release;
    },
  };
  const sent = [];
  async function fetchImpl(url, options) {
    assert.equal(options.redirect, 'error');
    const root = 'https://api.github.com/repos/' + RECEIVER;
    if (options.method === 'GET') {
      assert.equal(String(url), root);
      requests.push('receiver');
      return { status: 200, json: async () => receiver };
    }
    assert.equal(String(url), root + '/dispatches');
    assert.equal(options.method, 'POST');
    sent.push(JSON.parse(options.body));
    return { status: 204 };
  }
  return { owner, env, event, release, source, head, receiver, requests, fetchImpl, sent };
}

function approved() {
  const item = fixture();
  item.event.inputs.mode = 'dispatch';
  Object.assign(item.env, {
    RELEASE_DISPATCH_ENABLED: 'true',
    RELEASE_DISPATCH_DESTINATION_REPOSITORY: RECEIVER,
    RELEASE_DISPATCH_TRUSTED_DESTINATION_OWNER: OWNER,
    RELEASE_DISPATCH_ALLOWED_DESTINATIONS: RECEIVER,
    RELEASE_DISPATCH_DESTINATION_ID: String(RECEIVER_ID),
    RELEASE_DISPATCH_ALLOWED_DESTINATION_ID: String(RECEIVER_ID),
    GTAVMM_RELEASE_DISPATCH_TOKEN: 'offline-fixture-only',
  });
  return item;
}

test('manual verification only reads the approved beta and current branch, without a receiver credential', async () => {
  const input = fixture();
  const result = await runReleaseNotice(input);
  assert.equal(result.status, 'verified');
  assert.deepEqual(input.requests, ['releases/tags/v1.0.0-beta', 'git/ref/heads/Source_Code']);
  assert.deepEqual(input.sent, []);
});

test('the disabled sender rejects incomplete, ambiguous and foreign destinations before requests', async () => {
  for (const [key, value] of [
    ['RELEASE_DISPATCH_DESTINATION_ID', ''], ['RELEASE_DISPATCH_ALLOWED_DESTINATION_ID', ''],
    ['RELEASE_DISPATCH_ALLOWED_DESTINATION_ID', '000' + RECEIVER_ID],
    ['RELEASE_DISPATCH_DESTINATION_ID', String(RECEIVER_ID + 1)],
    ['RELEASE_DISPATCH_ENABLED', 'false'], ['RELEASE_DISPATCH_DESTINATION_REPOSITORY', 'foreign/repo'],
    ['RELEASE_DISPATCH_TRUSTED_DESTINATION_OWNER', 'foreign'], ['RELEASE_DISPATCH_ALLOWED_DESTINATIONS', RECEIVER + ',other/repo'],
  ]) {
    const input = approved();
    input.env[key] = value;
    await assert.rejects(runReleaseNotice(input), /disabled/);
    assert.deepEqual(input.requests, []);
    assert.deepEqual(input.sent, []);
  }
});

test('manual acceptance rejects non-owners, wrong source, tag pushes, stale checkouts and replaced releases', async () => {
  for (const change of [
    f => { f.env.GITHUB_TRIGGERING_ACTOR = 'other'; },
    f => { f.event.sender.id++; },
    f => { f.event.repository.id++; },
    f => { f.env.GITHUB_EVENT_NAME = 'push'; },
    f => { f.event.inputs.release_tag = 'v2.0.0'; },
    f => { f.env.GITHUB_REF = 'refs/tags/' + tag; },
    f => { f.env.GITHUB_SHA = 'b'.repeat(40); },
    f => { f.head.object.sha = 'b'.repeat(40); },
    f => { f.release.id++; },
    f => { f.release.draft = true; },
    f => { f.release.prerelease = true; },
    f => { f.release.published_at = null; },
    f => { f.receiver.id++; },
    f => { f.receiver.full_name = OWNER + '/renamed'; },
    f => { f.receiver.owner = { login: OWNER, id: OWNER_ID + 1 }; },
    f => { f.receiver.private = false; },
    f => { f.receiver.default_branch = 'other'; },
  ]) {
    const input = approved();
    change(input);
    await assert.rejects(runReleaseNotice(input));
    assert.deepEqual(input.sent, []);
  }
});

function publication(f = fixture()) {
  f.env.GITHUB_EVENT_NAME = 'release';
  f.env.GITHUB_REF = 'refs/tags/v2.0.0';
  f.release.tag_name = 'v2.0.0';
  f.release.id = 999;
  f.event.action = 'published';
  f.event.release = { ...f.release };
  delete f.event.inputs;
  return f;
}

test('a public signal reads only source data, including when direct delivery is also configured', async () => {
  for (const f of [publication(), publication(approved())]) {
    f.env.RELEASE_DISPATCH_SIGNAL_ENABLED = 'true';
    f.fetchImpl = () => assert.fail('A signal must not request the destination');
    const result = await runReleaseNotice(f);
    assert.equal(result.status, 'verified');
    assert.equal(result.payload.version, 'v2.0.0');
    assert.equal(result.payload.source_ref, f.env.GITHUB_REF);
    assert.deepEqual(f.requests, ['releases/tags/v2.0.0', 'git/ref/heads/Source_Code']);
  }
});

test('automatic signal verification requires opt-in, a published release and the current source revision', async () => {
  for (const change of [
    f => { delete f.env.RELEASE_DISPATCH_SIGNAL_ENABLED; },
    f => { f.env.RELEASE_DISPATCH_SIGNAL_ENABLED = 'TRUE'; },
    f => { f.env.RELEASE_DISPATCH_SIGNAL_ENABLED = 'false'; },
    f => { f.env.GITHUB_EVENT_NAME = 'push'; },
    f => { f.event.action = 'published-again'; },
    f => { f.event.release.draft = true; },
    f => { f.event.release.prerelease = true; },
    f => { f.event.release.id++; },
    f => { f.env.GITHUB_REF = BASE_REF; },
    f => { f.env.GITHUB_REPOSITORY = 'example/repository'; },
    f => { f.release.draft = true; },
    f => { f.release.prerelease = true; },
    f => { f.release.published_at = null; },
    f => { f.head.object.sha = 'b'.repeat(40); },
  ]) {
    const f = publication();
    f.env.RELEASE_DISPATCH_SIGNAL_ENABLED = 'true';
    change(f);
    await assert.rejects(runReleaseNotice(f));
    assert.deepEqual(f.sent, []);
    assert.ok(!f.requests.includes('receiver'));
  }
});

test('a matching allowlist cannot authorize an invalid name, invalid decimal ID, or the source itself', async () => {
  for (const [repo, id] of [
    [RECEIVER, '000' + RECEIVER_ID], [RECEIVER, '0'], [RECEIVER, '9007199254740992'],
    [RECEIVER, String(SOURCE_ID)], [SOURCE_REPOSITORY, String(RECEIVER_ID)],
    ['foreign/repo', String(RECEIVER_ID)], [RECEIVER + '/admin', String(RECEIVER_ID)],
  ]) {
    const f = approved();
    f.env.RELEASE_DISPATCH_DESTINATION_ID = f.env.RELEASE_DISPATCH_ALLOWED_DESTINATION_ID = id;
    f.env.RELEASE_DISPATCH_DESTINATION_REPOSITORY = f.env.RELEASE_DISPATCH_ALLOWED_DESTINATIONS = repo;
    await assert.rejects(runReleaseNotice(f));
    assert.deepEqual(f.requests, []);
  }
});

test('a release event is revalidated against its exact publication, then sent once to the approved receiver', async () => {
  const f = publication(approved());
  f.event.release.id = 444;
  await assert.rejects(runReleaseNotice(f), /current published/);
  assert.deepEqual(f.sent, []);
  f.event.release.id = f.release.id;
  const result = await runReleaseNotice(f);
  assert.equal(result.status, 'dispatched');
  assert.equal(f.sent.length, 1);
  assert.equal(f.sent[0].event_type, 'gtavmm.release-published');
  assert.deepEqual(Object.keys(f.sent[0].client_payload).sort(), ['event_id', 'source_ref', 'version']);
  assert.equal(f.sent[0].client_payload.source_ref, f.env.GITHUB_REF);
  assert.equal(f.requests.at(-1), 'git/ref/heads/Source_Code');
});

test('a manual delivery uses the same stable identity and stops if the source moves during receiver checks', async () => {
  const f = approved();
  const verified = await runReleaseNotice(fixture());
  const first = await runReleaseNotice(f);
  assert.deepEqual(first.payload, verified.payload);
  const stale = approved();
  const original = stale.fetchImpl;
  stale.fetchImpl = async (...args) => {
    stale.head.object.sha = 'b'.repeat(40);
    return original(...args);
  };
  await assert.rejects(runReleaseNotice(stale), /Source_Code changed/);
  assert.deepEqual(stale.sent, []);
});
