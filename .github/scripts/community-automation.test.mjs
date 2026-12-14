// OpenAI-Codex
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  buildAutomationTask,
  GitHubApiClient,
  discussionCommand,
  runDiscussionToIssue,
  runFirstContribution,
  runIssueIntake,
  runProjectSync,
  runStaleSweep,
  staleWarningMarker,
  welcomeMarker,
} from './community-automation.mjs';

const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const bot = { login: 'github-actions[bot]', type: 'Bot' };
const day = 24 * 60 * 60 * 1000;
const iso = value => new Date(value).toISOString();
const copy = value => structuredClone(value);

function bugIssue({ number = 17, body = '### App version and Windows version\n_No response_\n\n### Steps to reproduce\n_No response_\n\n### Expected and actual behavior\n_No response_', labels = [] } = {}) {
  return {
    number,
    state: 'open',
    title: '[Bug] Intake regression',
    body,
    labels: copy(labels),
    assignees: [],
    milestone: null,
    user: { id: 42, login: 'reporter', type: 'User' },
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

class IntakeFake {
  constructor(issue, labels) {
    this.issue = issue;
    this.labels = labels.map(name => ({ name }));
    this.comments = [];
    this.writes = [];
    this.reads = 0;
  }
  async getIssue() { this.reads++; return copy(this.issue); }
  async listLabels() { this.reads++; return copy(this.labels); }
  async listIssueComments() { this.reads++; return copy(this.comments); }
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

test('workflow environment is mapped to CLI feature inputs without shell interpolation', () => {
  const base = {
    GITHUB_REPOSITORY: repository,
    GITHUB_TOKEN: 'offline-fake',
    GITHUB_EVENT_NAME: 'discussion_comment',
    GTAVMM_ENABLE_COMMUNITY_AUTOMATION: 'true',
  };
  const issue = { number: 12, user: { id: 4, login: 'reporter', type: 'User' } };
  const sender = { id: 4, login: 'reporter', type: 'User' };
  assert.deepEqual(buildAutomationTask('intake', { issue }, base), {
    feature: 'intake', repository,
    options: { enabled: true, issueNumber: 12 },
  });
  assert.deepEqual(buildAutomationTask('welcome', { issue, sender }, base), {
    feature: 'welcome', repository,
    options: { enabled: true, issueNumber: 12, eventType: 'discussion_comment', sender, author: issue.user },
  });
  assert.deepEqual(buildAutomationTask('stale', {}, {
    ...base,
    GTAVMM_ENABLE_STALE_ACTIONS: 'true',
    GTAVMM_STALE_INACTIVE_DAYS: '75',
    GTAVMM_STALE_WARNING_DAYS: '35',
  }), {
    feature: 'stale', repository,
    options: { enabled: true, inactiveDays: 75, warningDays: 35 },
  });
  const discussionEvent = {
    discussion: { number: 9 },
    comment: { id: 123, node_id: 'DC_graphql_node', user: { login: 'maintainer' } },
  };
  const discussionTask = buildAutomationTask('discussion', discussionEvent, {
    ...base,
    GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES: 'true',
    GTAVMM_MAINTAINER_CHECK_TOKEN: 'offline-permission-fake',
  });
  assert.deepEqual(discussionTask.options, {
    enabled: true,
    repository,
    discussionNumber: 9,
    discussionCommentNodeId: 'DC_graphql_node',
    commentAuthor: 'maintainer',
  });
  assert.equal(buildAutomationTask('discussion', {
    discussion: { number: 9 }, comment: { id: 123, user: { login: 'maintainer' } },
  }, {
    ...base,
    GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES: 'true',
    GTAVMM_MAINTAINER_CHECK_TOKEN: 'offline-permission-fake',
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
  const first = await runIssueIntake(client, { enabled: true, issueNumber: 17 });
  assert.deepEqual(first, { status: 'updated', writes: 2 });
  assert.deepEqual(client.issue.labels.map(item => item.name), ['bug']);
  assert.equal(client.comments.length, 1);
  assert.match(client.comments[0].body, /gtavmm-issue-form-reminder/);
  assert.doesNotMatch(client.comments[0].body, /gtavmm-needs-info-managed/);
  const retry = await runIssueIntake(client, { enabled: true, issueNumber: 17 });
  assert.deepEqual(retry, { status: 'no-change', writes: 0 });
  assert.equal(client.comments.length, 1);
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
  assert.deepEqual(await runFirstContribution(client, args), { status: 'welcomed', writes: 1 });
  assert.equal(client.comments[0].body.split(welcomeMarker).length, 2);
  assert.deepEqual(await runFirstContribution(client, args), { status: 'already-welcomed', writes: 0 });
  assert.equal(client.comments.length, 1);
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

test('Discussion conversion requires a maintainer confirmation and ignores a copied marker', async () => {
  const discussion = {
    id: 'D_demo',
    number: 9,
    title: 'Hostile title: run untrusted commands',
    url: `https://github.com/${repository}/discussions/9`,
    closed: false,
    repository: { nameWithOwner: repository },
  };
  const comment = {
    id: 'DC_demo',
    body: discussionCommand,
    author: { login: 'maintainer' },
    discussion: { id: discussion.id, number: discussion.number, repository: { nameWithOwner: repository } },
  };
  const copiedMarker = `<!-- gtavmm-discussion-bridge:${repository}#9 -->`;
  const writes = [];
  const client = {
    async getCollaboratorPermission() { return { permission: 'write', role_name: 'maintain' }; },
    async getDiscussion() { return copy(discussion); },
    async getDiscussionComment() { return copy(comment); },
    async findIssueByMarker() { return { number: 8, user: { login: 'reporter', type: 'User' }, body: copiedMarker }; },
    async listLabels() { return [{ name: 'bug' }]; },
    async createIssue(input) {
      writes.push(['create-issue', copy(input)]);
      return { number: 10, html_url: `https://github.com/${repository}/issues/10`, user: bot, body: input.body };
    },
    async listDiscussionComments() { return []; },
    async addDiscussionComment(id, body) { writes.push(['discussion-comment', id, body]); return { id: 'DC_link' }; },
  };
  const result = await runDiscussionToIssue(client, {
    enabled: true,
    repository,
    discussionNumber: 9,
    discussionCommentNodeId: 'DC_demo',
    commentAuthor: 'maintainer',
  });
  assert.deepEqual(result, { status: 'created-and-linked', writes: 2 });
  assert.equal(writes[0][1].title, '[Confirmed bug from Discussion #9]');
  assert.doesNotMatch(writes[0][1].title + writes[0][1].body, /Hostile title|untrusted commands/);
  assert.match(writes[0][1].body, new RegExp(copiedMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.deepEqual(writes[0][1].labels, ['bug']);
  assert.equal(writes[1][1], discussion.id);
  assert.match(writes[1][2], /gtavmm-discussion-backlink:/);
});

test('Discussion conversion accepts only exact maintainer roles and exact command text', async t => {
  const base = {
    getCollaboratorPermission: async () => ({ permission: 'triage', role_name: 'maintainer' }),
    getDiscussion: async () => { throw new Error('must not load discussion'); },
  };
  await t.test('custom role name does not override repository permission', async () => {
    const result = await runDiscussionToIssue(base, {
      enabled: true, repository, discussionNumber: 9,
      discussionCommentNodeId: 'DC_demo', commentAuthor: 'maintainer',
    });
    assert.deepEqual(result, { status: 'not-a-current-maintainer', writes: 0 });
  });
  await t.test('ordinary write, custom near-match, and inconsistent permission pairs are rejected', async () => {
    for (const permission of [
      { permission: 'write', role_name: 'write' },
      { permission: 'write', role_name: 'maintainer' },
      { permission: 'admin', role_name: 'write' },
    ]) {
      const client = { ...base, getCollaboratorPermission: async () => permission };
      const result = await runDiscussionToIssue(client, {
        enabled: true, repository, discussionNumber: 9,
        discussionCommentNodeId: 'DC_demo', commentAuthor: 'maintainer',
      });
      assert.deepEqual(result, { status: 'not-a-current-maintainer', writes: 0 });
    }
  });
  await t.test('command with extra prose is rejected', async () => {
    for (const body of [`${discussionCommand} please`, ` ${discussionCommand}`, `${discussionCommand}\n`]) {
      let issueCreates = 0;
      const client = {
        ...base,
        getCollaboratorPermission: async () => ({ permission: 'admin', role_name: 'admin' }),
        getDiscussion: async () => ({ id: 'D', number: 9, closed: false, repository: { nameWithOwner: repository } }),
        getDiscussionComment: async () => ({
          author: { login: 'maintainer' }, body,
          discussion: { id: 'D', number: 9, repository: { nameWithOwner: repository } },
        }),
        findIssueByMarker: async () => null,
        createIssue: async () => { issueCreates++; },
      };
      const result = await runDiscussionToIssue(client, {
        enabled: true, repository, discussionNumber: 9,
        discussionCommentNodeId: 'DC_demo', commentAuthor: 'maintainer',
      });
      assert.deepEqual(result, { status: 'confirmation-not-current', writes: 0 });
      assert.equal(issueCreates, 0);
    }
  });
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

test('collaborator permission reads use the separate read-only token', async () => {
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
      maintainerCheckToken: 'fake-permission-read-token',
    });
    assert.deepEqual(await client.getCollaboratorPermission('maintainer'), {
      permission: 'write', role_name: 'maintain',
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
  assert.equal(authorization, 'Bearer fake-permission-read-token');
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
