// OpenAI-Codex

import { assertSenderExecutionAllowed, dispatchPublishedRelease } from './release-dispatch.mjs';
import { createGitHubDispatchClient } from './github-client.mjs';

async function main() {
  const sourceRepository = process.env.GITHUB_REPOSITORY ?? '';
  const sourceRef = process.env.RELEASE_SOURCE_REF ?? '';
  const version = process.env.RELEASE_VERSION ?? '';
  const destinationRepository = process.env.RELEASE_DISPATCH_DESTINATION_REPOSITORY ?? '';
  const expectedOwner = process.env.RELEASE_DISPATCH_TRUSTED_DESTINATION_OWNER ?? '';
  const allowedDestinations = process.env.RELEASE_DISPATCH_ALLOWED_DESTINATIONS ?? '';

  assertSenderExecutionAllowed({
    enabled: process.env.RELEASE_DISPATCH_ENABLED ?? '',
    eventName: process.env.GITHUB_EVENT_NAME ?? '',
    eventAction: process.env.RELEASE_EVENT_ACTION ?? '',
    sourceRepository,
  });
  const client = createGitHubDispatchClient({
    token: process.env.GTAVMM_RELEASE_DISPATCH_TOKEN ?? '',
    expectedDestinationRepository: destinationRepository,
  });
  const result = await dispatchPublishedRelease({
    sourceRepository,
    destinationRepository,
    expectedOwner,
    allowedDestinations,
    sourceRef,
    version,
    client,
  });
  process.stdout.write(`Sent ${result.eventType} with stable event ID ${result.payload.event_id}.\n`);
}

main().catch((error) => {
  process.stderr.write(`Release dispatch rejected: ${error.message}\n`);
  process.exitCode = 1;
});
