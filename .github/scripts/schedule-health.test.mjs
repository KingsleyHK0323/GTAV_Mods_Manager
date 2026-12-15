// OpenAI-Codex: Offline schedule health and workflow policy tests.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { assessWorkflow, inspectSchedules, inspectionOutcome, mostRecentDue, renderReport, trustedContext, WORKFLOWS } from './schedule-health.mjs';

const repository = { id: 1261155644, full_name: 'KingsleyHK0323/GTAV_Mods_Manager' };
const now = Date.parse('2026-12-15T12:48:00Z');
const env = {
  GITHUB_REPOSITORY: repository.full_name, GITHUB_REPOSITORY_ID: String(repository.id),
  GITHUB_REPOSITORY_OWNER_ID: '157894869', GITHUB_REF: 'refs/heads/Source_Code',
  GITHUB_REF_PROTECTED: 'true', GITHUB_EVENT_NAME: 'schedule', HEALTH_SCHEDULE: '37 * * * *',
};

function fixture(spec, index = 0) {
  const workflow = { id: index + 1, path: '.github/workflows/' + spec.file, state: 'active' };
  const run = {
    id: index + 100, run_attempt: 1, path: workflow.path, workflow_id: workflow.id, event: 'schedule', repository, head_repository: repository,
    head_branch: 'Source_Code', head_sha: 'a'.repeat(40),
    created_at: new Date(mostRecentDue(spec, now) + 60000).toISOString(),
    status: 'completed', conclusion: 'success',
  };
  return { workflow, run, listing: { total_count: 1, workflow_runs: [run] } };
}

test('only protected source schedule and relevant push contexts are accepted', () => {
  assert.equal(trustedContext(env), true);
  assert.equal(trustedContext({ ...env, GITHUB_EVENT_NAME: 'push', HEALTH_PUSH_DELETED: 'false' }), true);
  for (const change of [
    { GITHUB_REPOSITORY: 'other/repo' }, { GITHUB_REPOSITORY_ID: '1' },
    { GITHUB_REPOSITORY_OWNER_ID: '1' }, { GITHUB_REF: 'refs/heads/other' },
    { GITHUB_REF_PROTECTED: 'false' }, { HEALTH_SCHEDULE: '0 * * * *' },
    { GITHUB_EVENT_NAME: 'workflow_dispatch' }, { GITHUB_EVENT_NAME: 'push', HEALTH_PUSH_DELETED: 'true' },
  ]) assert.equal(trustedContext({ ...env, ...change }), false);
});

test('daily and weekly deadlines use UTC across day and week boundaries', () => {
  assert.equal(new Date(mostRecentDue(WORKFLOWS[0], now)).toISOString(), '2026-12-15T04:23:00.000Z');
  assert.equal(new Date(mostRecentDue(WORKFLOWS[1], now)).toISOString(), '2026-12-15T05:27:00.000Z');
  assert.equal(new Date(mostRecentDue(WORKFLOWS[2], now)).toISOString(), '2026-12-09T03:14:00.000Z');
  assert.equal(new Date(mostRecentDue(WORKFLOWS[3], now)).toISOString(), '2026-12-14T06:41:00.000Z');
  assert.equal(new Date(mostRecentDue(WORKFLOWS[1], Date.parse('2026-12-15T05:26:00Z'))).toISOString(), '2026-12-08T05:27:00.000Z');
});

test('missing, late, failed, pending and invalid schedule data are never healthy', () => {
  const spec = WORKFLOWS[0];
  const { workflow, run, listing } = fixture(spec);
  const assess = (w = workflow, l = listing, time = now) => assessWorkflow(spec, w, l, time).state;
  assert.equal(assess(), 'healthy');
  assert.equal(assess(workflow, { total_count: 0, workflow_runs: [] }), 'missing');
  assert.equal(assess({ ...workflow, state: 'disabled_manually' }), 'inactive');
  assert.equal(assess(workflow, { total_count: 1, workflow_runs: [{ ...run, conclusion: 'failure' }] }), 'failed');
  assert.equal(assess(workflow, { total_count: 1, workflow_runs: [{ ...run, run_attempt: 2 }] }), 'rerun');
  for (const run_attempt of [undefined, null, 0, -1, 1.5, '1']) {
    assert.equal(assess(workflow, { total_count: 1, workflow_runs: [{ ...run, run_attempt }] }), 'unavailable');
  }
  assert.equal(assess(workflow, { total_count: 1, workflow_runs: [{ ...run, status: 'queued', conclusion: null }] }), 'pending');
  const old = { total_count: 1, workflow_runs: [{ ...run, created_at: '2026-12-14T04:24:00Z' }] };
  assert.equal(assess(workflow, old), 'delayed');
  assert.equal(assess(workflow, old, Date.parse('2026-12-15T05:00:00Z')), 'awaiting');
  const oldFailure = { total_count: 1, workflow_runs: [{ ...old.workflow_runs[0], conclusion: 'failure' }] };
  assert.equal(assess(workflow, oldFailure), 'delayed');
  assert.equal(assess(workflow, oldFailure, Date.parse('2026-12-15T05:00:00Z')), 'awaiting');
  for (const change of [
    { event: 'push' }, { event: 'workflow_dispatch' }, { workflow_id: 99 }, { id: 0 },
    { path: '.github/workflows/other.yml' }, { head_branch: 'other' },
    { repository: { ...repository, id: 99 } }, { head_repository: { ...repository, id: 99 } },
    { created_at: '2026-02-30T00:00:00Z' }, { created_at: '2027-01-01T00:00:00Z' },
  ]) assert.equal(assess(workflow, { total_count: 1, workflow_runs: [{ ...run, ...change }] }), 'unavailable');
  assert.equal(assess({ ...workflow, path: '.github/workflows/other.yml' }), 'unavailable');
  assert.equal(assess(workflow, { total_count: 1, workflow_runs: [] }), 'unavailable');
});

test('mock requests are fixed read-only schedule queries and never expose raw responses', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const file = new URL(url).pathname.split('/')[6];
    const index = WORKFLOWS.findIndex(spec => spec.file === file);
    assert.notEqual(index, -1);
    const data = fixture(WORKFLOWS[index], index);
    const body = url.includes('/runs?') ? data.listing : data.workflow;
    return { status: 200, redirected: false, url, headers: new Map(), async text() { return JSON.stringify(body); } };
  };
  const results = await inspectSchedules({ token: 'fixture-token', fetchImpl, now });
  assert.equal(results.length, 4);
  assert.ok(results.every(item => item.state === 'healthy'));
  assert.equal(calls.length, 8);
  for (const { url, options } of calls) {
    assert.equal(new URL(url).origin, 'https://api.github.com');
    assert.match(url, /^https:\/\/api\.github\.com\/repos\/KingsleyHK0323\/GTAV_Mods_Manager\/actions\/workflows\//);
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    if (url.includes('/runs')) assert.match(url, /\?event=schedule&branch=Source_Code&per_page=1$/);
  }
  const report = renderReport(results, 'schedule');
  assert.match(report, /Trigger: schedule/);
  assert.doesNotMatch(report, /fixture-token|1261155644|workflow_id|head_sha/);
  assert.throws(() => renderReport(results, 'workflow_dispatch'));
});

test('workflow observation succeeds with warnings and fails only for invalid inspection data', () => {
  const states = ['missing', 'awaiting', 'pending', 'delayed', 'failed', 'inactive', 'rerun'];
  for (const state of states) {
    const results = WORKFLOWS.map(spec => ({ label: spec.label, state, active: state !== 'inactive', latestAt: null }));
    const outcome = inspectionOutcome(results);
    assert.equal(outcome.failed, false);
    assert.equal(outcome.warnings.length, 4);
    assert.match(renderReport(results, 'push'), /### Attention/);
  }
  const invalid = WORKFLOWS.map(spec => ({ label: spec.label, state: 'healthy' }));
  invalid[0].state = 'unavailable';
  assert.equal(inspectionOutcome(invalid).failed, true);
  assert.equal(inspectionOutcome(invalid.slice(1)).failed, true);
  assert.equal(inspectionOutcome(WORKFLOWS.map(spec => ({ label: spec.label, state: 'healthy' }))).failed, false);
});

test('the monitored UTC schedules match their checked-in workflows with either line ending', async () => {
  for (const spec of WORKFLOWS) {
    const file = await readFile(new URL('../workflows/' + spec.file, import.meta.url), 'utf8');
    const expected = [spec.minute, spec.hour, '*', '*', spec.weekday ?? '*'].join(' ');
    const lf = file.replace(/\r\n/g, '\n');
    for (const text of [lf, lf.replace(/\n/g, '\r\n')]) {
      const schedules = [...text.replace(/\r\n/g, '\n').matchAll(/^    - cron: '([^']+)'$/gm)].map(match => match[1]);
      assert.deepEqual(schedules, [expected]);
    }
  }
});

test('redirects, network errors and malformed responses become unavailable', async () => {
  for (const fetchImpl of [
    async () => { throw new Error('sensitive response'); },
    async url => ({ status: 200, redirected: true, url }),
    async () => ({ status: 200, redirected: false, url: 'https://example.invalid/' }),
    async url => ({ status: 200, redirected: false, url, headers: new Map(), async text() { return 'sensitive response'; } }),
  ]) {
    const results = await inspectSchedules({ token: 'fixture-token', fetchImpl, now });
    assert.ok(results.every(item => item.state === 'unavailable'));
    assert.doesNotMatch(renderReport(results, 'push'), /sensitive response|fixture-token/);
  }
});

test('workflow YAML permits only protected read-only scheduled or scoped push inspection', async () => {
  const yaml = (await readFile(new URL('../workflows/schedule-health.yml', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
  assert.match(yaml, /^  schedule:\n    - cron: '37 \* \* \* \*'$/m);
  assert.match(yaml, /^  push:\n    branches: \[Source_Code\]\n    paths:\n      - \.github\/workflows\/schedule-health\.yml\n      - \.github\/scripts\/schedule-health\.mjs\n      - \.github\/scripts\/schedule-health\.test\.mjs$/m);
  assert.match(yaml, /^permissions:\n  actions: read\n  contents: read$/m);
  assert.equal((yaml.match(/^\s*permissions:/gm) || []).length, 1);
  assert.doesNotMatch(yaml, /:\s*write\b|workflow_dispatch:|pull_request:|pull_request_target:|secrets\.|upload-artifact|download-artifact/);
  assert.match(yaml, /github\.repository_id == '1261155644'/);
  assert.match(yaml, /github\.repository_owner_id == '157894869'/);
  assert.match(yaml, /github\.ref == 'refs\/heads\/Source_Code' && github\.ref_protected/);
  assert.match(yaml, /runs-on: ubuntu-latest\n    timeout-minutes: 3/);
  assert.match(yaml, /cancel-in-progress: false/);
  assert.deepEqual([...yaml.matchAll(/^\s*uses: (.+)$/gm)].map(match => match[1]),
    ['actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1']);
  assert.match(yaml, /persist-credentials: false/);
  assert.deepEqual([...yaml.matchAll(/^\s*run: (.+)$/gm)].map(match => match[1]), ['node .github/scripts/schedule-health.mjs']);
});
