// OpenAI-Codex
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { planIntake } from './issue-intake.mjs';

export const welcomeMarker = '<!-- gtavmm-first-contribution -->';
export const staleWarningMarker = '<!-- gtavmm-stale-warning:v1 -->';
export const discussionCommand = '!gtavmm create-issue bug';

const BOT_LOGIN = 'github-actions[bot]';
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const LOGIN_PATTERN = /^[A-Za-z0-9-]+$/;
const DEFAULT_INACTIVE_DAYS = 60;
const DEFAULT_WARNING_DAYS = 30;
const MAX_PAGES = 100;
const PER_PAGE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function timestamp(value) {
  const parsed = typeof value === 'string' ? Date.parse(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function safeRepo(value) {
  if (typeof value !== 'string' || !REPO_PATTERN.test(value)) throw new Error('Invalid repository name.');
  return value;
}

function labelNames(labels) {
  if (!Array.isArray(labels)) return new Set();
  return new Set(labels.map(item => typeof item === 'string' ? item.toLowerCase() : item?.name?.toLowerCase())
    .filter(Boolean));
}

function openUnassignedIssue(issue) {
  return Boolean(issue && issue.state === 'open' && !issue.pull_request &&
    Array.isArray(issue.assignees) && issue.assignees.length === 0 && issue.milestone == null);
}

function ownedBotComment(comment, marker) {
  return Boolean(comment && comment.user?.login === BOT_LOGIN && comment.user?.type === 'Bot' &&
    positiveInteger(comment.id) && typeof comment.body === 'string' &&
    comment.body.startsWith(marker + '\n'));
}

function commentTimestamp(comment) {
  return Math.max(timestamp(comment?.created_at) ?? 0, timestamp(comment?.updated_at) ?? 0);
}

function warningTimestamp(comment) {
  const explicit = /<!-- gtavmm-stale-reviewed-at:([^\s]+) -->/.exec(comment?.body ?? '')?.[1];
  return timestamp(explicit) ?? timestamp(comment?.updated_at) ?? timestamp(comment?.created_at);
}

function isOwnedWarningEvent(event, warning) {
  if (event?.event !== 'commented' || event.actor?.login !== BOT_LOGIN) return false;
  const commentId = event.comment?.id ?? event.id;
  const body = event.comment?.body ?? event.body;
  const bodyMatches = typeof body === 'string' && body.startsWith(staleWarningMarker + '\n');
  const eventAt = timestamp(event.created_at);
  const commentAt = timestamp(warning?.created_at);
  return bodyMatches && (commentId === warning?.id ||
    (eventAt !== null && commentAt !== null && Math.abs(eventAt - commentAt) <= 1000));
}

function classifyActivityAfter(issue, events, since, warning) {
  const updatedAt = timestamp(issue?.updated_at);
  if (!Array.isArray(events)) return { kind: 'unknown' };
  const recent = events.filter(event => {
    const at = timestamp(event?.created_at) ?? 0;
    if (at > since + 1) return true;
    if (at !== since) return false;
    const knownWarning = isOwnedWarningEvent(event, warning);
    const knownStaleLabel = event?.event === 'labeled' &&
      event.label?.name?.toLowerCase() === 'stale' && event.actor?.login === BOT_LOGIN;
    return !knownWarning && !knownStaleLabel;
  });
  if (recent.some(event => typeof event?.actor?.login !== 'string')) return { kind: 'unknown' };
  const humanEvents = recent.filter(event => event.actor.login !== BOT_LOGIN);
  if (humanEvents.length) {
    const latest = Math.max(...humanEvents.map(event => timestamp(event.created_at) ?? 0));
    return latest ? { kind: 'human', at: latest } : { kind: 'unknown' };
  }
  const allowedCount = recent.filter(event => (event.event === 'labeled' &&
    event.label?.name?.toLowerCase() === 'stale' && event.actor.login === BOT_LOGIN) ||
    isOwnedWarningEvent(event, warning)).length;
  if (allowedCount !== recent.length) return { kind: 'unknown' };
  if (updatedAt === null) return { kind: 'unknown' };
  if (updatedAt <= since) return { kind: 'none' };
  if (!recent.length) {
    const warningUpdatedAt = timestamp(warning?.updated_at);
    const attributableWarningUpdate = ownedBotComment(warning, staleWarningMarker) &&
      warningTimestamp(warning) === since && warningUpdatedAt !== null && warningUpdatedAt > since &&
      updatedAt === warningUpdatedAt;
    return attributableWarningUpdate ? { kind: 'none' } : { kind: 'unknown' };
  }
  const latestAutomationEvent = Math.max(0, ...recent.map(event => timestamp(event.created_at) ?? 0));
  if (latestAutomationEvent > updatedAt) return { kind: 'unknown' };
  const latestLabelEvent = Math.max(0, ...recent.filter(event => event.event === 'labeled' &&
    event.label?.name?.toLowerCase() === 'stale' && event.actor.login === BOT_LOGIN)
    .map(event => timestamp(event.created_at) ?? 0));
  return { kind: 'automation', at: latestAutomationEvent, labelAt: latestLabelEvent || null };
}

function staleMessage(inactiveDays, warningDays, reviewedAt = Date.now()) {
  const markerTime = new Date(reviewedAt).toISOString();
  return `${staleWarningMarker}\nThis issue has been inactive for ${inactiveDays} days. It will close after ${warningDays} more days without an update. Add information or remove the stale label to keep it open.\n<!-- gtavmm-stale-reviewed-at:${markerTime} -->`;
}

function hasHumanCommentAfter(comments, since) {
  return Array.isArray(comments) && comments.some(comment =>
    comment.user?.login !== BOT_LOGIN && commentTimestamp(comment) >= since);
}

function recentUnreviewedActivity(events, comments, cutoff, warning) {
  let blocked = false;
  let latestAt = 0;
  for (const event of Array.isArray(events) ? events : []) {
    const at = timestamp(event?.created_at) ?? 0;
    if (at < cutoff) continue;
    const knownWarning = isOwnedWarningEvent(event, warning);
    const knownStaleLabel = event?.event === 'labeled' &&
      event.label?.name?.toLowerCase() === 'stale' && event.actor?.login === BOT_LOGIN;
    if (!knownWarning && !knownStaleLabel) {
      blocked = true;
      latestAt = Math.max(latestAt, at);
    }
  }
  for (const comment of Array.isArray(comments) ? comments : []) {
    const at = commentTimestamp(comment);
    if (at < cutoff || ownedBotComment(comment, staleWarningMarker)) continue;
    blocked = true;
    latestAt = Math.max(latestAt, at);
  }
  return { blocked, latestAt };
}

export async function runIssueIntake(client, { enabled, issueNumber }) {
  if (enabled !== true) return { status: 'disabled', writes: 0 };
  if (!positiveInteger(issueNumber)) return { status: 'invalid-event', writes: 0 };
  const issue = await client.getIssue(issueNumber);
  if (issue.state !== 'open' || issue.pull_request) return { status: 'not-open-issue', writes: 0 };
  const [labels, comments] = await Promise.all([client.listLabels(), client.listIssueComments(issueNumber)]);
  const plan = planIntake(issue, comments, labels);
  if (!plan) return { status: 'no-change', writes: 0 };

  let writes = 0;
  for (const label of plan.labelsToRemove) {
    const [latest, latestComments, latestLabels] = await Promise.all([
      client.getIssue(issueNumber), client.listIssueComments(issueNumber), client.listLabels(),
    ]);
    const latestPlan = planIntake(latest, latestComments, latestLabels);
    if (latest.state === 'open' && !latest.pull_request && latestPlan?.labelsToRemove.includes(label) &&
        labelNames(latest.labels).has(label.toLowerCase()) && labelNames(latestLabels).has(label.toLowerCase())) {
      await client.removeIssueLabel(issueNumber, label);
      writes++;
    }
  }

  if (plan.reminder) {
    const [latest, latestComments] = await Promise.all([
      client.getIssue(issueNumber), client.listIssueComments(issueNumber),
    ]);
    if (latest.state === 'open' && !latest.pull_request) {
      const currentPlan = planIntake(latest, latestComments, labels);
      if (currentPlan?.reminder) {
        const { id, body } = currentPlan.reminder;
        if (id === null) {
          await client.createIssueComment(issueNumber, body);
          writes++;
        } else if (currentPlan.reminder.body !== latestComments.find(comment => comment.id === id)?.body) {
          await client.updateIssueComment(id, body);
          writes++;
        }
      }
    }
  }

  for (const label of plan.labelsToAdd) {
    const [latest, latestComments, latestLabels] = await Promise.all([
      client.getIssue(issueNumber), client.listIssueComments(issueNumber), client.listLabels(),
    ]);
    const latestPlan = planIntake(latest, latestComments, latestLabels);
    if (latest.state === 'open' && !latest.pull_request && latestPlan?.labelsToAdd.includes(label) &&
        !labelNames(latest.labels).has(label.toLowerCase()) && labelNames(latestLabels).has(label.toLowerCase())) {
      await client.addIssueLabel(issueNumber, label);
      writes++;
    }
  }
  return { status: writes ? 'updated' : 'no-change', writes };
}

export async function runFirstContribution(client, {
  enabled,
  issueNumber,
  eventType,
  sender,
  author,
}) {
  if (enabled !== true) return { status: 'disabled', writes: 0 };
  if (!positiveInteger(issueNumber) || !['issues', 'pull_request_target'].includes(eventType) ||
      sender?.type !== 'User' || !positiveInteger(sender.id) || !LOGIN_PATTERN.test(sender.login ?? '') ||
      sender.id !== author?.id || sender.login !== author?.login) {
    return { status: 'invalid-or-nonhuman-event', writes: 0 };
  }
  const history = await client.listAuthorIssueNumbers(author.login);
  if (!Array.isArray(history) || history.length === 0 || Math.min(...history) !== issueNumber) {
    return { status: 'not-first-contribution', writes: 0 };
  }
  const issue = await client.getIssue(issueNumber);
  const expectedPullRequest = eventType === 'pull_request_target';
  if (issue.state !== 'open' || Boolean(issue.pull_request) !== expectedPullRequest ||
      issue.user?.id !== author.id || issue.user?.login !== author.login) {
    return { status: 'stale-event', writes: 0 };
  }
  const comments = await client.listIssueComments(issueNumber);
  if (comments.some(comment => ownedBotComment(comment, welcomeMarker))) {
    return { status: 'already-welcomed', writes: 0 };
  }

  const [latest, latestComments] = await Promise.all([
    client.getIssue(issueNumber), client.listIssueComments(issueNumber),
  ]);
  if (latest.state !== 'open' || Boolean(latest.pull_request) !== expectedPullRequest ||
      latest.user?.id !== author.id || latest.user?.login !== author.login ||
      latestComments.some(comment => ownedBotComment(comment, welcomeMarker))) {
    return { status: 'changed-before-write', writes: 0 };
  }
  const message = expectedPullRequest
    ? 'Thanks for your first contribution. Please describe the user-visible change and which checks you ran.'
    : 'Thanks for your first report. For bugs, include the app version, Windows version and steps to reproduce.';
  await client.createIssueComment(issueNumber, `${welcomeMarker}\n${message}`);
  return { status: 'welcomed', writes: 1 };
}

export async function runStaleSweep(client, {
  enabled,
  now = Date.now(),
  inactiveDays = DEFAULT_INACTIVE_DAYS,
  warningDays = DEFAULT_WARNING_DAYS,
}) {
  if (enabled !== true) return { status: 'disabled', writes: 0, issues: 0 };
  if (!Number.isSafeInteger(inactiveDays) || inactiveDays < 7 || inactiveDays > 365 ||
      !Number.isSafeInteger(warningDays) || warningDays < 7 || warningDays > 180 ||
      !Number.isFinite(now)) return { status: 'invalid-config', writes: 0, issues: 0 };
  const labels = await client.listLabels();
  if (!labelNames(labels).has('stale')) return { status: 'blocked-missing-stale-label', writes: 0, issues: 0 };
  const issues = await client.listOpenIssues();
  let writes = 0;
  let examined = 0;

  const refreshWarning = async (number, warning) => {
    const [latest, latestComments, latestTimeline] = await Promise.all([
      client.getIssue(number), client.listIssueComments(number), client.listIssueTimeline(number),
    ]);
    const currentWarning = latestComments.find(comment => comment.id === warning.id &&
      ownedBotComment(comment, staleWarningMarker));
    const activity = currentWarning && classifyActivityAfter(latest, latestTimeline,
      warningTimestamp(currentWarning), currentWarning);
    if (!currentWarning || !openUnassignedIssue(latest) || activity?.kind !== 'automation' ||
        !Number.isFinite(activity.at) || activity.at <= warningTimestamp(currentWarning)) return null;
    return client.updateIssueComment(warning.id, staleMessage(inactiveDays, warningDays, activity.at));
  };

  const applyStaleLabel = async (number, warning) => {
    const [latest, latestComments, latestTimeline] = await Promise.all([
      client.getIssue(number), client.listIssueComments(number), client.listIssueTimeline(number),
    ]);
    const currentWarning = latestComments.find(comment => comment.id === warning.id &&
      ownedBotComment(comment, staleWarningMarker));
    const activity = currentWarning && classifyActivityAfter(latest, latestTimeline,
      warningTimestamp(currentWarning), currentWarning);
    if (!currentWarning || !openUnassignedIssue(latest) ||
        !['none', 'automation'].includes(activity?.kind)) return { applied: false, refreshed: false };
    let applied = false;
    if (!labelNames(latest.labels).has('stale')) {
      await client.addIssueLabel(number, 'stale');
      writes++;
      applied = true;
    }
    const refreshed = await refreshWarning(number, currentWarning);
    if (refreshed) writes++;
    return { applied, refreshed: Boolean(refreshed) };
  };

  for (const summary of issues) {
    if (!positiveInteger(summary?.number)) continue;
    let issue = await client.getIssue(summary.number);
    if (!openUnassignedIssue(issue)) continue;
    examined++;
    let comments = await client.listIssueComments(issue.number);
    let warning = comments.find(comment => ownedBotComment(comment, staleWarningMarker));

    if (!warning) {
      const lastUpdate = timestamp(issue.updated_at);
      if (lastUpdate === null || now - lastUpdate < inactiveDays * DAY_MS) continue;
      const before = await client.getIssue(issue.number);
      const commentsBefore = await client.listIssueComments(issue.number);
      if (!openUnassignedIssue(before) || before.updated_at !== issue.updated_at ||
          commentsBefore.some(comment => ownedBotComment(comment, staleWarningMarker))) continue;
      await client.createIssueComment(issue.number, staleMessage(inactiveDays, warningDays, now));
      writes++;
      issue = await client.getIssue(issue.number);
      comments = await client.listIssueComments(issue.number);
      warning = comments.find(comment => ownedBotComment(comment, staleWarningMarker));
      if (!warning || !openUnassignedIssue(issue)) continue;
      const timeline = await client.listIssueTimeline(issue.number);
      const recentActivity = recentUnreviewedActivity(
        timeline, comments, now - inactiveDays * DAY_MS, warning,
      );
      if (recentActivity.blocked) {
        await client.updateIssueComment(warning.id,
          staleMessage(inactiveDays, warningDays, recentActivity.latestAt - 1000));
        writes++;
        continue;
      }
      const activity = classifyActivityAfter(issue, timeline, warningTimestamp(warning), warning);
      if (!['none', 'automation'].includes(activity.kind)) continue;
      await applyStaleLabel(issue.number, warning);
      continue;
    } else {
      const warningAt = warningTimestamp(warning);
      if (!warningAt) continue;
      let timeline = await client.listIssueTimeline(issue.number);
      let activity = classifyActivityAfter(issue, timeline, warningAt, warning);
      if (activity.kind === 'unknown') continue;
      if (activity.kind === 'human') {
        if (now - activity.at < inactiveDays * DAY_MS) continue;
        const before = await client.getIssue(issue.number);
        const latestTimeline = await client.listIssueTimeline(issue.number);
        const latestActivity = classifyActivityAfter(before, latestTimeline, warningAt, warning);
        if (!openUnassignedIssue(before) || latestActivity.kind !== 'human' || latestActivity.at !== activity.at) continue;
        await client.updateIssueComment(warning.id, staleMessage(inactiveDays, warningDays, now));
        writes++;
        issue = await client.getIssue(issue.number);
        comments = await client.listIssueComments(issue.number);
        warning = comments.find(comment => comment.id === warning.id && ownedBotComment(comment, staleWarningMarker));
        if (!warning || !openUnassignedIssue(issue)) continue;
        timeline = await client.listIssueTimeline(issue.number);
        activity = classifyActivityAfter(issue, timeline, warningTimestamp(warning), warning);
        if (!['none', 'automation'].includes(activity.kind)) continue;
        await applyStaleLabel(issue.number, warning);
        continue;
      }
      if (activity.kind === 'automation') {
        const updatedWarning = await refreshWarning(issue.number, warning);
        if (updatedWarning) writes++;
        continue;
      }
    }

    const currentNames = labelNames(issue.labels);
    if (!currentNames.has('stale')) {
      await applyStaleLabel(issue.number, warning);
      continue;
    }

    const warningAt = warningTimestamp(warning);
    if (!warningAt || now - warningAt < warningDays * DAY_MS) continue;
    const beforeClose = await client.getIssue(issue.number);
    const commentsBeforeClose = await client.listIssueComments(issue.number);
    const currentWarning = commentsBeforeClose.find(comment => comment.id === warning.id &&
      ownedBotComment(comment, staleWarningMarker));
    const currentWarningAt = warningTimestamp(currentWarning);
    if (!currentWarning || currentWarningAt !== warningAt || currentWarning.body !== warning.body ||
        now - currentWarningAt < warningDays * DAY_MS ||
        hasHumanCommentAfter(commentsBeforeClose, warningAt) || !openUnassignedIssue(beforeClose) ||
        !labelNames(beforeClose.labels).has('stale')) continue;
    const timelineBeforeClose = await client.listIssueTimeline(issue.number);
    const finalActivity = classifyActivityAfter(beforeClose, timelineBeforeClose,
      warningTimestamp(currentWarning), currentWarning);
    if (finalActivity.kind === 'automation') {
      const updatedWarning = await refreshWarning(issue.number, currentWarning);
      if (updatedWarning) writes++;
      continue;
    }
    if (finalActivity.kind !== 'none') continue;
    await client.closeIssue(issue.number);
    writes++;
  }
  return { status: writes ? 'updated' : 'no-change', writes, issues: examined };
}

function validProjectConfig(config) {
  return Boolean(config && typeof config.projectId === 'string' && config.projectId.trim() &&
    typeof config.statusFieldId === 'string' && config.statusFieldId.trim() &&
    typeof config.statusFieldName === 'string' && config.statusFieldName.trim() &&
    typeof config.todoOptionId === 'string' && config.todoOptionId.trim() &&
    typeof config.todoOptionName === 'string' && config.todoOptionName.trim() &&
    typeof config.doneOptionId === 'string' && config.doneOptionId.trim() &&
    typeof config.doneOptionName === 'string' && config.doneOptionName.trim() &&
    config.todoOptionId !== config.doneOptionId && config.todoOptionName !== config.doneOptionName);
}

function projectOption(config, status) {
  return status === 'todo'
    ? { id: config.todoOptionId, name: config.todoOptionName }
    : { id: config.doneOptionId, name: config.doneOptionName };
}

function fieldMatches(field, config) {
  return Boolean(field && field.id === config.statusFieldId && field.name === config.statusFieldName &&
    Array.isArray(field.options) && [projectOption(config, 'todo'), projectOption(config, 'done')].every(expected =>
      field.options.some(option => option.id === expected.id && option.name === expected.name)));
}

function issueStatus(issue) {
  if (issue?.state === 'open') return 'todo';
  if (issue?.state === 'closed') return 'done';
  return null;
}

async function syncProjectIssue(client, config, issue, status, { expectedNodeId, requiredState } = {}) {
  if (typeof issue?.node_id !== 'string' || !issue.node_id ||
      !positiveInteger(issue.number) || !['todo', 'done'].includes(status)) {
    return { status: 'invalid-issue', writes: 0 };
  }
  const stableNodeId = expectedNodeId ?? issue.node_id;
  const currentState = issue.state;
  if (issue.node_id !== stableNodeId || (requiredState && currentState !== requiredState)) {
    return { status: 'linked-issue-changed', writes: 0 };
  }
  const field = await client.getProjectStatusField(config.projectId, config.statusFieldId);
  if (!fieldMatches(field, config)) return { status: 'blocked-project-field-mismatch', writes: 0 };
  let writes = 0;
  let item = await client.findProjectItem(config.projectId, stableNodeId, config.statusFieldId);
  if (!item) {
    const latest = await client.getIssue(issue.number);
    const latestStatus = issueStatus(latest);
    if (typeof latest.node_id !== 'string' || latest.node_id !== stableNodeId ||
        latestStatus === null || (requiredState && latest.state !== requiredState)) {
      return { status: 'linked-issue-changed', writes };
    }
    const currentField = await client.getProjectStatusField(config.projectId, config.statusFieldId);
    if (!fieldMatches(currentField, config)) return { status: 'blocked-project-field-mismatch', writes };
    item = await client.findProjectItem(config.projectId, stableNodeId, config.statusFieldId);
    if (!item) {
      const itemId = await client.addProjectItem(config.projectId, stableNodeId);
      writes++;
      item = { id: itemId, statusOptionId: null };
    }
  }

  const latest = await client.getIssue(issue.number);
  const latestStatus = issueStatus(latest);
  if (typeof latest.node_id !== 'string' || latest.node_id !== stableNodeId ||
      latestStatus === null || (requiredState && latest.state !== requiredState)) {
    return { status: 'linked-issue-changed', writes };
  }
  const latestField = await client.getProjectStatusField(config.projectId, config.statusFieldId);
  if (!fieldMatches(latestField, config)) return { status: 'blocked-project-field-mismatch', writes };
  const latestItem = await client.findProjectItem(config.projectId, stableNodeId, config.statusFieldId);
  if (!latestItem?.id) return { status: 'project-item-not-found', writes };

  const finalIssue = await client.getIssue(issue.number);
  const finalStatus = issueStatus(finalIssue);
  if (typeof finalIssue.node_id !== 'string' || finalIssue.node_id !== stableNodeId ||
      finalStatus === null || (requiredState && finalIssue.state !== requiredState)) {
    return { status: 'linked-issue-changed', writes };
  }
  const latestOption = projectOption(config, requiredState ? status : finalStatus);
  if (latestItem.statusOptionId === latestOption.id) {
    return { status: writes ? 'updated' : 'already-current', writes };
  }
  await client.updateProjectStatus(config.projectId, latestItem.id, config.statusFieldId, latestOption.id);
  writes++;
  return { status: 'updated', writes };
}

export async function runProjectSync(client, { enabled, config, event, repository }) {
  if (enabled !== true) return { status: 'disabled', writes: 0 };
  if (!validProjectConfig(config) || !REPO_PATTERN.test(repository ?? '')) {
    return { status: 'blocked-incomplete-project-config', writes: 0 };
  }
  const results = [];
  if (event?.name === 'issues') {
    if (!['opened', 'reopened', 'closed'].includes(event.action) || !positiveInteger(event.issue?.number)) {
      return { status: 'ignored-event', writes: 0 };
    }
    const issue = await client.getIssue(event.issue.number);
    if (issue.pull_request || typeof issue.node_id !== 'string' || !issue.node_id) return { status: 'not-an-issue', writes: 0 };
    const status = issueStatus(issue);
    if (!status) return { status: 'unknown-issue-state', writes: 0 };
    results.push(await syncProjectIssue(client, config, issue, status));
  } else if (event?.name === 'pull_request_target') {
    const prEvent = event.pull_request;
    if (event.action !== 'closed' || prEvent?.base?.repo?.full_name?.toLowerCase() !== repository.toLowerCase() ||
        !prEvent?.merged || !positiveInteger(prEvent.number)) return { status: 'ignored-unmerged-pr', writes: 0 };
    const pull = await client.getPullRequest(prEvent.number);
    if (pull.state !== 'closed' || !pull.merged_at ||
        pull.base?.repo?.full_name?.toLowerCase() !== repository.toLowerCase()) {
      return { status: 'pr-no-longer-merged', writes: 0 };
    }
    const linkedIssues = await client.getClosingIssues(prEvent.number);
    for (const linked of linkedIssues) {
      if (linked.repository?.nameWithOwner?.toLowerCase() !== repository.toLowerCase() ||
          !positiveInteger(linked.number) || typeof linked.id !== 'string' || !linked.id) continue;
      const issue = await client.getIssue(linked.number);
      if (issue.pull_request || issue.state !== 'closed' || issue.node_id !== linked.id) continue;
      results.push(await syncProjectIssue(client, config, issue, 'done', {
        expectedNodeId: linked.id,
        requiredState: 'closed',
      }));
    }
  } else {
    return { status: 'ignored-event', writes: 0 };
  }
  const writes = results.reduce((total, result) => total + result.writes, 0);
  const status = writes
    ? 'updated'
    : (results.find(result => result.status !== 'already-current')?.status ?? results[0]?.status ?? 'no-linked-issues');
  return { status, writes };
}

function isMaintainerPermission(permission) {
  return (permission?.permission === 'admin' && permission?.role_name === 'admin') ||
    (permission?.permission === 'write' && permission?.role_name === 'maintain');
}

function discussionIssueMarker(repository, number) {
  return `<!-- gtavmm-discussion-bridge:${repository}#${number} -->`;
}

function discussionBacklinkMarker(repository, number) {
  return `<!-- gtavmm-discussion-backlink:${repository}#${number} -->`;
}

function ownedBridgeIssue(issue, marker) {
  return Boolean(issue && issue.user?.login === BOT_LOGIN && issue.user?.type === 'Bot' &&
    typeof issue.body === 'string' &&
    issue.body.split(/\r?\n/).includes(marker));
}

function validDiscussionComment(comment, { discussionId, repository, number, author }) {
  return Boolean(comment && comment.discussion?.id === discussionId &&
    comment.discussion?.number === number && comment.discussion?.repository?.nameWithOwner?.toLowerCase() === repository.toLowerCase() &&
    comment.author?.login === author && comment.body === discussionCommand);
}

export async function runDiscussionToIssue(client, {
  enabled,
  repository,
  discussionNumber,
  discussionCommentNodeId,
  commentAuthor,
}) {
  if (enabled !== true) return { status: 'disabled', writes: 0 };
  if (!REPO_PATTERN.test(repository ?? '') || !positiveInteger(discussionNumber) ||
      typeof discussionCommentNodeId !== 'string' || !discussionCommentNodeId ||
      !LOGIN_PATTERN.test(commentAuthor ?? '')) return { status: 'invalid-event', writes: 0 };

  const permission = await client.getCollaboratorPermission(commentAuthor);
  if (!isMaintainerPermission(permission)) return { status: 'not-a-current-maintainer', writes: 0 };
  let discussion = await client.getDiscussion(discussionNumber);
  if (!discussion || discussion.number !== discussionNumber || discussion.closed ||
      discussion.repository?.nameWithOwner?.toLowerCase() !== repository.toLowerCase()) {
    return { status: 'discussion-unavailable', writes: 0 };
  }
  let comment = await client.getDiscussionComment(discussionCommentNodeId);
  if (!validDiscussionComment(comment, { discussionId: discussion.id, repository, number: discussionNumber, author: commentAuthor })) {
    return { status: 'confirmation-not-current', writes: 0 };
  }

  const marker = discussionIssueMarker(repository, discussionNumber);
  let issue = await client.findIssueByMarker(marker);
  if (!ownedBridgeIssue(issue, marker)) issue = null;
  if (!issue) {
    const labels = labelNames(await client.listLabels());
    if (!labels.has('bug')) return { status: 'blocked-missing-bug-label', writes: 0 };
    const [latestPermission, latestDiscussion, latestComment, duplicate] = await Promise.all([
      client.getCollaboratorPermission(commentAuthor),
      client.getDiscussion(discussionNumber),
      client.getDiscussionComment(discussionCommentNodeId),
      client.findIssueByMarker(marker),
    ]);
    if (!isMaintainerPermission(latestPermission) || !latestDiscussion || latestDiscussion.closed ||
        latestDiscussion.id !== discussion.id ||
        !validDiscussionComment(latestComment, {
          discussionId: latestDiscussion.id, repository, number: discussionNumber, author: commentAuthor,
        })) return { status: 'confirmation-not-current', writes: 0 };
    issue = ownedBridgeIssue(duplicate, marker) ? duplicate : null;
    if (!issue) {
      const title = `[Confirmed bug from Discussion #${discussionNumber}]`;
      const body = `A maintainer confirmed this report as a bug.\n\nOriginal Discussion: https://github.com/${repository}/discussions/${discussionNumber}\n\n${marker}`;
      issue = await client.createIssue({ title, body, labels: ['bug'] });
      if (!issue || !positiveInteger(issue.number)) throw new Error('GitHub did not return the created issue.');
      issue.createdByBridge = true;
    }
  }

  if (!positiveInteger(issue.number)) return { status: 'existing-issue-invalid', writes: 0 };
  const backlink = discussionBacklinkMarker(repository, discussionNumber);
  let comments = await client.listDiscussionComments(discussion.id);
  if (comments.some(item => item.author?.login === BOT_LOGIN && item.body?.includes(backlink))) {
    return { status: issue.createdByBridge ? 'created-and-linked' : 'already-linked', writes: issue.createdByBridge ? 1 : 0 };
  }

  const [latestPermission, latestDiscussion, latestComment, latestComments] = await Promise.all([
    client.getCollaboratorPermission(commentAuthor),
    client.getDiscussion(discussionNumber),
    client.getDiscussionComment(discussionCommentNodeId),
    client.listDiscussionComments(discussion.id),
  ]);
  if (!isMaintainerPermission(latestPermission) || !latestDiscussion || latestDiscussion.closed ||
      latestDiscussion.id !== discussion.id ||
      !validDiscussionComment(latestComment, {
        discussionId: latestDiscussion.id, repository, number: discussionNumber, author: commentAuthor,
      })) return { status: 'confirmation-not-current', writes: issue.createdByBridge ? 1 : 0 };
  if (!latestComments.some(item => item.author?.login === BOT_LOGIN && item.body?.includes(backlink))) {
    const response = await client.addDiscussionComment(discussion.id,
      `A tracking Issue was created: ${issue.html_url}\n${backlink}`);
    if (!response) throw new Error('GitHub did not confirm the Discussion backlink.');
    return { status: 'created-and-linked', writes: issue.createdByBridge ? 2 : 1 };
  }
  return { status: issue.createdByBridge ? 'created-and-linked' : 'already-linked', writes: issue.createdByBridge ? 1 : 0 };
}

export class GitHubApiClient {
  constructor({ repository, token, projectsToken, maintainerCheckToken, apiUrl = 'https://api.github.com' }) {
    this.repository = safeRepo(repository);
    if (typeof token !== 'string' || !token) throw new Error('GitHub token is unavailable.');
    this.token = token;
    this.projectsToken = projectsToken;
    this.maintainerCheckToken = maintainerCheckToken;
    this.apiUrl = new URL(apiUrl);
    if (this.apiUrl.protocol !== 'https:') throw new Error('GitHub API URL must use HTTPS.');
    this.owner = repository.split('/')[0];
    this.name = repository.split('/')[1];
  }

  async request(path, { method = 'GET', body, token = this.token, allowNotFound = false } = {}) {
    if (!token) throw new Error('Required GitHub token is unavailable.');
    const url = new URL(path, this.apiUrl.href.endsWith('/') ? this.apiUrl : `${this.apiUrl.href}/`);
    if (url.origin !== this.apiUrl.origin || !url.pathname.startsWith(`/repos/${this.repository}/`)) {
      throw new Error('GitHub API path is outside the configured repository.');
    }
    const response = await fetch(url, {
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

  async graphql(query, variables, token = this.token) {
    if (!token) throw new Error('Required GitHub Projects token is unavailable.');
    const response = await fetch(new URL('/graphql', this.apiUrl), {
      method: 'POST',
      redirect: 'error',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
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

  path(suffix) { return `/repos/${this.repository}/${suffix}`; }

  getIssue(number) { return this.request(this.path(`issues/${number}`)); }
  getPullRequest(number) { return this.request(this.path(`pulls/${number}`)); }
  listIssueComments(number) { return this.listRest(this.path(`issues/${number}/comments`)); }
  listIssueTimeline(number) { return this.listRest(this.path(`issues/${number}/timeline`)); }
  listLabels() { return this.listRest(this.path('labels')); }
  listOpenIssues() { return this.listRest(this.path('issues'), { state: 'open' }); }
  listAuthorIssueNumbers(author) {
    if (!LOGIN_PATTERN.test(author ?? '')) throw new Error('Invalid issue author.');
    return this.listRest(this.path('issues'), { creator: author, state: 'all' }).then(items =>
      items.map(item => item.number).filter(positiveInteger));
  }

  async listRest(path, query = {}) {
    const results = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const params = new URLSearchParams({ ...query, per_page: String(PER_PAGE), page: String(page) });
      const data = await this.request(`${path}?${params}`);
      if (!Array.isArray(data)) throw new Error('GitHub API returned an unexpected list.');
      results.push(...data);
      if (data.length < PER_PAGE) return results;
    }
    throw new Error('GitHub API pagination limit reached; no write was attempted.');
  }

  addIssueLabel(number, name) { return this.request(this.path(`issues/${number}/labels`), { method: 'POST', body: { labels: [name] } }); }
  removeIssueLabel(number, name) { return this.request(this.path(`issues/${number}/labels/${encodeURIComponent(name)}`), { method: 'DELETE' }); }
  createIssueComment(number, body) { return this.request(this.path(`issues/${number}/comments`), { method: 'POST', body: { body } }); }
  updateIssueComment(id, body) { return this.request(this.path(`issues/comments/${id}`), { method: 'PATCH', body: { body } }); }
  closeIssue(number) { return this.request(this.path(`issues/${number}`), { method: 'PATCH', body: { state: 'closed', state_reason: 'not_planned' } }); }

  async findIssueByMarker(marker) {
    const issues = await this.listRest(this.path('issues'), { state: 'all' });
    return issues.find(issue => !issue.pull_request && issue.user?.login === BOT_LOGIN && issue.user?.type === 'Bot' &&
      typeof issue.body === 'string' && issue.body.split(/\r?\n/).includes(marker)) ?? null;
  }

  async getCollaboratorPermission(login) {
    if (!LOGIN_PATTERN.test(login ?? '')) return null;
    return this.request(this.path(`collaborators/${encodeURIComponent(login)}/permission`), {
      token: this.maintainerCheckToken,
      allowNotFound: true,
    });
  }

  async getDiscussion(number) {
    const query = `query($owner: String!, $name: String!, $number: Int!) {
      repository(owner: $owner, name: $name) {
        discussion(number: $number) { id number title url closed repository { nameWithOwner } }
      }
    }`;
    return (await this.graphql(query, { owner: this.owner, name: this.name, number }))
      .repository?.discussion ?? null;
  }

  async getDiscussionComment(id) {
    const query = `query($id: ID!) {
      node(id: $id) {
        ... on DiscussionComment { id body author { login } discussion { id number repository { nameWithOwner } } }
      }
    }`;
    return (await this.graphql(query, { id }))?.node ?? null;
  }

  async listDiscussionComments(discussionId) {
    const comments = [];
    let after = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const query = `query($id: ID!, $after: String) {
        node(id: $id) {
          ... on Discussion {
            comments(first: 100, after: $after) {
              nodes { id body createdAt updatedAt author { login } }
              pageInfo { hasNextPage endCursor }
            }
          }
        }
      }`;
      const connection = (await this.graphql(query, { id: discussionId, after }))?.node?.comments;
      if (!connection || !Array.isArray(connection.nodes)) throw new Error('GitHub returned an unexpected Discussion comment list.');
      comments.push(...connection.nodes);
      if (!connection.pageInfo?.hasNextPage) return comments;
      after = connection.pageInfo.endCursor;
      if (typeof after !== 'string' || !after) throw new Error('GitHub Discussion pagination cursor is missing.');
    }
    throw new Error('GitHub Discussion pagination limit reached; no write was attempted.');
  }

  addDiscussionComment(discussionId, body) {
    const query = `mutation($discussionId: ID!, $body: String!) {
      addDiscussionComment(input: { discussionId: $discussionId, body: $body }) { comment { id } }
    }`;
    return this.graphql(query, { discussionId, body }).then(data => data.addDiscussionComment?.comment ?? null);
  }

  async getProjectStatusField(projectId, fieldId) {
    if (!this.projectsToken) throw new Error('Projects token is unavailable.');
    const query = `query($id: ID!, $after: String) {
      node(id: $id) {
        ... on ProjectV2 {
          fields(first: 100, after: $after) {
            nodes { __typename ... on ProjectV2SingleSelectField { id name options { id name } } }
            pageInfo { hasNextPage endCursor }
          }
        }
      }
    }`;
    let after = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const connection = (await this.graphql(query, { id: projectId, after }, this.projectsToken))?.node?.fields;
      if (!connection || !Array.isArray(connection.nodes)) return null;
      const field = connection.nodes.find(item => item.id === fieldId);
      if (field) return field.__typename === 'ProjectV2SingleSelectField'
        ? { id: field.id, name: field.name, options: field.options }
        : null;
      if (!connection.pageInfo?.hasNextPage) return null;
      after = connection.pageInfo.endCursor;
      if (typeof after !== 'string' || !after) throw new Error('GitHub Project field pagination cursor is missing.');
    }
    throw new Error('GitHub Project field pagination limit reached.');
  }

  async findProjectItem(projectId, contentId, fieldId) {
    if (!this.projectsToken) throw new Error('Projects token is unavailable.');
    const query = `query($id: ID!, $after: String) {
      node(id: $id) {
        ... on ProjectV2 {
          items(first: 100, after: $after) {
            nodes {
              id
              content { __typename ... on Issue { id } ... on PullRequest { id } }
              fieldValues(first: 100) {
                nodes {
                  __typename
                  ... on ProjectV2ItemFieldSingleSelectValue {
                    field { ... on ProjectV2SingleSelectField { id } }
                    optionId
                  }
                }
              }
            }
            pageInfo { hasNextPage endCursor }
          }
        }
      }
    }`;
    let after = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const connection = (await this.graphql(query, { id: projectId, after }, this.projectsToken))?.node?.items;
      if (!connection || !Array.isArray(connection.nodes)) return null;
      const item = connection.nodes.find(node => node.content?.id === contentId);
      if (item) {
        const fieldValue = item.fieldValues?.nodes?.find(value =>
          value.__typename === 'ProjectV2ItemFieldSingleSelectValue' && value.field?.id === fieldId);
        return { id: item.id, statusOptionId: fieldValue?.optionId ?? null };
      }
      if (!connection.pageInfo?.hasNextPage) return null;
      after = connection.pageInfo.endCursor;
      if (typeof after !== 'string' || !after) throw new Error('GitHub Project item pagination cursor is missing.');
    }
    throw new Error('GitHub Project item pagination limit reached.');
  }

  async addProjectItem(projectId, contentId) {
    if (!this.projectsToken) throw new Error('Projects token is unavailable.');
    const query = `mutation($projectId: ID!, $contentId: ID!) {
      addProjectV2ItemById(input: { projectId: $projectId, contentId: $contentId }) { item { id } }
    }`;
    const item = (await this.graphql(query, { projectId, contentId }, this.projectsToken)).addProjectV2ItemById?.item;
    if (!item?.id) throw new Error('GitHub did not return the new Project item.');
    return item.id;
  }

  async updateProjectStatus(projectId, itemId, fieldId, optionId) {
    if (!this.projectsToken) throw new Error('Projects token is unavailable.');
    const query = `mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
      updateProjectV2ItemFieldValue(input: {
        projectId: $projectId, itemId: $itemId, fieldId: $fieldId,
        value: { singleSelectOptionId: $optionId }
      }) { projectV2Item { id } }
    }`;
    const item = (await this.graphql(query, { projectId, itemId, fieldId, optionId }, this.projectsToken))
      .updateProjectV2ItemFieldValue?.projectV2Item;
    if (!item?.id) throw new Error('GitHub did not confirm the Project status update.');
  }

  async getClosingIssues(pullNumber) {
    const query = `query($owner: String!, $name: String!, $number: Int!, $after: String) {
      repository(owner: $owner, name: $name) {
        pullRequest(number: $number) {
          closingIssuesReferences(first: 100, after: $after) {
            nodes { id number repository { nameWithOwner } }
            pageInfo { hasNextPage endCursor }
          }
        }
      }
    }`;
    const issues = [];
    let after = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const connection = (await this.graphql(query, {
        owner: this.owner, name: this.name, number: pullNumber, after,
      }))?.repository?.pullRequest?.closingIssuesReferences;
      if (!connection || !Array.isArray(connection.nodes)) return [];
      issues.push(...connection.nodes);
      if (!connection.pageInfo?.hasNextPage) return issues;
      after = connection.pageInfo.endCursor;
      if (typeof after !== 'string' || !after) throw new Error('Linked Issue pagination cursor is missing.');
    }
    throw new Error('Linked Issue pagination limit reached.');
  }

  async createIssue({ title, body, labels }) {
    return this.request(this.path('issues'), { method: 'POST', body: { title, body, labels } });
  }
}

function parseDays(value, fallback, min, max) {
  if (value === undefined || value === '') return fallback;
  if (!/^[0-9]{1,3}$/.test(value)) throw new Error('Invalid day-count configuration.');
  const days = Number(value);
  if (!Number.isSafeInteger(days) || days < min || days > max) throw new Error('Invalid day-count configuration.');
  return days;
}

function readEvent() {
  const path = process.env.GITHUB_EVENT_PATH;
  if (!path) throw new Error('GitHub event file is unavailable.');
  return readFile(path, 'utf8').then(JSON.parse);
}

export function buildAutomationTask(feature, event, env) {
  const repository = safeRepo(env.GITHUB_REPOSITORY);
  const enabled = env.GTAVMM_ENABLE_COMMUNITY_AUTOMATION === 'true';
  if (feature === 'intake') {
    return { feature, repository, options: { enabled, issueNumber: event.issue?.number } };
  }
  if (feature === 'welcome') {
    return {
      feature,
      repository,
      options: {
        enabled,
        issueNumber: event.issue?.number ?? event.pull_request?.number,
        eventType: env.GITHUB_EVENT_NAME,
        sender: event.sender,
        author: event.issue?.user ?? event.pull_request?.user,
      },
    };
  }
  if (feature === 'stale') {
    return {
      feature,
      repository,
      options: {
        enabled: enabled && env.GTAVMM_ENABLE_STALE_ACTIONS === 'true',
        inactiveDays: parseDays(env.GTAVMM_STALE_INACTIVE_DAYS, DEFAULT_INACTIVE_DAYS, 7, 365),
        warningDays: parseDays(env.GTAVMM_STALE_WARNING_DAYS, DEFAULT_WARNING_DAYS, 7, 180),
      },
    };
  }
  if (feature === 'project') {
    return {
      feature,
      repository,
      options: {
        enabled: enabled && env.GTAVMM_ENABLE_PROJECT_SYNC === 'true' && Boolean(env.GTAVMM_PROJECTS_TOKEN),
        repository,
        event: { ...event, name: env.GITHUB_EVENT_NAME },
        config: {
          projectId: env.GTAVMM_PROJECT_ID,
          statusFieldId: env.GTAVMM_PROJECT_STATUS_FIELD_ID,
          statusFieldName: env.GTAVMM_PROJECT_STATUS_FIELD_NAME,
          todoOptionId: env.GTAVMM_PROJECT_TODO_OPTION_ID,
          todoOptionName: env.GTAVMM_PROJECT_TODO_OPTION_NAME,
          doneOptionId: env.GTAVMM_PROJECT_DONE_OPTION_ID,
          doneOptionName: env.GTAVMM_PROJECT_DONE_OPTION_NAME,
        },
      },
    };
  }
  if (feature === 'discussion') {
    return {
      feature,
      repository,
      options: {
        enabled: enabled && env.GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES === 'true' &&
          Boolean(env.GTAVMM_MAINTAINER_CHECK_TOKEN),
        repository,
        discussionNumber: event.discussion?.number,
        discussionCommentNodeId: event.comment?.node_id,
        commentAuthor: event.comment?.user?.login,
      },
    };
  }
  throw new Error('Unknown community automation feature.');
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const feature = argv[0];
  const event = await readEvent();
  const task = buildAutomationTask(feature, event, env);
  const client = new GitHubApiClient({
    repository: task.repository,
    token: env.GITHUB_TOKEN,
    projectsToken: env.GTAVMM_PROJECTS_TOKEN,
    maintainerCheckToken: env.GTAVMM_MAINTAINER_CHECK_TOKEN,
    apiUrl: env.GITHUB_API_URL || 'https://api.github.com',
  });
  let result;
  if (task.feature === 'intake') result = await runIssueIntake(client, task.options);
  else if (task.feature === 'welcome') result = await runFirstContribution(client, task.options);
  else if (task.feature === 'stale') result = await runStaleSweep(client, task.options);
  else if (task.feature === 'project') result = await runProjectSync(client, task.options);
  else result = await runDiscussionToIssue(client, task.options);
  console.log(`Community automation ${feature}: ${result.status}; writes=${result.writes}.`);
  return result;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(error => {
    console.error(`Community automation stopped safely: ${error.message}`);
    process.exitCode = 1;
  });
}
