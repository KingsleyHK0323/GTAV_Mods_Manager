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
    name: 'Source_Code', protected: true, commit: { sha: baseSha }, protection: { enabled: true, required_status_checks: {
      strict: true,
      contexts: ['build-and-test (windows-latest)'],
      checks: [{ context: 'build-and-test (windows-latest)', app_id: appId }],
      enforcement_level: 'everyone',
    } },
  };
}

const checkNames = [
  'build-and-test (windows-latest)', 'Windows unsigned nsis', 'Linux unsigned deb', 'macOS unsigned dmg',
  'Analyze javascript-typescript', 'Analyze rust',
  ...['ubuntu-latest', 'windows-latest', 'macos-latest'].flatMap(os => [22, 24].map(node => `Helpers on ${os} with Node.js ${node}`)),
  'Core API documentation preview',
];
function headChecks() {
  return checkNames.map((name, index) => ({ id: index + 1, name, head_sha: headSha,
    app: { id: 15368, slug: 'github-actions' }, status: 'completed', conclusion: 'success' }));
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
const workflow = { id: 73, name: 'CI', path: '.github/workflows/ci.yml', state: 'active' };
const pullRequest = {
  number: 56,
  node_id: 'PR_node_56',
  state: 'open',
  draft: false,
  user: { id: 49699333, login: 'dependabot[bot]', type: 'Bot' },
  mergeable: true,
  mergeable_state: 'clean',
  base: { ref: 'Source_Code', sha: baseSha, repo: { full_name: repository } },
  head: { ref: 'dependabot/npm_and_yarn/lodash-1.2.4', sha: headSha, repo: { full_name: repository } },
  auto_merge: null,
};
const latestCi = {
  id: 501,
  run_attempt: 1,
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
    async getRepository() { repositoryRead += 1; return structuredClone(overrides.repo ?? { full_name: repository, default_branch: 'Source_Code', allow_auto_merge: true }); },
    async getPullRequest() { prRead += 1; return structuredClone(overrides.pr?.(prRead) ?? pullRequest); },
    async getBranch() { protectionRead += 1; return structuredClone(overrides.protection?.(protectionRead) ?? branchProtection()); },
    async compareCommits() { return { merge_base_commit: { sha: baseSha }, behind_by: 0, status: 'ahead' }; },
    async listHeadChecks() { return headChecks(); },
    async getBranchRules() { return []; },
    async listPullRequestCommits() {
      return [{ sha: headSha, author: { id: 49699333, login: 'dependabot[bot]', type: 'Bot' }, commit: { verification: { verified: true, reason: 'valid' } } }];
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
    async listCiJobs() { return [{
      id: 700, name: 'build-and-test (windows-latest)', run_id: 501, run_attempt: 1,
      head_sha: headSha, status: 'completed', conclusion: 'success',
    }]; },
    async mergePullRequest(number, input) { writes.push({ number, ...input }); return true; },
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
  for (const change of [
    branch => { branch.protected = false; },
    branch => { branch.protection.enabled = false; },
    branch => { branch.protection.required_status_checks.enforcement_level = 'non_admins'; },
    branch => { branch.protection.required_status_checks.checks = []; },
  ]) {
    const branch = branchProtection();
    change(branch);
    assert.equal(branchProtectionAllowsAutoMerge(branch), false);
  }
});

test('disabled, unreadable protection, or empty allowlist candidates make zero writes', async () => {
  const disabledClient = { getWorkflowRun: async () => { throw new Error('must not read'); } };
  assert.deepEqual(await runDependabotAutoMerge(disabledClient, { enabled: false }), { status: 'disabled', writes: 0 });
  const missingPolicy = fakeClient({ client: { async getBranch() { return null; } } });
  assert.equal((await run(missingPolicy)).status, 'blocked-base-protection-or-checks');
  assert.equal(missingPolicy.writes.length, 0);
  const emptyAllowlist = fakeClient();
  assert.equal((await run(emptyAllowlist, { allowlist: [] })).status, 'blocked-invalid-or-empty-allowlist');
  assert.equal(emptyAllowlist.writes.length, 0);
  const unknownRules = fakeClient({ client: { async getBranchRules() { return [{ type: 'required_status_checks' }]; } } });
  assert.equal((await run(unknownRules)).status, 'blocked-unverified-branch-rules');
  assert.deepEqual(unknownRules.writes, []);
});

test('merges only a qualified patch with the expected head SHA', async () => {
  const client = fakeClient();
  const result = await run(client);
  assert.equal(result.status, 'protected-merge-completed');
  assert.equal(result.writes, 1);
  assert.deepEqual(client.writes, [{ number: 56, sha: headSha, merge_method: 'squash' }]);
});

test('already mergeable and incomplete required checks cause no write', async () => {
  const blocked = fakeClient({ pr: () => ({ ...pullRequest, mergeable_state: 'blocked' }) });
  assert.deepEqual(await run(blocked), { status: 'blocked-mergeability-unknown-or-unsafe', writes: 0 });
  assert.deepEqual(blocked.writes, []);
  for (const jobs of [[], [{
    name: 'build-and-test (windows-latest)', run_id: 501, run_attempt: 1,
    head_sha: headSha, status: 'completed', conclusion: 'skipped',
  }]]) {
    const client = fakeClient({ client: { async listCiJobs() { return jobs; } } });
    assert.equal((await run(client)).status, 'blocked-latest-ci-not-successful');
    assert.deepEqual(client.writes, []);
  }
  const changed = fakeClient({ client: {
    async listCiJobs() {
      this.jobReads = (this.jobReads ?? 0) + 1;
      return [{ name: 'build-and-test (windows-latest)', run_id: 501, run_attempt: 1, head_sha: headSha,
        status: 'completed', conclusion: this.jobReads === 1 ? 'success' : 'failure' }];
    },
  } });
  assert.equal((await run(changed)).status, 'blocked-final-ci-recheck');
  assert.deepEqual(changed.writes, []);
});

test('branch protection uses the workflow token and fails closed when GitHub denies it', async () => {
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({ url: String(url), authorization: options.headers.Authorization });
    return { ok: false, status: 403 };
  };
  const client = new GitHubApiClient({ repository, token: 'fake-workflow-token', fetchImpl });
  await assert.rejects(client.getBranch('Source_Code'), /403/);
  assert.equal(requests[0].authorization, 'Bearer fake-workflow-token');
  assert.match(requests[0].url, /\/branches\/Source_Code$/);
});

test('a newer CI attempt without matching PR metadata blocks an older successful run', async () => {
  const runs = [
    { ...latestCi, run_number: 10, updated_at: '2026-01-01T00:00:00Z' },
    { ...latestCi, id: 502, run_number: 9, run_attempt: 2, updated_at: '2026-01-02T00:00:00Z', pull_requests: [] },
  ];
  const client = new GitHubApiClient({
    repository, token: 'fake-workflow-token',
    fetchImpl: async () => ({ ok: true, status: 200, async json() { return { workflow_runs: structuredClone(runs) }; } }),
  });
  assert.equal(await client.getLatestCiRun(73, headSha, 56), null);
  runs[1].updated_at = runs[0].updated_at;
  assert.equal(await client.getLatestCiRun(73, headSha, 56), null);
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
  const badRepoSetting = fakeClient({ repo: { full_name: repository, default_branch: 'Source_Code', allow_auto_merge: false } });
  assert.equal((await run(badRepoSetting)).status, 'protected-merge-completed');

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

test('rejects a bot login with an unverified Dependabot user ID or commit author', async () => {
  const spoofedPullRequest = fakeClient({ pr: () => ({ ...pullRequest, user: { ...pullRequest.user, id: 100 } }) });
  assert.equal((await run(spoofedPullRequest)).status, 'blocked-ineligible-or-stale-pull-request');
  assert.deepEqual(spoofedPullRequest.writes, []);
  const spoofedCommit = fakeClient({ client: { async listPullRequestCommits() {
    return [{ sha: headSha, author: { id: 100, login: 'dependabot[bot]', type: 'Bot' },
      commit: { verification: { verified: true, reason: 'valid' } } }];
  } } });
  assert.equal((await run(spoofedCommit)).status, 'blocked-untrusted-commit');
  assert.deepEqual(spoofedCommit.writes, []);
});

test('final rechecks reject a replaced head, relaxed protection, or stale CI', async () => {
  const replacedHead = fakeClient({ pr: count => count === 1 ? pullRequest : {
    ...pullRequest,
    head: { ...pullRequest.head, sha: 'c'.repeat(40) },
  } });
  assert.equal((await run(replacedHead)).status, 'blocked-final-pull-request-recheck');
  assert.equal(replacedHead.writes.length, 0);

  const relaxedProtection = fakeClient({ protection: count => count === 1 ? branchProtection() : branchProtection(900) });
  assert.equal((await run(relaxedProtection)).status, 'blocked-final-base-protection-or-checks');
  assert.equal(relaxedProtection.writes.length, 0);

  const changedRules = fakeClient({ client: {
    async getBranchRules() { this.ruleReads = (this.ruleReads ?? 0) + 1; return this.ruleReads === 1 ? [] : [{ type: 'required_status_checks' }]; },
  } });
  assert.equal((await run(changedRules)).status, 'blocked-final-policy-recheck');
  assert.equal(changedRules.writes.length, 0);

  const staleCi = fakeClient({ ci: count => count === 1 ? latestCi : { ...latestCi, conclusion: 'failure' } });
  assert.equal((await run(staleCi)).status, 'blocked-final-ci-recheck');
  assert.equal(staleCi.writes.length, 0);
});

test('all thirteen Actions checks must pass on the exact head at both reads', async () => {
  for (const change of [
    checks => checks.slice(1),
    checks => [...checks, { ...checks[0], id: 999 }],
    checks => { checks[0].app.id = 900; return checks; },
    checks => { checks[0].app.slug = 'another-app'; return checks; },
    checks => { checks[0].head_sha = baseSha; return checks; },
    checks => { checks[0].conclusion = 'skipped'; return checks; },
    checks => { checks[0].status = 'in_progress'; return checks; },
  ]) {
    const client = fakeClient({ client: { async listHeadChecks() { return change(headChecks()); } } });
    assert.equal((await run(client)).status, 'blocked-base-protection-or-checks');
    assert.deepEqual(client.writes, []);
  }
  const changed = fakeClient({ client: { async listHeadChecks() {
    this.checkReads = (this.checkReads ?? 0) + 1;
    const checks = headChecks();
    if (this.checkReads === 2) checks[12].conclusion = 'failure';
    return checks;
  } } });
  assert.equal((await run(changed)).status, 'blocked-final-base-protection-or-checks');
  assert.deepEqual(changed.writes, []);
});

test('a moved base or non-ancestor comparison cannot merge', async () => {
  for (const comparison of [
    { merge_base_commit: { sha: 'c'.repeat(40) }, behind_by: 0, status: 'ahead' },
    { merge_base_commit: { sha: baseSha }, behind_by: 1, status: 'diverged' },
  ]) {
    const client = fakeClient({ client: { async compareCommits() { return comparison; } } });
    assert.equal((await run(client)).status, 'blocked-base-protection-or-checks');
    assert.deepEqual(client.writes, []);
  }
  const moved = fakeClient({ protection: count => ({ ...branchProtection(), commit: { sha: count === 1 ? baseSha : 'c'.repeat(40) } }) });
  assert.equal((await run(moved)).status, 'blocked-final-base-protection-or-checks');
  assert.deepEqual(moved.writes, []);
});

test('a trusted final workflow may trigger the same checks, but an unknown workflow cannot', async () => {
  const makeClient = name => fakeClient({ client: {
    async getWorkflowRun() { return { ...workflowRun, name, workflow_id: 74 }; },
    async getWorkflow(id) {
      return id === 74 ? { id: 74, name, path: '.github/workflows/codeql-pr.yml', state: 'active' } : workflow;
    },
  } });
  const trusted = makeClient('CodeQL pull request analysis');
  assert.equal((await run(trusted)).status, 'protected-merge-completed');
  const unknown = makeClient('Untrusted workflow');
  assert.equal((await run(unknown)).status, 'blocked-untrusted-ci-workflow');
  assert.deepEqual(unknown.writes, []);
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

test('REST root path and protected merge use the exact SHA and confirm the response', async () => {
  const requests = [];
  let response = { merged: true, sha: 'c'.repeat(40) };
  const client = new GitHubApiClient({
    repository, token: 'fake-write-token',
    fetchImpl: async (url, options) => {
      requests.push({ url: String(url), options });
      return {
        ok: true, status: 200,
        async json() { return response; },
      };
    },
  });
  assert.equal(client.path(''), '/repos/' + repository);
  await client.getRepository();
  assert.equal(new URL(requests[0].url).pathname, '/repos/' + repository);
  assert.equal(await client.mergePullRequest(56, { sha: headSha, merge_method: 'squash' }), true);
  const body = JSON.parse(requests[1].options.body);
  assert.deepEqual(body, { sha: headSha, merge_method: 'squash' });
  assert.equal(requests[1].options.method, 'PUT');
  assert.match(requests[1].url, /\/pulls\/56\/merge$/);
  response = { merged: false, sha: 'c'.repeat(40) };
  assert.equal(await client.mergePullRequest(56, { sha: headSha, merge_method: 'squash' }), false);
});
