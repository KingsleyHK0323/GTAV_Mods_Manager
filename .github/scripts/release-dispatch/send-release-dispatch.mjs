// OpenAI-Codex_CICD
// Revalidate the publication and trusted branch before sending any cross-repository event.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { GitHubApiClient } from '../community-automation.mjs';
import {
  SOURCE_REPOSITORY, assertSenderExecutionAllowed, createReleasePayload,
  dispatchPublishedRelease, validateDestinationTrust, validateVersion,
} from './release-dispatch.mjs';
import { createGitHubDispatchClient, REQUEST_TIMEOUT_MS } from './github-client.mjs';
import { OWNER, OWNER_ID, SOURCE_ID, checkSource, checkCurrentHead } from './source-policy.mjs';

// Never resolve an untrusted name, or echo private receiver configuration in the public run.
function directReceiver(env) {
  const repository = env.RELEASE_DISPATCH_DESTINATION_REPOSITORY;
  const id = env.RELEASE_DISPATCH_DESTINATION_ID;
  if (env.RELEASE_DISPATCH_ENABLED !== 'true' || env.RELEASE_DISPATCH_TRUSTED_DESTINATION_OWNER !== OWNER ||
      typeof repository !== 'string' || !repository.startsWith(OWNER + '/') ||
      env.RELEASE_DISPATCH_ALLOWED_DESTINATIONS !== repository ||
      typeof id !== 'string' || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)) ||
      Number(id) === SOURCE_ID || env.RELEASE_DISPATCH_ALLOWED_DESTINATION_ID !== id) {
    throw new Error('Sender disabled or destination settings do not match.');
  }
  validateDestinationTrust({
    sourceRepository: SOURCE_REPOSITORY, destinationRepository: repository,
    expectedOwner: OWNER, allowedDestinations: [repository],
  });
  return { repository, id: Number(id) };
}

export async function runReleaseNotice({ event, env, source, fetchImpl }) {
  checkSource(event, env);
  const manual = env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  // Automatic public notices take precedence over direct delivery. Manual verification is read-only.
  const signal = env.RELEASE_DISPATCH_SIGNAL_ENABLED === 'true';
  const mode = manual ? event.inputs?.mode : (signal ? 'verify' : 'dispatch');
  const version = manual ? event.inputs?.release_tag : event.release?.tag_name;
  if (manual) {
    if (!['verify', 'dispatch'].includes(mode) || version !== 'v1.0.0-beta') {
      throw new Error('Manual acceptance is limited to the approved published beta.');
    }
  } else {
    assertSenderExecutionAllowed({
      enabled: signal ? env.RELEASE_DISPATCH_SIGNAL_ENABLED : env.RELEASE_DISPATCH_ENABLED,
      eventName: env.GITHUB_EVENT_NAME,
      eventAction: event.action,
      sourceRepository: env.GITHUB_REPOSITORY,
    });
    if (event.release?.draft !== false || event.release?.prerelease !== false ||
        env.GITHUB_REF !== 'refs/tags/' + version) {
      throw new Error('Only a matching, published, non-prerelease tag is eligible.');
    }
  }
  validateVersion(version);
  const destination = mode === 'dispatch' ? directReceiver(env) : null;
  const latest = await source.request(source.path('releases/tags/' + encodeURIComponent(version)));
  if (latest?.tag_name !== version || latest.draft !== false || latest.prerelease !== false ||
      !Number.isSafeInteger(latest.id) || latest.id <= 0 ||
      typeof latest.published_at !== 'string' || !Number.isFinite(Date.parse(latest.published_at)) ||
      (manual ? latest.id !== 445702174 : event.release.id !== latest.id)) {
    throw new Error('The tagged release is not a current published release.');
  }
  const sourceRef = 'refs/tags/' + version;
  const payload = createReleasePayload({ sourceRef, version });
  await checkCurrentHead(source, env);
  if (mode === 'verify') return { status: 'verified', payload };
  const client = createGitHubDispatchClient({
    token: env.GTAVMM_RELEASE_DISPATCH_TOKEN,
    expectedDestinationRepository: destination.repository,
    fetchImpl,
  });
  // A renamed or transferred repository must not inherit this delivery authorization.
  const response = await (fetchImpl ?? globalThis.fetch)('https://api.github.com/repos/' + destination.repository, {
    method: 'GET',
    redirect: 'error',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + env.GTAVMM_RELEASE_DISPATCH_TOKEN,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.status !== 200) throw new Error('Receiver identity is unavailable.');
  const receiver = await response.json();
  if (receiver?.id !== destination.id || receiver.full_name !== destination.repository || receiver.private !== true ||
      receiver.owner?.login !== OWNER || receiver.owner.id !== OWNER_ID || receiver.default_branch !== 'main') {
    throw new Error('Unapproved receiver identity or visibility.');
  }
  await checkCurrentHead(source, env);
  await dispatchPublishedRelease({
    sourceRepository: SOURCE_REPOSITORY,
    destinationRepository: destination.repository,
    expectedOwner: OWNER,
    allowedDestinations: [destination.repository],
    sourceRef,
    version,
    client,
  });
  return { status: 'dispatched', payload };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const env = process.env;
    const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
    const source = new GitHubApiClient({ repository: SOURCE_REPOSITORY, token: env.GITHUB_TOKEN });
    const result = await runReleaseNotice({ event, env, source });
    console.log(result.status, result.payload.version, result.payload.event_id, env.GTAVMM_CHECKOUT_SHA);
  } catch {
    console.error('Release verification or delivery failed. Inspect the source, release and destination settings.');
    process.exitCode = 1;
  }
}
