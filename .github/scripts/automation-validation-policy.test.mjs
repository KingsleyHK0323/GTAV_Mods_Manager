// OpenAI-Codex, OpenAI-Codex_QA: Keep validation read-only and verify every reviewed action by identity and SHA.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const workflowPath = fileURLToPath(new URL('../workflows/repo-automation-validation.yml', import.meta.url));
const workflow = await readFile(workflowPath, 'utf8');
const testRunner = '.github/scripts/run-automation-script-tests.mjs';
const pins = {
  'actions/checkout': '3d3c42e5aac5ba805825da76410c181273ba90b1',
  'actions/setup-node': '8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce',
  'actions/upload-artifact': 'cf430e030ddbb5b0abf93d22962f4752f3646cd9',
  'actions/download-artifact': '9000827ccba6bdab643e8b6fd33ac0654aef8333',
  'github/codeql-action/init': '915412ff23e8b7659517e607487dbeae018f2934',
  'github/codeql-action/analyze': '915412ff23e8b7659517e607487dbeae018f2934',
  'dtolnay/rust-toolchain': 'd915a31d3cb64096b97269d1c7dd6373c82e7d31',
  'Swatinem/rust-cache': 'd1527c8f67ef9af357290475d4af4b0fab8f12e0',
  'tauri-apps/tauri-action': '84b9d35b5fc46c1e45415bdb6144030364f7ebc5',
};
const checkout = 'actions/checkout';
const node = 'actions/setup-node';
const upload = 'actions/upload-artifact';
const rust = 'dtolnay/rust-toolchain';
const codeql = [checkout, 'github/codeql-action/init', 'github/codeql-action/analyze'];
// The existing stable-tag build retains its own reviewed checkout and upload revisions.
const stablePins = {
  ...pins,
  [checkout]: '11d5960a326750d5838078e36cf38b85af677262',
  [upload]: 'ea165f8d65b6e75b540449e92b4886f43607fa02',
};
const localCi = './.github/workflows/ci.yml';
const localNotes = './.github/workflows/release-notes-preview.yml';
const localBuild = './.github/workflows/build-verification.yml';
const actionsByWorkflow = {
  'build-verification': [checkout, rust, node, upload, upload],
  ci: [checkout, rust, 'Swatinem/rust-cache', node],
  'codeql-pr': codeql,
  'codeql-source': codeql,
  'community-acceptance': [checkout, node],
  'community-discussion-bug-issues': [checkout, node],
  'community-first-contribution': [checkout, node],
  'community-issue-intake': [checkout, node],
  'community-pr-path-labels': [checkout, node],
  'community-project-sync': [checkout, node],
  'community-stale-issues': [checkout, node],
  'dependabot-auto-merge': [checkout, node],
  'publish-release-audit': [checkout, node, upload, node, 'actions/download-artifact'],
  release: [checkout, localCi, localNotes, checkout, rust, 'Swatinem/rust-cache', node, 'tauri-apps/tauri-action', upload, node],
  'release-dispatch': [checkout, node, checkout, node],
  'release-notes-preview': [checkout, node, upload],
  'repo-automation-validation': [checkout, node, checkout, node, upload],
  'review-draft': [localCi, localNotes, localBuild, node],
  'source-maintenance-writeback': [checkout, rust, node, upload, checkout, node, upload, checkout, rust, node, checkout, node],
  'wiki-api-docs-sync': [checkout, node],
};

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

test('all three same-commit workflow calls are reusable and grant no writes or inherited secrets', async () => {
  for (const local of [localCi, localNotes, localBuild]) {
    const text = await readFile(new URL('../workflows/' + local.split('/').at(-1), import.meta.url), 'utf8');
    assert.match(text, /^  workflow_call:\r?$/m, local);
    assert.doesNotMatch(text, /^\s*(?:secrets:|[\w-]+:\s*write\b)|\bsecrets[.[]/m, local);
  }
});

for (const [name, expected] of Object.entries(actionsByWorkflow)) {
  test(name + ' uses only reviewed local workflows and pinned actions without persisted credentials', async () => {
    const expectedPins = name === 'release' ? stablePins : pins;
    const versions = name === 'release' ? { [checkout]: 'v4', [upload]: 'v4' } : { [checkout]: 'v7.0.1', [upload]: 'v7.0.2' };
    const contents = await readFile(new URL('../workflows/' + name + '.yml', import.meta.url), 'utf8');
    const lines = contents.split(/\r?\n/).filter(line => !/^\s*#/.test(line));
    assert.doesNotMatch(contents, /^\s*secrets:\s*inherit\b/m);
    const refs = lines.filter(line => /\buses:/.test(line)).map(line => {
      // Local calls use the caller's commit. The ordered list below restricts both caller and target.
      const local = /^    uses: (\.\/\.github\/workflows\/[\w-]+\.yml)$/.exec(line.trimEnd());
      if (local) return local[1];
      // Include both standalone "- uses:" steps and named steps.
      const declaration = /^[ \t]+(?:-[ \t]+)?uses:[ \t]+([^@\s]+)@([0-9a-f]{40})(?:[ \t]+# (.+))?$/.exec(line.trimEnd());
      assert.ok(declaration, name + ' has an unpinned or malformed action');
      const [, action, sha, version] = declaration;
      assert.equal(sha, expectedPins[action], name + ': ' + action);
      if (versions[action]) assert.equal(version, versions[action], name + ': ' + action + ' version');
      return action;
    });
    assert.deepEqual(refs, expected, name + ' action list');
    const checkoutSteps = lines.join('\n').split(/^      - /m).filter(step => /uses: actions\/checkout@/.test(step));
    assert.equal(checkoutSteps.length, expected.filter(action => action === checkout).length, name);
    for (const step of checkoutSteps) {
      assert.deepEqual(step.match(/^ +persist-credentials:.*$/gm)?.map(line => line.trim()),
        ['persist-credentials: false'], name + ' checkout credentials');
    }
  });
}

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
