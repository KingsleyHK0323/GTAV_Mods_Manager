// OpenAI-Codex_QA: This manual acceptance never changes production timers or contributor history.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  GitHubApiClient, runFirstContribution, runStaleSweep, staleWarningMarker, welcomeMarker,
} from './community-automation.mjs';
import { SOURCE_REPOSITORY } from './release-dispatch/release-dispatch.mjs';
import { BASE_REF, BRANCH, OWNER, OWNER_ID, SOURCE_ID, checkSource } from './release-dispatch/source-policy.mjs';

export const title = '[Acceptance only] Community welcome and stale lifecycle';
export const body = 'Owner-created acceptance fixture only. This issue uses synthetic first-contribution history and a simulated clock for the welcome, stale warning, label and closure checks. It is not a support request. Production time limits are unchanged.';
const day = 86_400_000;
const repositoryUrl = 'https://api.github.com/repos/' + SOURCE_REPOSITORY;
const projectEvents = new Set(['added_to_project', 'added_to_project_v2', 'moved_columns_in_project', 'project_v2_item_status_changed']);

function requireCondition(ok, reason) {
  if (!ok) throw new Error('Community acceptance stopped: ' + reason + '.');
}
const owner = user => user?.type === 'User' && user.login === OWNER && user.id === OWNER_ID;
const actionsBot = user => user?.type === 'Bot' && user.login === 'github-actions[bot]' && user.id === 41898282;
const positiveId = id => Number.isSafeInteger(id) && id > 0;
const instant = value => typeof value === 'string' ? Date.parse(value) : NaN;

function approvedNumber(env, event) {
  requireCondition(env.GITHUB_ACTIONS === 'true' && env.RUNNER_ENVIRONMENT === 'github-hosted' &&
    env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.GITHUB_REF === BASE_REF &&
    env.GITHUB_REF_PROTECTED === 'true' && env.GITHUB_ACTOR_ID === String(OWNER_ID) &&
    env.GITHUB_REPOSITORY_ID === String(SOURCE_ID) && env.GITHUB_REPOSITORY_OWNER_ID === String(OWNER_ID) &&
    env.GITHUB_WORKFLOW_REF === SOURCE_REPOSITORY + '/.github/workflows/community-acceptance.yml@' + BASE_REF &&
    env.GITHUB_WORKFLOW_SHA === env.GITHUB_SHA && event.inputs?.expected_sha === env.GITHUB_SHA &&
    owner(event.sender), 'untrusted event or workflow');
  checkSource(event, env);
  const value = event.inputs.issue_number;
  requireCondition(typeof value === 'string' && /^[1-9]\d*$/.test(value) && positiveId(Number(value)) &&
    value === env.GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE, 'no exact issue approval');
  return Number(value);
}

function checkIssue(issue, number, now) {
  const created = instant(issue?.created_at);
  requireCondition(issue?.number === number && positiveId(issue.id) && typeof issue.node_id === 'string' &&
    issue.node_id && issue.repository_url === repositoryUrl && issue.url === repositoryUrl + '/issues/' + number &&
    issue.title === title && issue.body === body && owner(issue.user) && issue.author_association === 'OWNER' &&
    !issue.pull_request && issue.locked === false && issue.assignee === null &&
    Array.isArray(issue.assignees) && !issue.assignees.length && issue.milestone === null &&
    issue.reactions?.total_count === 0 && created <= now && now - created < day &&
    instant(issue.updated_at) >= created && instant(issue.updated_at) <= now, 'issue identity, age or activity changed');
  return created;
}

// Validation only. Both outbound messages come directly from the production handlers.
function originalMessage(message, stage, warningTime) {
  const lines = typeof message === 'string' ? message.split('\n') : [];
  if (stage === 0) {
    return lines.length === 2 && lines[0] === welcomeMarker &&
      lines[1] === 'Thanks for your first report. For bugs, include the app version, Windows version and steps to reproduce.';
  }
  return stage === 1 && lines.length === 3 && lines[0] === staleWarningMarker &&
    lines[1] === 'This issue has been inactive for 60 days. It will close after 30 more days without an update. Add information or remove the stale label to keep it open.' &&
    lines[2] === '<!-- gtavmm-stale-reviewed-at:' + new Date(warningTime).toISOString() + ' -->';
}

function checkTimeline(events, comments, labeled, closed, created, now) {
  const seen = new Set();
  const project = [];
  let labels = 0;
  let closures = 0;
  for (const item of events) {
    const at = instant(item.created_at);
    requireCondition(at >= created && at <= now && positiveId(item.id), 'unknown timeline record');
    if (projectEvents.has(item.event)) {
      // An owner's activity must never be inferred to be automatic.
      requireCondition(item.actor?.type === 'Bot' && item.actor.login === 'github-project-automation[bot]' &&
        positiveId(item.actor.id) && !item.user && !item.editor, 'unverified project activity');
      project.push([item.id, item.event, item.created_at, item.actor.id]);
    } else if (item.event === 'commented') {
      const comment = comments.find(entry => entry.id === item.id);
      requireCondition(comment && !seen.has(item.id) && actionsBot(item.user ?? item.actor) &&
        (!item.actor || actionsBot(item.actor)) && item.body === comment.body &&
        item.created_at === comment.created_at, 'unexpected comment activity');
      seen.add(item.id);
    } else if (item.event === 'labeled' && item.label?.name === 'stale' && actionsBot(item.actor)) {
      labels++;
    } else if (item.event === 'closed' && actionsBot(item.actor)) {
      closures++;
    } else {
      requireCondition(false, 'extra timeline activity');
    }
  }
  requireCondition(seen.size === comments.length && labels === Number(labeled) && closures === Number(closed),
    'incomplete timeline or unexpected transition');
  return project;
}

// GitHub records content edits separately from the REST timeline. Reject edits even if the text was restored.
const editQuery = 'query($number: Int!) { repository(owner: "KingsleyHK0323", name: "GTAV_Mods_Manager") { ' +
  'issue(number: $number) { id lastEditedAt comments(first: 3) { nodes { id lastEditedAt } } } } }';

async function snapshot(client, number, sha) {
  const [repo, issue, labels, comments, events, history] = await Promise.all([
    client.getRepository(), client.getIssue(number), client.listLabels(), client.listIssueComments(number),
    client.listIssueTimeline(number), client.graphql(editQuery, { number }),
  ]);
  requireCondition(repo?.full_name === SOURCE_REPOSITORY && repo.id === SOURCE_ID && owner(repo.owner) &&
    repo.default_branch === BRANCH, 'repository identity changed');
  const now = Date.now();
  const created = checkIssue(issue, number, now);
  const record = history?.repository?.issue;
  const nodes = record?.comments?.nodes;
  requireCondition(record?.id === issue.node_id && record.lastEditedAt === null &&
    Array.isArray(comments) && Array.isArray(nodes) && nodes.length === comments.length &&
    comments.length === issue.comments && comments.length <= 2, 'edited issue or inconsistent comments');
  const stale = labels.filter(label => label.name === 'stale');
  requireCondition(stale.length === 1 && positiveId(stale[0].id) && Array.isArray(issue.labels) &&
    issue.labels.length <= 1 && issue.labels.every(label => label.id === stale[0].id && label.name === 'stale'),
    'label catalog or assigned labels changed');
  const labeled = issue.labels.length === 1;
  const closed = issue.state === 'closed';
  requireCondition(closed ? labeled && issue.state_reason === 'not_planned' && actionsBot(issue.closed_by) :
    issue.state === 'open' && !issue.closed_by, 'unexpected closure');
  // Even the latest real event must precede the synthetic inactivity cutoff on a 24-hour fixture.
  const warningTime = created + 62 * day;
  for (const [index, comment] of comments.entries()) {
    requireCondition(actionsBot(comment.user) && positiveId(comment.id) && comment.issue_url === issue.url &&
      comment.created_at === comment.updated_at && comment.reactions?.total_count === 0 &&
      typeof comment.node_id === 'string' && nodes.some(node => node.id === comment.node_id && node.lastEditedAt === null) &&
      originalMessage(comment.body, index, warningTime), 'unrecognized or edited comment');
  }
  requireCondition(!labeled || comments.length === 2, 'unexpected stale label');
  const project = checkTimeline(events, comments, labeled, closed, created, now);
  const [head, current, latestComments] = await Promise.all([
    client.request(client.path('branches/' + BRANCH)), client.getIssue(number),
    client.listIssueComments(number),
  ]);
  requireCondition(head?.name === BRANCH && head.protected === true && head.commit?.sha === sha,
    'source is no longer the approved protected tip');
  checkIssue(current, number, Date.now());
  requireCondition(current.node_id === issue.node_id && current.updated_at === issue.updated_at &&
    current.state === issue.state && current.comments === issue.comments &&
    JSON.stringify(current.labels) === JSON.stringify(issue.labels) && latestComments.length === comments.length &&
    latestComments.every((comment, i) => actionsBot(comment.user) && comment.id === comments[i].id &&
      comment.body === comments[i].body && comment.updated_at === comments[i].updated_at && comment.reactions?.total_count === 0),
    'issue changed during verification');
  return {
    stage: closed ? 4 : labeled ? 3 : comments.length,
    identity: JSON.stringify([issue.id, issue.node_id, created, stale[0].id, project]),
    comments: comments.map(comment => comment.id), updated: issue.updated_at, warningTime, created,
  };
}

export async function runCommunityAcceptance({ client, event, env }) {
  const number = approvedNumber(env, event);
  const read = () => snapshot(client, number, env.GITHUB_SHA);
  let verified = await read();
  const start = verified.stage;
  if (start === 4) return { status: 'already-closed', number, writes: 0 };

  // A failed or ambiguous write is never replayed automatically. A new dispatch revalidates every record.
  async function transition(stage, write) {
    const before = await read();
    requireCondition(stage === verified.stage && JSON.stringify(before) === JSON.stringify(verified),
      'state changed before write');
    await write();
    const after = await read();
    requireCondition(after.stage === stage + 1 && after.identity === verified.identity &&
      before.comments.every((id, i) => after.comments[i] === id), 'write not independently confirmed');
    verified = after;
  }

  function scoped(n) { requireCondition(n === number, 'unexpected issue number'); }
  // Do not expose any other API mutation to the production handlers.
  const isolated = {
    async listAuthorIssueNumbers(login) {
      requireCondition(login === OWNER, 'unexpected author');
      return [number];
    },
    getIssue(n) { scoped(n); return client.getIssue(number); },
    listIssueComments(n) { scoped(n); return client.listIssueComments(number); },
    listIssueTimeline(n) { scoped(n); return client.listIssueTimeline(number); },
    listLabels() { return client.listLabels(); },
    createIssueComment(n, message) {
      scoped(n);
      const stage = verified.stage;
      requireCondition(originalMessage(message, stage, verified.warningTime), 'unexpected comment request');
      return transition(stage, () => client.createIssueComment(number, message));
    },
    addIssueLabel(n, label) {
      scoped(n);
      requireCondition(label === 'stale', 'unexpected label request');
      return transition(2, () => client.addIssueLabel(number, label));
    },
    closeIssue(n) {
      scoped(n);
      return transition(3, () => client.closeIssue(number));
    },
  };

  await runFirstContribution(isolated, {
    enabled: true, eventType: 'issues', issueNumber: number, sender: event.sender, author: event.sender,
  });
  requireCondition(verified.stage >= 1, 'welcome not verified');
  const sweep = { enabled: true, allowedIssues: [number], minCreatedAt: new Date(verified.created).toISOString() };
  if (verified.stage < 3) await runStaleSweep(isolated, { ...sweep, now: verified.warningTime });
  requireCondition(verified.stage === 3, 'warning and label not verified');
  await runStaleSweep(isolated, { ...sweep, now: verified.warningTime + 31 * day });
  requireCondition(verified.stage === 4, 'closure not verified');
  return { status: 'verified-closed', number, writes: verified.stage - start };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const env = process.env;
    const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
    const client = new GitHubApiClient({ repository: SOURCE_REPOSITORY, token: env.GITHUB_TOKEN });
    const result = await runCommunityAcceptance({ client, env, event });
    console.log('Synthetic history and clock, owner fixture only:', result);
  } catch (error) {
    // Do not log payloads, credentials, user text or private project details.
    console.error(error.message?.startsWith('Community acceptance stopped:') ? error.message :
      'Community acceptance stopped. Check the workflow identity and the issue before any manual retry.');
    process.exitCode = 1;
  }
}
