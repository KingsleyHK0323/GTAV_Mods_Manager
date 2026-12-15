// OpenAI-Codex: Read-only scheduled workflow health inspection.
import { appendFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
const REPOSITORY_ID = 1261155644;
const OWNER_ID = 157894869;
const SCHEDULE = '37 * * * *';
const GRACE_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const SHA = /^[a-f0-9]{40}$/;

export const WORKFLOWS = Object.freeze([
  { file: 'source-maintenance-writeback.yml', label: 'Source maintenance', hour: 4, minute: 23 },
  { file: 'repo-automation-validation.yml', label: 'Repository validation', weekday: 2, hour: 5, minute: 27 },
  { file: 'codeql-source.yml', label: 'Source code scanning', weekday: 3, hour: 3, minute: 14 },
  { file: 'community-stale-issues.yml', label: 'Community stale review', weekday: 1, hour: 6, minute: 41 },
]);

export function trustedContext(env) {
  return env.GITHUB_REPOSITORY === REPOSITORY && env.GITHUB_REPOSITORY_ID === String(REPOSITORY_ID) &&
    env.GITHUB_REPOSITORY_OWNER_ID === String(OWNER_ID) && env.GITHUB_REF === 'refs/heads/Source_Code' &&
    env.GITHUB_REF_PROTECTED === 'true' &&
    ((env.GITHUB_EVENT_NAME === 'schedule' && env.HEALTH_SCHEDULE === SCHEDULE) ||
     (env.GITHUB_EVENT_NAME === 'push' && env.HEALTH_PUSH_DELETED === 'false'));
}

export function mostRecentDue(spec, now) {
  const date = new Date(now);
  if (!Number.isFinite(date.getTime())) throw new Error('Invalid inspection time.');
  let due = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), spec.hour, spec.minute);
  if (due > now) due -= DAY_MS;
  if (spec.weekday !== undefined) {
    const daysBack = (new Date(due).getUTCDay() - spec.weekday + 7) % 7;
    due -= daysBack * DAY_MS;
  }
  return due;
}

function utcTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 19) === value.slice(0, 19) ? parsed : null;
}

export function assessWorkflow(spec, workflow, listing, now) {
  const unavailable = { label: spec.label, state: 'unavailable', active: null, latestAt: null };
  if (!Number.isSafeInteger(workflow?.id) || workflow.id <= 0 ||
      workflow.path !== '.github/workflows/' + spec.file || typeof workflow.state !== 'string' ||
      !Number.isSafeInteger(listing?.total_count) || listing.total_count < 0 ||
      !Array.isArray(listing.workflow_runs) || listing.workflow_runs.length !== Math.min(listing.total_count, 1)) return unavailable;
  const active = workflow.state === 'active';
  if (listing.total_count === 0) return { label: spec.label, state: active ? 'missing' : 'inactive', active, latestAt: null };
  const run = listing.workflow_runs[0];
  const created = utcTime(run?.created_at);
  if (!Number.isSafeInteger(run?.id) || run.id <= 0 ||
      !Number.isSafeInteger(run.run_attempt) || run.run_attempt <= 0 || run.path !== workflow.path ||
      run.workflow_id !== workflow.id || run.event !== 'schedule' ||
      run.repository?.id !== REPOSITORY_ID || run.repository?.full_name !== REPOSITORY ||
      run.head_repository?.id !== REPOSITORY_ID || run.head_repository?.full_name !== REPOSITORY ||
      run.head_branch !== 'Source_Code' || !SHA.test(run.head_sha ?? '') ||
      created === null || created > now ||
      !['completed', 'queued', 'in_progress', 'requested', 'waiting', 'pending'].includes(run.status) ||
      (run.status === 'completed' ? typeof run.conclusion !== 'string' || !run.conclusion : run.conclusion !== null)) return unavailable;
  const latestAt = new Date(created).toISOString();
  const result = state => ({ label: spec.label, state, active, latestAt });
  if (!active) return result('inactive');
  const due = mostRecentDue(spec, now);
  if (created < due) return result(now - due <= GRACE_MS ? 'awaiting' : 'delayed');
  if (run.status === 'completed' && run.conclusion !== 'success') return result('failed');
  if (run.status === 'completed' && run.run_attempt > 1) return result('rerun');
  if (created - due > GRACE_MS) return result('delayed');
  return result(run.status === 'completed' ? 'healthy' : 'pending');
}

export async function inspectSchedules({ token, fetchImpl = globalThis.fetch, now = Date.now() }) {
  if (typeof token !== 'string' || !token || typeof fetchImpl !== 'function') throw new Error('Schedule inspection is unavailable.');
  const base = 'https://api.github.com/repos/' + REPOSITORY + '/actions/workflows/';
  async function get(path) {
    const url = base + path;
    const response = await fetchImpl(url, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28' },
    });
    if (response.status !== 200 || response.redirected || response.url !== url) throw new Error('Invalid response.');
    const length = Number(response.headers?.get('content-length') ?? 0);
    if (length > 262144) throw new Error('Response exceeds limit.');
    const body = await response.text();
    if (body.length > 262144) throw new Error('Response exceeds limit.');
    return JSON.parse(body);
  }
  return Promise.all(WORKFLOWS.map(async spec => {
    try {
      const [workflow, listing] = await Promise.all([
        get(spec.file), get(spec.file + '/runs?event=schedule&branch=Source_Code&per_page=1'),
      ]);
      return assessWorkflow(spec, workflow, listing, now);
    } catch {
      return { label: spec.label, state: 'unavailable', active: null, latestAt: null };
    }
  }));
}

const STATES = {
  healthy: 'Healthy', missing: 'No scheduled run recorded', awaiting: 'Awaiting scheduled run',
  delayed: 'Delayed', pending: 'In progress or queued', failed: 'Unsuccessful run',
  inactive: 'Workflow inactive', rerun: 'Successful rerun', unavailable: 'Unavailable or invalid response',
};

export function inspectionOutcome(results) {
  const warnings = [];
  let failed = false;
  for (const spec of WORKFLOWS) {
    const matches = results.filter(item => item?.label === spec.label);
    const state = matches.length === 1 && Object.hasOwn(STATES, matches[0].state) ? matches[0].state : 'unavailable';
    if (state !== 'healthy') warnings.push(spec.label + ': ' + STATES[state]);
    if (state === 'unavailable') failed = true;
  }
  return { failed, warnings };
}

export function renderReport(results, trigger) {
  if (!['schedule', 'push'].includes(trigger)) throw new Error('Invalid inspection trigger.');
  const rows = WORKFLOWS.map(spec => {
    const result = results.find(item => item.label === spec.label);
    const state = Object.hasOwn(STATES, result?.state) ? STATES[result.state] : STATES.unavailable;
    const active = result?.active === true ? 'Active' : result?.active === false ? 'Inactive' : 'Unknown';
    const latest = utcTime(result?.latestAt) !== null ? result.latestAt : 'None verified';
    return '| ' + spec.label + ' | ' + active + ' | ' + state + ' | ' + latest + ' |';
  });
  const { warnings } = inspectionOutcome(results);
  return ['## Schedule health', '', 'Trigger: ' + trigger + '. Only scheduled runs are counted.', '',
    '| Workflow | State | Health | Latest scheduled run (UTC) |', '| --- | --- | --- | --- |', ...rows, '',
    '### Attention', '', ...(warnings.length ? warnings.map(warning => '- ' + warning) : ['No warnings.']), ''].join('\n');
}

export async function main(env = process.env) {
  if (!trustedContext(env) || !isAbsolute(env.GITHUB_STEP_SUMMARY || '')) throw new Error('Untrusted inspection context.');
  const results = await inspectSchedules({ token: env.GITHUB_TOKEN });
  await appendFile(env.GITHUB_STEP_SUMMARY, renderReport(results, env.GITHUB_EVENT_NAME), 'utf8');
  const outcome = inspectionOutcome(results);
  console.log('Schedule inspection completed.');
  for (const warning of outcome.warnings) console.log('Schedule health warning: ' + warning);
  if (outcome.failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(() => {
    console.error('Schedule health inspection could not be completed.');
    process.exitCode = 1;
  });
}
