// OpenAI-Codex: Create a verified maintenance branch and leave PR creation to a reviewer.
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createMaintenanceGithubApi, createOrReuseDraftMaintenancePr, isTrustedWritebackContext, validateMaintenancePaths } from './maintenance-automation.mjs';
import { assertRegularUnlinkedPath, readGitPreviewInputs, splitNul, validateGitStatus } from './maintenance-preview.mjs';

async function prepareReadme(root, runnerTemp) {
  const release = JSON.parse(await readFile(path.join(runnerTemp, 'latest-release.json'), 'utf8'));
  const { updateRelease } = await import('./release-readme.mjs');
  const before = execFileSync('git', ['show', 'HEAD:README.md'], {
    cwd: root, encoding: 'utf8', windowsHide: true,
  });
  return { before, expected: updateRelease(before, release) };
}

export function validateWritebackPreflight({
  kind,
  repositoryRoot,
  baseSha,
  repository,
  ref,
  eventName,
  enabled,
  execFileSyncImpl = execFileSync,
  lstatSyncImpl,
}) {
  if (!['rustfmt', 'readme-release'].includes(kind) || typeof repositoryRoot !== 'string' ||
      !path.isAbsolute(repositoryRoot) || !/^[a-f0-9]{40}$/i.test(baseSha || '') ||
      !isTrustedWritebackContext({ repository, ref, eventName, enabled })) {
    throw new Error('Maintenance preflight requires the exact trusted Source_Code context.');
  }
  const git = (args) => execFileSyncImpl('git', args, {
    cwd: repositoryRoot, encoding: 'buffer', windowsHide: true, maxBuffer: 16 * 1024 * 1024,
  });
  const checkedOutSha = execFileSyncImpl('git', ['rev-parse', 'HEAD'], {
    cwd: repositoryRoot, encoding: 'utf8', windowsHide: true,
  }).trim();
  if (checkedOutSha.toLowerCase() !== baseSha.toLowerCase()) {
    throw new Error('Checked out commit does not match the workflow event.');
  }
  if (validateGitStatus(git(['status', '--porcelain=v1', '-z', '--untracked-files=all'])).length !== 0) {
    throw new Error('Source maintenance preflight requires a clean checkout before generation.');
  }
  if (kind === 'rustfmt') {
    const rustFiles = splitNul(git(['ls-files', '-z', '--', ':(glob)crates/**/*.rs']));
    validateMaintenancePaths('rustfmt', rustFiles, rustFiles);
    for (const file of rustFiles) assertRegularUnlinkedPath(repositoryRoot, file, lstatSyncImpl);
  } else {
    const readmePaths = splitNul(git(['ls-files', '-z', '--', 'README.md']));
    if (readmePaths.length !== 1 || readmePaths[0] !== 'README.md') {
      throw new Error('README.md must be a tracked file before generation.');
    }
    assertRegularUnlinkedPath(repositoryRoot, 'README.md', lstatSyncImpl);
  }
  return { status: 'preflight-ready', kind, baseSha: baseSha.toLowerCase() };
}

async function main() {
  const args = process.argv.slice(2);
  const isPreflight = args.length === 2 && args[0] === 'preflight';
  const kind = isPreflight ? args[1] : args.length === 1 ? args[0] : '';
  if (!['rustfmt', 'readme-release'].includes(kind) || (!isPreflight && args.length !== 1)) {
    throw new Error('Expected rustfmt, readme-release, or preflight followed by a maintenance kind.');
  }
  if (process.env.ENABLE_SOURCE_MAINTENANCE_WRITEBACK !== 'true') {
    console.log('Source maintenance writeback is disabled.');
    return;
  }
  const context = {
    repository: process.env.GITHUB_REPOSITORY || '',
    ref: process.env.GITHUB_REF || '',
    eventName: process.env.GITHUB_EVENT_NAME || '',
    enabled: process.env.ENABLE_SOURCE_MAINTENANCE_WRITEBACK === 'true',
  };
  if (!isTrustedWritebackContext(context)) {
    console.log('Source maintenance writeback is restricted to trusted Source_Code runs.');
    return;
  }
  const root = path.resolve('.');
  const baseSha = process.env.GITHUB_SHA || '';
  if (isPreflight) {
    const result = validateWritebackPreflight({ kind, repositoryRoot: root, baseSha, ...context });
    console.log('Source maintenance preflight passed for ' + result.kind + '.');
    return;
  }
  const checkedOutSha = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: root, encoding: 'utf8', windowsHide: true,
  }).trim();
  if (checkedOutSha.toLowerCase() !== baseSha.toLowerCase()) {
    throw new Error('Checked out commit does not match the workflow event.');
  }
  const runnerTemp = process.env.RUNNER_TEMP || '';
  if (!path.isAbsolute(runnerTemp)) throw new Error('Runner temporary directory is unavailable.');
  const readme = kind === 'readme-release' ? await prepareReadme(root, runnerTemp) : {};
  const { plan, paths } = readGitPreviewInputs({
    kind,
    repositoryRoot: root,
    baseSha,
    ...context,
    ...(kind === 'readme-release' ? {
      readmeBefore: readme.before,
      expectedReadmeAfter: readme.expected,
    } : {}),
  });
  if (!plan.changed) {
    console.log(kind + ' has no changes; no repository writes were requested.');
    return;
  }
  if (!plan.writebackAllowed) throw new Error('Source maintenance writeback authorization is invalid.');
  const expectedPatchSha = process.env.GTAVMM_EXPECTED_MAINTENANCE_PATCH_SHA256 || '';
  if (!/^[a-f0-9]{64}$/.test(expectedPatchSha) || expectedPatchSha !== plan.patchSha256) {
    throw new Error('Generated maintenance diff no longer matches its unprivileged preview.');
  }

  const api = createMaintenanceGithubApi({
    repository: process.env.GITHUB_REPOSITORY || '',
    token: process.env.GITHUB_TOKEN || '',
  });
  const result = await createOrReuseDraftMaintenancePr(plan, api, { createDraft: false });
  const message = result.status === 'branch-ready'
    ? 'Verified branch `' + result.branch + '` at `' + result.sha + '`. [Compare changes](https://github.com/' +
      plan.repository + '/compare/' + plan.baseBranch + '...' + result.branch + '?expand=1)'
    : result.status === 'reused'
      ? 'Verified the existing draft maintenance PR at ' + result.pullRequest.html_url
      : 'A previous review exists. No new maintenance branch was requested.';
  console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY && path.isAbsolute(process.env.GITHUB_STEP_SUMMARY)) {
    const { appendFile } = await import('node:fs/promises');
    await appendFile(process.env.GITHUB_STEP_SUMMARY,
      '## Source_Code maintenance writeback\n\n' + message + '\n\nBase: `' + baseSha + '`\n' +
      'Patch SHA-256: `' + plan.patchSha256 + '`\nFiles: ' + paths.length + '\n', 'utf8');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error('Source maintenance writeback failed: ' + error.message);
    process.exitCode = 1;
  });
}
