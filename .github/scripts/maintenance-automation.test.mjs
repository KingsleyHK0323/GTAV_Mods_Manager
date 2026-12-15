// OpenAI-Codex
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  assertReadmeMarkerScope,
  buildMaintenancePlan,
  createMaintenanceGithubApi,
  createOrReuseDraftMaintenancePr,
  isTrustedWritebackContext,
} from './maintenance-automation.mjs';
import {
  applyReadmeReleaseUpdate,
  assertRegularUnlinkedPath,
  readGitPreviewInputs,
} from './maintenance-preview.mjs';
import { validateWritebackPreflight } from './maintenance-writeback.mjs';
import { updateRelease } from './release-readme.mjs';

const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const baseSha = 'a'.repeat(40);
const headSha = 'b'.repeat(40);
const filePath = 'crates/gtavmm-core/src/lib.rs';

function fsInfo(kind, link = false) {
  return {
    isDirectory: () => kind === 'directory',
    isFile: () => kind === 'file',
    isSymbolicLink: () => link,
  };
}

function pathStat(root, target, linkTarget = null) {
  return candidate => {
    if (candidate === root) return fsInfo('directory');
    if (linkTarget === candidate) return fsInfo('file', true);
    if (candidate === target) return fsInfo('file');
    return fsInfo('directory');
  };
}

function makePlan(overrides = {}) {
  return buildMaintenancePlan({
    kind: 'rustfmt', baseSha, repository, ref: 'refs/heads/Source_Code',
    eventName: 'push', enabled: true,
    files: [{ path: filePath, content: 'pub fn changed() {}\n' }],
    trackedRustPaths: [filePath],
    ...overrides,
  });
}

function blobSha(content) {
  const bytes = Buffer.from(content, 'utf8');
  return createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}

function makeReuseApi(plan, overrides = {}) {
  const expectedSha = blobSha(plan.files[0].content);
  const baseTreeSha = 'c'.repeat(40);
  const branchTreeSha = 'd'.repeat(40);
  const pr = {
    node_id: 'PR_node_121',
    state: 'open',
    draft: true,
    user: { id: 41898282, login: 'github-actions[bot]', type: 'Bot' },
    head: { ref: plan.branch, sha: headSha, repo: { full_name: repository } },
    base: { ref: 'Source_Code', sha: plan.baseSha, repo: { full_name: repository } },
    html_url: 'https://github.com/KingsleyHK0323/GTAV_Mods_Manager/pull/121',
  };
  let listCount = 0;
  const api = {
    createdBranches: 0,
    createdPullRequests: 0,
    async listOpenMaintenance() { return overrides.pending ?? []; },
    async listPullRequests() {
      listCount += 1;
      return overrides.pullRequests?.(listCount, pr) ?? [structuredClone(pr)];
    },
    async getBranch(branch) {
      if (branch === 'Source_Code') return { sha: overrides.baseHead ?? plan.baseSha };
      if (branch === plan.branch) return { sha: overrides.branchHead ?? headSha };
      return null;
    },
    async getCommit(sha) {
      if (sha === plan.baseSha) return { sha, tree: { sha: baseTreeSha }, parents: [] };
      if (sha === headSha) return { sha, tree: { sha: branchTreeSha }, parents: [{ sha: plan.baseSha }] };
      return { sha, tree: { sha: branchTreeSha }, parents: [{ sha: plan.baseSha }] };
    },
    async getTree(sha) {
      if (sha === baseTreeSha) return { truncated: false, tree: [{ path: filePath, mode: '100644', type: 'blob', sha: 'e'.repeat(40) }] };
      return {
        truncated: false,
        tree: [{ path: filePath, mode: '100644', type: 'blob', sha: overrides.branchBlobSha ?? expectedSha }],
      };
    },
    async createBranchCommit() { api.createdBranches += 1; return { sha: headSha }; },
    async createDraftPullRequest(body) {
      api.createdPullRequests += 1;
      assert.equal(body.draft, true);
      assert.equal(body.head, plan.branch);
      assert.equal(body.base, 'Source_Code');
      return overrides.created?.(structuredClone(pr)) ?? structuredClone(pr);
    },
  };
  return api;
}

test('writeback trusts only push, schedule, and manual dispatch on Source_Code', () => {
  for (const eventName of ['push', 'schedule', 'workflow_dispatch']) {
    assert.equal(isTrustedWritebackContext({ repository, ref: 'refs/heads/Source_Code', eventName, enabled: true }), true);
  }
  for (const eventName of ['pull_request', 'pull_request_target', 'workflow_run', 'repository_dispatch', 'unknown']) {
    assert.equal(isTrustedWritebackContext({ repository, ref: 'refs/heads/Source_Code', eventName, enabled: true }), false);
  }
  assert.equal(isTrustedWritebackContext({ repository, ref: 'refs/heads/feature', eventName: 'push', enabled: true }), false);
  assert.equal(isTrustedWritebackContext({ repository: 'fork/project', ref: 'refs/heads/Source_Code', eventName: 'push', enabled: true }), false);
  assert.equal(isTrustedWritebackContext({ repository, ref: 'refs/heads/Source_Code', eventName: 'push', enabled: false }), false);
});

test('preflight requires a clean matching trusted checkout and validates Rust paths before formatting', () => {
  const root = path.resolve('fake-checkout');
  const calls = [];
  const execFileSyncImpl = (_command, args, options) => {
    calls.push(args);
    if (args[0] === 'rev-parse') return baseSha;
    if (args[0] === 'status') return Buffer.alloc(0);
    if (args[0] === 'ls-files') {
      assert.deepEqual(args, ['ls-files', '-z', '--', ':(glob)crates/**/*.rs']);
      return Buffer.from(filePath + '\0');
    }
    throw new Error('Unexpected command.');
  };
  const target = path.join(root, ...filePath.split('/'));
  assert.deepEqual(validateWritebackPreflight({
    kind: 'rustfmt', repositoryRoot: root, baseSha, repository,
    ref: 'refs/heads/Source_Code', eventName: 'push', enabled: true,
    execFileSyncImpl, lstatSyncImpl: pathStat(root, target),
  }), { status: 'preflight-ready', kind: 'rustfmt', baseSha });
  assert.deepEqual(calls.map(args => args[0]), ['rev-parse', 'status', 'ls-files']);
  assert.throws(() => validateWritebackPreflight({
    kind: 'rustfmt', repositoryRoot: root, baseSha, repository,
    ref: 'refs/pull/1/merge', eventName: 'pull_request_target', enabled: true,
    execFileSyncImpl: () => { throw new Error('untrusted contexts must not execute git'); },
  }), /trusted Source_Code context/);
  assert.throws(() => validateWritebackPreflight({
    kind: 'rustfmt', repositoryRoot: root, baseSha, repository,
    ref: 'refs/heads/Source_Code', eventName: 'push', enabled: true,
    execFileSyncImpl: (_command, args) => args[0] === 'rev-parse' ? baseSha : Buffer.from(' M README.md\0'),
  }), /clean checkout/);
});

test('readGitPreviewInputs validates status, allowed paths, and ordinary files before reading content', () => {
  const root = path.resolve('fake-checkout');
  const absoluteFile = path.join(root, ...filePath.split('/'));
  const calls = [];
  const status = Buffer.from(' M ' + filePath + '\0');
  const execFileSyncImpl = (_command, args) => {
    calls.push('git:' + args[0] + ':' + (args[1] ?? ''));
    if (args[0] === 'status') return status;
    if (args[0] === 'ls-files') return Buffer.from(filePath + '\0');
    if (args[0] === 'diff' && args.includes('--name-only')) return Buffer.from(filePath + '\0');
    if (args[0] === 'diff') return Buffer.from('synthetic patch');
    throw new Error('Unexpected git operation.');
  };
  const result = readGitPreviewInputs({
    kind: 'rustfmt', repositoryRoot: root, baseSha, repository,
    ref: 'refs/pull/56/merge', eventName: 'pull_request', enabled: false,
    execFileSyncImpl,
    lstatSyncImpl: candidate => {
      calls.push('lstat');
      return candidate === absoluteFile ? fsInfo('file') : fsInfo('directory');
    },
    readFileSyncImpl: candidate => { calls.push('read'); assert.equal(candidate, absoluteFile); return 'pub fn formatted() {}\n'; },
  });
  assert.equal(result.plan.changed, true);
  assert.equal(result.plan.writebackAllowed, false);
  assert.deepEqual(calls.slice(-2), ['read', 'git:diff:--binary']);
  assert(calls.indexOf('read') > calls.lastIndexOf('lstat'));
});

test('untracked, disallowed, symlinked, or replaced maintenance paths are rejected before file reads', () => {
  const root = path.resolve('fake-checkout');
  const target = path.join(root, ...filePath.split('/'));
  let reads = 0;
  const base = {
    kind: 'rustfmt', repositoryRoot: root, baseSha, repository,
    ref: 'refs/pull/56/merge', eventName: 'pull_request', enabled: false,
    readFileSyncImpl: () => { reads += 1; return ''; },
  };
  const runCase = (status, changed, lstatSyncImpl = candidate => candidate === target ? fsInfo('file') : fsInfo('directory')) =>
    readGitPreviewInputs({
      ...base, execFileSyncImpl: (_command, args) => {
        if (args[0] === 'status') return Buffer.from(status);
        if (args[0] === 'ls-files') return Buffer.from(filePath + '\0');
        if (args[0] === 'diff' && args.includes('--name-only')) return Buffer.from(changed);
        return Buffer.alloc(0);
      },
      lstatSyncImpl,
    });
  assert.throws(() => runCase('?? ' + filePath + '\0', filePath + '\0'), /addition|untracked/);
  assert.throws(() => runCase(' M ../../outside.rs\0', '../../outside.rs\0'), /unsafe path/);
  assert.throws(() => runCase(' M ' + filePath + '\0', filePath + '\0', candidate =>
    candidate === target ? fsInfo('file', true) : fsInfo('directory')), /symbolic links/);
  assert.equal(reads, 0);
});

test('README generation writes only the bounded release-marker block and rejects symlinks', async () => {
  const readmePath = path.resolve('README.md');
  const before = 'Top\n<!-- gtavmm-latest-release:start -->\nold\n<!-- gtavmm-latest-release:end -->\nBottom\n';
  const release = { tag_name: 'v1.0.1', draft: false, published_at: '2026-12-03T12:00:00Z' };
  const update = value => updateRelease(value, release);
  const writes = [];
  const result = await applyReadmeReleaseUpdate({
    readmePath,
    release,
    updateRelease: update,
    lstatImpl: async () => fsInfo('file'),
    readFileImpl: async () => before,
    writeFileImpl: async (_file, content) => writes.push(content),
  });
  assert.equal(result.changed, true);
  assert.equal(writes.length, 1);
  assert.match(writes[0], /<!-- gtavmm-latest-release:start -->\n### Latest published release\n[\s\S]+<!-- gtavmm-latest-release:end -->/);
  assert.equal(assertReadmeMarkerScope(before, writes[0], writes[0]), true);
  const actualReadme = await readFile(new URL('../../README.md', import.meta.url), 'utf8');
  const actualUpdate = updateRelease(actualReadme, release);
  assert.equal(assertReadmeMarkerScope(actualReadme, actualUpdate, actualUpdate), true);
  assert.notEqual(actualReadme, actualUpdate);
  let reads = 0;
  await assert.rejects(applyReadmeReleaseUpdate({
    readmePath, release: {}, updateRelease: update,
    lstatImpl: async () => fsInfo('file', true),
    readFileImpl: async () => { reads += 1; return before; },
  }), /ordinary file/);
  assert.equal(reads, 0);
});

test('an existing maintenance PR is reused only after current base/head, repositories, branch, and tree are rechecked', async () => {
  const plan = makePlan();
  const result = await createOrReuseDraftMaintenancePr(plan, makeReuseApi(plan));
  assert.equal(result.status, 'reused');
  assert.equal(result.pullRequest.node_id, 'PR_node_121');

  const staleBase = makeReuseApi(plan, { baseHead: 'c'.repeat(40) });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, staleBase), /Source_Code changed/);
  assert.equal(staleBase.createdPullRequests, 0);

  const replacedHead = makeReuseApi(plan, { branchHead: 'f'.repeat(40) });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, replacedHead), /stale or replaced head/);

  const replacedTree = makeReuseApi(plan, { branchBlobSha: 'f'.repeat(40) });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, replacedTree), /different change set|content does not match/);

  const changedPrIdentity = makeReuseApi(plan, {
    pullRequests: (count, pr) => [count === 1 ? structuredClone(pr) : { ...structuredClone(pr), node_id: 'PR_node_replaced' }],
  });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, changedPrIdentity), /changed during verification/);
  assert.equal(changedPrIdentity.createdPullRequests, 0);

  const forkedPr = makeReuseApi(plan, {
    pullRequests: (_count, pr) => [{
      ...structuredClone(pr), head: { ...pr.head, repo: { full_name: 'untrusted/fork' } },
    }],
  });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, forkedPr), /unexpected maintenance pull request/);
});

test('draft creation verifies the returned head and reads back the same open draft', async () => {
  const plan = makePlan();
  const fresh = { pullRequests: (n, pr) => n <= 2 ? [] : [structuredClone(pr)] };
  const ok = makeReuseApi(plan, fresh);
  assert.equal((await createOrReuseDraftMaintenancePr(plan, ok, { createDraft: true })).status, 'created');
  assert.equal(ok.createdPullRequests, 1);
  const wrong = makeReuseApi(plan, { ...fresh, created: pr => {
    pr.head.sha = 'e'.repeat(40);
    return pr;
  } });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, wrong, { createDraft: true }), /unexpected head/);
  const missing = makeReuseApi(plan, { pullRequests: () => [] });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, missing, { createDraft: true }), /changed during verification/);
  assert.equal(missing.createdPullRequests, 1);
});

test('an outstanding bot review of the same kind prevents duplicate PRs across base changes', async () => {
  const plan = makePlan();
  const open = { state: 'open', base: { ref: 'Source_Code', repo: { full_name: repository } },
    user: { login: 'github-actions[bot]', id: 41898282, type: 'Bot' },
    head: { ref: 'codex/' + plan.kind + '-abcde1234567-123456789abc', repo: { full_name: repository } } };
  const api = makeReuseApi(plan, { pullRequests: () => [], pending: [open] });
  assert.equal((await createOrReuseDraftMaintenancePr(plan, api)).status, 'pending-review');
  assert.equal(api.createdBranches + api.createdPullRequests, 0);
  const incomplete = makeReuseApi(plan, { pullRequests: () => [], pending: Array(100).fill(open) });
  await assert.rejects(createOrReuseDraftMaintenancePr(plan, incomplete), /list is incomplete/);
  assert.equal(incomplete.createdBranches + incomplete.createdPullRequests, 0);
});

test('reuses verified owner and bot reviews after they become ready without writes', async () => {
  const plan = makePlan();
  for (const user of [
    { id: 157894869, login: 'KingsleyHK0323', type: 'User' },
    { id: 41898282, login: 'github-actions[bot]', type: 'Bot' },
  ]) {
    const api = makeReuseApi(plan, { pullRequests: (_count, pr) => [{ ...structuredClone(pr), draft: false, user }] });
    assert.equal((await createOrReuseDraftMaintenancePr(plan, api)).status, 'reused');
    assert.equal(api.createdBranches + api.createdPullRequests, 0);
    const altered = makeReuseApi(plan, { branchBlobSha: 'f'.repeat(40),
      pullRequests: (_count, pr) => [{ ...structuredClone(pr), draft: false, user }] });
    await assert.rejects(createOrReuseDraftMaintenancePr(plan, altered), /content does not match/);
  }
});

test('cross-base owner reviews pause new branches and spoofed authors are rejected', async () => {
  const plan = makePlan();
  const pending = { state: 'open', draft: false, base: { ref: 'Source_Code', repo: { full_name: repository } },
    head: { ref: 'codex/rustfmt-abcde1234567-123456789abc', repo: { full_name: repository } },
    user: { id: 157894869, login: 'KingsleyHK0323', type: 'User' } };
  const api = makeReuseApi(plan, { pullRequests: () => [], pending: [pending] });
  assert.equal((await createOrReuseDraftMaintenancePr(plan, api)).status, 'pending-review');
  assert.equal(api.createdBranches + api.createdPullRequests, 0);
  for (const user of [
    { ...pending.user, id: 123 }, { ...pending.user, login: 'someone-else' },
    { ...pending.user, type: 'Bot' }, { id: 123, login: 'github-actions[bot]', type: 'Bot' },
  ]) {
    const spoofed = makeReuseApi(plan, { pullRequests: () => [], pending: [{ ...pending, user }] });
    await assert.rejects(createOrReuseDraftMaintenancePr(plan, spoofed), /untrusted author/);
    assert.equal(spoofed.createdBranches + spoofed.createdPullRequests, 0);
    const sameBranch = makeReuseApi(plan, { pullRequests: (_count, pr) => [{ ...structuredClone(pr), user }] });
    await assert.rejects(createOrReuseDraftMaintenancePr(plan, sameBranch), /unexpected maintenance pull request/);
    assert.equal(sameBranch.createdBranches + sameBranch.createdPullRequests, 0);
  }
});

test('hosted maintenance verifies the branch without any permission to create or approve PRs', async () => {
  const plan = makePlan();
  const api = makeReuseApi(plan, { pullRequests: () => [] });
  api.createDraftPullRequest = undefined;
  const result = await createOrReuseDraftMaintenancePr(plan, api);
  assert.deepEqual(result, { status: 'branch-ready', branch: plan.branch, sha: headSha, pullRequest: null });
  assert.equal(api.createdPullRequests, 0);
});

test('the real API adapter creates and verifies both first branches and reuses them without PR writes', async () => {
  const readmeBefore = '<!-- gtavmm-latest-release:start -->\nold\n<!-- gtavmm-latest-release:end -->\n';
  const readmeAfter = readmeBefore.replace('old', 'new');
  const plans = [makePlan(), makePlan({ kind: 'readme-release',
    files: [{ path: 'README.md', content: readmeAfter }], trackedRustPaths: [],
    readmeBefore, expectedReadmeAfter: readmeAfter,
  })];
  for (const plan of plans) {
    const requests = [];
    let branchExists = false;
    const baseTree = 'c'.repeat(40);
    const nextTree = 'd'.repeat(40);
    const fetchImpl = async (url, options) => {
      const parsed = new URL(url);
      const route = decodeURIComponent(parsed.pathname.replace('/repos/' + repository, ''));
      const method = options.method;
      const body = options.body ? JSON.parse(options.body) : undefined;
      requests.push({ route, method, body, query: parsed.searchParams });
      let result;
      if (method === 'GET' && route === '/pulls') result = [];
      else if (method === 'GET' && route === '/git/ref/heads/Source_Code') {
        result = { ref: 'refs/heads/Source_Code', object: { sha: baseSha } };
      } else if (method === 'GET' && route === '/git/ref/heads/' + plan.branch) {
        if (!branchExists) return { status: 404 };
        result = { ref: 'refs/heads/' + plan.branch, object: { sha: headSha } };
      } else if (method === 'GET' && route === '/git/commits/' + baseSha) result = { sha: baseSha, tree: { sha: baseTree } };
      else if (method === 'GET' && route === '/git/commits/' + headSha) {
        result = { sha: headSha, tree: { sha: nextTree }, parents: [{ sha: baseSha }] };
      } else if (method === 'GET' && route === '/git/trees/' + baseTree) {
        result = { tree: [{ path: plan.files[0].path, mode: '100644', type: 'blob', sha: 'e'.repeat(40) }] };
      } else if (method === 'GET' && route === '/git/trees/' + nextTree) {
        result = { tree: [{ path: plan.files[0].path, mode: '100644', type: 'blob', sha: blobSha(plan.files[0].content) }] };
      } else if (method === 'POST' && route === '/git/blobs') result = { sha: blobSha(body.content) };
      else if (method === 'POST' && route === '/git/trees') result = { sha: nextTree };
      else if (method === 'POST' && route === '/git/commits') result = { sha: headSha };
      else if (method === 'POST' && route === '/git/refs') {
        branchExists = true;
        result = { ref: body.ref, object: { sha: body.sha } };
      } else assert.fail('Unexpected API request: ' + method + ' ' + route);
      return { status: 200, async text() { return JSON.stringify(result); } };
    };
    const api = createMaintenanceGithubApi({ repository, token: 'offline-fixture', fetchImpl });
    assert.equal(api.createDraftPullRequest, undefined);
    assert.equal((await createOrReuseDraftMaintenancePr(plan, api)).status, 'branch-ready');
    const writes = requests.filter(request => request.method !== 'GET');
    assert.deepEqual(writes.map(request => request.route), ['/git/blobs', '/git/trees', '/git/commits', '/git/refs']);
    assert.equal(writes[1].body.tree[0].path, plan.files[0].path);
    assert.equal(writes[3].body.ref, 'refs/heads/' + plan.branch);
    assert.ok(requests.some(request => request.route === '/pulls' && request.query.get('state') === 'open'));
    assert.equal((await createOrReuseDraftMaintenancePr(plan, api)).status, 'branch-ready');
    assert.equal(requests.filter(request => request.method !== 'GET').length, 4);
  }
});
