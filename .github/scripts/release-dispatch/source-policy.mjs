// OpenAI-Codex_CICD
// Shared, read-only source identity checks for optional integrations.
import { SOURCE_REPOSITORY } from './release-dispatch.mjs';

export const OWNER = 'KingsleyHK0323';
export const OWNER_ID = 157894869;
export const SOURCE_ID = 1261155644;
export const BRANCH = 'Source_Code';
export const BASE_REF = 'refs/heads/' + BRANCH;

export function checkSource(event, env) {
  if (env.GITHUB_REPOSITORY !== SOURCE_REPOSITORY || event.repository?.full_name !== SOURCE_REPOSITORY ||
      event.repository?.owner?.login !== OWNER || event.repository.owner.id !== OWNER_ID ||
      event.repository.id !== SOURCE_ID || event.repository.default_branch !== BRANCH ||
      typeof env.GTAVMM_CHECKOUT_SHA !== 'string' ||
      !/^[0-9a-f]{40}$/.test(env.GTAVMM_CHECKOUT_SHA ?? '')) {
    throw new Error('Unexpected repository or checkout identity.');
  }
  if (env.GITHUB_EVENT_NAME === 'workflow_dispatch' && (
    env.GITHUB_REF !== BASE_REF || env.GITHUB_SHA !== env.GTAVMM_CHECKOUT_SHA ||
    env.GITHUB_ACTOR !== OWNER || env.GITHUB_TRIGGERING_ACTOR !== OWNER ||
    event.sender?.login !== OWNER || event.sender?.id !== event.repository.owner.id ||
    !Number.isSafeInteger(event.sender?.id) || event.sender.id <= 0)) {
    throw new Error('Manual verification requires the owner and exact Source_Code revision.');
  }
}

export async function checkCurrentHead(client, env) {
  const ref = await client.request(client.path('git/ref/heads/' + BRANCH));
  if (ref?.ref !== BASE_REF || ref.object?.type !== 'commit' || ref.object.sha !== env.GTAVMM_CHECKOUT_SHA) {
    throw new Error('Source_Code changed or could not be confirmed.');
  }
}
