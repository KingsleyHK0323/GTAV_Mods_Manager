// OpenAI-Codex, OpenAI-Codex_QA: Check workflow triggers, trusted CI metadata, credentials and narrowly scoped writes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../workflows/', import.meta.url));
const repository = "github.repository == 'KingsleyHK0323/GTAV_Mods_Manager'";
const source = "github.ref == 'refs/heads/Source_Code'";
const read = 'contents: read';
async function workflow(name) {
  const text = await readFile(new URL('../workflows/' + name, import.meta.url), 'utf8');
  return text.replaceAll('\r\n', '\n').split('\n').filter(line => !/^\s*#/.test(line)).join('\n');
}

// These contracts enforce the repository's block style, including permission overrides inside jobs.
function permissions(text, ...expected) {
  const actual = [...text.matchAll(/^( *)permissions:([^\n]*)((?:\n\1  [^\n]+)*)/gm)];
  assert.equal(actual.length, (text.match(/\bpermissions:/g) || []).length);
  assert.deepEqual(actual.map(([, indent, inline, body]) => [
    indent.length, (inline + body).trim().split(/\n +/).join(', '),
  ]), expected.map((value, index) => [index ? 4 : 0, value]));
}

function onlyReadPermissions(text, ...jobPermissions) {
  permissions(text, read, ...jobPermissions);
  assert.doesNotMatch(text, /:\s*(?:write|write-all)\b/);
}

function singleJob(text, events, name) {
  const triggers = /^on:\n((?: +[^\n]*\n|\n)+)/m.exec(text)?.[1];
  assert.ok(triggers);
  assert.deepEqual([...triggers.matchAll(/^  ([\w-]+):/gm)].map(m => m[1]), events);
  const jobs = text.split(/^jobs:\n/m);
  assert.equal(jobs.length, 2);
  assert.deepEqual([...jobs[1].matchAll(/^  ([\w-]+):/gm)].map(m => m[1]), [name]);
  const gate = /^    if: >-\n((?:      [^\n]+\n)+)/m.exec(jobs[1])?.[1]?.trim().replace(/\s+/g, ' ');
  assert.ok(gate?.includes(repository), name + ' requires the trusted repository');
  assert.equal((jobs[1].match(/^    if:/gm) || []).length, 1);
  return gate;
}

function trustedSteps(text, commands, ref = 'refs/heads/Source_Code') {
  assert.deepEqual([...text.matchAll(/^ +ref: (.+)$/gm)].map(m => m[1]), [ref]);
  assert.match(text, /^        uses: actions\/checkout@[\da-f]{40}.*\n        with:\n          ref: .+\n          persist-credentials: false$/m);
  assert.deepEqual([...text.matchAll(/^ +(?:- )?run: (.*)$/gm)].map(m => m[1]),
    commands.map(command => 'node .github/scripts/' + command));
  assert.doesNotMatch(text, /github\.event\.pull_request\.head|github\.head_ref|github\.event\.\w+\.(?:title|body)|\b(?:git push|curl|wget|printenv)\b|toJSON\(|secrets\[/i);
}

test('PR validation covers manual and scheduled checks across Node 22/24 and three operating systems', async () => {
  const text = await workflow('repo-automation-validation.yml');
  assert.match(text, /pull_request:\r?\n\s+branches:\s*\[Source_Code\]/);
  assert.match(text, /workflow_dispatch:/);
  assert.match(text, /schedule:/);
  assert.match(text, /os:\s*\[ubuntu-latest, windows-latest, macos-latest\]/);
  assert.match(text, /node-version:\s*\[22, 24\]/);
  assert.match(text, /run: node \.github\/scripts\/run-automation-script-tests\.mjs/);
  onlyReadPermissions(text, read);
  assert.doesNotMatch(text, /secrets\.|GITHUB_TOKEN|pull_request_target|workflow_run/);
});

test('CodeQL v4 PR analysis has no write scope and never uploads alerts or databases', async () => {
  const text = await workflow('codeql-pr.yml');
  assert.match(text, /pull_request:\r?\n\s+branches:\s*\[Source_Code\]/);
  assert.match(text, /github\/codeql-action\/init@915412ff23e8b7659517e607487dbeae018f2934 # v4\.39\.5/);
  assert.match(text, /github\/codeql-action\/analyze@915412ff23e8b7659517e607487dbeae018f2934 # v4\.39\.5/);
  assert.match(text, /language:\s*\[javascript-typescript, rust\]/);
  assert.match(text, /languages:\s*\$\{\{ matrix\.language \}\}/);
  assert.match(text, /upload:\s*never/);
  assert.match(text, /upload-database:\s*false/);
  onlyReadPermissions(text);
  assert.doesNotMatch(text, /security-events:\s*write|pull-requests:\s*write/);
});

test('platform builds remain unsigned, read-only, artifact-only, and avoid a duplicate frontend build', async () => {
  const text = await workflow('build-verification.yml');
  assert.match(text, /pull_request:/);
  assert.match(text, /tags:\s*\['v\*'\]/);
  for (const value of ['windows-latest', 'ubuntu-latest', 'macos-latest', 'bundle: nsis', 'bundle: deb', 'bundle: dmg']) {
    assert.ok(text.includes(value), `missing platform build entry: ${value}`);
  }
  assert.match(text, /target\/release\/bundle\/nsis\/\*\.exe/);
  assert.match(text, /target\/release\/bundle\/deb\/\*\.deb/);
  assert.match(text, /target\/release\/bundle\/dmg\/\*\.dmg/);
  assert.match(text, /target\/release\/gtavmm-app/);
  assert.match(text, /tar -C .*gtavmm-linux.*gtavmm-app-linux\.tar\.gz/);
  assert.equal((text.match(/run: npm run build/g) ?? []).length, 0);
  assert.match(text, /npm run tauri -- build --bundles/);
  assert.equal((text.match(/retention-days: 1/g) ?? []).length, 2);
  assert.doesNotMatch(text, /tauri-action|release:|softprops\/action-gh-release|codesign|signing/i);
  onlyReadPermissions(text);
});

test('CodeQL submits findings only from protected Source_Code after an explicit opt-in', async () => {
  const text = await workflow('codeql-source.yml');
  const gate = singleJob(text, ['push', 'schedule', 'workflow_dispatch'], 'analyze');
  assert.equal(gate, [repository, source, 'github.ref_protected', "vars.GTAVMM_ENABLE_SOURCE_CODEQL == 'true'"].join(' && '));
  permissions(text, read, 'contents: read, security-events: write');
  trustedSteps(text, [], '${{ github.sha }}');
  assert.match(text, /push:\n    branches: \[Source_Code\]/);
  assert.match(text, /schedule:\n    - cron: '14 3 \* \* 3'/);
  assert.match(text, /language: \[javascript-typescript, rust, actions\]/);
  assert.match(text, /languages: \$\{\{ matrix\.language \}\}\n          build-mode: none/);
  assert.match(text, /category: \/language:\$\{\{ matrix\.language \}\}\n          upload: always\n          upload-database: false/);
  assert.doesNotMatch(text, /secrets\.|github\.token|GITHUB_TOKEN|pull_request/);
});

test('maintenance writeback is default-preview and creates only review branches from trusted Source_Code events', async () => {
  const text = await workflow('source-maintenance-writeback.yml');
  assert.match(text, /vars\.GTAVMM_ENABLE_SOURCE_MAINTENANCE_WRITEBACK == 'true'/);
  assert.match(text, /github\.ref == 'refs\/heads\/Source_Code'/);
  assert.match(text, /contains\(fromJSON\('\["push","schedule","workflow_dispatch"\]'\), github\.event_name\)/);
  assert.match(text, /maintenance-preview\.mjs rustfmt/);
  assert.match(text, /maintenance-preview\.mjs readme-release/);
  assert.match(text, /GTAVMM_EXPECTED_MAINTENANCE_PATCH_SHA256/);
  assert.match(text, /maintenance-writeback\.mjs/);
  permissions(text, read, 'contents: write, pull-requests: read', 'contents: write, pull-requests: read');
  assert.doesNotMatch(text, /pull_request:|pull_request_target:|secrets\.|git push|gh pr/);
  assert.match(text, /push:\n    branches: \[Source_Code\]/);
  assert.match(text, /schedule:\n    - cron: '23 4 \* \* \*'/);
  assert.match(text, /group: source-maintenance-\$\{\{ github.ref \}\}\n  cancel-in-progress: false/);
  const writer = await readFile(new URL('./maintenance-writeback.mjs', import.meta.url), 'utf8');
  assert.match(writer, /createOrReuseDraftMaintenancePr\(plan, api, \{ createDraft: false \}\)/);
  assert.doesNotMatch(text, /pull-requests: write/);
  const jobs = text.split(/^jobs:\n/m)[1].split(/^  (?=[\w-]+:$)/m).filter(Boolean);
  assert.deepEqual(jobs.map(job => job.split(':')[0]), ['preview-rustfmt', 'preview-readme', 'review-rustfmt-branch', 'review-readme-branch']);
  for (const [index, type] of ['rustfmt', 'readme'].entries()) {
    const preview = jobs[index];
    const draft = jobs[index + 2];
    assert.doesNotMatch(preview, /permissions:|maintenance-writeback\.mjs/);
    assert.ok(draft.includes('needs: preview-' + type + '\n'));
    assert.ok(draft.includes("needs.preview-" + type + ".outputs.changed == 'true' &&"));
    assert.match(draft, /^    if: >-\n      vars\.GTAVMM_ENABLE_SOURCE_MAINTENANCE_WRITEBACK == 'true' &&/m);
    assert.match(draft, /github\.ref_protected && github\.repository_id == '[1-9]\d*' &&\n      github\.repository_owner_id == '[1-9]\d*' &&\n      github\.event\.repository\.default_branch == 'Source_Code' &&/);
    assert.ok(draft.includes(repository + ' &&') && draft.includes(source + ' &&'));
    assert.doesNotMatch(draft, /\|\|/);
    assert.match(draft, /contents: write\n      pull-requests: read/);
    assert.match(draft, /ref: \$\{\{ github\.sha \}\}\n          persist-credentials: false/);
    assert.ok(draft.includes('GTAVMM_EXPECTED_MAINTENANCE_PATCH_SHA256: ${{ needs.preview-' + type + '.outputs.patch-sha }}'));
    const kind = index ? 'readme-release' : 'rustfmt';
    assert.ok(draft.includes('maintenance-writeback.mjs preflight ' + kind));
    assert.ok(draft.includes('maintenance-preview.mjs ' + kind));
    assert.ok(draft.includes('maintenance-writeback.mjs ' + kind));
  }
});

test('only the four trusted check suites can trigger a protected Dependabot patch merge', async () => {
  const text = await workflow('dependabot-auto-merge.yml');
  const gate = singleJob(text, ['workflow_run'], 'protected-merge');
  assert.match(text, /workflow_run:\n    workflows: \["CI", "Cross-platform build verification", "CodeQL pull request analysis", "Repository automation validation"\]\n    types: \[completed\]/);
  assert.equal(gate, [
    "vars.GTAVMM_ENABLE_DEPENDABOT_AUTO_MERGE == 'true'", repository, source, "github.event_name == 'workflow_run'",
    'github.ref_protected', "github.repository_id == '1261155644'", "github.repository_owner_id == '157894869'",
    "startsWith(github.event.workflow_run.head_branch, 'dependabot/npm_and_yarn/')",
    "github.event.workflow_run.event == 'pull_request'",
    "github.event.workflow_run.conclusion == 'success'", 'github.event.workflow_run.repository.full_name == github.repository',
    'github.event.workflow_run.head_repository.full_name == github.repository',
  ].join(' && '));
  permissions(text, read, 'actions: read, checks: read, contents: write, pull-requests: read');
  trustedSteps(text, ['dependabot-auto-merge.mjs enable']);
  assert.match(text, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(text, /GTAVMM_DEPENDABOT_NPM_PATCH_ALLOWLIST: \$\{\{ vars\.GTAVMM_DEPENDABOT_NPM_PATCH_ALLOWLIST \}\}/);
  assert.doesNotMatch(text, /secrets\.|REPOSITORY_POLICY_READ_TOKEN|pull-requests: write/);
  assert.doesNotMatch(text, /\\\$\{\{|merge\s+--squash|PUT \/pulls\/|pull_request_target|download-artifact/);
});

test('the optional community acceptance job is bound to one owner-selected fixture and commit', async () => {
  const text = await workflow('community-acceptance.yml');
  const gate = singleJob(text, ['workflow_dispatch'], 'acceptance');
  assert.ok(gate.includes(source + ' && github.ref_protected'));
  assert.ok(gate.includes("github.actor == 'KingsleyHK0323' && github.actor_id == '157894869'"));
  assert.ok(gate.includes("github.triggering_actor == 'KingsleyHK0323'"));
  assert.ok(gate.includes('github.event.sender.id == 157894869 && inputs.expected_sha == github.sha'));
  assert.ok(gate.includes("vars.GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE != '' && vars.GTAVMM_COMMUNITY_ACCEPTANCE_ISSUE == inputs.issue_number"));
  assert.doesNotMatch(gate, /\|\|/);
  permissions(text, read, 'contents: read, issues: write');
  trustedSteps(text, ['community-acceptance.mjs'], '$' + '{{ github.sha }}');
  assert.doesNotMatch(text, /secrets\.|pull_request_target|contents: write|schedule:/);
});

function communityCiEntry(text, gate, operation, flag) {
  const welcome = operation === 'welcome';
  const issueTrigger = welcome ? '  issues:\n    types: [opened]\n' : '';
  assert.equal(/^on:\n((?:  [^\n]*\n)+)/m.exec(text)?.[1],
    issueTrigger + '  workflow_run:\n    workflows: [CI]\n    types: [completed]\n');
  const ci = "github.event.workflow_run.event == 'pull_request' && github.event.workflow_run.name == 'CI'";
  const event = welcome
    ? "((github.event_name == 'issues' && github.event.sender.type == 'User' && github.event.issue.user.type == 'User') || " +
      "(github.event_name == 'workflow_run' && " + ci + '))'
    : ci;
  assert.equal(gate, [repository, source, 'github.ref_protected', "vars.GTAVMM_ENABLE_COMMUNITY_AUTOMATION == 'true'",
    "vars.GTAVMM_ENABLE_" + flag + " == 'true'", event].join(' && '));
  const group = welcome ? 'welcome-${{ github.event.issue.number || ' : 'path-labels-${{ ';
  assert.equal(/^  group: (.+)$/m.exec(text)?.[1],
    'community-' + group + 'github.event.workflow_run.pull_requests[0].number || github.run_id }}');
  assert.match(text, /^    runs-on: ubuntu-latest$/m);
  assert.doesNotMatch(text, /pull_request_target|artifact|actions\/cache|github\.event\.workflow_run\.head|working-directory:|shell:|continue-on-error|environment:|container:/i);
  // No extra checkout options, cache inputs, untrusted script arguments or extra actions.
  const steps = text.split(/^      - name: [^\n]+\n/m);
  assert.equal(steps.length, 4);
  assert.doesNotMatch(steps[0], /^\s*(?:env:|-(?: |$))|github\.token|GITHUB_TOKEN/m);
  assert.deepEqual(steps.slice(1, 3).map(step => step.trim().replace(/ # v[\d.]+/g, '').split(/\n +/)), [
    ['uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', 'with:', 'ref: refs/heads/Source_Code', 'persist-credentials: false'],
    ['uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce', 'with:', 'node-version: 22', 'package-manager-cache: false'],
  ]);
  const switches = ['COMMUNITY_AUTOMATION', flag, ...(welcome ? ['ISSUE_INTAKE'] : [])];
  assert.deepEqual(steps[3].trim().split(/\n +/), [
    'env:', 'GITHUB_TOKEN: ${{ github.token }}',
    ...switches.map(key => 'GTAVMM_ENABLE_' + key + ': ${{ vars.GTAVMM_ENABLE_' + key + ' }}'),
    'run: node .github/scripts/community-automation.mjs ' + operation,
  ]);
}

test('community writes require the trusted source, both feature switches and an operation-specific scope', async () => {
  const cases = [
    ['issue-intake', 'validate-intake', 'ISSUE_INTAKE', 'intake', ['issues'], 'contents: read, issues: write'],
    ['first-contribution', 'welcome', 'FIRST_CONTRIBUTION', 'welcome', ['issues', 'workflow_run'],
      'actions: read, contents: read, issues: write, pull-requests: read'],
    ['pr-path-labels', 'label-paths', 'PR_PATH_LABELS', 'labels', ['workflow_run'],
      'actions: read, contents: read, pull-requests: write'],
    ['stale-issues', 'stale-issues', 'STALE_ACTIONS', 'stale', ['schedule', 'workflow_dispatch'], 'contents: read, issues: write'],
    ['discussion-bug-issues', 'create-bug-issue', 'DISCUSSION_BUG_ISSUES', 'discussion', ['discussion_comment'],
      'contents: read, discussions: write, issues: write'],
  ];
  for (const [file, job, flag, operation, events, scope] of cases) {
    const text = await workflow('community-' + file + '.yml');
    const gate = singleJob(text, events, job);
    if (events.includes('workflow_run')) {
      communityCiEntry(text, gate, operation, flag);
    } else {
      const required = [repository, source, "vars.GTAVMM_ENABLE_COMMUNITY_AUTOMATION == 'true'",
        "vars.GTAVMM_ENABLE_" + flag + " == 'true'"].join(' && ');
      assert.ok(gate.startsWith(required + ' && '), file);
      assert.doesNotMatch(gate, /\|\|/);
      if (operation !== 'stale') assert.ok(gate.includes("github.event.sender.type == 'User'"));
    }
    assert.match(text, /^concurrency:\n  group: community-.+\n  cancel-in-progress: false$/m);
    permissions(text, read, scope);
    trustedSteps(text, ['community-automation.mjs ' + operation]);
    assert.ok(text.includes('GTAVMM_ENABLE_' + flag + ': ${{ vars.GTAVMM_ENABLE_' + flag + ' }}'));
    assert.match(text, /GTAVMM_ENABLE_COMMUNITY_AUTOMATION: \$\{\{ vars\.GTAVMM_ENABLE_COMMUNITY_AUTOMATION \}\}/);
    assert.equal((text.match(/github\.token/g) || []).length, 1);
    assert.match(text, /^          GITHUB_TOKEN: \$\{\{ github\.token \}\}$/m);
    assert.doesNotMatch(text, /secrets\.|actions\/labeler|sync-labels:/);
  }
  const first = await workflow('community-first-contribution.yml');
  const labeler = await workflow('community-pr-path-labels.yml');
  const intake = await workflow('community-issue-intake.yml');
  assert.match(first, /issues:\n    types: \[opened\]/);
  assert.match(first, /trusted Source_Code automation, never the PR head/);
  assert.match(first, /vars\.GTAVMM_ENABLE_FIRST_CONTRIBUTION == 'true'/);
  assert.match(intake, /vars\.GTAVMM_ENABLE_ISSUE_INTAKE == 'true'/);
  assert.match(labeler, /vars\.GTAVMM_ENABLE_PR_PATH_LABELS == 'true'/);
  assert.match(labeler, /node \.github\/scripts\/community-automation\.mjs labels/);
  assert.doesNotMatch(labeler, /actions\/labeler@|pull_request\.head\.sha/);
  for (const text of [first, intake]) assert.match(text, /github\.event\.sender\.type == 'User'/);
  const stale = await workflow('community-stale-issues.yml');
  assert.match(stale, /vars\.GTAVMM_ENABLE_STALE_ACTIONS == 'true'/);
  assert.match(stale, /GTAVMM_STALE_INACTIVE_DAYS/);
  assert.match(stale, /GTAVMM_STALE_WARNING_DAYS/);
  assert.match(stale, /vars\.GTAVMM_STALE_ALLOWED_ISSUES != ''/);
  assert.match(stale, /vars\.GTAVMM_STALE_MIN_CREATED_AT != ''/);
  const discussion = await workflow('community-discussion-bug-issues.yml');
  assert.match(discussion, /vars\.GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES == 'true'/);
  assert.match(discussion, /vars\.GTAVMM_DISCUSSION_OWNER_ID != ''/);
  assert.doesNotMatch(discussion, /secrets\./);
  for (const key of ['INACTIVE_DAYS', 'WARNING_DAYS', 'ALLOWED_ISSUES', 'MIN_CREATED_AT']) {
    assert.ok(stale.includes('GTAVMM_STALE_' + key + ': ${{ vars.GTAVMM_STALE_' + key + ' }}'));
  }
  assert.match(discussion, /GTAVMM_DISCUSSION_OWNER_ID: \$\{\{ vars\.GTAVMM_DISCUSSION_OWNER_ID \}\}/);
});

test('PR community writes revalidate one live CI run and skip duplicate comments and labels', async () => {
  const ci = await workflow('ci.yml');
  assert.match(ci, /^name: CI$/m);
  assert.match(ci, /^  pull_request:$/m);
  const helper = (await readFile(new URL('./community-automation.mjs', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  assert.doesNotMatch(helper, /node:child_process|\beval\(|\bimport\(|\/(?:artifacts|caches)\b/);
  assert.match(helper, /env\.GITHUB_REF_PROTECTED === 'true' &&\s+event\?\.repository\?\.id === TRUSTED_REPOSITORY_ID && event\.repository\.owner\?\.id === TRUSTED_OWNER_ID/);
  assert.match(helper, /\['welcome', 'labels'\]\.includes\(task\.feature\) && env\.GITHUB_EVENT_NAME === 'workflow_run'\) \{[^}]*?await runVerifiedCiPullRequest\(client,/);
  const resolve = helper.match(/export async function resolveTrustedCiPullRequest\([^]*?\n\}/)?.[0];
  assert.ok(resolve);
  assert.deepEqual([...resolve.matchAll(/await client\.(\w+)\(/g)].map(match => match[1]),
    ['getWorkflowRun', 'getWorkflow', 'getPullRequest', 'getUser']);
  for (const check of [
    'run?.id !== trigger.id', 'run.workflow_id !== trigger.workflow_id', 'run.run_attempt !== trigger.run_attempt',
    'run.head_sha !== trigger.head_sha', "run.event !== 'pull_request'", "run.status !== 'completed'",
    "workflow.path !== '.github/workflows/ci.yml'", "workflow.state !== 'active'", 'run.pull_requests.length !== 1',
    "pr.state !== 'open'", '!humanActor(pr.user)', "pr.base?.ref !== 'Source_Code'", 'pr.base?.sha !== link.base.sha',
    'pr.base.repo.id !== TRUSTED_REPOSITORY_ID', 'pr.head?.sha !== run.head_sha',
    'pr.head?.repo?.id !== run.head_repository.id', '!humanActor(user)', 'user.id !== pr.user.id',
  ]) assert.ok(resolve.includes(check), check);
  const bridge = helper.match(/export async function runVerifiedCiPullRequest\([^]*?\n\}/)?.[0];
  assert.equal(bridge?.match(/await resolveTrustedCiPullRequest\(client, event\)/g)?.length, 2);
  assert.match(bridge, /current\.head\.sha === pr\.head\.sha[^]*?current\.base\.sha === pr\.base\.sha/);
  assert.match(helper, /latestComments\.some\(comment => ownedBotComment\(comment, welcomeMarker\)\)/);
  assert.match(helper, /if \(expectedPullRequest && !\(await verifyCurrent\(\)\)\) return [^\n]+\n  await client\.createIssueComment\(issueNumber,/);
  assert.match(helper, /if \(labelNames\(current\.labels\)\.has\(label\)\) continue;\s+if \(!\(await verifyCurrent\(\)\)\) return [^\n]+\n    await client\.addIssueLabel/);
});

test('path labels use the trusted catalog, recheck the PR and never remove existing labels', async () => {
  const helper = await readFile(new URL('./community-automation.mjs', import.meta.url), 'utf8');
  const pathLabels = helper.match(/export async function runPathLabels\([^]*?\n\}/)?.[0];
  assert.ok(pathLabels);
  assert.match(helper, /new URL\('\.\.\/labeler\.yml', import\.meta\.url\)/);
  assert.match(pathLabels, /configuredPathLabels\(configText\)/);
  assert.match(pathLabels, /blocked-missing-path-labels/);
  assert.match(pathLabels, /changed-before-write/);
  assert.match(pathLabels, /client\.addIssueLabel/);
  assert.doesNotMatch(pathLabels, /removeIssueLabel|createLabel|deleteLabel|setLabels/);
});

test('release notes remain a one-day, read-only attachment', async () => {
  const release = await workflow('release-notes-preview.yml');
  const gate = singleJob(release, ['workflow_call', 'push'], 'preview');
  assert.equal(gate, repository + " && (github.ref_type == 'tag' || (github.event_name == 'workflow_dispatch' && " +
    source + " && github.ref_protected && github.actor == github.repository_owner && " +
    "github.triggering_actor == github.repository_owner && vars.GTAVMM_ENABLE_REVIEW_DRAFT == 'true'))");
  permissions(release, 'contents: read, pull-requests: read');
  assert.match(release, /tags:\s*\['v\*'\]/);
  assert.match(release, /retention-days: 1/);
  assert.doesNotMatch(release, /secrets\.|: write|releases\/|gh release|create-release|upload_url/i);
  assert.match(release, /ref: \$\{\{ github\.sha \}\}\n          persist-credentials: false/);
  assert.match(release, /value: \$\{\{ jobs\.preview\.outputs\.notes_sha256 \}\}/);
  assert.match(release, /notes_sha256: \$\{\{ steps\.notes\.outputs\.sha256 \}\}/);
  assert.equal((release.match(/^ +(?:- )?run:/gm) || []).length, 1);
  assert.match(release, /GITHUB_TOKEN: \$\{\{ github\.token \}\}\n        run: \|\n          set -euo pipefail\n          node \.github\/scripts\/release-notes-preview\.mjs\n          digest="\$\(sha256sum "\$RUNNER_TEMP\/CHANGELOG-COMMITS\.md"/);
  assert.match(release, /path: \$\{\{ runner\.temp \}\}\/CHANGELOG-COMMITS\.md/);
});

test('Wiki writes require a protected source, an approved environment and a step-scoped job token', async () => {
  const wiki = await workflow('wiki-api-docs-sync.yml');
  const gate = singleJob(wiki, ['push', 'workflow_dispatch'], 'sync-approved-page');
  assert.equal(gate, [repository, source, 'github.ref_protected', "vars.GTAVMM_ENABLE_APPROVED_WIKI_SYNC == 'true'"].join(' && '));
  assert.match(wiki, /push:\n    branches: \[Source_Code\]\n    paths:/);
  assert.deepEqual([...wiki.matchAll(/^      - '(.+)'$/gm)].map(m => m[1]), [
    'crates/gtavmm-core/src/**/*.rs', '.github/scripts/generate-api-docs.mjs',
    '.github/scripts/sync-wiki-api-docs.mjs', '.github/workflows/wiki-api-docs-sync.yml',
  ]);
  permissions(wiki, read, 'contents: write');
  assert.match(wiki, /^    environment:\n      name: wiki-sync-approval$/m);
  trustedSteps(wiki, ['sync-wiki-api-docs.mjs'], '${{ github.sha }}');
  assert.doesNotMatch(wiki, /secrets\.|pull_request|workflow_run/);
  assert.equal((wiki.match(/github\.token/g) || []).length, 1);
  assert.match(wiki, /GTAVMM_ENABLE_APPROVED_WIKI_SYNC: \$\{\{ vars\.GTAVMM_ENABLE_APPROVED_WIKI_SYNC \}\}\n          GTAVMM_WIKI_SYNC_TOKEN: \$\{\{ github\.token \}\}\n        run: node/);
});

function trustedRepository(gate) {
  assert.ok(gate.startsWith(repository + ' && '));
  assert.match(gate, /github\.repository_id == '[1-9]\d*' && github\.repository_owner_id == '[1-9]\d*' && github\.event\.repository\.default_branch == 'Source_Code'/);
  assert.ok(gate.includes(source + " && github.actor == 'KingsleyHK0323' && github.triggering_actor == 'KingsleyHK0323'"));
}

test('only opt-in Project V2 synchronization can access the project credential', async () => {
  const text = await workflow('community-project-sync.yml');
  const gate = singleJob(text, ['issues', 'workflow_dispatch'], 'sync');
  trustedRepository(gate);
  permissions(text, '{}', 'contents: read, issues: read, pull-requests: read');
  assert.match(text, /^on:\n  issues:\n    types: \[opened, reopened, closed\]\n  workflow_dispatch:$/m);
  assert.doesNotMatch(text, /pull_request|workflow_run|artifact|actions\/cache/);
  assert.match(text, /default: issue\n        options: \[issue, merged-pr\]/);
  assert.match(text, /^concurrency:\n  group: gtavmm-project-\$\{\{ github\.event\.issue\.number \|\| inputs\.number \}\}\n  cancel-in-progress: false$/m);
  assert.match(text, /node-version: 22\n          package-manager-cache: false/);
  const project = await readFile(new URL('./project-sync.mjs', import.meta.url), 'utf8');
  const selector = project.match(/function selectItem\([^]*?\n\}/)?.[0];
  assert.ok(selector);
  assert.doesNotMatch(selector, /pull_request|workflow_run/);
  assert.match(selector, /env\.GITHUB_EVENT_NAME === 'workflow_dispatch'/);
  assert.match(selector, /env\.GITHUB_EVENT_NAME === 'issues' && \['opened', 'reopened', 'closed'\]\.includes\(event\.action\)/);
  assert.match(project, /pull\?\.merged === true && pull\.state === 'closed'[^]*?pull\.base\?\.ref === BRANCH &&\s+pull\.base\.repo\?\.full_name === SOURCE_REPOSITORY && pull\.base\.repo\.id === SOURCE_ID/);
  assert.match(project, /pull\?\.number !== n \|\| !mergedHere\(pull\)/);
  assert.match(text, /default: verify\n        options: \[verify, sync\]/);
  assert.match(text, /^    environment: project-sync$/m);
  const verifyGuard = "github.event_name == 'workflow_dispatch' && inputs.mode == 'verify'";
  const requirements = [
    "vars.GTAVMM_ENABLE_COMMUNITY_AUTOMATION == 'true'", "vars.GTAVMM_ENABLE_PROJECT_SYNC == 'true'",
    ...['ID', 'STATUS_FIELD_ID', 'STATUS_FIELD_NAME', 'TODO_OPTION_ID', 'TODO_OPTION_NAME', 'DONE_OPTION_ID', 'DONE_OPTION_NAME']
      .map(key => 'vars.GTAVMM_PROJECT_' + key + " != ''"),
  ];
  const manual = "github.event_name == 'workflow_dispatch' && " + source +
    " && github.actor == 'KingsleyHK0323' && github.triggering_actor == 'KingsleyHK0323' && (inputs.mode == 'verify' || inputs.mode == 'sync')";
  assert.equal(gate, [repository, "github.repository_id == '1261155644'", "github.repository_owner_id == '157894869'",
    "github.event.repository.default_branch == 'Source_Code'", source, "((" + manual + ") || github.event_name == 'issues')",
    '((' + verifyGuard + ') || (' + requirements.join(' && ') + '))'].join(' && '));
  trustedSteps(text, ['project-sync.mjs', 'project-sync.mjs']);
  const [verify, write] = text.split(/^      - /m).slice(-2);
  assert.ok(verify.includes('if: ' + verifyGuard + '\n'));
  assert.doesNotMatch(verify, /secrets\.|GTAVMM_PROJECTS_TOKEN/);
  assert.match(write, /if: github\.event_name != 'workflow_dispatch' \|\| inputs\.mode == 'sync'/);
  assert.equal((text.match(/secrets\./g) || []).length, 1);
  assert.match(write, /GTAVMM_PROJECTS_TOKEN: \$\{\{ secrets\.GTAVMM_PROJECTS_TOKEN \}\}/);
  for (const step of [verify, write]) {
    assert.match(step, /GTAVMM_CHECKOUT_SHA: \$\{\{ steps\.source\.outputs\.commit \}\}/);
    assert.match(step, /run: node \.github\/scripts\/project-sync\.mjs/);
  }
});

test('verification signals stay public and only explicitly enabled direct delivery receives destination secrets', async () => {
  const text = await workflow('release-dispatch.yml');
  onlyReadPermissions(text);
  assert.match(text, /^on:\n  release:\n    types: \[published\]\n  workflow_dispatch:/m);
  assert.match(text, /default: verify\n        options: \[verify, dispatch\]/);
  const [header, signal, notify] = text.split(/^  (?:signal|notify):\n/m);
  assert.deepEqual([...text.split(/^jobs:\n/m)[1].matchAll(/^  ([\w-]+):/gm)].map(m => m[1]), ['signal', 'notify']);
  assert.match(signal, /^    name: Verify release signal$/m);
  assert.match(signal, /^      - name: Verify published release and Source_Code$/m);
  assert.doesNotMatch(header + signal, /environment:|secrets\b|DESTINATION|GTAVMM_RELEASE_DISPATCH_TOKEN/);
  for (const [job, mode, comparison] of [[signal, 'verify', '=='], [notify, 'dispatch', '!=']]) {
    const gate = /^    if: >-\n((?:      [^\n]+\n)+)/m.exec(job)?.[1]?.trim().replace(/\s+/g, ' ');
    trustedRepository(gate);
    assert.ok(gate.includes("inputs.release_tag == 'v1.0.0-beta' && inputs.mode == '" + mode + "') || " +
      "(github.event_name == 'release' && github.event.action == 'published' && github.ref_type == 'tag' && " +
      "github.event.release.draft == false && github.event.release.prerelease == false && " +
      "vars.RELEASE_DISPATCH_SIGNAL_ENABLED " + comparison + " 'true'))"));
    trustedSteps(job, ['release-dispatch/send-release-dispatch.mjs']);
    assert.match(job, /GTAVMM_CHECKOUT_SHA: \$\{\{ steps\.source\.outputs\.commit \}\}\n          GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
    assert.equal((job.match(/github\.token/g) || []).length, 1);
    assert.doesNotMatch(job, /continue-on-error|^        if:/m);
  }
  assert.match(notify, /^    environment: release-dispatch$/m);
  assert.match(notify, /vars\.RELEASE_DISPATCH_ENABLED == 'true' &&\n      vars\.RELEASE_DISPATCH_TRUSTED_DESTINATION_OWNER == 'KingsleyHK0323' &&/);
  const delivery = notify.split(/^      - /m).at(-1);
  const keys = ['RELEASE_DISPATCH_DESTINATION_REPOSITORY', 'RELEASE_DISPATCH_DESTINATION_ID',
    'RELEASE_DISPATCH_ALLOWED_DESTINATIONS', 'RELEASE_DISPATCH_ALLOWED_DESTINATION_ID', 'GTAVMM_RELEASE_DISPATCH_TOKEN'];
  assert.equal((text.match(/\bsecrets\b/g) || []).length, keys.length);
  for (const key of keys) {
    assert.equal(text.split(key).length - 1, 2, key + ' must only be bound from an environment secret');
    assert.ok(delivery.includes(key + ': ${{ secrets.' + key + ' }}\n'));
  }
  assert.match(delivery, /run: node \.github\/scripts\/release-dispatch\/send-release-dispatch\.mjs/);
});

async function repositoryDigest(relativePath) {
  // The checked-out Windows copy can have CRLF endings. The published Git blobs use LF.
  const contents = await readFile(new URL(relativePath, import.meta.url), 'utf8');
  return createHash('sha256').update(contents.replaceAll('\r\n', '\n')).digest('hex');
}

test('only the owner can request a draft for the protected, explicitly reviewed commit', async () => {
  const text = await workflow('review-draft.yml');
  assert.match(text, /^on:\n  workflow_dispatch:\n    inputs:\n      expected_sha:\n        description: .+\n        type: string\n        required: true$/m);
  assert.doesNotMatch(text, /^  (?:push|release|workflow_run|pull_request(?:_target)?|schedule|workflow_call):|continue-on-error|always\(\)/m);
  assert.match(text, /group: gtavmm-acceptance-review-draft\n  cancel-in-progress: false/);
  permissions(text, read, read, 'contents: read, pull-requests: read', read, 'actions: read, contents: write');
  const jobs = text.split(/^jobs:\n/m)[1];
  assert.deepEqual([...jobs.matchAll(/^  ([\w-]+):/gm)].map(m => m[1]), ['authorize', 'test-gate', 'notes', 'platforms', 'draft']);
  const gate = [repository, "github.event_name == 'workflow_dispatch'", source, 'github.ref_protected',
    'github.actor == github.repository_owner', 'github.triggering_actor == github.repository_owner',
    "github.event.sender.type == 'User'", "vars.GTAVMM_ENABLE_REVIEW_DRAFT == 'true'", 'inputs.expected_sha == github.sha'].join(' && ');
  const [authorize, checks, draft] = jobs.split(/^  (?:test-gate|draft):\n/m);
  for (const section of [authorize, draft]) {
    const condition = /^    if: >-\n((?:      [^\n]+\n)+)/m.exec(section)?.[1];
    assert.equal(condition?.trim().replace(/\s+/g, ' '), gate);
    assert.match(section, /EXPECTED_SHA: \$\{\{ inputs\.expected_sha \}\}/);
  }
  assert.match(authorize, /"\$EXPECTED_SHA" =~ \^\[a-f0-9\]\{40\}\$ && "\$EXPECTED_SHA" == "\$GITHUB_SHA"/);
  assert.match(authorize, /branches\/Source_Code/);
  assert.match(authorize, /test "\$head" = "\$EXPECTED_SHA"/);
  assert.equal((checks.match(/^    needs: authorize$/gm) || []).length, 3);
  assert.doesNotMatch(checks, /secrets|: write|^\s+if:/m);
  assert.match(draft, /^    needs: \[authorize, test-gate, notes, platforms\]$/m);
  assert.match(draft, /ENABLE_REVIEW_DRAFT: \$\{\{ vars\.GTAVMM_ENABLE_REVIEW_DRAFT \}\}/);
  assert.deepEqual([...draft.matchAll(/^          download "([^"]+)" /gm)].map(m => m[1]), [
    'release-title-preview-$GITHUB_REF_NAME-$GITHUB_SHA', 'unsigned-nsis-$GITHUB_SHA',
    'unsigned-deb-$GITHUB_SHA', 'unsigned-dmg-$GITHUB_SHA', 'linux-executable-$GITHUB_SHA',
  ]);
});

test('both draft writers verify the reviewed script before using attachments from the current run', async () => {
  const digest = await repositoryDigest('./prepare-release.mjs');
  for (const [name, job] of [['review-draft', 'draft'], ['release', 'publish-release']]) {
    const text = await workflow(name + '.yml');
    if (name === 'release') {
      permissions(text, read, read, read, 'contents: read, pull-requests: read', read, 'actions: read, contents: write');
      assert.match(text, /^on:\n  push:\n    tags:\n      - "v\*\.\*\.\*"\n      - "!v1\.0\.0-beta"$/m);
      assert.match(text, /needs:\n      - build-windows\n      - notes/);
    }
    const writer = text.split('\n  ' + job + ':\n')[1];
    assert.match(writer, /^    permissions:\n      actions: read\n      contents: write$/m);
    assert.match(writer, /NOTES_SHA256: \$\{\{ needs\.notes\.outputs\.notes_sha256 \}\}/);
    assert.match(writer, /gh run download "\$GITHUB_RUN_ID" --repo "\$GH_REPOSITORY"/);
    assert.match(writer, /contents\/\.github\/scripts\/prepare-release\.mjs\?ref=\$GITHUB_SHA" > "\$writer"/);
    assert.ok(writer.includes('echo "' + digest + '  $writer" | sha256sum --check --strict\n          node "$writer"'));
    assert.deepEqual(text.match(/secrets\.[\w-]+/g), Array(name === 'release' ? 1 : 2).fill('secrets.GITHUB_TOKEN'));
    assert.doesNotMatch(writer, /actions\/checkout|npm (?:ci|install|publish)|git push|gh release (?:create|edit)|secrets\[/);
  }
});

test('audit publication is dry by default and only the protected publish job can write packages', async () => {
  const text = await workflow('publish-release-audit.yml');
  permissions(text, read, read, 'packages: write');
  assert.match(text, /dry_run:\n        description: .+\n        type: boolean\n        required: true\n        default: true/);
  assert.match(text, /tags: \['v\[0-9\]\+\.\[0-9\]\+\.\[0-9\]\+'\]/);
  assert.doesNotMatch(text, /secrets\.|pull_request|workflow_run|repository_dispatch/);
  const [pack, publish] = text.split(/^  publish:$/m);
  assert.match(pack, /ref: \$\{\{ github\.sha \}\}\n          persist-credentials: false/);
  assert.match(pack, /if: steps\.plan\.outputs\.publish == 'true'\n        uses: actions\/upload-artifact@/);
  assert.doesNotMatch(pack, /github\.token|GITHUB_TOKEN|packages: write|npm publish|docker push/);
  assert.match(publish, /needs: package\n    if: >-\n      needs\.package\.outputs\.publish == 'true' &&/);
  assert.match(publish, /vars\.GTAVMM_ENABLE_RELEASE_PACKAGE_PUBLISH == 'true' &&/);
  assert.match(publish, /inputs\.dry_run == false && inputs\.expected_sha == github\.sha/);
  assert.match(publish, /!github\.event\.deleted && !github\.event\.forced && vars\.GTAVMM_PUBLISH_STABLE_TAGS == 'true'/);
  assert.match(publish, /^    environment: release-package-publishing$/m);
  assert.doesNotMatch(publish, /actions\/checkout|npm install|docker run/);
  const digest = /echo "([a-f0-9]{64})  \$RUNNER_TEMP\/archives\/publication\.mjs" \| sha256sum --check/.exec(pack)?.[1];
  assert.equal(digest, await repositoryDigest('../../packages/release-asset-audit/review/publication.mjs'));
  assert.ok(digest && publish.includes("echo '" + digest + "  publication.mjs' | sha256sum --check"));
  assert.ok(publish.indexOf('sha256sum --check') < publish.indexOf('GITHUB_TOKEN: ${{ github.token }}'));
  assert.match(publish, /ARCHIVE_SHA256: .*needs\.package\.outputs\.npm_sha.*needs\.package\.outputs\.ghcr_sha/);
});

test('only the reviewed Wiki, Project V2 and cross-repository entry points are registered', async () => {
  const entries = await readdir(root);
  assert.deepEqual(entries.filter(name => /wiki|project.*sync|(?:release|repository)-dispatch/i.test(name)).sort(),
    ['community-project-sync.yml', 'release-dispatch.yml', 'wiki-api-docs-sync.yml']);
});
