// OpenAI-Codex: Keep repository automation validation read-only for PR, manual and scheduled runs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflowPath = fileURLToPath(new URL('../workflows/repo-automation-validation.yml', import.meta.url));
const workflow = await readFile(workflowPath, 'utf8');
const testRunner = '.github/scripts/run-automation-script-tests.mjs';
const node24ActionWorkflowContracts = [
  ['build-verification.yml', { checkout: 1, 'upload-artifact': 2 }],
  ['ci.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['codeql-pr.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['community-discussion-bug-issues.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['community-first-contribution.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['community-issue-intake.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['community-pr-path-labels.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['community-stale-issues.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['dependabot-auto-merge.yml', { checkout: 1, 'upload-artifact': 0 }],
  ['release-notes-preview.yml', { checkout: 1, 'upload-artifact': 1 }],
  ['repo-automation-validation.yml', { checkout: 2, 'upload-artifact': 1 }],
  ['source-maintenance-writeback.yml', { checkout: 4, 'upload-artifact': 2 }],
  ['wiki-api-docs-sync.yml', { checkout: 1, 'upload-artifact': 0 }],
];
const node24ActionWorkflowSources = await Promise.all(node24ActionWorkflowContracts.map(async ([name, expectedCounts]) => ({
  name,
  expectedCounts,
  contents: await readFile(fileURLToPath(new URL('../workflows/' + name, import.meta.url)), 'utf8'),
})));

function jobBlock(name) {
  const lines = workflow.split(/\r?\n/);
  const start = lines.indexOf('  ' + name + ':');
  assert.notEqual(start, -1, 'missing workflow job: ' + name);
  const end = lines.findIndex((line, index) => index > start && /^  [A-Za-z0-9_-]+:\s*$/.test(line));
  return lines.slice(start, end < 0 ? lines.length : end).join('\n');
}

test('validation workflow has only the approved pull request, manual and scheduled triggers', () => {
  const onStart = workflow.indexOf('\non:');
  const permissionsStart = workflow.indexOf('\npermissions:', onStart);
  assert.ok(onStart >= 0 && permissionsStart > onStart);
  const onBlock = workflow.slice(onStart + '\non:'.length, permissionsStart);
  const eventKeys = onBlock.split(/\r?\n/)
    .filter(line => /^ {2}[A-Za-z0-9_-]+:\s*$/.test(line))
    .map(line => line.trim());
  assert.deepEqual(eventKeys, ['pull_request:', 'workflow_dispatch:', 'schedule:']);
  assert.match(onBlock, /types:\s*\[opened, synchronize, reopened, ready_for_review\]/);
  assert.match(onBlock, /branches:\s*\[Source_Code\]/);
});

test('workflow has only read access and pinned, credential-free actions', () => {
  assert.match(workflow, /permissions:\r?\n  contents: read\r?\n/);
  assert.doesNotMatch(workflow, /^\s+[A-Za-z-]+:\s*write\s*$/m);
  const helperJob = jobBlock('helper-tests');
  const helperUses = [...helperJob.matchAll(/^[ \t]+uses:[ \t]+([^ \t#]+)(?:[ \t]+#.*)?$/gm)].map(match => match[1]);
  assert.equal(helperUses.length, 2);
  assert.ok(helperUses.every(value => /@[0-9a-f]{40}$/i.test(value)));
  assert.ok(helperUses.every(value => value.startsWith('actions/')));
  assert.match(workflow, /persist-credentials:\s*false/);
  assert.doesNotMatch(helperJob, /secrets\.|github\.token|GITHUB_TOKEN|upload-artifact|create-pull-request|\bgh\s+pr\b/i);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /schedule:/);
  assert.doesNotMatch(workflow, /pull_request_target|workflow_run|repository_dispatch/);
});

test('workflow discovers every offline helper test without installs or external writes', () => {
  const helperJob = jobBlock('helper-tests');
  assert.match(helperJob, new RegExp('run: node ' + testRunner.replaceAll('.', '\\.')));
  assert.doesNotMatch(helperJob, /npm\s+(?:ci|install)|cargo\s+(?:build|test)|upload-artifact|gh\s+pr|curl\s+/i);
  assert.doesNotMatch(helperJob, /^\s+permissions:/m);
});

test('changed workflows pin Node 24 checkout and artifact actions by full SHA', () => {
  const expectedActions = {
    checkout: { sha: '3d3c42e5aac5ba805825da76410c181273ba90b1', version: 'v7.0.1' },
    'upload-artifact': { sha: 'cf430e030ddbb5b0abf93d22962f4752f3646cd9', version: 'v7.0.2' },
  };

  for (const { name, expectedCounts, contents } of node24ActionWorkflowSources) {
    const declarations = [...contents.matchAll(/^[ \t]*uses:[ \t]+actions\/(checkout|upload-artifact)@/gm)];
    const pinnedActions = [...contents.matchAll(/^[ \t]*uses:[ \t]+actions\/(checkout|upload-artifact)@([0-9a-f]{40})[ \t]+# (v[0-9]+\.[0-9]+\.[0-9]+)[ \t]*\r?$/gm)];
    assert.equal(pinnedActions.length, declarations.length, `${name} must keep each selected action SHA-pinned with a version comment`);

    const actualCounts = { checkout: 0, 'upload-artifact': 0 };
    for (const [, action, sha, version] of pinnedActions) {
      actualCounts[action] += 1;
      assert.equal(sha, expectedActions[action].sha, `${name} ${action} SHA`);
      assert.equal(version, expectedActions[action].version, `${name} ${action} version comment`);
    }
    assert.deepEqual(actualCounts, expectedCounts, `${name} selected action count`);
  }
});

test('PR API documentation preview is the only artifact upload and is read-only and SHA-linked', () => {
  const docsJob = jobBlock('api-docs-preview');
  assert.match(docsJob, /if: github\.repository == 'KingsleyHK0323\/GTAV_Mods_Manager' && github\.event_name == 'pull_request'/);
  assert.match(docsJob, /runs-on: ubuntu-latest/);
  assert.match(docsJob, /permissions:\r?\n      contents: read/);
  assert.doesNotMatch(docsJob, /^\s+needs:/m);
  const docsUses = [...docsJob.matchAll(/^[ \t]+uses:[ \t]+([^ \t#]+)(?:[ \t]+#.*)?$/gm)].map(match => match[1]);
  assert.deepEqual(docsUses, [
    'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
    'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce',
    'actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9',
  ]);
  assert.match(docsJob, /persist-credentials:\s*false/);
  assert.match(docsJob, /node-version: 22/);
  assert.match(docsJob, /generate-api-docs\.mjs --source-root \. --out "\$RUNNER_TEMP\/GTAV-Mods-Manager-Core-API\.md" --repo "\$GITHUB_REPOSITORY" --ref "\$GITHUB_SHA"/);
  assert.match(docsJob, /actions\/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9/);
  assert.match(docsJob, /name: core-api-preview-\$\{\{ github\.event\.pull_request\.number \}\}-\$\{\{ github\.sha \}\}/);
  assert.match(docsJob, /path: \$\{\{ runner\.temp \}\}\/GTAV-Mods-Manager-Core-API\.md/);
  assert.match(docsJob, /if-no-files-found: error/);
  assert.match(docsJob, /retention-days: 1/);
  assert.equal((docsJob.match(/^\s+run:/gm) ?? []).length, 1);
  assert.equal((workflow.match(/uses: actions\/upload-artifact@/g) ?? []).length, 1);
  assert.doesNotMatch(docsJob, /secrets\.|github\.token|GITHUB_TOKEN|(?:contents|issues|pull-requests|actions|deployments|packages|id-token):\s*write|git\s+push|\bgh\s+(?:api|pr|release|issue|repo)\b|wiki/i);
  assert.doesNotMatch(workflow, /^\s+[A-Za-z-]+:\s*write\s*$/m);
});
