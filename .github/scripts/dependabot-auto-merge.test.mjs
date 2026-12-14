// OpenAI-Codex
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  branchProtectionAllowsAutoMerge,
  GitHubApiClient,
  inspectNpmPatch,
  parsePackageAllowlist,
  runDependabotAutoMerge,
} from './dependabot-auto-merge.mjs';

const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const baseSha = 'a'.repeat(40);
const headSha = 'b'.repeat(40);
const integrity = byte => 'sha512-' + Buffer.alloc(64, byte).toString('base64');

function lock(version, byte) {
  return {
    name: 'gtavmm-app',
    version: '1.0.0',
    lockfileVersion: 3,
    packages: {
      '': { name: 'gtavmm-app', version: '1.0.0', dependencies: { lodash: '^1.2.' + (version.endsWith('4') ? '4' : '3') } },
      'node_modules/lodash': {
        name: 'lodash',
        version,
        resolved: `https://registry.npmjs.org/lodash/-/lodash-${version}.tgz`,
        integrity: integrity(byte),
        license: 'MIT',
      },
    },
  };
}

const beforeManifest = { name: 'gtavmm-app', version: '1.0.0', dependencies: { lodash: '^1.2.3' } };
const afterManifest = { name: 'gtavmm-app', version: '1.0.0', dependencies: { lodash: '^1.2.4' } };
const beforeLock = lock('1.2.3', 1);
const afterLock = lock('1.2.4', 2);
const allowlist = ['lodash'];

function branchProtection(appId = 15368) {
  return {
    required_status_checks: {
      strict: true,
      contexts: ['build-and-test (windows-latest)'],
      checks: [{ context: 'build-and-test (windows-latest)', app_id: appId }],
    },
    enforce_admins: { enabled: true },
    allow_force_pushes: { enabled: false },
    allow_deletions: { enabled: false },
  };
}

const workflowRun = {
  id: 501,
  name: 'CI',
  workflow_id: 73,
  event: 'pull_request',
  status: 'completed',
  conclusion: 'success',
  repository: { full_name: repository },
  head_repository: { full_name: repository },
  head_sha: headSha,
  pull_requests: [{
    number: 56,
    head: { sha: headSha },
    base: { ref: 'Source_Code', sha: baseSha },
  }],
};
const workflow = { id: 73, name: 'CI', path: '.github/workflows/ci.yml' };
const pullRequest = {
  number: 56,
  node_id: 'PR_node_56',
  state: 'open',
  draft: false,
  user: { login: 'dependabot[bot]', type: 'Bot' },
  base: { ref: 'Source_Code', sha: baseSha, repo: { full_name: repository } },
  head: { ref: 'dependabot/npm_and_yarn/lodash-1.2.4', sha: headSha, repo: { full_name: repository } },
  auto_merge: null,
};
const latestCi = {
  workflow_id: 73,
  event: 'pull_request',
  status: 'completed',
  conclusion: 'success',
  head_sha: headSha,
  repository: { full_name: repository },
  head_repository: { full_name: repository },
  pull_requests: [{
    number: 56,
    head: { sha: headSha },
    base: { ref: 'Source_Code', sha: baseSha },
  }],
};

function fakeClient(overrides = {}) {
  const writes = [];
  let prRead = 0;
  let repositoryRead = 0;
  let protectionRead = 0;
  let ciRead = 0;
  const client = {
    writes,
    async getWorkflowRun() { return structuredClone(workflowRun); },
    async getWorkflow() { return structuredClone(workflow); },
    async getRepository() { repositoryRead += 1; return structuredClone(overrides.repo ?? { full_name: repository, allow_auto_merge: true }); },
    async getPullRequest() { prRead += 1; return structuredClone(overrides.pr?.(prRead) ?? pullRequest); },
    async getBranchProtection() { protectionRead += 1; return structuredClone(overrides.protection?.(protectionRead) ?? branchProtection()); },
    async listPullRequestCommits() {
      return [{ sha: headSha, author: { login: 'dependabot[bot]' }, commit: { verification: { verified: true, reason: 'valid' } } }];
    },
    async listPullRequestFiles() {
      return [
        { filename: 'crates/gtavmm-app/package.json', status: 'modified' },
        { filename: 'crates/gtavmm-app/package-lock.json', status: 'modified' },
      ];
    },
    async getFileContents(filePath, ref) {
      const oldSide = ref === baseSha;
      if (filePath.endsWith('package.json')) return JSON.stringify(oldSide ? beforeManifest : afterManifest);
      if (filePath.endsWith('package-lock.json')) return JSON.stringify(oldSide ? beforeLock : afterLock);
      throw new Error('Unexpected file request.');
    },
    async getLatestCiRun() { ciRead += 1; return structuredClone(overrides.ci?.(ciRead) ?? latestCi); },
    async enableAutoMerge(input) { writes.push(input); return true; },
    reads() { return { prRead, repositoryRead, protectionRead, ciRead }; },
  };
  return Object.assign(client, overrides.client ?? {});
}

async function run(client, options = {}) {
  return runDependabotAutoMerge(client, {
    enabled: true,
    repository,
    event: { workflow_run: { id: 501 } },
    allowlist,
    policyReadAvailable: true,
    ...options,
  });
}

test('parses a strict allowlist and accepts exactly one trusted npm patch', () => {
  assert.deepEqual(parsePackageAllowlist('lodash, @scope/pkg'), ['lodash', '@scope/pkg']);
  assert.equal(parsePackageAllowlist('lodash, lodash'), null);
  assert.deepEqual(parsePackageAllowlist('  '), []);
  assert.deepEqual(inspectNpmPatch({ beforeManifest, afterManifest, beforeLock, afterLock, allowedPackages: allowlist }), {
    section: 'dependencies', name: 'lodash', from: '^1.2.3', to: '^1.2.4',
  });
});

test('rejects an untrusted tarball route, version, registry, or malformed SHA-512 integrity', () => {
  const invalidCases = [
    entry => { entry.resolved = 'https://registry.npmjs.org/evil/lodash/-/lodash-1.2.4.tgz'; },
    entry => { entry.resolved += '?redirect=1'; },
    entry => { entry.resolved = 'https://evil.example/lodash/-/lodash-1.2.4.tgz'; },
    entry => { entry.integrity = 'sha512-not-a-valid-digest'; },
    entry => { entry.version = '1.2.5'; },
  ];
  for (const invalidate of invalidCases) {
    const invalid = structuredClone(afterLock);
    invalidate(invalid.packages['node_modules/lodash']);
    assert.equal(inspectNpmPatch({ beforeManifest, afterManifest, beforeLock, afterLock: invalid, allowedPackages: allowlist }), null);
  }
});

test('requires the exact trusted CI check identity and effective protections', () => {
  assert.equal(branchProtectionAllowsAutoMerge(branchProtection(15368)), true);
  for (const appId of [900, -1, null]) assert.equal(branchProtectionAllowsAutoMerge(branchProtection(appId)), false);
  assert.equal(branchProtectionAllowsAutoMerge({ ...branchProtection(), required_status_checks: { strict: true, checks: [], contexts: ['build-and-test (windows-latest)'] } }), false);
  assert.equal(branchProtectionAllowsAutoMerge({ ...branchProtection(), required_status_checks: { ...branchProtection().required_status_checks, checks: [] } }), false);
  assert.equal(branchProtectionAllowsAutoMerge({ ...branchProtection(), enforce_admins: { enabled: false } }), false);
});

test('disabled or policy-read-incomplete candidates make zero API writes', async () => {
  const disabledClient = { getWorkflowRun: async () => { throw new Error('must not read'); } };
  assert.deepEqual(await runDependabotAutoMerge(disabledClient, { enabled: false }), { status: 'disabled', writes: 0 });
  const missingPolicy = fakeClient();
  assert.equal((await run(missingPolicy, { policyReadAvailable: false })).status, 'blocked-missing-policy-read-access');
  assert.equal(missingPolicy.writes.length, 0);
  const emptyAllowlist = fakeClient();
  assert.equal((await run(emptyAllowlist, { allowlist: [] })).status, 'blocked-invalid-or-empty-allowlist');
  assert.equal(emptyAllowlist.writes.length, 0);
});

test('creates only a native expected-head auto-merge request for the qualified patch', async () => {
  const client = fakeClient();
  const result = await run(client);
  assert.equal(result.status, 'native-auto-merge-requested');
  assert.equal(result.writes, 1);
  assert.deepEqual(client.writes, [{ pullRequestId: 'PR_node_56', expectedHeadOid: headSha, mergeMethod: 'SQUASH' }]);
});

test('fails closed on an untrusted workflow, pull request, files, or package', async () => {
  const wrongWorkflow = fakeClient({ client: {
    async getWorkflow() { return { id: 73, name: 'CI', path: '.github/workflows/untrusted.yml' }; },
  } });
  assert.equal((await run(wrongWorkflow)).status, 'blocked-untrusted-ci-workflow');
  assert.equal(wrongWorkflow.writes.length, 0);

  const draft = fakeClient({ pr: () => ({ ...pullRequest, draft: true }) });
  assert.equal((await run(draft)).status, 'blocked-ineligible-or-stale-pull-request');
  const wrongBase = fakeClient({ pr: () => ({ ...pullRequest, base: { ...pullRequest.base, ref: 'main' } }) });
  assert.equal((await run(wrongBase)).status, 'blocked-ineligible-or-stale-pull-request');
  const badRepoSetting = fakeClient({ repo: { full_name: repository, allow_auto_merge: false } });
  assert.equal((await run(badRepoSetting)).status, 'blocked-repository-auto-merge-disabled');

  const extraFile = fakeClient({ client: {
    async listPullRequestFiles() {
      return [
        { filename: 'crates/gtavmm-app/package.json', status: 'modified' },
        { filename: 'crates/gtavmm-app/package-lock.json', status: 'modified' },
        { filename: '.github/workflows/ci.yml', status: 'modified' },
      ];
    },
  } });
  assert.equal((await run(extraFile)).status, 'blocked-unsafe-or-unsupported-diff');
  assert.equal(extraFile.writes.length, 0);
});

test('final rechecks reject a replaced head, relaxed protection, or stale CI', async () => {
  const replacedHead = fakeClient({ pr: count => count === 1 ? pullRequest : {
    ...pullRequest,
    head: { ...pullRequest.head, sha: 'c'.repeat(40) },
  } });
  assert.equal((await run(replacedHead)).status, 'blocked-final-pull-request-recheck');
  assert.equal(replacedHead.writes.length, 0);

  const relaxedProtection = fakeClient({ protection: count => count === 1 ? branchProtection() : branchProtection(900) });
  assert.equal((await run(relaxedProtection)).status, 'blocked-final-policy-recheck');
  assert.equal(relaxedProtection.writes.length, 0);

  const staleCi = fakeClient({ ci: count => count === 1 ? latestCi : { ...latestCi, conclusion: 'failure' } });
  assert.equal((await run(staleCi)).status, 'blocked-final-ci-recheck');
  assert.equal(staleCi.writes.length, 0);
});

test('CI event and latest runs must bind the PR number, exact head, base ref, and base SHA', async () => {
  const staleEventBase = fakeClient({ client: {
    async getWorkflowRun() {
      return {
        ...workflowRun,
        pull_requests: [{ number: 56, head: { sha: headSha }, base: { ref: 'Source_Code', sha: 'c'.repeat(40) } }],
      };
    },
  } });
  assert.equal((await run(staleEventBase)).status, 'blocked-stale-ci-event-pull-request');
  assert.equal(staleEventBase.writes.length, 0);

  const staleInitialCi = fakeClient({ ci: () => ({
    ...latestCi,
    pull_requests: [{ number: 56, head: { sha: headSha }, base: { ref: 'Source_Code', sha: 'c'.repeat(40) } }],
  }) });
  assert.equal((await run(staleInitialCi)).status, 'blocked-latest-ci-not-successful');
  assert.equal(staleInitialCi.writes.length, 0);

  const missingPullRequestShas = fakeClient({ client: {
    async getWorkflowRun() {
      return { ...workflowRun, pull_requests: [{ number: 56 }] };
    },
  } });
  assert.equal((await run(missingPullRequestShas)).status, 'blocked-untrusted-ci-event');
  assert.equal(missingPullRequestShas.writes.length, 0);

  const staleFinalCi = fakeClient({ ci: count => count === 1 ? latestCi : ({
    ...latestCi,
    pull_requests: [{ number: 56, head: { sha: headSha }, base: { ref: 'Source_Code', sha: 'c'.repeat(40) } }],
  }) });
  assert.equal((await run(staleFinalCi)).status, 'blocked-final-ci-recheck');
  assert.equal(staleFinalCi.writes.length, 0);
});

test('REST root path avoids redirect and GraphQL verifies the native merge response schema', async () => {
  const requests = [];
  let graphResponse = {
    enablePullRequestAutoMerge: {
      pullRequest: { id: 'PR_node_56', number: 56, autoMergeRequest: { mergeMethod: 'SQUASH' } },
    },
  };
  const client = new GitHubApiClient({
    repository, token: 'fake-write-token', policyToken: 'fake-read-token',
    fetchImpl: async (url, options) => {
      requests.push({ url: String(url), options });
      return {
        ok: true, status: 200,
        async json() { return { data: graphResponse }; },
      };
    },
  });
  assert.equal(client.path(''), '/repos/' + repository);
  await client.getRepository();
  assert.equal(new URL(requests[0].url).pathname, '/repos/' + repository);
  assert.equal(await client.enableAutoMerge({ pullRequestId: 'PR_node_56', expectedHeadOid: headSha, mergeMethod: 'SQUASH' }), true);
  const body = JSON.parse(requests[1].options.body);
  assert.match(body.query, /autoMergeRequest\s*\{\s*mergeMethod\s*\}/);
  assert.doesNotMatch(body.query, /autoMergeRequest\s*\{\s*id\s*\}/);
  assert.equal(body.variables.input.expectedHeadOid, headSha);
  graphResponse = { enablePullRequestAutoMerge: { pullRequest: { id: 'OTHER', autoMergeRequest: { mergeMethod: 'SQUASH' } } } };
  assert.equal(await client.enableAutoMerge({ pullRequestId: 'PR_node_56', expectedHeadOid: headSha, mergeMethod: 'SQUASH' }), false);
});
