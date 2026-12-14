// OpenAI-Codex
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const OWNER_REPOSITORY = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const SHA = /^[0-9a-f]{40}$/i;
const PACKAGE_NAME = /^(?:@[A-Za-z0-9._-]+\/)?[A-Za-z0-9._-]+$/;
const CI_WORKFLOW_PATH = '.github/workflows/ci.yml';
const REQUIRED_CI_CONTEXT = 'build-and-test (windows-latest)';
const REQUIRED_CI_APP_ID = 15368;
const PACKAGE_JSON_PATH = 'crates/gtavmm-app/package.json';
const PACKAGE_LOCK_PATH = 'crates/gtavmm-app/package-lock.json';

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function validRepository(value) {
  return typeof value === 'string' && OWNER_REPOSITORY.test(value);
}

function parseStableVersion(value) {
  if (typeof value !== 'string') return null;
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(value);
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

function parseVersionRange(value) {
  if (typeof value !== 'string') return null;
  const match = /^([~^]?)(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(value);
  if (!match) return null;
  return {
    prefix: match[1],
    version: { major: Number(match[2]), minor: Number(match[3]), patch: Number(match[4]) },
  };
}

export function isPatchRangeUpdate(from, to) {
  const oldRange = parseVersionRange(from);
  const nextRange = parseVersionRange(to);
  return Boolean(oldRange && nextRange && oldRange.prefix === nextRange.prefix &&
    oldRange.version.major === nextRange.version.major &&
    oldRange.version.minor === nextRange.version.minor &&
    nextRange.version.patch > oldRange.version.patch);
}

export function parsePackageAllowlist(value) {
  if (typeof value !== 'string' || !value.trim()) return [];
  const packages = value.split(',').map(item => item.trim());
  if (packages.some(item => !item || !PACKAGE_NAME.test(item)) || new Set(packages).size !== packages.length) return null;
  return packages;
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableValue(value[key])]));
}

function stableJson(value) {
  return JSON.stringify(stableValue(value));
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

const DEPENDENCY_SECTIONS = ['dependencies', 'devDependencies'];

function findChangedDependency(before, after) {
  const changes = [];
  for (const section of DEPENDENCY_SECTIONS) {
    const oldDependencies = before?.[section] ?? {};
    const nextDependencies = after?.[section] ?? {};
    if (!oldDependencies || typeof oldDependencies !== 'object' || Array.isArray(oldDependencies) ||
        !nextDependencies || typeof nextDependencies !== 'object' || Array.isArray(nextDependencies)) return null;
    for (const name of new Set([...Object.keys(oldDependencies), ...Object.keys(nextDependencies)])) {
      if (oldDependencies[name] !== nextDependencies[name]) {
        if (typeof oldDependencies[name] !== 'string' || typeof nextDependencies[name] !== 'string') return null;
        changes.push({ section, name, from: oldDependencies[name], to: nextDependencies[name] });
      }
    }
  }
  if (changes.length !== 1) return null;
  const [change] = changes;
  const oldNormalized = cloneJson(before);
  const nextNormalized = cloneJson(after);
  oldNormalized[change.section][change.name] = '<single-dependency-patch>';
  nextNormalized[change.section][change.name] = '<single-dependency-patch>';
  if (stableJson(oldNormalized) !== stableJson(nextNormalized)) return null;
  return change;
}

function lockEntryPath(name) {
  return `node_modules/${name}`;
}

function sameTargetPackageExceptArtifact(lock, name) {
  const entry = cloneJson(lock.packages[lockEntryPath(name)]);
  if (!entry || typeof entry !== 'object') return null;
  delete entry.version;
  delete entry.resolved;
  delete entry.integrity;
  return entry;
}

function validSha512Integrity(value) {
  if (typeof value !== 'string' || !value.startsWith('sha512-')) return false;
  const encoded = value.slice('sha512-'.length);
  if (!/^[A-Za-z0-9+/]{86}==$/.test(encoded)) return false;
  const digest = Buffer.from(encoded, 'base64');
  return digest.length === 64 && digest.toString('base64') === encoded;
}

function targetTarballIsTrusted(entry, name) {
  if (typeof entry?.resolved !== 'string' || !validSha512Integrity(entry.integrity) ||
      !parseStableVersion(entry.version) || (entry.name !== undefined && entry.name !== name)) return false;
  try {
    const url = new URL(entry.resolved);
    const packageBaseName = name.slice(name.lastIndexOf('/') + 1);
    const expectedPath = '/' + name + '/-/' + packageBaseName + '-' + entry.version + '.tgz';
    return url.protocol === 'https:' && url.hostname === 'registry.npmjs.org' &&
      !url.username && !url.password && !url.port && !url.search && !url.hash &&
      decodeURIComponent(url.pathname) === expectedPath;
  } catch {
    return false;
  }
}

function normalizedLock(lock, section, name) {
  const copy = cloneJson(lock);
  copy.packages[''][section][name] = '<single-dependency-patch>';
  const entry = copy.packages[lockEntryPath(name)];
  delete entry.version;
  delete entry.resolved;
  delete entry.integrity;
  return copy;
}

export function inspectNpmPatch({
  beforeManifest,
  afterManifest,
  beforeLock,
  afterLock,
  allowedPackages,
}) {
  const change = findChangedDependency(beforeManifest, afterManifest);
  if (!change || !Array.isArray(allowedPackages) || !allowedPackages.includes(change.name) ||
      !isPatchRangeUpdate(change.from, change.to)) return null;
  if (beforeLock?.lockfileVersion !== 3 || afterLock?.lockfileVersion !== 3 ||
      !beforeLock.packages?.[''] || !afterLock.packages?.['']) return null;

  const oldRoot = beforeLock.packages[''];
  const nextRoot = afterLock.packages[''];
  const oldTarget = beforeLock.packages[lockEntryPath(change.name)];
  const nextTarget = afterLock.packages[lockEntryPath(change.name)];
  const oldVersion = parseStableVersion(oldTarget?.version);
  const nextVersion = parseStableVersion(nextTarget?.version);
  const oldRangeVersion = parseVersionRange(change.from)?.version;
  const nextRangeVersion = parseVersionRange(change.to)?.version;
  if (!oldTarget || !nextTarget || !oldVersion || !nextVersion ||
      !oldRangeVersion || !nextRangeVersion ||
      stableJson(oldVersion) !== stableJson(oldRangeVersion) ||
      stableJson(nextVersion) !== stableJson(nextRangeVersion) ||
      oldRoot[change.section]?.[change.name] !== change.from ||
      nextRoot[change.section]?.[change.name] !== change.to ||
      !targetTarballIsTrusted(oldTarget, change.name) || !targetTarballIsTrusted(nextTarget, change.name)) return null;

  if (stableJson(sameTargetPackageExceptArtifact(beforeLock, change.name)) !==
      stableJson(sameTargetPackageExceptArtifact(afterLock, change.name))) return null;
  if (stableJson(normalizedLock(beforeLock, change.section, change.name)) !==
      stableJson(normalizedLock(afterLock, change.section, change.name))) return null;

  return change;
}

export function branchProtectionAllowsAutoMerge(protection) {
  const checks = protection?.required_status_checks;
  const matchingChecks = Array.isArray(checks?.checks)
    ? checks.checks.filter(check => check?.context === REQUIRED_CI_CONTEXT)
    : [];
  const requiredCi = matchingChecks.length === 1 && matchingChecks[0].app_id === REQUIRED_CI_APP_ID;
  return checks?.strict === true && requiredCi &&
    protection.enforce_admins?.enabled === true &&
    protection.allow_force_pushes?.enabled === false &&
    protection.allow_deletions?.enabled === false;
}

function eligibleDependabotPullRequest(pullRequest, repository, expectedHeadSha) {
  return Boolean(pullRequest && pullRequest.state === 'open' && pullRequest.draft === false &&
    pullRequest.user?.login === 'dependabot[bot]' && pullRequest.user?.type === 'Bot' &&
    pullRequest.base?.repo?.full_name === repository && pullRequest.base?.ref === 'Source_Code' &&
    pullRequest.head?.repo?.full_name === repository && SHA.test(pullRequest.head?.sha ?? '') &&
    pullRequest.head.sha === expectedHeadSha && SHA.test(pullRequest.base?.sha ?? '') &&
    typeof pullRequest.node_id === 'string' && pullRequest.node_id.length > 0);
}

function trustedWorkflowRun(run, workflow, repository, eventRun) {
  const linkedPullRequest = run?.pull_requests?.[0];
  return Boolean(run && workflow &&
    run.name === 'CI' && run.workflow_id === eventRun.workflow_id &&
    run.event === 'pull_request' && run.status === 'completed' && run.conclusion === 'success' &&
    run.repository?.full_name === repository && run.head_repository?.full_name === repository &&
    SHA.test(run.head_sha ?? '') && Array.isArray(run.pull_requests) && run.pull_requests.length === 1 &&
    positiveInteger(linkedPullRequest?.number) &&
    linkedPullRequest.head?.sha === run.head_sha && SHA.test(linkedPullRequest.base?.sha ?? '') &&
    linkedPullRequest.base?.ref === 'Source_Code' &&
    workflow.id === run.workflow_id && workflow.name === 'CI' && workflow.path === CI_WORKFLOW_PATH);
}

function successfulLatestCi(run, repository, pullRequestNumber, headSha, baseSha, baseRef, workflowId) {
  const linkedPullRequest = run?.pull_requests?.[0];
  return Boolean(run && run.workflow_id === workflowId && run.event === 'pull_request' &&
    run.status === 'completed' && run.conclusion === 'success' && run.head_sha === headSha &&
    run.repository?.full_name === repository && run.head_repository?.full_name === repository &&
    Array.isArray(run.pull_requests) && run.pull_requests.length === 1 &&
    linkedPullRequest?.number === pullRequestNumber && linkedPullRequest.head?.sha === headSha &&
    linkedPullRequest.base?.sha === baseSha && linkedPullRequest.base?.ref === baseRef);
}

function exactChangedFiles(files) {
  if (!Array.isArray(files) || files.length !== 2) return false;
  const entries = new Map(files.map(file => [file.filename, file]));
  return entries.size === 2 && [PACKAGE_JSON_PATH, PACKAGE_LOCK_PATH].every(path => {
    const file = entries.get(path);
    return file?.status === 'modified' && !file.previous_filename;
  });
}

function exactDependabotCommit(commits, headSha) {
  if (!Array.isArray(commits) || commits.length !== 1) return false;
  const [item] = commits;
  return item.sha === headSha && item.author?.login === 'dependabot[bot]' &&
    item.commit?.verification?.verified === true && item.commit?.verification?.reason === 'valid';
}

async function verifyDependencyFiles(client, repository, pullRequest, allowlist) {
  const files = await client.listPullRequestFiles(pullRequest.number);
  if (!exactChangedFiles(files)) return false;
  const [beforeManifestText, afterManifestText, beforeLockText, afterLockText] = await Promise.all([
    client.getFileContents(PACKAGE_JSON_PATH, pullRequest.base.sha),
    client.getFileContents(PACKAGE_JSON_PATH, pullRequest.head.sha),
    client.getFileContents(PACKAGE_LOCK_PATH, pullRequest.base.sha),
    client.getFileContents(PACKAGE_LOCK_PATH, pullRequest.head.sha),
  ]);
  try {
    return Boolean(inspectNpmPatch({
      beforeManifest: JSON.parse(beforeManifestText),
      afterManifest: JSON.parse(afterManifestText),
      beforeLock: JSON.parse(beforeLockText),
      afterLock: JSON.parse(afterLockText),
      allowedPackages: allowlist,
    }));
  } catch {
    return false;
  }
}

export async function runDependabotAutoMerge(client, {
  enabled,
  repository,
  event,
  allowlist,
  policyReadAvailable,
}) {
  if (enabled !== true) return { status: 'disabled', writes: 0 };
  if (!validRepository(repository) || !Array.isArray(allowlist) || allowlist.length === 0 ||
      allowlist.some(name => !PACKAGE_NAME.test(name)) || new Set(allowlist).size !== allowlist.length) {
    return { status: 'blocked-invalid-or-empty-allowlist', writes: 0 };
  }
  if (policyReadAvailable !== true) return { status: 'blocked-missing-policy-read-access', writes: 0 };
  const eventRunId = event?.workflow_run?.id;
  if (!positiveInteger(eventRunId)) return { status: 'ignored-event', writes: 0 };

  const eventRun = await client.getWorkflowRun(eventRunId);
  if (eventRun?.event !== 'pull_request' || eventRun.status !== 'completed' || eventRun.conclusion !== 'success' ||
      eventRun.repository?.full_name !== repository || eventRun.head_repository?.full_name !== repository ||
      !SHA.test(eventRun.head_sha ?? '') || !positiveInteger(eventRun.workflow_id) ||
      !Array.isArray(eventRun.pull_requests) || eventRun.pull_requests.length !== 1 ||
      !positiveInteger(eventRun.pull_requests[0]?.number) ||
      eventRun.pull_requests[0]?.head?.sha !== eventRun.head_sha ||
      !SHA.test(eventRun.pull_requests[0]?.base?.sha ?? '') ||
      eventRun.pull_requests[0]?.base?.ref !== 'Source_Code') return { status: 'blocked-untrusted-ci-event', writes: 0 };
  const workflow = await client.getWorkflow(eventRun.workflow_id);
  if (!trustedWorkflowRun(eventRun, workflow, repository, eventRun)) {
    return { status: 'blocked-untrusted-ci-workflow', writes: 0 };
  }

  const pullRequestNumber = eventRun.pull_requests[0].number;
  const repo = await client.getRepository();
  if (repo?.full_name !== repository) return { status: 'blocked-repository-mismatch', writes: 0 };
  if (repo.allow_auto_merge !== true) return { status: 'blocked-repository-auto-merge-disabled', writes: 0 };

  const pullRequest = await client.getPullRequest(pullRequestNumber);
  if (!eligibleDependabotPullRequest(pullRequest, repository, eventRun.head_sha)) {
    return { status: 'blocked-ineligible-or-stale-pull-request', writes: 0 };
  }
  const eventPullRequest = eventRun.pull_requests[0];
  if (eventPullRequest.number !== pullRequest.number ||
      eventPullRequest.head.sha !== pullRequest.head.sha ||
      eventPullRequest.base.sha !== pullRequest.base.sha ||
      eventPullRequest.base.ref !== pullRequest.base.ref) {
    return { status: 'blocked-stale-ci-event-pull-request', writes: 0 };
  }
  if (pullRequest.auto_merge) return { status: 'already-enabled', writes: 0 };

  const protection = await client.getBranchProtection('Source_Code');
  if (!branchProtectionAllowsAutoMerge(protection)) return { status: 'blocked-branch-protection', writes: 0 };
  const commits = await client.listPullRequestCommits(pullRequest.number);
  if (!exactDependabotCommit(commits, pullRequest.head.sha)) return { status: 'blocked-untrusted-commit', writes: 0 };
  if (!(await verifyDependencyFiles(client, repository, pullRequest, allowlist))) {
    return { status: 'blocked-unsafe-or-unsupported-diff', writes: 0 };
  }
  const firstLatestCi = await client.getLatestCiRun(workflow.id, pullRequest.head.sha, pullRequest.number);
  if (!successfulLatestCi(firstLatestCi, repository, pullRequest.number, pullRequest.head.sha,
    pullRequest.base.sha, pullRequest.base.ref, workflow.id)) {
    return { status: 'blocked-latest-ci-not-successful', writes: 0 };
  }

  const [finalPullRequest, finalRepo, finalProtection, finalLatestCi] = await Promise.all([
    client.getPullRequest(pullRequest.number),
    client.getRepository(),
    client.getBranchProtection('Source_Code'),
    client.getLatestCiRun(workflow.id, pullRequest.head.sha, pullRequest.number),
  ]);
  if (!eligibleDependabotPullRequest(finalPullRequest, repository, pullRequest.head.sha) ||
      finalPullRequest.base.sha !== pullRequest.base.sha || finalPullRequest.node_id !== pullRequest.node_id) {
    return { status: 'blocked-final-pull-request-recheck', writes: 0 };
  }
  if (finalPullRequest.auto_merge) return { status: 'already-enabled', writes: 0 };
  if (finalRepo?.full_name !== repository || finalRepo.allow_auto_merge !== true ||
      !branchProtectionAllowsAutoMerge(finalProtection)) {
    return { status: 'blocked-final-policy-recheck', writes: 0 };
  }
  if (!successfulLatestCi(finalLatestCi, repository, pullRequest.number, pullRequest.head.sha,
    finalPullRequest.base.sha, finalPullRequest.base.ref, workflow.id)) {
    return { status: 'blocked-final-ci-recheck', writes: 0 };
  }

  const enabledResult = await client.enableAutoMerge({
    pullRequestId: finalPullRequest.node_id,
    expectedHeadOid: pullRequest.head.sha,
    mergeMethod: 'SQUASH',
  });
  if (enabledResult !== true) throw new Error('GitHub did not confirm the native auto-merge request.');
  return { status: 'native-auto-merge-requested', writes: 1, pullRequestNumber, expectedHeadOid: pullRequest.head.sha };
}

export class GitHubApiClient {
  constructor({ repository, token, policyToken, apiUrl = 'https://api.github.com', fetchImpl = globalThis.fetch }) {
    if (!validRepository(repository)) throw new Error('Invalid repository name.');
    if (typeof token !== 'string' || !token || typeof fetchImpl !== 'function') throw new Error('GitHub token or request client is unavailable.');
    this.repository = repository;
    this.token = token;
    this.policyToken = policyToken;
    this.fetchImpl = fetchImpl;
    this.apiUrl = new URL(apiUrl);
    if (this.apiUrl.protocol !== 'https:') throw new Error('GitHub API URL must use HTTPS.');
  }

  async request(path, { method = 'GET', body, token = this.token, allowNotFound = false } = {}) {
    if (typeof token !== 'string' || !token) throw new Error('Required read or write token is unavailable.');
    const url = new URL(path, this.apiUrl.href.endsWith('/') ? this.apiUrl : `${this.apiUrl.href}/`);
    const repositoryPath = `/repos/${this.repository}`;
    if (url.origin !== this.apiUrl.origin ||
        (url.pathname !== repositoryPath && !url.pathname.startsWith(`${repositoryPath}/`))) {
      throw new Error('GitHub API request is outside the configured repository.');
    }
    const response = await this.fetchImpl(url, {
      method,
      redirect: 'error',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(20000),
    });
    if (allowNotFound && response.status === 404) return null;
    if (response.status === 204) return null;
    let data;
    try { data = await response.json(); } catch { throw new Error(`GitHub API ${method} request returned invalid JSON (${response.status}).`); }
    if (!response.ok) throw new Error(`GitHub API ${method} request failed (${response.status}).`);
    return data;
  }

  async graphql(query, variables) {
    const response = await this.fetchImpl(new URL('/graphql', this.apiUrl), {
      method: 'POST',
      redirect: 'error',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(20000),
    });
    let data;
    try { data = await response.json(); } catch { throw new Error(`GitHub GraphQL request returned invalid JSON (${response.status}).`); }
    if (!response.ok || data.errors?.length || !data.data) throw new Error(`GitHub GraphQL request failed (${response.status}).`);
    return data.data;
  }

  path(suffix) { return suffix ? `/repos/${this.repository}/${suffix}` : `/repos/${this.repository}`; }

  getRepository() { return this.request(this.path('')); }
  getWorkflowRun(id) { return this.request(this.path(`actions/runs/${id}`)); }
  getWorkflow(id) { return this.request(this.path(`actions/workflows/${id}`)); }
  getPullRequest(number) { return this.request(this.path(`pulls/${number}`)); }
  listPullRequestCommits(number) { return this.listRest(this.path(`pulls/${number}/commits`)); }
  listPullRequestFiles(number) { return this.listRest(this.path(`pulls/${number}/files`)); }

  async getBranchProtection(branch) {
    if (!this.policyToken) return null;
    return this.request(this.path(`branches/${encodeURIComponent(branch)}/protection`), {
      token: this.policyToken,
      allowNotFound: true,
    });
  }

  async listRest(path) {
    const results = [];
    for (let page = 1; page <= 30; page++) {
      const separator = path.includes('?') ? '&' : '?';
      const data = await this.request(`${path}${separator}per_page=100&page=${page}`);
      if (!Array.isArray(data)) throw new Error('GitHub returned an invalid list.');
      results.push(...data);
      if (data.length < 100) return results;
    }
    throw new Error('GitHub pagination limit reached; no merge request was attempted.');
  }

  async getFileContents(path, ref) {
    const encodedPath = path.split('/').map(encodeURIComponent).join('/');
    const query = new URLSearchParams({ ref });
    const response = await this.request(this.path(`contents/${encodedPath}?${query.toString()}`));
    if (response?.encoding !== 'base64' || typeof response.content !== 'string') {
      throw new Error('GitHub returned an unsupported file encoding.');
    }
    return Buffer.from(response.content.replace(/\s/g, ''), 'base64').toString('utf8');
  }

  async getLatestCiRun(workflowId, headSha, pullRequestNumber) {
    const runs = [];
    for (let page = 1; page <= 30; page++) {
      const query = new URLSearchParams({ head_sha: headSha, event: 'pull_request', per_page: '100', page: String(page) });
      const response = await this.request(this.path(`actions/workflows/${workflowId}/runs?${query.toString()}`));
      if (!Array.isArray(response.workflow_runs)) throw new Error('GitHub returned an invalid CI workflow run list.');
      runs.push(...response.workflow_runs);
      if (response.workflow_runs.length < 100) break;
      if (page === 30) throw new Error('GitHub CI pagination limit reached; no merge request was attempted.');
    }
    return runs
      .filter(run => Array.isArray(run.pull_requests) && run.pull_requests.length === 1 &&
        run.pull_requests[0]?.number === pullRequestNumber)
      .sort((left, right) => (right.run_number ?? 0) - (left.run_number ?? 0) ||
        (right.run_attempt ?? 1) - (left.run_attempt ?? 1))[0] ?? null;
  }

  async enableAutoMerge({ pullRequestId, expectedHeadOid, mergeMethod }) {
    const query = `mutation EnableDependabotAutoMerge($input: EnablePullRequestAutoMergeInput!) {
      enablePullRequestAutoMerge(input: $input) {
        pullRequest { id number autoMergeRequest { mergeMethod } }
      }
    }`;
    const data = await this.graphql(query, {
      input: {
        pullRequestId,
        expectedHeadOid,
        mergeMethod,
      },
    });
    const pullRequest = data.enablePullRequestAutoMerge?.pullRequest;
    return pullRequest?.id === pullRequestId &&
      pullRequest?.autoMergeRequest?.mergeMethod === mergeMethod;
  }
}

async function readEvent() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) throw new Error('GitHub event file is unavailable.');
  return JSON.parse(await readFile(eventPath, 'utf8'));
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  if (argv[0] !== 'enable') throw new Error('Expected the enable command.');
  if (env.GTAVMM_ENABLE_DEPENDABOT_AUTO_MERGE !== 'true') {
    return { status: 'disabled', writes: 0 };
  }
  const allowlist = parsePackageAllowlist(env.GTAVMM_DEPENDABOT_NPM_PATCH_ALLOWLIST);
  if (!allowlist?.length) return { status: 'blocked-empty-or-invalid-allowlist', writes: 0 };
  const repository = env.GITHUB_REPOSITORY;
  if (!validRepository(repository)) return { status: 'blocked-invalid-repository', writes: 0 };
  const client = new GitHubApiClient({
    repository,
    token: env.GITHUB_TOKEN,
    policyToken: env.GTAVMM_REPOSITORY_POLICY_READ_TOKEN,
    apiUrl: env.GITHUB_API_URL || 'https://api.github.com',
  });
  const result = await runDependabotAutoMerge(client, {
    enabled: true,
    repository,
    event: await readEvent(),
    allowlist,
    policyReadAvailable: Boolean(env.GTAVMM_REPOSITORY_POLICY_READ_TOKEN),
  });
  console.log(`Dependabot auto-merge policy: ${result.status}; writes=${result.writes}.`);
  return result;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(error => {
    console.error(`Dependabot auto-merge stopped safely: ${error.message}`);
    process.exitCode = 1;
  });
}
