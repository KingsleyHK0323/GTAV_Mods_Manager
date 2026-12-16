// OpenAI-Codex
// Verify the fixed public beta and protected source revision using read-only requests.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { GitHubApiClient } from '../community-automation.mjs';
import { OWNER, OWNER_ID, SOURCE_ID, BASE_REF, checkSource, checkCurrentHead } from './source-policy.mjs';

const SOURCE_REPOSITORY = OWNER + '/GTAV_Mods_Manager';
export const RELEASE_TAG = 'v1.0.0-beta';
const RELEASE_ID = 445702174;

export async function verifyPublishedRelease({ event, env, source }) {
  if (env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
      env.GTAVMM_REPOSITORY_ID !== String(SOURCE_ID) ||
      env.GTAVMM_OWNER_ID !== String(OWNER_ID)) {
    throw new Error('Release verification requires the trusted repository and manual event.');
  }
  if (!event?.inputs || Object.keys(event.inputs).length !== 1 || event.inputs.release_tag !== RELEASE_TAG) {
    throw new Error('Only the fixed published beta can be verified.');
  }
  checkSource(event, {
    ...env,
    GITHUB_TRIGGERING_ACTOR: env.GTAVMM_TRIGGERING_ACTOR,
  });
  if (env.GITHUB_REF !== BASE_REF || env.GITHUB_SHA !== env.GTAVMM_CHECKOUT_SHA ||
      typeof source?.path !== 'function' || typeof source?.request !== 'function') {
    throw new Error('The protected source revision or read-only API client is unavailable.');
  }

  const release = await source.request(source.path('releases/tags/' + encodeURIComponent(RELEASE_TAG)));
  if (release?.id !== RELEASE_ID || release.tag_name !== RELEASE_TAG || release.draft !== false ||
      release.prerelease !== false || typeof release.published_at !== 'string' ||
      !Number.isFinite(Date.parse(release.published_at))) {
    throw new Error('The fixed beta is not the expected published release.');
  }
  await checkCurrentHead(source, env);
  return { status: 'verified', releaseTag: RELEASE_TAG, releaseId: RELEASE_ID, sourceSha: env.GTAVMM_CHECKOUT_SHA };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const env = process.env;
    const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
    const source = new GitHubApiClient({ repository: SOURCE_REPOSITORY, token: env.GTAVMM_API_TOKEN });
    const result = await verifyPublishedRelease({ event, env, source });
    console.log('Verified ' + result.releaseTag + ' on the current protected Source_Code revision.');
  } catch {
    console.error('Release verification failed.');
    process.exitCode = 1;
  }
}
