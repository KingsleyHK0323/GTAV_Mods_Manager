// OpenAI-Codex

import assert from 'node:assert/strict';
import test from 'node:test';
import { createGitHubDispatchClient, REQUEST_TIMEOUT_MS } from './github-client.mjs';
import { assertSenderExecutionAllowed, createReleasePayload, dispatchPublishedRelease, EVENT_TYPE, SOURCE_REPOSITORY } from './release-dispatch.mjs';

const TEST_DESTINATION = 'example-org/release-receiver';
const TRUST = {
  sourceRepository: SOURCE_REPOSITORY,
  destinationRepository: TEST_DESTINATION,
  expectedOwner: 'example-org',
  allowedDestinations: ['example-org/release-receiver'],
};

function fakeClient(calls, status = 204) {
  return {
    async dispatch(request) {
      calls.push(request);
      return { status };
    },
  };
}

test('CLI execution gate requires exact enablement, release/published, and the fixed source repository', () => {
  const allowed = {
    enabled: 'true',
    eventName: 'release',
    eventAction: 'published',
    sourceRepository: SOURCE_REPOSITORY,
  };
  assert.equal(assertSenderExecutionAllowed(allowed), undefined);
  assert.throws(() => assertSenderExecutionAllowed({ ...allowed, enabled: 'TRUE' }), /exactly true/);
  assert.throws(() => assertSenderExecutionAllowed({ ...allowed, enabled: '' }), /exactly true/);
  assert.throws(() => assertSenderExecutionAllowed({ ...allowed, eventName: 'workflow_dispatch' }), /release\/published/);
  assert.throws(() => assertSenderExecutionAllowed({ ...allowed, eventAction: 'created' }), /release\/published/);
  assert.throws(() => assertSenderExecutionAllowed({ ...allowed, sourceRepository: 'attacker/repo' }), /fixed source repository/);
});

test('builds the exact three-field payload and reuses the same event ID on retry', async () => {
  const calls = [];
  const input = {
    ...TRUST,
    sourceRef: 'refs/tags/v1.2.3-beta.2',
    version: 'v1.2.3-beta.2',
    client: fakeClient(calls),
  };
  const first = await dispatchPublishedRelease(input);
  const retry = await dispatchPublishedRelease(input);

  assert.equal(first.eventType, EVENT_TYPE);
  assert.deepEqual(Object.keys(first.payload).sort(), ['event_id', 'source_ref', 'version']);
  assert.equal(first.payload.event_id, retry.payload.event_id);
  assert.match(first.payload.event_id, /^sha256:[a-f0-9]{64}$/);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], calls[1]);
  assert.deepEqual(Object.keys(calls[0].request).sort(), ['client_payload', 'event_type']);
  assert.equal(calls[0].request.event_type, EVENT_TYPE);
});

test('refuses an unconfigured, same-repository, wrong-owner, or unallowlisted destination before calling the client', async () => {
  const calls = [];
  const client = fakeClient(calls);
  const base = {
    ...TRUST,
    sourceRef: 'refs/tags/v1.2.3',
    version: 'v1.2.3',
    client,
  };

  await assert.rejects(dispatchPublishedRelease({ ...base, destinationRepository: '' }), /not configured|owner\/repository/);
  await assert.rejects(dispatchPublishedRelease({ ...base, destinationRepository: SOURCE_REPOSITORY }), /fixed expected owner|different repository/);
  await assert.rejects(dispatchPublishedRelease({ ...base, expectedOwner: 'other-org' }), /fixed expected owner/);
  await assert.rejects(dispatchPublishedRelease({ ...base, allowedDestinations: ['example-org/another-repo'] }), /not in the explicit allowlist/);
  assert.equal(calls.length, 0);
});

test('rejects foreign sources, malformed versions, and mismatched tag refs before client use', async () => {
  const calls = [];
  const base = {
    ...TRUST,
    sourceRef: 'refs/tags/v1.2.3',
    version: 'v1.2.3',
    client: fakeClient(calls),
  };
  await assert.rejects(dispatchPublishedRelease({ ...base, sourceRepository: 'other-org/other-repo' }), /Source repository is not trusted/);
  await assert.rejects(dispatchPublishedRelease({ ...base, version: 'v1.02.3' }), /semantic version/);
  await assert.rejects(dispatchPublishedRelease({ ...base, sourceRef: 'refs/tags/v1.2.4' }), /exactly match/);
  await assert.rejects(dispatchPublishedRelease({ ...base, version: 'v1.2.3\nmalicious' }), /semantic version/);
  assert.equal(calls.length, 0);
});

test('fixed-host HTTP adapter sends only the approved event shape and rejects redirects', async () => {
  const captures = [];
  const client = createGitHubDispatchClient({
    token: 'opaque:test-token',
    expectedDestinationRepository: TEST_DESTINATION,
    fetchImpl: async (url, options) => {
      captures.push({ url: String(url), options });
      return { status: 204 };
    },
  });
  const payload = createReleasePayload({ sourceRef: 'refs/tags/v1.2.3', version: 'v1.2.3' });

  await client.dispatch({
    destinationRepository: TEST_DESTINATION,
    request: { event_type: EVENT_TYPE, client_payload: payload },
  });

  assert.equal(captures.length, 1);
  assert.equal(captures[0].url, 'https://api.github.com/repos/example-org/release-receiver/dispatches');
  assert.equal(captures[0].options.redirect, 'error');
  assert.ok(captures[0].options.signal instanceof AbortSignal);
  assert.equal(REQUEST_TIMEOUT_MS, 15_000);
  assert.equal(captures[0].options.headers.Authorization, 'Bearer opaque:test-token');
  assert.deepEqual(Object.keys(JSON.parse(captures[0].options.body).client_payload).sort(), ['event_id', 'source_ref', 'version']);
  await assert.rejects(client.dispatch({
    destinationRepository: 'attacker-org/other-repo',
    request: { event_type: EVENT_TYPE, client_payload: payload },
  }), /fixed client destination/);
  assert.equal(captures.length, 1);
});
