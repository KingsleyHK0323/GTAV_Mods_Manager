// OpenAI-Codex
import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcileProject } from './project-sync.mjs';
import { SOURCE_REPOSITORY } from './release-dispatch/release-dispatch.mjs';
import { BASE_REF, OWNER, OWNER_ID, SOURCE_ID } from './release-dispatch/source-policy.mjs';

function fixture(kind = 'issue', mode = 'verify') {
  const version = 'b'.repeat(40);
  const owner = { login: OWNER, id: OWNER_ID };
  const repository = { full_name: SOURCE_REPOSITORY, owner, default_branch: 'Source_Code', id: SOURCE_ID };
  const event = {
    repository, sender: { ...owner }, inputs: { kind, mode, number: kind === 'issue' ? '5' : '7' },
  };
  const env = {
    GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: BASE_REF, GITHUB_REPOSITORY: SOURCE_REPOSITORY,
    GITHUB_SHA: version, GTAVMM_CHECKOUT_SHA: version, GITHUB_ACTOR: OWNER, GITHUB_TRIGGERING_ACTOR: OWNER,
  };
  if (mode === 'sync') Object.assign(env, {
    GTAVMM_ENABLE_COMMUNITY_AUTOMATION: 'true', GTAVMM_ENABLE_PROJECT_SYNC: 'true',
    GTAVMM_PROJECTS_TOKEN: 'offline-fixture-only', GTAVMM_PROJECT_ID: 'project',
    GTAVMM_PROJECT_STATUS_FIELD_ID: 'field', GTAVMM_PROJECT_STATUS_FIELD_NAME: 'Status',
    GTAVMM_PROJECT_TODO_OPTION_ID: 'todo', GTAVMM_PROJECT_TODO_OPTION_NAME: 'Todo',
    GTAVMM_PROJECT_DONE_OPTION_ID: 'done', GTAVMM_PROJECT_DONE_OPTION_NAME: 'Done',
  });
  const issue = {
    number: 5, state: kind === 'issue' ? 'open' : 'closed', node_id: 'issue-id',
    repository_url: 'https://api.github.com/repos/' + SOURCE_REPOSITORY,
  };
  const pull = {
    number: 7, state: 'closed', node_id: 'pr-id', merged: true, merged_at: '2026-10-01T00:00:00Z',
    base: { repo: { full_name: SOURCE_REPOSITORY, id: SOURCE_ID }, ref: 'Source_Code' },
  };
  const links = [
    { number: 5, id: issue.node_id, repository: { nameWithOwner: SOURCE_REPOSITORY } },
    { number: 42, id: 'foreign-issue', repository: { nameWithOwner: 'foreign/repository' } },
  ];
  const field = { name: 'Status', id: 'field', options: [{ id: 'todo', name: 'Todo' }, { id: 'done', name: 'Done' }] };
  let item;
  const writes = [];
  let boardReads = 0;
  const head = { ref: BASE_REF, object: { type: 'commit', sha: version } };
  const client = {
    path: path => path,
    async request(path) { assert.equal(path, 'git/ref/heads/Source_Code'); return head; },
    async getIssue(n) { assert.equal(n, 5); return structuredClone(issue); },
    async getPullRequest(n) { assert.equal(n, 7); return structuredClone(pull); },
    async getClosingIssues(n) { assert.equal(n, 7); return structuredClone(links); },
    async getProjectStatusField(p, id) {
      boardReads++;
      assert.deepEqual([p, id], ['project', 'field']);
      return field;
    },
    async findProjectItem() { boardReads++; return item; },
    async addProjectItem(p, id) {
      writes.push(['add', p, id]);
      item = { id: 'item', statusOptionId: null };
      return item.id;
    },
    async updateProjectStatus(...args) {
      writes.push(['update', ...args]);
      item.statusOptionId = args.at(-1);
    },
  };
  return { event, env, issue, pull, field, client, links, head, writes, reads: () => boardReads };
}

test('owner verification reads only source metadata and ignores foreign closing references', async () => {
  for (const kind of ['issue', 'merged-pr']) {
    const f = fixture(kind);
    const result = await reconcileProject(f);
    assert.equal(result.status, 'verified-source');
    assert.equal(result.eligible, 1);
    assert.equal(f.reads(), 0);
    assert.deepEqual(f.writes, []);
  }
});

test('manual sync rejects missing switches, token or board configuration without writes', async () => {
  for (const key of ['GTAVMM_ENABLE_COMMUNITY_AUTOMATION', 'GTAVMM_ENABLE_PROJECT_SYNC',
    'GTAVMM_PROJECTS_TOKEN', 'GTAVMM_PROJECT_ID', 'GTAVMM_PROJECT_STATUS_FIELD_NAME', 'GTAVMM_PROJECT_DONE_OPTION_ID']) {
    const f = fixture('issue', 'sync');
    delete f.env[key];
    await assert.rejects(reconcileProject(f));
    assert.equal(f.reads(), 0);
    assert.deepEqual(f.writes, []);
  }
});

test('wrong source, caller, number and unmerged or off-branch PRs cannot reach project data', async () => {
  for (const change of [
    f => { f.event.inputs.number = '7.1'; },
    f => { f.event.inputs.number = '2147483648'; },
    f => { f.event.inputs.number = '0'; },
    f => { f.event.inputs.number = '../7'; },
    f => { f.event.sender.id++; },
    f => { f.env.GITHUB_ACTOR = 'other'; },
    f => { f.env.GITHUB_SHA = 'c'.repeat(40); },
    f => { f.head.object.sha = 'c'.repeat(40); },
    f => { f.pull.merged = false; },
    f => { f.pull.base.ref = 'other'; },
    f => { f.pull.base.repo.id++; },
    f => { f.issue.repository_url = 'https://api.github.com/repos/other/repo'; },
  ]) {
    const f = fixture('merged-pr', 'sync');
    change(f);
    await assert.rejects(reconcileProject(f));
    assert.equal(f.reads(), 0);
    assert.deepEqual(f.writes, []);
  }
});

test('issue events and manual merged PR verification reconcile without repeated writes', async () => {
  for (const kind of ['issue', 'merged-pr']) {
    const f = fixture(kind, 'sync');
    if (kind === 'issue') {
      delete f.event.inputs;
      f.env.GITHUB_EVENT_NAME = 'issues';
      Object.assign(f.event, { issue: f.issue, action: 'opened' });
    }
    const result = await reconcileProject(f);
    assert.equal(result.writes, 2);
    assert.deepEqual(f.writes, [
      ['add', 'project', 'issue-id'],
      ['update', 'project', 'item', 'field', kind === 'issue' ? 'todo' : 'done'],
    ]);
    assert.equal((await reconcileProject(f)).writes, 0);
    assert.equal(f.writes.length, 2);
  }
});

test('rejects pull_request_target before accessing the board', async () => {
  const f = fixture('merged-pr', 'sync');
  f.env.GITHUB_EVENT_NAME = 'pull_request_target';
  Object.assign(f.event, { pull_request: f.pull, action: 'closed' });
  await assert.rejects(reconcileProject(f), /Unsupported project event/);
  assert.equal(f.reads(), 0);
  assert.deepEqual(f.writes, []);
});

test('the shared project implementation rechecks field identity and the current checkout before writing', async () => {
  const mismatch = fixture('issue', 'sync');
  mismatch.field.options[0].name = 'unapproved';
  await assert.rejects(reconcileProject(mismatch), /configuration/);
  assert.deepEqual(mismatch.writes, []);
  const stale = fixture('issue', 'sync');
  const read = stale.client.findProjectItem;
  stale.client.findProjectItem = async (...args) => {
    stale.head.object.sha = 'c'.repeat(40);
    return read(...args);
  };
  await assert.rejects(reconcileProject(stale), /Source_Code changed/);
  assert.deepEqual(stale.writes, []);
});

test('reopened or unrelated linked issues are never marked done', async () => {
  for (const mutate of [
    f => { f.links[0].id = 'other'; },
    f => { f.issue.state = 'open'; },
    f => { f.links[0].repository.nameWithOwner = 'foreign/repository'; },
  ]) {
    const f = fixture('merged-pr', 'sync');
    mutate(f);
    assert.equal((await reconcileProject(f)).status, 'no-linked-issues');
    assert.deepEqual(f.writes, []);
  }
});
