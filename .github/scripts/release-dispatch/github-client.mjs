// OpenAI-Codex
// Fixed-host GitHub repository_dispatch adapter. Tests inject a fake fetch function.

import { createDispatchRequest, EVENT_TYPE } from './release-dispatch.mjs';

const API_ORIGIN = 'https://api.github.com';
export const REQUEST_TIMEOUT_MS = 15_000;

function splitRepository(repository) {
  const match = typeof repository === 'string'
    ? repository.match(/^([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)\/([A-Za-z0-9][A-Za-z0-9._-]*)$/)
    : null;
  if (!match) throw new Error('GitHub API destination must be a configured owner/repository pair.');
  return { owner: match[1], name: match[2] };
}

export function createGitHubDispatchClient({ token, expectedDestinationRepository, fetchImpl = globalThis.fetch }) {
  const expected = splitRepository(expectedDestinationRepository);
  if (typeof token !== 'string' || token.length === 0 || token.length > 8192 || /[\s\u0000-\u001f\u007f]/u.test(token)) {
    throw new Error('Dispatch token is missing or contains whitespace/control characters.');
  }
  if (typeof fetchImpl !== 'function') throw new Error('A fetch implementation is required.');

  return Object.freeze({
    async dispatch({ destinationRepository, request }) {
      const actual = splitRepository(destinationRepository);
      if (`${actual.owner}/${actual.name}`.toLowerCase() !== `${expected.owner}/${expected.name}`.toLowerCase()) {
        throw new Error('GitHub API destination differs from the fixed client destination.');
      }
      const validatedRequest = createDispatchRequest(request?.client_payload);
      if (request?.event_type !== EVENT_TYPE) throw new Error('Repository dispatch event type is not trusted.');
      const body = JSON.stringify(validatedRequest);
      const url = new URL(`/repos/${expected.owner}/${expected.name}/dispatches`, API_ORIGIN);
      if (url.origin !== API_ORIGIN) throw new Error('GitHub API host validation failed.');

      const response = await fetchImpl(url, {
        method: 'POST',
        redirect: 'error',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response || response.status !== 204) {
        const status = Number.isInteger(response?.status) ? response.status : 'unknown';
        throw new Error(`Repository dispatch API returned HTTP status ${status}.`);
      }
      return { status: 204 };
    },
  });
}
