// OpenAI-Codex, OpenAI-Codex_QA
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  assertCommunityResult,
  buildAutomationTask,
  configuredPathLabels,
  GitHubApiClient,
  discussionCommand,
  runDiscussionToIssue,
  runFirstContribution,
  runIssueIntake,
  runPathLabels,
  resolveTrustedCiPullRequest,
  runVerifiedCiPullRequest,
  runProjectSync,
  runStaleSweep as runScopedStaleSweep,
  staleWarningMarker,
  trustedCommunityContext,
  welcomeMarker,
} from './community-automation.mjs';

const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const bot = { login: 'github-actions[bot]', type: 'Bot' };
const day = 24 * 60 * 60 * 1000;
const iso = value => new Date(value).toISOString();
const copy = value => structuredClone(value);
const reporter = { id: 42, login: 'reporter', type: 'User' };
const staleScope = { allowedIssues: [91, 92], minCreatedAt: '2025-01-01T00:00:00.000Z' };
const runStaleSweep = (client, options) => runScopedStaleSweep(client, { ...staleScope, ...options });

function bugIssue({ number = 17, body = '### App version and Windows version\n_No response_\n\n### Steps to reproduce\n_No response_\n\n### Expected and actual behavior\n_No response_', labels = [] } = {}) {
  return {
    number,
    state: 'open',
    title: '[Bug] Intake regression',
    body,
    labels: copy(labels),
    assignees: [],
    milestone: null,
    locked: false,
    created_at: '2025-12-01T00:00:00.000Z',
    user: reporter,
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

class IntakeFake {
  constructor(issue, labels) {
    this.issue = issue;
    this.labels = labels.map(name => ({ name }));
    this.timeline = [];
    this.comments = [];
    this.writes = [];
    this.reads = 0;
  }
  async getIssue() { this.reads++; return copy(this.issue); }
  async listLabels() { this.reads++; return copy(this.labels); }
  async listIssueComments() { this.reads++; return copy(this.comments); }
  async listIssueTimeline() { this.reads++; return copy(this.timeline); }
  async createIssueComment(_number, body) {
    this.writes.push(['comment', body]);
    this.comments.push({ id: 51, user: bot, body, created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z' });
  }
  async updateIssueComment(id, body) {
    this.writes.push(['edit-comment', id, body]);
    Object.assign(this.comments.find(comment => comment.id === id), { body });
  }
  async addIssueLabel(_number, name) {
    this.writes.push(['add-label', name]);
    this.issue.labels.push({ name });
  }
  async removeIssueLabel(_number, name) {
    this.writes.push(['remove-label', name]);
    this.issue.labels = this.issue.labels.filter(label => label.name !== name);
  }
}

function staleFixture({ now, warningAt, issueUpdatedAt = warningAt, timeline = [], comments } = {}) {
  const body = `${staleWarningMarker}\nThis issue is awaiting an update.\n<!-- gtavmm-stale-reviewed-at:${iso(warningAt)} -->`;
  const warning = {
    id: 91,
    user: bot,
    body,
    created_at: iso(warningAt),
    updated_at: iso(warningAt),
  };
  const issue = {
    number: 91,
    state: 'open',
    title: 'Old issue',
    body: 'A report',
    labels: [{ name: 'stale' }],
    assignees: [],
    milestone: null,
    locked: false,
    created_at: '2025-12-01T00:00:00.000Z',
    user: reporter,
    updated_at: iso(issueUpdatedAt),
  };
  const fixture = {
    issue,
    labels: [{ name: 'stale' }],
    comments: comments ?? [warning],
    timeline: copy(timeline),
    commentReads: 0,
    closed: [],
    edits: [],
    async listLabels() { return copy(this.labels); },
    async listOpenIssues() { return [{ number: this.issue.number }]; },
    async getIssue() { return copy(this.issue); },
    async listIssueComments() { this.commentReads++; return copy(this.comments); },
    async listIssueTimeline() { return copy(this.timeline); },
    async updateIssueComment(id, nextBody) {
      this.edits.push({ id, body: nextBody });
      const comment = this.comments.find(item => item.id === id);
      const reviewedAt = /gtavmm-stale-reviewed-at:([^ ]+) /.exec(nextBody)?.[1] ??
        /gtavmm-stale-reviewed-at:([^\s]+) -->/.exec(nextBody)?.[1];
      comment.body = nextBody;
      comment.updated_at = reviewedAt ?? iso(now);
      this.issue.updated_at = iso(now);
      return copy(comment);
    },
    async addIssueLabel(_number, name) {
      this.issue.labels.push({ name });
      this.timeline.push({
        event: 'labeled',
        actor: { login: BOT_LOGIN },
        label: { name },
        created_at: iso(now),
      });
      this.issue.updated_at = iso(now);
    },
    async closeIssue(number) { this.closed.push(number); },
  };
  return fixture;
}

const BOT_LOGIN = 'github-actions[bot]';

const projectConfig = {
  projectId: 'PVT_demo',
  statusFieldId: 'PVTF_demo',
  statusFieldName: 'Status',
  todoOptionId: 'opt_todo',
  todoOptionName: 'Todo',
  doneOptionId: 'opt_done',
  doneOptionName: 'Done',
};

test('community execution requires the canonical repository, trusted branch and matching event', () => {
  const env = { GITHUB_REPOSITORY: repository, GITHUB_REF: 'refs/heads/Source_Code', GITHUB_REF_PROTECTED: 'true', GITHUB_EVENT_NAME: 'workflow_run' };
  const event = { repository: { full_name: repository, id: 1261155644, owner: { id: 157894869 }, default_branch: 'Source_Code' } };
  assert.equal(trustedCommunityContext('labels', env, event), true);
  assert.equal(trustedCommunityContext('intake', env, event), false);
  assert.equal(trustedCommunityContext('labels', { ...env, GITHUB_REF: 'refs/pull/2/merge' }, event), false);
  assert.equal(trustedCommunityContext('labels', { ...env, GITHUB_REF_PROTECTED: 'false' }, event), false);
  assert.equal(trustedCommunityContext('labels', { ...env, GITHUB_EVENT_NAME: 'pull_request_target' }, event), false);
  assert.equal(trustedCommunityContext('labels', env, { repository: { full_name: 'other/repo' } }), false);
});

test('each community feature requires its own switch as well as the master switch', () => {
  const env = { GITHUB_REPOSITORY: repository, GITHUB_EVENT_NAME: 'issues', GTAVMM_ENABLE_COMMUNITY_AUTOMATION: 'true' };
  for (const [feature, flag] of [
    ['intake', 'GTAVMM_ENABLE_ISSUE_INTAKE'], ['welcome', 'GTAVMM_ENABLE_FIRST_CONTRIBUTION'],
    ['labels', 'GTAVMM_ENABLE_PR_PATH_LABELS'], ['stale', 'GTAVMM_ENABLE_STALE_ACTIONS'],
    ['discussion', 'GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES'],
  ]) {
    const settings = { ...env, GTAVMM_DISCUSSION_OWNER_ID: '157894869' };
    assert.equal(buildAutomationTask(feature, { action: 'opened' }, settings).options.enabled, false);
    settings[flag] = 'true';
    assert.equal(buildAutomationTask(feature, { action: 'opened' }, settings).options.enabled, true);
    settings.GTAVMM_ENABLE_COMMUNITY_AUTOMATION = 'false';
    assert.equal(buildAutomationTask(feature, { action: 'opened' }, settings).options.enabled, false);
  }
});

test('workflow environment is mapped to CLI feature inputs without shell interpolation', () => {
  const base = {
    GITHUB_REPOSITORY: repository,
    GITHUB_TOKEN: 'offline-fake',
    GITHUB_EVENT_NAME: 'issues',
    GTAVMM_ENABLE_COMMUNITY_AUTOMATION: 'true',
    GTAVMM_ENABLE_ISSUE_INTAKE: 'true',
    GTAVMM_ENABLE_FIRST_CONTRIBUTION: 'true',
    GTAVMM_ENABLE_PR_PATH_LABELS: 'true',
  };
  const issue = { number: 12, user: { id: 42, login: 'reporter', type: 'User' } };
  const sender = { id: 42, login: 'reporter', type: 'User' };
  assert.deepEqual(buildAutomationTask('intake', { action: 'opened', issue, sender }, base), {
    feature: 'intake', repository,
    options: { enabled: true, issueNumber: 12, eventType: 'issues', sender },
  });
  assert.deepEqual(buildAutomationTask('welcome', { action: 'opened', issue, sender }, base), {
    feature: 'welcome', repository,
    options: { enabled: true, issueNumber: 12, eventType: 'issues', sender, author: issue.user, intakeEnabled: true },
  });
  assert.deepEqual(buildAutomationTask('stale', {}, {
    ...base,
    GTAVMM_ENABLE_STALE_ACTIONS: 'true',
    GTAVMM_STALE_INACTIVE_DAYS: '75',
    GTAVMM_STALE_WARNING_DAYS: '35',
    GTAVMM_STALE_ALLOWED_ISSUES: '91,92',
    GTAVMM_STALE_MIN_CREATED_AT: staleScope.minCreatedAt,
  }), {
    feature: 'stale', repository,
    options: { enabled: true, inactiveDays: 75, warningDays: 35, ...staleScope },
  });
  const discussionEvent = {
    discussion: { number: 9, title: '[Acceptance only] Test', user: sender },
    action: 'created', sender,
    comment: { id: 123, node_id: 'DC_graphql_node', user: sender },
  };
  const discussionTask = buildAutomationTask('discussion', discussionEvent, {
    ...base,
    GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES: 'true',
    GITHUB_EVENT_NAME: 'discussion_comment',
    GTAVMM_DISCUSSION_OWNER_ID: '42',
  });
  assert.deepEqual(discussionTask.options, {
    enabled: true,
    repository,
    discussionNumber: 9,
    discussionTitle: '[Acceptance only] Test', discussionAuthorId: 42,
    discussionCommentNodeId: 'DC_graphql_node',
    commentAuthor: 'reporter', commentAuthorId: 42, sender, ownerId: 42,
    eventType: 'discussion_comment', eventAction: 'created',
  });
  assert.equal(buildAutomationTask('discussion', {
    discussion: { number: 9 }, comment: { id: 123, user: { login: 'maintainer' } },
  }, {
    ...base,
    GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES: 'true',
    GTAVMM_DISCUSSION_OWNER_ID: '42',
  }).options.discussionCommentNodeId, undefined);
  const projectEnv = {
    ...base,
    GITHUB_EVENT_NAME: 'issues',
    GTAVMM_ENABLE_PROJECT_SYNC: 'true',
    GTAVMM_PROJECTS_TOKEN: 'offline-project-fake',
    GTAVMM_PROJECT_ID: projectConfig.projectId,
    GTAVMM_PROJECT_STATUS_FIELD_ID: projectConfig.statusFieldId,
    GTAVMM_PROJECT_STATUS_FIELD_NAME: projectConfig.statusFieldName,
    GTAVMM_PROJECT_TODO_OPTION_ID: projectConfig.todoOptionId,
    GTAVMM_PROJECT_TODO_OPTION_NAME: projectConfig.todoOptionName,
    GTAVMM_PROJECT_DONE_OPTION_ID: projectConfig.doneOptionId,
    GTAVMM_PROJECT_DONE_OPTION_NAME: projectConfig.doneOptionName,
  };
  const projectTask = buildAutomationTask('project', { action: 'opened', issue }, projectEnv);
  assert.equal(projectTask.options.enabled, true);
  assert.equal(projectTask.options.event.name, 'issues');
  assert.equal(projectTask.options.event.issue.number, 12);
  assert.deepEqual(projectTask.options.config, projectConfig);
  assert.equal(buildAutomationTask('intake', { issue }, {
    ...base, GTAVMM_ENABLE_COMMUNITY_AUTOMATION: undefined,
  }).options.enabled, false);
  assert.equal(buildAutomationTask('stale', {}, {
    ...base, GTAVMM_ENABLE_STALE_ACTIONS: undefined,
  }).options.enabled, false);
  assert.equal(buildAutomationTask('discussion', discussionEvent, {
    ...base, GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES: 'true',
  }).options.enabled, false);
});

test('all automation entry points stop before API reads while disabled', async () => {
  let calls = 0;
  const client = new Proxy({}, { get: () => async () => { calls++; throw new Error('unexpected API access'); } });
  assert.deepEqual(await runIssueIntake(client, { enabled: false, issueNumber: 1 }), { status: 'disabled', writes: 0 });
  assert.deepEqual(await runFirstContribution(client, { enabled: false }), { status: 'disabled', writes: 0 });
  assert.deepEqual(await runStaleSweep(client, { enabled: false }), { status: 'disabled', writes: 0, issues: 0 });
  assert.deepEqual(await runProjectSync(client, { enabled: false }), { status: 'disabled', writes: 0 });
  assert.deepEqual(await runDiscussionToIssue(client, { enabled: false }), { status: 'disabled', writes: 0 });
  assert.equal(calls, 0);
});

test('Issue intake adds a single reminder when needs-info is absent and becomes idempotent', async () => {
  const client = new IntakeFake(bugIssue(), ['bug']);
  const first = await runIssueIntake(client, { enabled: true, issueNumber: 17, eventType: 'issues', sender: reporter });
  assert.deepEqual(first, { status: 'updated', writes: 2 });
  assert.deepEqual(client.issue.labels.map(item => item.name), ['bug']);
  assert.equal(client.comments.length, 1);
  assert.match(client.comments[0].body, /gtavmm-issue-form-reminder/);
  assert.doesNotMatch(client.comments[0].body, /gtavmm-needs-info-managed/);
  const retry = await runIssueIntake(client, { enabled: true, issueNumber: 17, eventType: 'issues', sender: reporter });
  assert.deepEqual(retry, { status: 'no-change', writes: 0 });
  assert.equal(client.comments.length, 1);
});

test('intake excludes bots and never removes a label last applied by a person', async () => {
  const client = new IntakeFake(bugIssue(), ['bug', 'needs-info']);
  assert.deepEqual(await runIssueIntake(client, {
    enabled: true, issueNumber: 17, eventType: 'issues', sender: bot,
  }), { status: 'invalid-event', writes: 0 });
  client.issue.user = bot;
  assert.deepEqual(await runIssueIntake(client, {
    enabled: true, issueNumber: 17, eventType: 'issues', sender: reporter,
  }), { status: 'not-open-human-issue', writes: 0 });
  client.issue = bugIssue({
    body: '### App version and Windows version\n1 / 11\n### Steps to reproduce\nOpen\n### Expected and actual behavior\nResult',
    labels: ['needs-info', 'bug'],
  });
  client.comments = [{ id: 51, user: bot, body: '<!-- gtavmm-issue-form-reminder -->\n<!-- gtavmm-needs-info-managed -->\nPlease complete fields.' }];
  client.listIssueTimeline = async () => [{
    event: 'labeled', label: { name: 'needs-info' }, actor: reporter, created_at: '2026-01-02T00:00:00Z',
  }];
  assert.deepEqual(await runIssueIntake(client, { enabled: true, issueNumber: 17, eventType: 'issues', sender: reporter }),
    { status: 'pending-needs-info-evidence', writes: 0 });
  assert.deepEqual(client.writes, []);
  assert.match(client.comments[0].body, /gtavmm-needs-info-managed/);
});

const intakeOptions = { enabled: true, issueNumber: 17, eventType: 'issues', sender: reporter };
const completedForm = '### App version and Windows version\n1 / 11\n### Steps to reproduce\nOpen\n### Expected and actual behavior\nResult';
const change = (event, seconds, actor = { ...bot, id: 41898282 }) => ({
  event, actor, label: { name: 'needs-info' }, created_at: iso(Date.parse('2026-01-01T00:00:00Z') + seconds * 1000),
});

async function completedIntake() {
  const client = new IntakeFake(bugIssue(), ['bug', 'needs-info']);
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'updated', writes: 3 });
  assert.deepEqual(client.issue.labels.map(label => label.name), ['bug', 'needs-info']);
  assert.match(client.comments[0].body, /gtavmm-needs-info-managed/);
  client.writes = [];
  client.issue.body = completedForm;
  return client;
}

test('intake waits for both bot changes and retries an eventually consistent removal without another write', async () => {
  const client = await completedIntake();
  const original = copy(client.comments);
  client.timeline = [change('labeled', 1)];
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'pending-needs-info-evidence', writes: 1 });
  assert.deepEqual(client.writes, [['remove-label', 'needs-info']]);
  assert.deepEqual(client.comments, original);
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'pending-needs-info-evidence', writes: 0 });
  client.timeline.unshift(change('unlabeled', 3));
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'updated', writes: 1 });
  assert.equal(client.comments.length, 1);
  assert.equal(client.comments[0].id, original[0].id);
  assert.match(client.comments[0].body, /All required form fields are present/);
  assert.doesNotMatch(client.comments[0].body, /gtavmm-needs-info-managed/);
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'no-change', writes: 0 });
  assert.deepEqual(client.issue.labels.map(label => label.name), ['bug']);
});

test('intake immediately resolves a verified bot add and removal in one pass', async () => {
  const client = await completedIntake();
  client.timeline = [change('labeled', 1)];
  const remove = client.removeIssueLabel.bind(client);
  client.removeIssueLabel = async (number, label) => {
    await remove(number, label);
    client.timeline.push(change('unlabeled', 2));
  };
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'updated', writes: 2 });
  assert.deepEqual(client.writes.map(([kind]) => kind), ['remove-label', 'edit-comment']);
  assert.match(client.comments[0].body, /All required form fields are present/);
  assert.doesNotMatch(client.comments[0].body, /gtavmm-needs-info-managed/);
});

test('intake preserves managed reminders on missing, stale, ambiguous or human label evidence', async () => {
  for (const [present, timeline] of [
    [true, []], [true, [change('labeled', -1)]], [true, [change('labeled', 1, reporter)]],
    [true, [change('labeled', 1, { ...bot, id: 99 })]],
    [true, [change('labeled', 1), { ...change('unlabeled', 2), label: null }]],
    [true, [change('labeled', 1), change('unlabeled', 1)]],
    [true, [{ ...change('labeled', 1), created_at: 'invalid' }]],
    [false, []], [false, [change('unlabeled', 3)]],
    [false, [change('labeled', 1, reporter), change('unlabeled', 3)]],
    [false, [change('labeled', 1), change('unlabeled', 3, reporter)]],
    [false, [change('labeled', 1), change('unlabeled', 1)]],
    [false, [change('labeled', -3), change('unlabeled', -2)]],
  ]) {
    const client = await completedIntake();
    const original = copy(client.comments);
    if (!present) client.issue.labels = [{ name: 'bug' }];
    client.timeline = timeline;
    assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'pending-needs-info-evidence', writes: 0 });
    assert.deepEqual(client.writes, []);
    assert.deepEqual(client.comments, original);
  }
});

test('intake does not take over a manual label or reapply one removed by a person', async () => {
  const client = new IntakeFake(bugIssue({ labels: ['needs-info', 'bug'] }), ['bug', 'needs-info']);
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'updated', writes: 1 });
  assert.doesNotMatch(client.comments[0].body, /gtavmm-needs-info-managed/);
  const original = copy(client.comments);
  client.issue.body = completedForm;
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'pending-needs-info-evidence', writes: 0 });
  client.issue = bugIssue({ labels: ['bug'] });
  client.timeline = [change('labeled', 1), change('unlabeled', 2, reporter)];
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'pending-needs-info-evidence', writes: 0 });
  client.issue.body = completedForm;
  assert.deepEqual(await runIssueIntake(client, intakeOptions), { status: 'pending-needs-info-evidence', writes: 0 });
  assert.deepEqual(client.comments, original);
  const managed = await completedIntake();
  managed.issue = bugIssue({ labels: ['bug'] });
  assert.deepEqual(await runIssueIntake(managed, intakeOptions), { status: 'pending-needs-info-evidence', writes: 0 });
  assert.deepEqual(managed.writes, []);
});

test('first contribution welcome uses one bot marker and avoids duplicate comments', async () => {
  const author = { id: 42, login: 'reporter', type: 'User' };
  const issue = { ...bugIssue(), user: author };
  const client = {
    comments: [],
    async listAuthorIssueNumbers() { return [17]; },
    async getIssue() { return copy(issue); },
    async listIssueComments() { return copy(this.comments); },
    async createIssueComment(_number, body) { this.comments.push({ id: 2, user: bot, body }); },
  };
  const args = { enabled: true, issueNumber: 17, eventType: 'issues', sender: author, author };
  assert.deepEqual(await runFirstContribution(client, { ...args, intakeEnabled: true }), { status: 'handled-by-intake', writes: 0 });
  assert.deepEqual(await runFirstContribution(client, { ...args, sender: bot }), { status: 'invalid-or-nonhuman-event', writes: 0 });
  assert.deepEqual(await runFirstContribution(client, args), { status: 'welcomed', writes: 1 });
  assert.equal(client.comments[0].body.split(welcomeMarker).length, 2);
  assert.deepEqual(await runFirstContribution(client, args), { status: 'already-welcomed', writes: 0 });
  assert.equal(client.comments.length, 1);
});

test('path labels require the checked-in rules, existing labels and the current human PR', async () => {
  const configText = await readFile(new URL('../labeler.yml', import.meta.url), 'utf8');
  assert.deepEqual(configuredPathLabels(configText), ['rust', 'javascript', 'documentation', 'github_actions']);
  assert.equal(configuredPathLabels(configText.replace('"rust":', '"new-label":')), null);
  const sha = 'a'.repeat(40);
  const pr = { number: 25, state: 'open', user: reporter, head: { sha }, base: { ref: 'Source_Code', sha },
    changed_files: 2, labels: [] };
  const options = { enabled: true, eventType: 'workflow_run', configText, verifyCurrent: async () => true,
    event: { action: 'completed', sender: reporter, pull_request: copy(pr) } };
  const client = {
    pr: copy(pr), labels: ['rust', 'javascript', 'documentation', 'github_actions'], writes: [],
    async getPullRequest() { return copy(this.pr); },
    async listLabels() { return this.labels.map(name => ({ name })); },
    async listPullRequestFiles() { return [{ filename: 'crates/core/src/lib.rs' }, { filename: 'README.md' }]; },
    async addIssueLabel(_number, name) { this.writes.push(name); this.pr.labels.push({ name }); },
  };
  assert.deepEqual(await runPathLabels(client, options), { status: 'updated', writes: 2 });
  assert.deepEqual(client.writes, ['rust', 'documentation']);
  assert.deepEqual(await runPathLabels(client, options), { status: 'no-change', writes: 0 });
  client.labels = ['rust', 'documentation', 'github_actions'];
  assert.deepEqual(await runPathLabels(client, options), {
    status: 'blocked-missing-path-labels', writes: 0, missingLabels: ['javascript'],
  });
  assert.equal((await runPathLabels(client, { ...options, event: { ...options.event, sender: bot } })).status, 'invalid-event');
  client.labels.push('javascript');
  client.pr.head.sha = 'b'.repeat(40);
  assert.equal((await runPathLabels(client, options)).status, 'stale-pull-request');
});

function ciPullRequestFixture() {
  const head = 'a'.repeat(40);
  const base = 'b'.repeat(40);
  const repo = { full_name: repository, id: 1261155644, owner: { id: 157894869 }, default_branch: 'Source_Code' };
  const fork = { full_name: 'reporter/GTAV_Mods_Manager', id: 1234 };
  const run = {
    id: 50, workflow_id: 7, run_attempt: 1, name: 'CI', event: 'pull_request', status: 'completed',
    conclusion: 'failure', head_sha: head, repository: repo, head_repository: fork,
    pull_requests: [{ number: 25, head: { sha: head }, base: { ref: 'Source_Code', sha: base } }],
  };
  const event = { action: 'completed', repository: repo, workflow_run: { id: 50, workflow_id: 7, run_attempt: 1, head_sha: head } };
  const pr = { number: 25, state: 'open', user: copy(reporter), head: { sha: head, repo: copy(fork) },
    base: { ref: 'Source_Code', sha: base, repo: copy(repo) }, changed_files: 2, labels: [] };
  const client = {
    run, pr, user: copy(reporter), workflow: { id: 7, name: 'CI', path: '.github/workflows/ci.yml', state: 'active' },
    writes: [], comments: [], runReads: 0,
    async getWorkflowRun() { this.runReads++; return copy(this.run); },
    async getWorkflow() { return copy(this.workflow); },
    async getPullRequest() { return copy(this.pr); },
    async getUser() { return copy(this.user); },
    async getIssue() { return { number: 25, state: 'open', user: reporter, pull_request: {} }; },
    async listAuthorIssueNumbers() { return [25]; },
    async listIssueComments() { return copy(this.comments); },
    async createIssueComment(_n, body) { this.writes.push('welcome'); this.comments.push({ id: 80, user: bot, body }); },
    async listLabels() { return ['rust', 'javascript', 'documentation', 'github_actions']; },
    async listPullRequestFiles() { return [{ filename: 'crates/core/src/lib.rs' }, { filename: 'README.md' }]; },
    async addIssueLabel(_n, name) { this.writes.push(name); this.pr.labels.push(name); },
  };
  return { client, event };
}

function assertPrCommunityWorkflow(text) {
  const workflow = text.replace(/\r\n/g, '\n');
  assert.match(workflow, /workflow_run:\n    workflows: \[CI\]\n    types: \[completed\]/);
  assert.doesNotMatch(workflow, /pull_request_target:|download-artifact|actions\/cache|ref:.*workflow_run/);
  assert.match(workflow, /ref: refs\/heads\/Source_Code/);
  assert.match(workflow, /actions: read/);
  assert.match(workflow, /package-manager-cache: false/);
  assert.match(workflow, /persist-credentials: false/);
}

function assertProjectCommunityWorkflow(text) {
  const project = text.replace(/\r\n/g, '\n');
  assert.doesNotMatch(project, /pull_request_target:/);
  assert.match(project, /issues:\n    types: \[opened, reopened, closed\]/);
  assert.match(project, /workflow_dispatch:/);
}

test('PR community workflows use protected CI events without PR checkout or artifacts', async () => {
  for (const file of ['community-pr-path-labels.yml', 'community-first-contribution.yml']) {
    const text = await readFile(new URL('../workflows/' + file, import.meta.url), 'utf8');
    const lf = text.replace(/\r\n/g, '\n');
    for (const variant of [lf, lf.replace(/\n/g, '\r\n')]) {
      assertPrCommunityWorkflow(variant);
      assert.throws(() => assertPrCommunityWorkflow(variant.replace('workflow_run:', 'pull_request_target:')));
      assert.throws(() => assertPrCommunityWorkflow(variant.replace('types: [completed]', 'types: [requested]')));
    }
  }
  const text = await readFile(new URL('../workflows/community-project-sync.yml', import.meta.url), 'utf8');
  const lf = text.replace(/\r\n/g, '\n');
  for (const variant of [lf, lf.replace(/\n/g, '\r\n')]) {
    assertProjectCommunityWorkflow(variant);
    assert.throws(() => assertProjectCommunityWorkflow('pull_request_target:\n' + variant));
  }
});

test('trusted CI completion handles failed CI and fork PRs without executing their content', async () => {
  const configText = await readFile(new URL('../labeler.yml', import.meta.url), 'utf8');
  const { client, event } = ciPullRequestFixture();
  assert.equal((await resolveTrustedCiPullRequest(client, event)).number, 25);
  assert.deepEqual(await runVerifiedCiPullRequest(client, { feature: 'labels', event, enabled: true, configText }),
    { status: 'updated', writes: 2 });
  assert.deepEqual(client.writes, ['rust', 'documentation']);
  assert.equal((await runVerifiedCiPullRequest(client, { feature: 'labels', event, enabled: true, configText })).writes, 0);
  assert.equal((await runVerifiedCiPullRequest(client, { feature: 'welcome', event, enabled: true })).writes, 1);
  assert.equal((await runVerifiedCiPullRequest(client, { feature: 'welcome', event, enabled: true })).writes, 0);
});

test('CI provenance, unique binding, live identity and latest head are mandatory', async () => {
  for (const mutate of [
    f => { f.event.action = 'requested'; },
    f => { f.client.run.repository.id++; },
    f => { f.client.run.event = 'push'; },
    f => { f.client.run.run_attempt++; },
    f => { f.client.run.pull_requests.push(copy(f.client.run.pull_requests[0])); },
    f => { f.client.workflow.path = '.github/workflows/other.yml'; },
    f => { f.client.pr.head.sha = 'c'.repeat(40); },
    f => { f.client.pr.base.sha = 'c'.repeat(40); },
    f => { f.client.pr.head.repo.id++; },
    f => { f.client.user.id++; },
    f => { f.client.pr.user = bot; },
  ]) {
    const fixture = ciPullRequestFixture();
    mutate(fixture);
    assert.equal(await resolveTrustedCiPullRequest(fixture.client, fixture.event), null);
    assert.equal((await runVerifiedCiPullRequest(fixture.client, {
      feature: 'welcome', event: fixture.event, enabled: true,
    })).writes, 0);
    assert.deepEqual(fixture.client.writes, []);
  }
});

test('rechecks CI and the PR before each write, including after an earlier label', async () => {
  const configText = await readFile(new URL('../labeler.yml', import.meta.url), 'utf8');
  const { client, event } = ciPullRequestFixture();
  const add = client.addIssueLabel;
  client.addIssueLabel = async function (...args) {
    await add.apply(this, args);
    this.pr.head.sha = 'c'.repeat(40);
  };
  assert.deepEqual(await runVerifiedCiPullRequest(client, { feature: 'labels', event, enabled: true, configText }),
    { status: 'changed-before-write', writes: 1 });
  assert.deepEqual(client.writes, ['rust']);
  const welcome = ciPullRequestFixture();
  const getRun = welcome.client.getWorkflowRun;
  welcome.client.getWorkflowRun = async function () {
    const run = await getRun.call(this);
    if (this.runReads > 1) run.run_attempt++;
    return run;
  };
  assert.deepEqual(await runVerifiedCiPullRequest(welcome.client, {
    feature: 'welcome', event: welcome.event, enabled: true,
  }), { status: 'changed-before-write', writes: 0 });
});

test('stale actions stop when the repository has no pre-created stale label', async () => {
  let writes = 0;
  const client = {
    async listLabels() { return [{ name: 'bug' }]; },
    async listOpenIssues() { throw new Error('must stop before scanning'); },
    async addIssueLabel() { writes++; },
    async closeIssue() { writes++; },
  };
  assert.deepEqual(await runStaleSweep(client, { enabled: true, now: Date.UTC(2026, 0, 1) }), {
    status: 'blocked-missing-stale-label', writes: 0, issues: 0,
  });
  assert.equal(writes, 0);
});

test('enabled stale configuration failures fail the CLI without exposing input data', async () => {
  const forbidden = new Proxy({}, { get: () => async () => { throw new Error('Unexpected API access.'); } });
  const invalid = await runScopedStaleSweep(forbidden, { enabled: true, allowedIssues: [] });
  assert.deepEqual(invalid, { status: 'invalid-config', writes: 0, issues: 0 });
  assert.throws(() => assertCommunityResult('stale', true, invalid), {
    message: 'Stale automation configuration is invalid; no writes were attempted.',
  });
  const missing = await runScopedStaleSweep({ async listLabels() { return []; } }, {
    enabled: true, ...staleScope,
  });
  assert.deepEqual(missing, { status: 'blocked-missing-stale-label', writes: 0, issues: 0 });
  assert.throws(() => assertCommunityResult('stale', true, missing), {
    message: 'The required stale label is missing; no writes were attempted.',
  });
  for (const status of ['disabled', 'no-change']) {
    assert.doesNotThrow(() => assertCommunityResult('stale', true, { status, writes: 0 }));
  }
  assert.doesNotThrow(() => assertCommunityResult('stale', false, invalid));
  assert.doesNotThrow(() => assertCommunityResult('intake', true, invalid));
});

test('stale actions require an explicit issue list and creation cutoff and skip protected or bot issues', async () => {
  const now = Date.UTC(2026, 3, 1);
  const client = staleFixture({ now, warningAt: now - 31 * day });
  for (const scope of [{}, { allowedIssues: [91] }, { allowedIssues: [91, 91], minCreatedAt: staleScope.minCreatedAt }]) {
    assert.deepEqual(await runScopedStaleSweep(client, { enabled: true, now, ...scope }), {
      status: 'invalid-config', writes: 0, issues: 0,
    });
  }
  for (const change of [
    issue => { issue.created_at = '2024-12-31T00:00:00.000Z'; },
    issue => { issue.user = bot; },
    issue => { issue.labels.push({ name: 'security' }); },
    issue => { issue.locked = true; },
  ]) {
    const candidate = staleFixture({ now, warningAt: now - 31 * day });
    change(candidate.issue);
    assert.deepEqual(await runScopedStaleSweep(candidate, { enabled: true, now, ...staleScope }), {
      status: 'no-change', writes: 0, issues: 0,
    });
    assert.deepEqual(candidate.closed, []);
  }
  assert.deepEqual(await runScopedStaleSweep(client, { enabled: true, now, allowedIssues: [92], minCreatedAt: staleScope.minCreatedAt }), {
    status: 'no-change', writes: 0, issues: 0,
  });
});

test('a delayed stale label bot event refreshes the warning clock from that event', async () => {
  const now = Date.UTC(2026, 3, 1);
  const warningAt = now - 10 * day;
  const labelAt = warningAt + 5_000;
  const client = staleFixture({
    now,
    warningAt,
    issueUpdatedAt: labelAt + 5_000,
    timeline: [{
      event: 'labeled', actor: { login: BOT_LOGIN }, label: { name: 'stale' }, created_at: iso(labelAt),
    }],
  });
  const result = await runStaleSweep(client, { enabled: true, now, warningDays: 30 });
  assert.deepEqual(result, { status: 'updated', writes: 1, issues: 1 });
  assert.equal(client.edits.length, 1);
  assert.match(client.edits[0].body, new RegExp(iso(labelAt).replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.deepEqual(client.closed, []);
});

test('service timestamps after a bot warning are attributable only without other recent activity', async t => {
  const base = Date.UTC(2026, 3, 1, 5, 0, 9);
  const reviewedAt = Date.UTC(2026, 1, 18, 4, 59, 56);
  const warningCreatedAt = Date.UTC(2026, 1, 18, 5, 0, 1);
  const labelAt = Date.UTC(2026, 1, 18, 5, 0, 4);
  const serviceAt = Date.UTC(2026, 1, 18, 5, 0, 9);
  const botWarning = {
    id: 91,
    user: bot,
    body: `${staleWarningMarker}\nWarning\n<!-- gtavmm-stale-reviewed-at:${iso(reviewedAt)} -->`,
    created_at: iso(warningCreatedAt),
    updated_at: iso(serviceAt),
  };
  const timeline = [
    { event: 'commented', actor: bot, comment: { id: 91, body: botWarning.body }, created_at: iso(warningCreatedAt) },
    { event: 'labeled', actor: bot, label: { name: 'stale' }, created_at: iso(labelAt) },
  ];

  await t.test('warning update timestamp advances five seconds past reviewed_at', async () => {
    const client = staleFixture({
      now: base,
      warningAt: reviewedAt,
      issueUpdatedAt: serviceAt,
      timeline,
      comments: [botWarning],
    });
    client.updateIssueComment = async function (id, body) {
      this.edits.push({ id, body });
      const comment = this.comments.find(item => item.id === id);
      comment.body = body;
      comment.updated_at = iso(serviceAt);
      this.issue.updated_at = iso(serviceAt);
      return copy(comment);
    };
    const result = await runStaleSweep(client, { enabled: true, now: base, inactiveDays: 60, warningDays: 30 });
    assert.deepEqual(result, { status: 'updated', writes: 1, issues: 1 });
    assert.equal(client.edits.length, 1);
    assert.match(client.edits[0].body, new RegExp(iso(labelAt).replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.deepEqual(client.closed, []);
    await runStaleSweep(client, { enabled: true, now: base, inactiveDays: 60, warningDays: 30 });
    assert.deepEqual(client.closed, [91]);
  });

  await t.test('a human event between the label and service update blocks closure', async () => {
    const humanAt = Date.UTC(2026, 1, 18, 5, 0, 7);
    const client = staleFixture({
      now: base,
      warningAt: reviewedAt,
      issueUpdatedAt: serviceAt,
      timeline: [
        ...timeline,
        { event: 'edited', actor: { login: 'maintainer' }, created_at: iso(humanAt) },
      ],
      comments: [botWarning],
    });
    client.updateIssueComment = async function (id, body) {
      this.edits.push({ id, body });
      const comment = this.comments.find(item => item.id === id);
      comment.body = body;
      comment.updated_at = iso(serviceAt);
      this.issue.updated_at = iso(serviceAt);
      return copy(comment);
    };
    await runStaleSweep(client, { enabled: true, now: base, inactiveDays: 60, warningDays: 30 });
    assert.deepEqual(client.closed, []);
    assert.equal(client.edits.length, 0);
  });
});

test('human comments and unrecognized timeline activity prevent stale closure', async t => {
  const now = Date.UTC(2026, 3, 1);
  const warningAt = now - 31 * day;
  await t.test('recent human comment', async () => {
    const humanAt = now - day;
    const client = staleFixture({
      now,
      warningAt,
      issueUpdatedAt: humanAt,
      timeline: [{ event: 'commented', actor: { login: 'human' }, created_at: iso(humanAt) }],
    });
    await runStaleSweep(client, { enabled: true, now });
    assert.deepEqual(client.closed, []);
  });
  await t.test('unknown bot edit event', async () => {
    const editedAt = now - day;
    const client = staleFixture({
      now,
      warningAt,
      issueUpdatedAt: editedAt,
      timeline: [{ event: 'edited', actor: { login: BOT_LOGIN }, created_at: iso(editedAt) }],
    });
    await runStaleSweep(client, { enabled: true, now });
    assert.deepEqual(client.closed, []);
  });
});

test('last comment reread skips closure when the warning was refreshed moments ago', async () => {
  const now = Date.UTC(2026, 3, 1);
  const warningAt = now - 31 * day;
  const original = {
    id: 91,
    user: bot,
    body: `${staleWarningMarker}\nWarning\n<!-- gtavmm-stale-reviewed-at:${iso(warningAt)} -->`,
    created_at: iso(warningAt),
    updated_at: iso(warningAt),
  };
  const refreshedAt = now - 1_000;
  const refreshed = {
    ...original,
    body: `${staleWarningMarker}\nWarning refreshed\n<!-- gtavmm-stale-reviewed-at:${iso(refreshedAt)} -->`,
    updated_at: iso(warningAt),
  };
  const client = staleFixture({ now, warningAt });
  client.commentReads = 0;
  client.comments = [original];
  client.listIssueComments = async function () {
    this.commentReads++;
    return copy(this.commentReads === 1 ? [original] : [refreshed]);
  };
  await runStaleSweep(client, { enabled: true, now });
  assert.equal(client.commentReads, 2);
  assert.deepEqual(client.closed, []);
});

test('stale closure requires the complete grace period from the current warning', async () => {
  const now = Date.UTC(2026, 3, 1);
  const warningAt = now - 31 * day;
  const client = staleFixture({ now, warningAt });
  const result = await runStaleSweep(client, { enabled: true, now });
  assert.deepEqual(result, { status: 'updated', writes: 1, issues: 1 });
  assert.deepEqual(client.closed, [91]);
});

test('a recent human comment racing the first warning prevents stale labeling', async () => {
  const now = Date.UTC(2026, 3, 1);
  const oldUpdatedAt = now - 100 * day;
  const humanAt = now - 1_000;
  const issue = bugIssue({ number: 92, labels: [] });
  issue.updated_at = iso(oldUpdatedAt);
  const comments = [];
  let addedStale = 0;
  const client = {
    issue,
    async listLabels() { return [{ name: 'stale' }, { name: 'bug' }]; },
    async listOpenIssues() { return [{ number: issue.number }]; },
    async getIssue() { return copy(issue); },
    async listIssueComments() { return copy(comments); },
    async listIssueTimeline() {
      const records = comments.map(comment => ({
        event: 'commented', actor: comment.user, comment: { id: comment.id, body: comment.body },
        created_at: comment.created_at,
      }));
      return records;
    },
    async createIssueComment(_number, body) {
      comments.push({
        id: 71,
        user: { login: 'reporter', type: 'User' },
        body: 'New information',
        created_at: iso(humanAt),
        updated_at: iso(humanAt),
      });
      comments.push({ id: 92, user: bot, body, created_at: iso(now), updated_at: iso(now) });
      issue.updated_at = iso(now);
    },
    async updateIssueComment(id, body) {
      const comment = comments.find(item => item.id === id);
      comment.body = body;
      comment.updated_at = iso(now);
      issue.updated_at = iso(now);
    },
    async addIssueLabel(_number, name) {
      if (name === 'stale') addedStale++;
      issue.labels.push({ name });
    },
    async closeIssue() { throw new Error('must not close after a recent comment'); },
  };
  const result = await runStaleSweep(client, { enabled: true, now, inactiveDays: 60, warningDays: 30 });
  assert.deepEqual(result, { status: 'updated', writes: 2, issues: 1 });
  assert.equal(addedStale, 0);
  assert.equal(comments.filter(comment => comment.user.login === BOT_LOGIN).length, 1);
  const reviewedAt = Date.parse(/gtavmm-stale-reviewed-at:([^\s]+) -->/.exec(comments[1].body)[1]);
  assert.equal(reviewedAt, humanAt - 1_000);
});

test('Project sync uses the GraphQL node_id and rechecks the latest status', async () => {
  const issue = {
    number: 48,
    node_id: 'I_fake_graphql_global_id',
    state: 'closed',
    pull_request: undefined,
  };
  const calls = [];
  const client = {
    async getPullRequest() { return { state: 'closed', merged_at: '2026-01-01T00:00:00Z', base: { repo: { full_name: repository } } }; },
    async getClosingIssues() { return [{ id: issue.node_id, number: 48, repository: { nameWithOwner: repository } }]; },
    async getIssue() { return copy(issue); },
    async getProjectStatusField() {
      return { id: projectConfig.statusFieldId, name: projectConfig.statusFieldName, options: [
        { id: projectConfig.todoOptionId, name: projectConfig.todoOptionName },
        { id: projectConfig.doneOptionId, name: projectConfig.doneOptionName },
      ] };
    },
    async findProjectItem(_projectId, contentId) {
      calls.push(['find', contentId]);
      return { id: 'PVTI_item', statusOptionId: projectConfig.todoOptionId };
    },
    async updateProjectStatus(...args) { calls.push(['update', ...args]); },
  };
  const result = await runProjectSync(client, {
    enabled: true,
    config: projectConfig,
    repository,
    event: { name: 'pull_request_target', action: 'closed', pull_request: {
      number: 56, merged: true, base: { repo: { full_name: repository } },
    } },
  });
  assert.deepEqual(result, { status: 'updated', writes: 1 });
  assert.deepEqual(calls[0], ['find', issue.node_id]);
  assert.deepEqual(calls[1], ['find', issue.node_id]);
  assert.deepEqual(calls[2], ['update', projectConfig.projectId, 'PVTI_item', projectConfig.statusFieldId, projectConfig.doneOptionId]);
});

test('Project sync stops before GraphQL when the issue has no GraphQL node_id', async () => {
  let projectReads = 0;
  const client = {
    async getIssue() { return { number: 3, state: 'open', node_id: null }; },
    async getProjectStatusField() { projectReads++; },
  };
  const result = await runProjectSync(client, {
    enabled: true,
    config: projectConfig,
    repository,
    event: { name: 'issues', action: 'opened', issue: { number: 3 } },
  });
  assert.deepEqual(result, { status: 'not-an-issue', writes: 0 });
  assert.equal(projectReads, 0);
});

test('Project item creation and status mutation are both counted, with idempotent replay', async t => {
  for (const defaultOption of [projectConfig.todoOptionId, null]) {
    await t.test(defaultOption ? 'new item defaults to Todo' : 'new item needs a status update', async () => {
      const issue = { number: 23, node_id: 'I_new_item', state: 'open' };
      let item = null;
      let added = 0;
      let updated = 0;
      const client = {
        async getIssue() { return copy(issue); },
        async getProjectStatusField() {
          return { id: projectConfig.statusFieldId, name: projectConfig.statusFieldName, options: [
            { id: projectConfig.todoOptionId, name: projectConfig.todoOptionName },
            { id: projectConfig.doneOptionId, name: projectConfig.doneOptionName },
          ] };
        },
        async findProjectItem(_projectId, nodeId) {
          assert.equal(nodeId, issue.node_id);
          return item && copy(item);
        },
        async addProjectItem(_projectId, nodeId) {
          assert.equal(nodeId, issue.node_id);
          added++;
          item = { id: 'PVTI_new_item', statusOptionId: defaultOption };
          return item.id;
        },
        async updateProjectStatus(_projectId, itemId, _fieldId, optionId) {
          assert.equal(itemId, 'PVTI_new_item');
          updated++;
          item.statusOptionId = optionId;
        },
      };
      const input = {
        enabled: true,
        config: projectConfig,
        repository,
        event: { name: 'issues', action: 'opened', issue: { number: issue.number } },
      };
      const first = await runProjectSync(client, input);
      assert.deepEqual(first, { status: 'updated', writes: defaultOption ? 1 : 2 });
      assert.equal(added, 1);
      assert.equal(updated, defaultOption ? 0 : 1);
      const retry = await runProjectSync(client, input);
      assert.deepEqual(retry, { status: 'already-current', writes: 0 });
      assert.equal(added, 1);
      assert.equal(updated, defaultOption ? 0 : 1);
    });
  }
});

test('merged pull-request sync stops if the linked Issue changes at the final reread', async t => {
  for (const changedIssue of [
    { number: 48, node_id: 'I_linked', state: 'open' },
    { number: 48, node_id: 'I_different', state: 'closed' },
  ]) {
    await t.test(changedIssue.state === 'open' ? 'Issue reopened' : 'node_id changed', async () => {
      const original = { number: 48, node_id: 'I_linked', state: 'closed' };
      let reads = 0;
      let updates = 0;
      const client = {
        async getPullRequest() {
          return { state: 'closed', merged_at: '2026-01-01T00:00:00Z', base: { repo: { full_name: repository } } };
        },
        async getClosingIssues() {
          return [{ id: original.node_id, number: original.number, repository: { nameWithOwner: repository } }];
        },
        async getIssue() {
          reads++;
          return copy(reads <= 2 ? original : changedIssue);
        },
        async getProjectStatusField() {
          return { id: projectConfig.statusFieldId, name: projectConfig.statusFieldName, options: [
            { id: projectConfig.todoOptionId, name: projectConfig.todoOptionName },
            { id: projectConfig.doneOptionId, name: projectConfig.doneOptionName },
          ] };
        },
        async findProjectItem() { return { id: 'PVTI_existing', statusOptionId: projectConfig.todoOptionId }; },
        async updateProjectStatus() { updates++; },
      };
      const result = await runProjectSync(client, {
        enabled: true,
        config: projectConfig,
        repository,
        event: { name: 'pull_request_target', action: 'closed', pull_request: {
          number: 56, merged: true, base: { repo: { full_name: repository } },
        } },
      });
      assert.deepEqual(result, { status: 'linked-issue-changed', writes: 0 });
      assert.equal(updates, 0);
    });
  }
});

test('Project field-value GraphQL query narrows its union before reading field id', async () => {
  const previousFetch = globalThis.fetch;
  let requestBody;
  globalThis.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      status: 200,
      async json() {
        return { data: { node: { items: {
          nodes: [{ id: 'PVTI_item', content: { id: 'I_issue' }, fieldValues: { nodes: [
            { __typename: 'ProjectV2ItemFieldSingleSelectValue', field: { id: 'PVTF_status' }, optionId: 'opt_todo' },
          ] } }],
          pageInfo: { hasNextPage: false, endCursor: null },
        } } } };
      },
    };
  };
  try {
    const client = new GitHubApiClient({ repository: 'owner/repo', token: 'offline-fake', projectsToken: 'offline-project-fake' });
    assert.deepEqual(await client.findProjectItem('PVT_project', 'I_issue', 'PVTF_status'), {
      id: 'PVTI_item', statusOptionId: 'opt_todo',
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
  assert.match(requestBody.query, /field\s*\{\s*\.\.\. on ProjectV2SingleSelectField \{ id \}\s*\}/);
  assert.deepEqual(requestBody.variables, { id: 'PVT_project', after: null });
});

function discussionFixture(acceptance = false) {
  const owner = { id: 42, node_id: 'U_owner', login: 'KingsleyHK0323', type: 'User' };
  const sender = { id: owner.id, login: owner.login, type: owner.type };
  const discussion = {
    id: 'D_demo', number: 9, closed: false, repository: { nameWithOwner: repository },
    title: acceptance ? '[Acceptance only] Test bridge' : 'Report submitted by a community member',
    author: acceptance ? { id: owner.node_id, login: owner.login, __typename: 'User' }
      : { id: 'U_other', login: 'other', __typename: 'User' },
  };
  const comment = {
    id: 'DC_demo', body: discussionCommand, author: { id: owner.node_id, login: owner.login, __typename: 'User' },
    discussion: { id: discussion.id, number: 9, repository: { nameWithOwner: repository } },
  };
  const client = {
    owner, discussion, comment, writes: [], issue: null, comments: [],
    async getRepository() { return { full_name: repository, owner: copy(this.owner) }; },
    async getDiscussion() { return copy(this.discussion); },
    async getDiscussionComment() { return copy(this.comment); },
    async findIssueByMarker() { return this.issue ? copy(this.issue) : { number: 8, user: reporter, body: `<!-- gtavmm-discussion-bridge:${repository}#9 -->` }; },
    async listLabels() { return [{ name: 'bug' }]; },
    async createIssue(input) {
      this.writes.push(['create-issue', copy(input)]);
      this.issue = { number: 10, user: bot, title: input.title, body: input.body };
      return copy(this.issue);
    },
    async getIssue() { return copy(this.issue); },
    async listDiscussionComments() { return copy(this.comments); },
    async addDiscussionComment(id, body) {
      this.writes.push(['discussion-comment', id, body]);
      this.comments.push({ author: { login: BOT_LOGIN, __typename: 'Bot' }, body });
      return { id: 'DC_link' };
    },
  };
  const options = {
    enabled: true, repository, discussionNumber: 9, discussionCommentNodeId: 'DC_demo',
    discussionTitle: discussion.title, discussionAuthorId: acceptance ? owner.id : 77,
    commentAuthor: owner.login, commentAuthorId: owner.id, sender, ownerId: owner.id,
    eventType: 'discussion_comment', eventAction: 'created',
  };
  return { client, options };
}

test('Discussion conversion binds the live owner and ignores copied markers and duplicate links', async () => {
  const { client, options } = discussionFixture();
  assert.deepEqual(await runDiscussionToIssue(client, options), { status: 'created-and-linked', writes: 2 });
  assert.equal(client.writes[0][1].title, '[Confirmed bug from Discussion #9]');
  assert.deepEqual(client.writes[0][1].labels, ['bug']);
  assert.match(client.writes[1][2], /gtavmm-discussion-backlink:/);
  assert.deepEqual(await runDiscussionToIssue(client, options), { status: 'already-linked', writes: 0 });
  assert.equal(client.writes.length, 2);
});

test('owner acceptance creates one explicit non-defect Issue and a matching, replay-safe backlink', async () => {
  const { client, options } = discussionFixture(true);
  assert.deepEqual(await runDiscussionToIssue(client, options), { status: 'created-and-linked', writes: 2 });
  const issue = client.writes[0][1];
  assert.equal(issue.title, '[Acceptance only] Community bridge from Discussion #9');
  assert.deepEqual(issue.labels, []);
  assert.match(issue.body, /acceptance only\. This is not a confirmed product defect\./);
  assert.ok(issue.body.includes(`https://github.com/${repository}/discussions/9`));
  assert.ok(issue.body.endsWith(`<!-- gtavmm-discussion-bridge:${repository}#9 -->`));
  assert.ok(client.writes[1][2].includes(`An acceptance-only tracking Issue was created: https://github.com/${repository}/issues/10`));
  assert.ok(client.writes[1][2].endsWith(`<!-- gtavmm-discussion-backlink:${repository}#9 -->`));
  assert.deepEqual(await runDiscussionToIssue(client, options), { status: 'already-linked', writes: 0 });
  assert.equal(client.writes.length, 2);
});

test('acceptance requires the owner as both creator and approver and a stable live title', async () => {
  for (const alter of [
    ({ options }) => { options.discussionAuthorId = 77; },
    ({ options }) => { options.commentAuthorId = 77; },
    ({ options }) => { options.discussionTitle = 'Ordinary report'; },
    ({ client }) => { client.discussion.author = null; },
    ({ client }) => { client.discussion.author.id = 'U_other'; },
    ({ client }) => { client.discussion.author.login = 'other'; },
    ({ client }) => { client.discussion.author.__typename = 'Bot'; },
    ({ client }) => { client.comment.author.id = 'U_other'; },
    ({ client }) => { client.discussion.title = 'Ordinary report'; },
    ({ client }) => { client.discussion.title += ' edited'; },
    ({ client }) => {
      let count = 0;
      client.getDiscussion = async () => {
        if (++count === 2) client.discussion.author.id = 'U_other';
        return copy(client.discussion);
      };
    },
  ]) {
    const fixture = discussionFixture(true);
    alter(fixture);
    assert.equal((await runDiscussionToIssue(fixture.client, fixture.options)).writes, 0);
    assert.deepEqual(fixture.client.writes, []);
  }
});

test('interrupted acceptance never reuses a mismatched Issue and recovers only the missing backlink', async () => {
  const { client, options } = discussionFixture(true);
  const create = client.createIssue.bind(client);
  client.createIssue = async input => {
    const issue = await create(input);
    client.comment.body = 'approval withdrawn';
    return issue;
  };
  assert.deepEqual(await runDiscussionToIssue(client, options), { status: 'confirmation-not-current', writes: 1 });
  client.comment.body = discussionCommand;
  const title = client.issue.title;
  client.issue.title = '[Confirmed bug from Discussion #9]';
  assert.deepEqual(await runDiscussionToIssue(client, options), { status: 'confirmation-not-current', writes: 0 });
  client.issue.title = title;
  assert.deepEqual(await runDiscussionToIssue(client, options), { status: 'created-and-linked', writes: 1 });
  assert.deepEqual(client.writes.map(([kind]) => kind), ['create-issue', 'discussion-comment']);
});

test('Discussion conversion rejects bots, other users, changed owners, and edited commands', async () => {
  for (const change of [
    ({ options }) => { options.sender = { ...options.sender, type: 'Bot' }; },
    ({ options }) => { options.commentAuthorId = 99; },
    ({ options }) => { options.eventAction = 'edited'; },
    ({ client }) => { client.owner.id = 99; },
    ({ client }) => { client.comment.author.id = 'U_other'; },
    ({ client }) => { client.comment.author.__typename = 'Bot'; },
    ({ client }) => { client.comment.id = 'DC_other'; },
    ({ client }) => { client.comment.body = `${discussionCommand} please`; },
    ({ client }) => { client.discussion.closed = true; },
  ]) {
    const fixture = discussionFixture();
    change(fixture);
    const result = await runDiscussionToIssue(fixture.client, fixture.options);
    assert.equal(result.writes, 0);
    assert.deepEqual(fixture.client.writes, []);
  }
});

test('Discussion conversion rechecks the owner before writing and requires the existing bug label', async () => {
  const missing = discussionFixture();
  missing.client.listLabels = async () => [];
  assert.deepEqual(await runDiscussionToIssue(missing.client, missing.options), { status: 'blocked-missing-bug-label', writes: 0 });
  const changed = discussionFixture();
  let reads = 0;
  changed.client.getRepository = async function () {
    reads++;
    return { full_name: repository, owner: { ...this.owner, id: reads === 1 ? this.owner.id : 99 } };
  };
  assert.deepEqual(await runDiscussionToIssue(changed.client, changed.options), { status: 'confirmation-not-current', writes: 0 });
  assert.deepEqual(changed.client.writes, []);
});

test('issue marker search accepts only the exact Actions bot author and bot type', async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    async json() {
      return [
        { number: 1, user: { login: 'reporter', type: 'User' }, body: '<!-- marker -->' },
        { number: 2, user: { login: BOT_LOGIN, type: 'User' }, body: '<!-- marker -->' },
        { number: 3, user: bot, body: 'prefix <!-- marker --> suffix' },
        { number: 4, user: bot, body: '<!-- marker -->' },
      ];
    },
  });
  try {
    const client = new GitHubApiClient({ repository: 'owner/repo', token: 'offline-fake' });
    assert.equal((await client.findIssueByMarker('<!-- marker -->')).number, 4);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test('same-repository owner verification uses the workflow token without a separate credential', async () => {
  const previousFetch = globalThis.fetch;
  let authorization;
  globalThis.fetch = async (_url, options) => {
    authorization = options.headers.Authorization;
    return { ok: true, status: 200, async json() { return { permission: 'write', role_name: 'maintain' }; } };
  };
  try {
    const client = new GitHubApiClient({
      repository: 'owner/repo',
      token: 'fake-workflow-write-token',
    });
    await client.getRepository();
  } finally {
    globalThis.fetch = previousFetch;
  }
  assert.equal(authorization, 'Bearer fake-workflow-write-token');
});

test('the preserved issue intake compatibility contract matches the original helper tests', async () => {
  const source = await readFile(new URL('./issue-intake.mjs', import.meta.url), 'utf8');
  assert.match(source, /export function inspectIssue\(title, body\)/);
  const { inspectIssue } = await import('./issue-intake.mjs');
  const body = [
    '### App version and Windows version', '1 / 11',
    '### Steps to reproduce', 'Open',
    '### Expected and actual behavior', 'Closes',
  ].join('\n');
  assert.deepEqual(inspectIssue('[Bug] Example', body), { label: 'bug', missing: [] });
  assert.deepEqual(inspectIssue('[Bug] Example', body.replaceAll('\n', '\r\n')).missing, []);
  assert.equal(inspectIssue('Question', '[Bug] trouble'), null);
  assert.deepEqual(inspectIssue('Crash on launch', body), { label: 'bug', missing: [] });
});
