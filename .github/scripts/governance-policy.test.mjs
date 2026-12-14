// OpenAI-Codex
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { compareGovernanceSettings } from './governance-policy.mjs';
import { buildAutomationTask } from './community-automation.mjs';
import { createReleasePayload, createDispatchRequest, validateDestinationTrust } from './release-dispatch/release-dispatch.mjs';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const ownerText = await read('CODEOWNERS');
const sha = 'a'.repeat(40);

function snapshot() {
  return {
    repository: {
      full_name: repository,
      default_branch: 'Source_Code',
      security_and_analysis: {
        secret_scanning: { status: 'enabled' },
        secret_scanning_push_protection: { status: 'enabled' },
      },
    },
    branch: { name: 'Source_Code', protected: true, commit: { sha } },
    protection: {
      required_status_checks: {
        strict: true,
        checks: [{ context: 'build-and-test (windows-latest)', app_id: 15368 }],
      },
      enforce_admins: { enabled: true },
      allow_force_pushes: { enabled: false },
      allow_deletions: { enabled: false },
      required_pull_request_reviews: null,
    },
    codeOwners: { revision: sha, text: ownerText, ownerHasWriteAccess: true, independentOwnerAvailable: false },
  };
}

test('the proposed routes match the policy without requiring the author to approve their own PR', () => {
  const input = snapshot();
  const copy = structuredClone(input);
  assert.deepEqual(compareGovernanceSettings(input).counts, { pass: 11, gap: 0, unknown: 0 });
  assert.deepEqual(input, copy);
  input.protection.required_pull_request_reviews = { require_code_owner_reviews: true };
  assert.equal(compareGovernanceSettings(input).results.independentReviewIfRequired, 'gap');
  input.codeOwners.independentOwnerAvailable = true;
  assert.equal(compareGovernanceSettings(input).results.independentReviewIfRequired, 'pass');
});

test('a different repository, branch or incomplete revision is rejected', () => {
  for (const mutate of [
    s => { s.repository.full_name = 'someone/else'; },
    s => { s.repository.default_branch = 'other'; },
    s => { s.branch.name = 'other'; },
    s => { s.branch.commit.sha = 'abc'; },
    s => { s.branch.commit.sha = [sha]; },
  ]) {
    const input = snapshot();
    mutate(input);
    assert.throws(() => compareGovernanceSettings(input), /target repository/);
  }
});

test('an inaccessible setting stays unknown and is never substituted with a default', () => {
  const input = snapshot();
  delete input.repository.security_and_analysis;
  delete input.protection;
  delete input.codeOwners;
  const { counts, results } = compareGovernanceSettings(input);
  assert.equal(results.secretScanning, 'unknown');
  assert.equal(results.pushProtection, 'unknown');
  assert.equal(results.ownerRoutes, 'unknown');
  assert.equal(results.requiredActionsCheck, 'unknown');
  assert.deepEqual(counts, { pass: 1, gap: 0, unknown: 10 });
});

test('scanning, protected checks, force pushes, deletions and administrator coverage are independent', () => {
  const input = snapshot();
  input.repository.security_and_analysis.secret_scanning_push_protection.status = 'disabled';
  input.protection.required_status_checks.strict = false;
  input.protection.allow_force_pushes.enabled = true;
  input.protection.allow_deletions.enabled = true;
  input.protection.enforce_admins.enabled = false;
  const { results } = compareGovernanceSettings(input);
  assert.equal(results.secretScanning, 'pass');
  for (const key of ['pushProtection', 'strictChecks', 'forcePushBlocked', 'deletionsBlocked', 'adminsCovered']) {
    assert.equal(results[key], 'gap', key);
  }
});

test('the required CI context must have one binding to the GitHub Actions app', () => {
  const s = snapshot();
  const required = s.protection.required_status_checks;
  const [match] = required.checks;
  for (const checks of [[], [match, match], [{ ...match, app_id: -1 }], [{ ...match, context: 'other' }]]) {
    required.checks = checks;
    assert.equal(compareGovernanceSettings(s).results.requiredActionsCheck, 'gap');
  }
  delete required.checks;
  required.contexts = [match.context];
  assert.equal(compareGovernanceSettings(s).results.requiredActionsCheck, 'unknown');
});

test('CODEOWNERS must match the observed base revision, routes and write access', () => {
  const input = snapshot();
  input.codeOwners.revision = 'b'.repeat(40);
  assert.equal(compareGovernanceSettings(input).results.ownerRoutes, 'unknown');
  input.codeOwners.revision = sha;
  input.codeOwners.ownerHasWriteAccess = false;
  for (const text of ['', ownerText.replace('@KingsleyHK0323', '@unknown'), ownerText + '\n* @another-user']) {
    input.codeOwners.text = text;
    const { results } = compareGovernanceSettings(input);
    assert.equal(results.ownerRoutes, 'gap');
    assert.equal(results.ownerWriteAccess, 'gap');
  }
});

test('the deferred workflows stay outside the registered set with immutable action references', async () => {
  const registered = await readdir(new URL('../workflows/', import.meta.url));
  for (const file of registered.filter(file => /\.ya?ml$/.test(file))) {
    assert.doesNotMatch(await read('workflows/' + file), /RELEASE_DISPATCH_ENABLED|GTAVMM_ENABLE_PROJECT_SYNC|^\s*repository_dispatch:/m);
  }
  for (const file of ['release-dispatch', 'repository-dispatch-receiver', 'community-project-sync']) {
    const text = await read('examples/' + file + '.yml.example');
    assert.match(text, /persist-credentials: false/);
    assert.doesNotMatch(text, /pull_request\.head|^\s*[\w-]+:\s*write\s*$|\\\$\{\{/m);
    const actions = [...text.matchAll(/^\s*-\s+uses:\s+(\S+)/gm)].map(m => m[1]);
    assert.equal(actions.length, 2);
    for (const action of actions) assert.match(action, /^actions\/(checkout|setup-node)@[a-f0-9]{40}$/);
  }
});

test('dispatch templates gate both sides and share the stable payload contract', async () => {
  const sender = await read('examples/release-dispatch.yml.example');
  const receiver = await read('examples/repository-dispatch-receiver.yml.example');
  assert.match(sender, /types: \[published\]/);
  assert.match(sender, /vars\.RELEASE_DISPATCH_ENABLED == 'true'/);
  assert.match(sender, /ref: refs\/heads\/Source_Code/);
  assert.match(sender, /environment: release-dispatch/);
  assert.match(sender, /node \.github\/scripts\/release-dispatch\/send-release-dispatch\.mjs/);
  assert.match(receiver, /vars\.RELEASE_DISPATCH_RECEIVE_ENABLED == 'true'/);
  assert.match(receiver, /String\(event\.sender\.id\) !== env\.RELEASE_DISPATCH_SENDER_ID/);
  assert.match(receiver, /createDispatchRequest\(event\.client_payload\)/);
  assert.doesNotMatch(receiver, /secrets\.|GITHUB_TOKEN|fetch\(/);
  assert.throws(() => validateDestinationTrust({ sourceRepository: repository }), /not configured/);
  const payload = createReleasePayload({ version: 'v1.0.0', sourceRef: 'refs/tags/v1.0.0' });
  assert.equal(createDispatchRequest(payload).event_type, 'gtavmm.release-published');
  assert.throws(() => createDispatchRequest({ ...payload, event_id: 'mismatch' }), /Stable event ID/);
});

test('project template pins the trusted branch and requires every board field and both switches', async () => {
  const text = await read('examples/community-project-sync.yml.example');
  assert.match(text, /github\.event\.pull_request\.merged == true/);
  assert.match(text, /ref: refs\/heads\/Source_Code/);
  assert.match(text, /environment: project-sync/);
  assert.match(text, /node \.github\/scripts\/community-automation\.mjs project/);
  for (const key of ['ID', 'STATUS_FIELD_ID', 'STATUS_FIELD_NAME', 'TODO_OPTION_ID', 'TODO_OPTION_NAME',
    'DONE_OPTION_ID', 'DONE_OPTION_NAME']) {
    const variable = 'GTAVMM_PROJECT_' + key;
    assert.ok(text.includes('vars.' + variable + " != ''"));
    assert.ok(text.includes(variable + ': $' + '{{ vars.' + variable + ' }}'));
  }
  const env = { GITHUB_REPOSITORY: repository, GITHUB_EVENT_NAME: 'issues' };
  for (const key of ['GTAVMM_ENABLE_COMMUNITY_AUTOMATION', 'GTAVMM_ENABLE_PROJECT_SYNC']) {
    assert.ok(text.includes('vars.' + key + " == 'true'"));
    env[key] = 'true';
    assert.equal(buildAutomationTask('project', {}, env).options.enabled, false);
  }
});
