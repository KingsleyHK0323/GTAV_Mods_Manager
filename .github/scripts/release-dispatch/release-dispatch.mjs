// OpenAI-Codex
// Pure payload validation and dispatch orchestration for the release notice.

import { createHash } from 'node:crypto';

export const SOURCE_REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
export const EVENT_TYPE = 'gtavmm.release-published';
export const EVENT_ID_PREFIX = 'sha256:';

const VERSION_PATTERN = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const REPOSITORY_PATTERN = /^([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)\/([A-Za-z0-9][A-Za-z0-9._-]*)$/;

export function assertSenderExecutionAllowed({ enabled, eventName, eventAction, sourceRepository }) {
  if (enabled !== 'true') throw new Error('Sender is disabled unless RELEASE_DISPATCH_ENABLED is exactly true.');
  if (eventName !== 'release' || eventAction !== 'published') {
    throw new Error('Sender accepts only the release/published event.');
  }
  if (sourceRepository !== SOURCE_REPOSITORY) throw new Error('Sender workflow is not running in the fixed source repository.');
}

export function validateVersion(version) {
  if (typeof version !== 'string' || version.length > 128) throw new Error('Release version is invalid.');
  const match = version.match(VERSION_PATTERN);
  if (!match) throw new Error('Release version must be a v-prefixed semantic version.');
  if (match[4]) {
    for (const identifier of match[4].split('.')) {
      if (/^\d+$/.test(identifier) && identifier.length > 1 && identifier.startsWith('0')) {
        throw new Error('Numeric prerelease identifiers cannot have leading zeroes.');
      }
    }
  }
  return version;
}

function parseRepository(repository) {
  if (typeof repository !== 'string' || repository.length > 200) throw new Error('Repository name is not configured.');
  const match = repository.match(REPOSITORY_PATTERN);
  if (!match) throw new Error('Repository name must be an exact owner/repository pair.');
  return { owner: match[1], name: match[2] };
}

function normalizeRepository(repository) {
  const { owner, name } = parseRepository(repository);
  return `${owner.toLowerCase()}/${name.toLowerCase()}`;
}

function parseAllowedDestinations(allowedDestinations) {
  const values = Array.isArray(allowedDestinations)
    ? allowedDestinations
    : typeof allowedDestinations === 'string' && allowedDestinations.trim()
      ? allowedDestinations.split(',')
      : [];
  const entries = values.map((value) => typeof value === 'string' ? value.trim() : '');
  if (entries.length === 0 || entries.some((value) => value === '')) {
    throw new Error('The explicit destination allowlist is empty or malformed.');
  }
  return entries;
}

export function validateDestinationTrust({ sourceRepository, destinationRepository, expectedOwner, allowedDestinations }) {
  if (sourceRepository !== SOURCE_REPOSITORY) throw new Error('Source repository is not trusted.');
  const destination = parseRepository(destinationRepository);
  const owner = typeof expectedOwner === 'string' ? expectedOwner.trim() : '';
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(owner)) {
    throw new Error('The fixed destination owner is not configured.');
  }
  if (destination.owner.toLowerCase() !== owner.toLowerCase()) {
    throw new Error('Destination owner does not match the fixed expected owner.');
  }
  if (normalizeRepository(destinationRepository) === normalizeRepository(sourceRepository)) {
    throw new Error('The dispatch destination must be a different repository from the source.');
  }
  const allowlist = parseAllowedDestinations(allowedDestinations);
  for (const entry of allowlist) {
    const allowed = parseRepository(entry);
    if (allowed.owner.toLowerCase() !== owner.toLowerCase()) {
      throw new Error('Every allowlist entry must belong to the fixed expected owner.');
    }
  }
  if (!allowlist.some((entry) => normalizeRepository(entry) === normalizeRepository(destinationRepository))) {
    throw new Error('Destination repository is not in the explicit allowlist.');
  }
  return destinationRepository;
}

export function createEventId({ sourceRepository = SOURCE_REPOSITORY, sourceRef, version }) {
  if (sourceRepository !== SOURCE_REPOSITORY) throw new Error('Source repository is not trusted.');
  validateVersion(version);
  if (sourceRef !== `refs/tags/${version}`) throw new Error('Source ref must exactly match the release tag.');
  const material = ['gtavmm-release-event-v1', sourceRepository, sourceRef, version].join('\n');
  return `${EVENT_ID_PREFIX}${createHash('sha256').update(material, 'utf8').digest('hex')}`;
}

export function createReleasePayload({ sourceRepository = SOURCE_REPOSITORY, sourceRef, version }) {
  const eventId = createEventId({ sourceRepository, sourceRef, version });
  return Object.freeze({ source_ref: sourceRef, version, event_id: eventId });
}

export function createDispatchRequest(payload) {
  if (!payload || Object.getPrototypeOf(payload) !== Object.prototype) throw new Error('Release payload must be a plain object.');
  const keys = Object.keys(payload).sort();
  if (keys.join(',') !== 'event_id,source_ref,version') throw new Error('Release payload must contain exactly source_ref, version, and event_id.');
  const expected = createReleasePayload({ sourceRef: payload.source_ref, version: payload.version });
  if (payload.event_id !== expected.event_id) throw new Error('Stable event ID does not match the release identity.');
  return Object.freeze({ event_type: EVENT_TYPE, client_payload: expected });
}

export async function dispatchPublishedRelease({
  sourceRepository,
  destinationRepository,
  expectedOwner,
  allowedDestinations,
  sourceRef,
  version,
  client,
}) {
  validateDestinationTrust({ sourceRepository, destinationRepository, expectedOwner, allowedDestinations });
  if (!client || typeof client.dispatch !== 'function') throw new Error('A dispatch client is required.');
  const payload = createReleasePayload({ sourceRepository, sourceRef, version });
  const request = createDispatchRequest(payload);
  const response = await client.dispatch({ destinationRepository, request });
  if (!response || response.status !== 204) {
    const status = Number.isInteger(response?.status) ? response.status : 'unknown';
    throw new Error(`Repository dispatch failed with HTTP status ${status}.`);
  }
  return Object.freeze({ destinationRepository, eventType: EVENT_TYPE, payload });
}
