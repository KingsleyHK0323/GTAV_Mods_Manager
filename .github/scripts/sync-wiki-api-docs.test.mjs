// OpenAI-Codex: Check Wiki write boundaries with pure configuration functions.
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateWikiBranch, validateWikiSyncContext, wikiCloneUrl, wikiPushArgs } from './sync-wiki-api-docs.mjs';

test('requires the exact repository, protected Source_Code ref, manual event, flag and scoped token', () => {
  const valid = {
    repository: 'KingsleyHK0323/GTAV_Mods_Manager', ref: 'refs/heads/Source_Code',
    eventName: 'workflow_dispatch', enabled: true, tokenAvailable: true,
  };
  assert.equal(validateWikiSyncContext(valid), true);
  for (const change of [
    { repository: 'attacker/repo' }, { ref: 'refs/heads/feature' }, { eventName: 'pull_request_target' },
    { enabled: false }, { tokenAvailable: false },
  ]) assert.equal(validateWikiSyncContext({ ...valid, ...change }), false);
});

test('fixes the Wiki remote and allows only a non-forced push to its cloned default branch', () => {
  assert.equal(wikiCloneUrl('KingsleyHK0323/GTAV_Mods_Manager'), 'https://github.com/KingsleyHK0323/GTAV_Mods_Manager.wiki.git');
  assert.deepEqual(wikiPushArgs('master'), ['push', 'origin', 'HEAD:refs/heads/master']);
  assert.deepEqual(wikiPushArgs('wiki/main'), ['push', 'origin', 'HEAD:refs/heads/wiki/main']);
  for (const branch of ['', '-option', '../main', 'x//y', 'branch\\name']) {
    assert.throws(() => validateWikiBranch(branch), /branch name is invalid/);
  }
  assert.throws(() => wikiCloneUrl('other/repo'), /not trusted/);
});
