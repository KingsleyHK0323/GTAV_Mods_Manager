// OpenAI-Codex: Keep repository automation validation read-only for PR, manual and scheduled runs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflowPath = fileURLToPath(new URL('../workflows/repo-automation-validation.yml', import.meta.url));
const workflow = await readFile(workflowPath, 'utf8');
const testRunner = '.github/scripts/run-automation-script-tests.mjs';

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

test('PR API documentation preview is the only artifact upload and is read-only and SHA-linked', () => {
  const docsJob = jobBlock('api-docs-preview');
  assert.match(docsJob, /if: github\.repository == 'KingsleyHK0323\/GTAV_Mods_Manager' && github\.event_name == 'pull_request'/);
  assert.match(docsJob, /runs-on: ubuntu-latest/);
  assert.match(docsJob, /permissions:\r?\n      contents: read/);
  assert.doesNotMatch(docsJob, /^\s+needs:/m);
  const docsUses = [...docsJob.matchAll(/^[ \t]+uses:[ \t]+([^ \t#]+)(?:[ \t]+#.*)?$/gm)].map(match => match[1]);
  assert.deepEqual(docsUses, [
    'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
    'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce',
    'actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02',
  ]);
  assert.match(docsJob, /persist-credentials:\s*false/);
  assert.match(docsJob, /node-version: 22/);
  assert.match(docsJob, /generate-api-docs\.mjs --source-root \. --out "\$RUNNER_TEMP\/GTAV-Mods-Manager-Core-API\.md" --repo "\$GITHUB_REPOSITORY" --ref "\$GITHUB_SHA"/);
  assert.match(docsJob, /actions\/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02/);
  assert.match(docsJob, /name: core-api-preview-\$\{\{ github\.event\.pull_request\.number \}\}-\$\{\{ github\.sha \}\}/);
  assert.match(docsJob, /path: \$\{\{ runner\.temp \}\}\/GTAV-Mods-Manager-Core-API\.md/);
  assert.match(docsJob, /if-no-files-found: error/);
  assert.match(docsJob, /retention-days: 1/);
  assert.equal((docsJob.match(/^\s+run:/gm) ?? []).length, 1);
  assert.equal((workflow.match(/uses: actions\/upload-artifact@/g) ?? []).length, 1);
  assert.doesNotMatch(docsJob, /secrets\.|github\.token|GITHUB_TOKEN|(?:contents|issues|pull-requests|actions|deployments|packages|id-token):\s*write|git\s+push|\bgh\s+(?:api|pr|release|issue|repo)\b|wiki/i);
  assert.doesNotMatch(workflow, /^\s+[A-Za-z-]+:\s*write\s*$/m);
});
