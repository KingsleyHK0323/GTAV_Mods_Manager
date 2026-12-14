// OpenAI-Codex: Guard workflow registrations, trust boundaries and artifact-only release behavior.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../workflows/', import.meta.url));
async function workflow(name) { return readFile(new URL('../workflows/' + name, import.meta.url), 'utf8'); }
function onlyReadPermissions(text) {
  const match = /permissions:\r?\n((?:  [^\r\n]+\r?\n)+)/.exec(text);
  assert.ok(match, 'workflow should declare permissions');
  assert.doesNotMatch(match[1], /:\s*write\b/);
}

test('PR validation covers manual and scheduled checks across Node 22/24 and three operating systems', async () => {
  const text = await workflow('repo-automation-validation.yml');
  assert.match(text, /pull_request:\r?\n\s+branches:\s*\[Source_Code\]/);
  assert.match(text, /workflow_dispatch:/);
  assert.match(text, /schedule:/);
  assert.match(text, /os:\s*\[ubuntu-latest, windows-latest, macos-latest\]/);
  assert.match(text, /node-version:\s*\[22, 24\]/);
  assert.match(text, /run: node \.github\/scripts\/run-automation-script-tests\.mjs/);
  onlyReadPermissions(text);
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

test('maintenance writeback is default-preview and creates only draft PRs from trusted Source_Code events', async () => {
  const text = await workflow('source-maintenance-writeback.yml');
  assert.match(text, /vars\.GTAVMM_ENABLE_SOURCE_MAINTENANCE_WRITEBACK == 'true'/);
  assert.match(text, /github\.ref == 'refs\/heads\/Source_Code'/);
  assert.match(text, /contains\(fromJSON\('\["push","schedule","workflow_dispatch"\]'\), github\.event_name\)/);
  assert.match(text, /maintenance-preview\.mjs rustfmt/);
  assert.match(text, /maintenance-preview\.mjs readme-release/);
  assert.match(text, /GTAVMM_EXPECTED_MAINTENANCE_PATCH_SHA256/);
  assert.match(text, /maintenance-writeback\.mjs/);
  assert.match(text, /contents: write\r?\n\s+pull-requests: write/);
  assert.match(text, /^permissions:\r?\n  contents: read\r?\n/m);
  assert.doesNotMatch(text, /pull_request:|pull_request_target:/);
});

test('Dependabot candidate requests native auto-merge only after trusted CI and fresh protected-policy checks', async () => {
  const text = await workflow('dependabot-auto-merge.yml');
  assert.match(text, /workflow_run:/);
  assert.doesNotMatch(text, /check_suite:|schedule:/);
  assert.match(text, /vars\.GTAVMM_ENABLE_DEPENDABOT_AUTO_MERGE == 'true'/);
  assert.match(text, /GTAVMM_DEPENDABOT_NPM_PATCH_ALLOWLIST/);
  assert.match(text, /GTAVMM_REPOSITORY_POLICY_READ_TOKEN/);
  assert.match(text, /run: node \.github\/scripts\/dependabot-auto-merge\.mjs enable/);
  assert.match(text, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
  assert.doesNotMatch(text, /\\\$\{\{/);
  assert.match(text, /pull-requests: write/);
  assert.match(text, /contents: read/);
  assert.doesNotMatch(text, /contents: write|merge\s+--squash|PUT \/pulls\/|pull_request_target/);
  assert.match(text, /ref: refs\/heads\/Source_Code/);
  assert.match(text, /persist-credentials: false/);
});

test('community actions are opt-in, use trusted source, and leave project sync unregistered', async () => {
  const communityNames = [
    'community-issue-intake.yml', 'community-first-contribution.yml', 'community-pr-path-labels.yml',
    'community-stale-issues.yml', 'community-discussion-bug-issues.yml',
  ];
  for (const name of communityNames) {
    const text = await workflow(name);
    assert.match(text, /vars\.GTAVMM_ENABLE_COMMUNITY_AUTOMATION == 'true'/, name);
    assert.match(text, /ref: refs\/heads\/Source_Code/, name);
    assert.match(text, /persist-credentials: false/, name);
    assert.doesNotMatch(text, /ref: \$\{\{ github\.event\.pull_request\.head/ , name);
  }
  const first = await workflow('community-first-contribution.yml');
  const labeler = await workflow('community-pr-path-labels.yml');
  assert.match(first, /pull_request_target:/);
  assert.match(first, /trusted Source_Code automation, never the PR head/);
  assert.match(labeler, /actions\/labeler@b8dd2d9be0f68b860e7dae5dae7d772984eacd6d/);
  assert.match(labeler, /sync-labels: false/);
  const stale = await workflow('community-stale-issues.yml');
  assert.match(stale, /vars\.GTAVMM_ENABLE_STALE_ACTIONS == 'true'/);
  assert.match(stale, /GTAVMM_STALE_INACTIVE_DAYS/);
  assert.match(stale, /GTAVMM_STALE_WARNING_DAYS/);
  const discussion = await workflow('community-discussion-bug-issues.yml');
  assert.match(discussion, /vars\.GTAVMM_ENABLE_DISCUSSION_BUG_ISSUES == 'true'/);
  assert.match(discussion, /secrets\.GTAVMM_MAINTAINER_CHECK_TOKEN/);
  await assert.rejects(readFile(new URL('../workflows/community-project-sync.yml', import.meta.url)), { code: 'ENOENT' });
});

test('release notes are a read-only attachment and Wiki sync requires a protected manual environment', async () => {
  const release = await workflow('release-notes-preview.yml');
  assert.match(release, /tags:\s*\['v\*'\]/);
  assert.match(release, /release-notes-preview\.mjs/);
  assert.match(release, /retention-days: 1/);
  assert.doesNotMatch(release, /contents: write|releases\/|gh release|create-release|upload_url/i);
  onlyReadPermissions(release);
  const wiki = await workflow('wiki-api-docs-sync.yml');
  assert.match(wiki, /workflow_dispatch:/);
  assert.match(wiki, /github\.ref == 'refs\/heads\/Source_Code'/);
  assert.match(wiki, /vars\.GTAVMM_ENABLE_APPROVED_WIKI_SYNC == 'true'/);
  assert.match(wiki, /name: wiki-sync-approval/);
  assert.match(wiki, /secrets\.GTAVMM_WIKI_SYNC_TOKEN/);
  assert.match(wiki, /sync-wiki-api-docs\.mjs/);
  assert.doesNotMatch(wiki, /pull_request:|pull_request_target:|contents: write/);
  onlyReadPermissions(wiki);
});

test('the deferred automatic Wiki and Project V2 jobs remain absent', async () => {
  const entries = await readdir(root);
  assert.equal(entries.some(name => /wiki.*auto|project.*sync/i.test(name)), false);
});
