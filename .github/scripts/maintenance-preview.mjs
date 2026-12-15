// OpenAI-Codex: Validate preview diffs before exporting or offering a maintenance pull request.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { appendFile, lstat, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  assertReadmeMarkerScope,
  buildMaintenancePlan,
  validateMaintenancePaths,
} from './maintenance-automation.mjs';

export function splitNul(value) {
  if (!Buffer.isBuffer(value)) throw new Error('Git returned invalid path data.');
  return value.toString('utf8').split('\0').filter(Boolean);
}

export function validateGitStatus(statusOutput) {
  if (!Buffer.isBuffer(statusOutput)) throw new Error('Git status data is invalid.');
  const entries = statusOutput.toString('utf8').split('\0').filter(Boolean);
  for (const entry of entries) {
    const status = entry.slice(0, 2);
    if (entry.length < 4 || status !== ' M' ||
        status.includes('D') || status.includes('R') || status.includes('C') || status.includes('U')) {
      throw new Error('Maintenance preview contains an addition, deletion, rename, conflict, or untracked file.');
    }
  }
  return entries.map((entry) => entry.slice(3));
}

export function collectPreviewChange({
  kind,
  baseSha,
  repository,
  ref,
  eventName,
  enabled,
  statusOutput,
  changedPathOutput,
  trackedRustPathOutput,
  fileContents,
  readmeBefore,
  expectedReadmeAfter,
}) {
  const statusPaths = validateGitStatus(statusOutput);
  const changedPaths = splitNul(changedPathOutput);
  const sortedStatusPaths = [...statusPaths].sort((left, right) => left.localeCompare(right, 'en'));
  const sortedChangedPaths = [...changedPaths].sort((left, right) => left.localeCompare(right, 'en'));
  if (sortedStatusPaths.length !== sortedChangedPaths.length ||
      sortedStatusPaths.some((file, index) => file !== sortedChangedPaths[index])) {
    throw new Error('Git status and diff path lists do not match.');
  }
  const trackedRustPaths = splitNul(trackedRustPathOutput);
  const paths = validateMaintenancePaths(kind, changedPaths, trackedRustPaths);
  if (!Array.isArray(fileContents) || fileContents.length !== paths.length ||
      fileContents.some((file) => !file || typeof file.path !== 'string' || typeof file.content !== 'string')) {
    throw new Error('Maintenance preview file contents are incomplete.');
  }
  const contentMap = new Map(fileContents.map((file) => [file.path, file.content]));
  if (contentMap.size !== paths.length || paths.some((file) => !contentMap.has(file))) {
    throw new Error('Maintenance preview file contents do not match the changed paths.');
  }
  if (kind === 'readme-release' && paths.length > 0) {
    assertReadmeMarkerScope(readmeBefore, contentMap.get('README.md'), expectedReadmeAfter);
  }
  const files = paths.map((file) => ({ path: file, content: contentMap.get(file) }));
  const plan = buildMaintenancePlan({
    kind, baseSha, repository, ref, eventName, enabled, files, trackedRustPaths,
    readmeBefore, expectedReadmeAfter,
  });
  return { plan, paths };
}

export function assertRegularUnlinkedPath(repositoryRoot, relativePath, lstatSyncImpl = lstatSync) {
  if (typeof repositoryRoot !== 'string' || !path.isAbsolute(repositoryRoot) ||
      typeof relativePath !== 'string' || typeof lstatSyncImpl !== 'function') {
    throw new Error('Maintenance file path is invalid.');
  }
  const root = path.resolve(repositoryRoot);
  const parts = relativePath.split('/');
  if (parts.length === 0 || parts.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) {
    throw new Error('Maintenance file path is invalid.');
  }
  let current = root;
  let rootInfo;
  try { rootInfo = lstatSyncImpl(root); } catch { throw new Error('Maintenance repository root is unavailable.'); }
  if (!rootInfo?.isDirectory?.() || rootInfo.isSymbolicLink?.()) {
    throw new Error('Maintenance repository root is not a real directory.');
  }
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part);
    let info;
    try { info = lstatSyncImpl(current); } catch { throw new Error('Maintenance path is missing or unreadable.'); }
    if (info?.isSymbolicLink?.()) throw new Error('Maintenance paths may not contain symbolic links.');
    const isFile = index === parts.length - 1;
    if (isFile ? !info?.isFile?.() : !info?.isDirectory?.()) {
      throw new Error('Maintenance path components must be ordinary directories and files.');
    }
  }
  const relative = path.relative(root, current);
  if (!relative || relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) {
    throw new Error('Maintenance path resolves outside the repository.');
  }
  return current;
}

export function readGitPreviewInputs({
  kind,
  repositoryRoot,
  baseSha,
  repository,
  ref,
  eventName,
  enabled,
  readFileSyncImpl = readFileSync,
  execFileSyncImpl = execFileSync,
  lstatSyncImpl = lstatSync,
  readmeBefore,
  expectedReadmeAfter,
}) {
  if (typeof repositoryRoot !== 'string' || !path.isAbsolute(repositoryRoot)) {
    throw new Error('Maintenance repository path is invalid.');
  }
  const git = (args) => execFileSyncImpl('git', args, {
    cwd: repositoryRoot,
    encoding: 'buffer',
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
  });
  const statusOutput = git(['status', '--porcelain=v1', '-z', '--untracked-files=all']);
  const changedPathOutput = git(['diff', '--name-only', '--diff-filter=ACM', '-z', 'HEAD', '--']);
  const trackedRustPathOutput = kind === 'rustfmt' ? git(['ls-files', '-z', '--', '*.rs']) : Buffer.alloc(0);
  const statusPaths = validateGitStatus(statusOutput);
  const changedPaths = splitNul(changedPathOutput);
  const sortedStatusPaths = [...statusPaths].sort((left, right) => left.localeCompare(right, 'en'));
  const sortedChangedPaths = [...changedPaths].sort((left, right) => left.localeCompare(right, 'en'));
  if (sortedStatusPaths.length !== sortedChangedPaths.length ||
      sortedStatusPaths.some((file, index) => file !== sortedChangedPaths[index])) {
    throw new Error('Git status and diff path lists do not match.');
  }
  const trackedRustPaths = splitNul(trackedRustPathOutput);
  const validatedPaths = validateMaintenancePaths(kind, changedPaths, trackedRustPaths);
  const safeAbsolutePaths = new Map(validatedPaths.map(file => [
    file,
    assertRegularUnlinkedPath(repositoryRoot, file, lstatSyncImpl),
  ]));
  const fileContents = changedPaths.map((file) => ({
    path: file,
    content: readFileSyncImpl(safeAbsolutePaths.get(file), 'utf8'),
  }));
  const inputs = collectPreviewChange({
    kind, baseSha, repository, ref, eventName, enabled,
    statusOutput, changedPathOutput, trackedRustPathOutput, fileContents,
    readmeBefore, expectedReadmeAfter,
  });
  const patch = inputs.paths.length ? git(['diff', '--binary', 'HEAD', '--', ...inputs.paths]) : Buffer.alloc(0);
  return { ...inputs, patch };
}

export async function applyReadmeReleaseUpdate({ readmePath, release, updateRelease, readFileImpl = readFile, writeFileImpl = writeFile, lstatImpl = lstat }) {
  if (typeof readmePath !== 'string' || !path.isAbsolute(readmePath) ||
      typeof updateRelease !== 'function' || typeof lstatImpl !== 'function') {
    throw new Error('README release update input is invalid.');
  }
  let info;
  try { info = await lstatImpl(readmePath); } catch { throw new Error('README release target is unavailable.'); }
  if (!info?.isFile?.() || info.isSymbolicLink?.()) {
    throw new Error('README release target must be an ordinary file.');
  }
  const before = await readFileImpl(readmePath, 'utf8');
  const after = updateRelease(before, release);
  if (after === before) return { changed: false, before, after };
  assertReadmeMarkerScope(before, after, after);
  await writeFileImpl(readmePath, after, 'utf8');
  return { changed: true, before, after };
}

async function main() {
  if (process.argv.length !== 3 || !['rustfmt', 'readme-release'].includes(process.argv[2])) {
    throw new Error('Expected rustfmt or readme-release maintenance kind.');
  }
  const kind = process.argv[2];
  let readmeBefore;
  let expectedReadmeAfter;
  if (kind === 'readme-release') {
    const runnerTemp = process.env.RUNNER_TEMP || '';
    if (!path.isAbsolute(runnerTemp)) throw new Error('Runner temporary directory is unavailable.');
    const release = JSON.parse(await readFile(path.join(runnerTemp, 'latest-release.json'), 'utf8'));
    const { updateRelease } = await import('./release-readme.mjs');
    readmeBefore = execFileSync('git', ['show', 'HEAD:README.md'], { encoding: 'utf8', windowsHide: true });
    expectedReadmeAfter = updateRelease(readmeBefore, release);
    const result = await applyReadmeReleaseUpdate({
      readmePath: path.resolve('README.md'), release, updateRelease,
    });
    if (result.before !== readmeBefore || result.after !== expectedReadmeAfter) {
      throw new Error('README preview base changed while it was being prepared.');
    }
  }
  const runnerTemp = process.env.RUNNER_TEMP || '';
  if (!path.isAbsolute(runnerTemp)) throw new Error('Runner temporary directory is unavailable.');
  const baseSha = process.env.GITHUB_SHA || '';
  const inputs = readGitPreviewInputs({
    kind,
    repositoryRoot: path.resolve('.'),
    baseSha,
    repository: process.env.GITHUB_REPOSITORY || '',
    ref: process.env.GITHUB_REF || '',
    eventName: process.env.GITHUB_EVENT_NAME || '',
    enabled: process.env.ENABLE_SOURCE_MAINTENANCE_WRITEBACK === 'true',
    ...(kind === 'readme-release' ? { readmeBefore, expectedReadmeAfter } : {}),
  });
  const patchPath = path.join(runnerTemp, kind + '-preview.patch');
  if (inputs.patch.length > 0) await writeFile(patchPath, inputs.patch);
  if (process.env.GITHUB_OUTPUT && path.isAbsolute(process.env.GITHUB_OUTPUT)) {
    await appendFile(process.env.GITHUB_OUTPUT,
      'changed=' + String(inputs.plan.changed) + '\npatch_sha256=' + inputs.plan.patchSha256 + '\n');
  }
  console.log(inputs.plan.changed
    ? 'Prepared ' + kind + ' preview for ' + inputs.paths.length + ' allowed file(s).'
    : kind + ' preview has no changes.');
  if (inputs.plan.changed) console.log('Patch SHA-256: ' + inputs.plan.patchSha256);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error('README release preview failed: ' + error.message);
    process.exitCode = 1;
  });
}
