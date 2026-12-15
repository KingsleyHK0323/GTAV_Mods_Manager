// OpenAI-Codex_QA: In-memory fixtures only. No API transport, timers, child processes or file writes.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { body, runCommunityAcceptance, title } from './community-acceptance.mjs';
import { staleWarningMarker, welcomeMarker } from './community-automation.mjs';
import { BASE_REF, BRANCH, OWNER, OWNER_ID, SOURCE_ID } from './release-dispatch/source-policy.mjs';
import { SOURCE_REPOSITORY } from './release-dispatch/release-dispatch.mjs';

const sha = 'a'.repeat(40);
const user = { id: OWNER_ID, login: OWNER, type: 'User' };
const bot = { id: 41898282, login: 'github-actions[bot]', type: 'Bot' };
const catalog = { id: 123, name: 'stale' };
const number = 75;
const url = 'https://api.github.com/repos/' + SOURCE_REPOSITORY;
const clone = structuredClone;
const initialWrites = ['welcome', 'warning', 'stale', 'close'];

function fixture() {
  const created = new Date(Date.now() - 60_000).toISOString();
  const repo = { id: SOURCE_ID, full_name: SOURCE_REPOSITORY, owner: user, default_branch: BRANCH };
  const env = {
    GITHUB_ACTIONS: 'true', RUNNER_ENVIRONMENT: 'github-hosted', GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_REPOSITORY: SOURCE_REPOSITORY, GITHUB_REPOSITORY_ID: String(SOURCE_ID),
    GITHUB_REPOSITORY_OWNER_ID: String(OWNER_ID), GITHUB_REF: BASE_REF, GITHUB_REF_PROTECTED: 'true',
    GITHUB_SHA: sha, GTAVMM_CHECKOUT_SHA: sha, GITHUB_ACTOR: OWNER, GITHUB_ACTOR_ID: String(OWNER_ID),
    GITHUB_TRIGGERING_ACTOR: OWNER, GITHUB_WORKFLOW_SHA: sha, GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE: String(number),
    GITHUB_WORKFLOW_REF: SOURCE_REPOSITORY + '/.github/workflows/community-acceptance.yml@' + BASE_REF,
  };
  const event = { sender: user, repository: clone(repo), inputs: { issue_number: String(number), expected_sha: sha } };
  const issue = {
    number, id: 24, node_id: 'I_owner_fixture', repository_url: url, url: url + '/issues/' + number,
    title, body, user, author_association: 'OWNER', state: 'open', locked: false, assignee: null,
    assignees: [], milestone: null, labels: [], created_at: created, updated_at: created, comments: 0,
    reactions: { total_count: 0 },
  };
  const head = { name: BRANCH, protected: true, commit: { sha } };
  const writes = [];
  const comments = [];
  const timeline = [];
  const assertNumber = n => assert.equal(n, number);
  const tick = () => { issue.updated_at = new Date(Date.now() - 1000).toISOString(); return issue.updated_at; };
  const client = {
    path(suffix) { return '/repos/' + SOURCE_REPOSITORY + '/' + suffix; },
    async request(path) {
      assert.equal(path, this.path('branches/Source_Code'));
      return clone(head);
    },
    async getRepository() { return clone(repo); },
    async getIssue(n) { assertNumber(n); return clone(issue); },
    async listIssueComments(n) { assertNumber(n); return clone(comments); },
    async listIssueTimeline(n) { assertNumber(n); return clone(timeline); },
    async listLabels() { return [catalog]; },
    async graphql(query, variables) {
      assert.match(query, /^query\(/);
      assertNumber(variables.number);
      const nodes = comments.map(comment => ({ id: comment.node_id, lastEditedAt: null }));
      return { repository: { issue: { id: issue.node_id, lastEditedAt: null, comments: { nodes } } } };
    },
    async createIssueComment(n, message) {
      assertNumber(n);
      const index = comments.length;
      const at = tick();
      const comment = {
        id: 50 + index, node_id: 'C_' + index, issue_url: issue.url, user: bot, body: message,
        created_at: at, updated_at: at, reactions: { total_count: 0 },
      };
      comments.push(comment);
      timeline.push({ ...comment, event: 'commented' });
      issue.comments++;
      writes.push(index ? 'warning' : 'welcome');
    },
    async addIssueLabel(n, name) {
      assertNumber(n);
      assert.equal(name, 'stale');
      issue.labels.push(catalog);
      timeline.push({ id: 52, event: 'labeled', label: { name }, actor: bot, created_at: tick() });
      writes.push(name);
    },
    async closeIssue(n) {
      assertNumber(n);
      issue.state = 'closed';
      issue.closed_by = bot;
      issue.state_reason = 'not_planned';
      timeline.push({ id: 53, event: 'closed', actor: bot, created_at: tick() });
      writes.push('close');
    },
  };
  return { run: () => runCommunityAcceptance({ client, env, event }), env, event, repo, issue, head, comments, timeline, client, writes };
}

test('uses the real welcome and stale handlers with synthetic history and unmodified default periods', async () => {
  const f = fixture();
  assert.deepEqual(await f.run(), { status: 'verified-closed', number, writes: 4 });
  assert.deepEqual(f.writes, initialWrites);
  assert.ok(f.comments[0].body.startsWith(welcomeMarker + '\n'));
  assert.ok(f.comments[1].body.startsWith(staleWarningMarker + '\n'));
  assert.match(f.comments[1].body, /inactive for 60 days\. It will close after 30 more days/);
  assert.deepEqual(await f.run(), { status: 'already-closed', number, writes: 0 });
  assert.deepEqual(f.writes, initialWrites);
});

test('a new manual dispatch resumes after an ambiguous write without duplicating any operation', async () => {
  for (const count of [1, 2, 3, 4]) {
    const f = fixture();
    const method = ['createIssueComment', 'createIssueComment', 'addIssueLabel', 'closeIssue'][count - 1];
    const original = f.client[method];
    f.client[method] = async (...args) => {
      await original(...args);
      if (f.writes.length === count) throw new Error('Ambiguous response');
    };
    await assert.rejects(f.run(), /Ambiguous response/);
    assert.deepEqual(f.writes, initialWrites.slice(0, count));
    f.client[method] = original;
    assert.equal((await f.run()).writes, 4 - count);
    assert.deepEqual(f.writes, initialWrites);
  }
});

test('rejects missing approval, mismatched numbers and unauthorized source identity before API access', async () => {
  for (const overrides of [
    { GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE: undefined }, { GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE: '76' },
    { RUNNER_ENVIRONMENT: 'self-hosted' }, { GITHUB_REF: 'refs/heads/test' }, { GITHUB_REF_PROTECTED: 'false' },
    { GITHUB_EVENT_NAME: 'issues' }, { GITHUB_ACTOR_ID: '1' }, { GITHUB_ACTOR: 'other' },
    { GITHUB_TRIGGERING_ACTOR: 'other' }, { GITHUB_REPOSITORY_ID: '2' }, { GITHUB_REPOSITORY_OWNER_ID: '3' },
    { GTAVMM_CHECKOUT_SHA: 'b'.repeat(40) }, { GITHUB_WORKFLOW_REF: 'other' }, { GITHUB_WORKFLOW_SHA: 'wrong' },
  ]) {
    const f = fixture();
    Object.assign(f.env, overrides);
    await assert.rejects(runCommunityAcceptance({ env: f.env, event: f.event, client: {} }), { name: 'Error' });
  }
  for (const raw of ['0', '075', '75 ', '-1', '1e2', '1,2', '9007199254740992', '', 75]) {
    const f = fixture();
    f.env.GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE = f.event.inputs.issue_number = raw;
    await assert.rejects(f.run(), /exact issue approval/);
    assert.deepEqual(f.writes, []);
  }
});

test('foreign, edited, old, assigned, reacted-to, locked or pre-labeled issues get no writes', async () => {
  for (const change of [
    { number: 74 }, { pull_request: {} }, { title: title + '!' }, { body: body + '\n' },
    { repository_url: 'https://example.invalid' }, { user: { ...user, id: 1 } }, { author_association: 'MEMBER' },
    { created_at: new Date(Date.now() - 86_400_000).toISOString() }, { created_at: 'invalid' },
    { assignee: user }, { assignees: [user] }, { milestone: {} }, { locked: true }, { labels: [catalog] },
    { labels: [{ name: 'keep-open' }] }, { state: 'closed' }, { comments: 1 }, { reactions: { total_count: 1 } },
  ]) {
    const f = fixture();
    Object.assign(f.issue, change);
    await assert.rejects(f.run(), /acceptance stopped/);
    assert.deepEqual(f.writes, []);
  }
  for (const mutate of [
    f => { f.repo.id++; }, f => { f.head.protected = false; }, f => { f.head.commit.sha = 'b'.repeat(40); },
    f => { f.client.listLabels = async () => []; }, f => { f.event.sender = { ...user, type: 'Bot' }; },
    f => { f.event.inputs.expected_sha = 'b'.repeat(40); },
    f => { f.client.graphql = async () => ({ repository: { issue: {
      id: f.issue.node_id, lastEditedAt: f.issue.created_at, comments: { nodes: [] },
    } } }); },
  ]) {
    const f = fixture();
    mutate(f);
    await assert.rejects(f.run(), /acceptance stopped/);
    assert.deepEqual(f.writes, []);
  }
});

test('only existing, unambiguously automated project events are accepted', async () => {
  const automation = { type: 'Bot', id: 9, login: 'github-project-automation[bot]' };
  function project(f, actor, event = 'added_to_project_v2') {
    f.timeline.push({ id: 23, actor, event, created_at: f.issue.created_at });
  }
  const known = fixture();
  project(known, automation);
  assert.equal((await known.run()).writes, 4);
  for (const actor of [user, { ...automation, type: 'User' }, undefined, bot]) {
    const f = fixture();
    project(f, actor);
    await assert.rejects(f.run(), /project activity/);
    assert.deepEqual(f.writes, []);
  }
  const changed = fixture();
  project(changed, automation, 'removed_from_project');
  await assert.rejects(changed.run(), /extra timeline/);
  assert.deepEqual(changed.writes, []);
});

test('a human action before any transition stops that transition and all later writes', async () => {
  for (const stopAt of [0, 1, 2, 3]) {
    const f = fixture();
    const read = f.client.listIssueTimeline;
    let readsAtStage = 0;
    f.client.listIssueTimeline = async n => {
      if (f.writes.length === stopAt && ++readsAtStage === 2) {
        f.timeline.push({ event: 'renamed', actor: user, id: 79, created_at: f.issue.updated_at });
      }
      return read(n);
    };
    await assert.rejects(f.run(), /extra timeline/);
    assert.deepEqual(f.writes, initialWrites.slice(0, stopAt));
  }
});

test('unverified comments, label transitions or a moved branch prevent closure', async () => {
  for (const mutate of [
    f => { f.comments[0].user = user; }, f => { f.comments[1].body += 'changed'; },
    f => { f.comments[0].body = f.timeline[0].body = welcomeMarker + '\nUnrelated automation'; },
    f => { f.comments[1].body = f.timeline[1].body = f.comments[1].body.replace('30 more days', '7 more days'); },
    f => { f.timeline.pop(); }, f => { f.issue.labels.push({ name: 'keep-open' }); },
    f => { f.issue.assignees.push(user); }, f => { f.head.commit.sha = 'c'.repeat(40); },
  ]) {
    const f = fixture();
    const add = f.client.addIssueLabel;
    f.client.addIssueLabel = async (...args) => { await add(...args); mutate(f); };
    await assert.rejects(f.run(), /acceptance stopped/);
    assert.deepEqual(f.writes, initialWrites.slice(0, 3));
  }
});

test('a last-moment reaction to a bot comment blocks closure even if the issue timestamp is unchanged', async () => {
  const f = fixture();
  const read = f.client.listIssueComments;
  let reads = 0;
  f.client.listIssueComments = async n => {
    if (f.writes.length === 3 && ++reads === 2) f.comments[0].reactions.total_count = 1;
    return read(n);
  };
  await assert.rejects(f.run(), /issue changed during verification/);
  assert.deepEqual(f.writes, initialWrites.slice(0, 3));
});

test('manual job uses exact owner and issue gates, one scoped job credential and no production switches', async () => {
  const text = (await readFile(new URL('../workflows/community-acceptance.yml', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  assert.match(text, /^on:\n  workflow_dispatch:\n    inputs:/m);
  assert.doesNotMatch(text, /pull_request|schedule:|^  push:|secrets\b|GTAVMM_ENABLE_|continue-on-error|cancel-in-progress: true/m);
  assert.match(text, /github\.ref == 'refs\/heads\/Source_Code' && github\.ref_protected/);
  assert.ok(text.includes("github.actor_id == '" + OWNER_ID + "'"));
  assert.ok(text.includes("github.repository_id == '" + SOURCE_ID + "'"));
  assert.match(text, /inputs\.expected_sha == github\.sha/);
  assert.match(text, /vars\.GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE != '' &&\n      vars\.GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE == inputs\.issue_number/);
  assert.match(text, /^permissions:\n  contents: read\n\nconcurrency:/m);
  assert.match(text, /^    permissions:\n      contents: read\n      issues: write\n    steps:/m);
  assert.deepEqual(text.match(/^ +[\w-]+: write$/gm), ['      issues: write']);
  assert.match(text, /ref: \$\{\{ github\.sha \}\}\n          persist-credentials: false/);
  assert.deepEqual([...text.matchAll(/^ +uses: (\S+)/gm)].map(match => match[1]), [
    'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
    'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce',
  ]);
  assert.equal((text.match(/github\.token/g) || []).length, 1);
  assert.deepEqual(text.match(/^ +run: .+$/gm), ['        run: node .github/scripts/community-acceptance.mjs']);
});
