// OpenAI-Codex: Publish one generated Wiki page only after the protected manual approval gate.
import { execFileSync } from 'node:child_process';
import { copyFile, lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
const SOURCE_REF = 'refs/heads/Source_Code';
const PAGE_NAME = 'API-Reference.md';
const FULL_SHA = /^[a-f0-9]{40}$/i;
const SAFE_BRANCH = /^(?![.-])(?!.*(?:\.\.|\/$|\\))[A-Za-z0-9._/-]{1,100}$/;
const MAX_PAGE_BYTES = 2 * 1024 * 1024;

export function validateWikiSyncContext({ repository, ref, eventName, enabled, tokenAvailable }) {
  return repository === REPOSITORY && ref === SOURCE_REF && eventName === 'workflow_dispatch' &&
    enabled === true && tokenAvailable === true;
}

export function wikiCloneUrl(repository) {
  if (repository !== REPOSITORY) throw new Error('Wiki repository is not trusted.');
  return 'https://github.com/' + repository + '.wiki.git';
}

export function validateWikiBranch(branch) {
  if (typeof branch !== 'string' || !SAFE_BRANCH.test(branch) || branch.includes('//')) {
    throw new Error('Wiki default branch name is invalid.');
  }
  return branch;
}

export function wikiPushArgs(branch) {
  const target = validateWikiBranch(branch);
  return ['push', 'origin', 'HEAD:refs/heads/' + target];
}

function run(executable, args, options = {}, execFileSyncImpl = execFileSync) {
  const safeEnvironment = {
    PATH: process.env.PATH || '',
    HOME: process.env.HOME || '',
    LANG: process.env.LANG || 'C.UTF-8',
    TMPDIR: process.env.TMPDIR || '',
    GIT_TERMINAL_PROMPT: '0',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
  };
  return execFileSyncImpl(executable, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
    env: safeEnvironment,
    ...options,
  });
}

async function regularFileOrMissing(filePath) {
  try {
    const info = await lstat(filePath);
    if (!info.isFile() || info.isSymbolicLink()) throw new Error('Wiki API page path is not a regular file.');
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

function gitEnvironment({ askpassPath, includeToken, token }) {
  const environment = {
    PATH: process.env.PATH || '',
    HOME: process.env.HOME || '',
    GIT_ASKPASS: askpassPath,
    GIT_ASKPASS_REQUIRE: 'force',
    GIT_TERMINAL_PROMPT: '0',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
  };
  if (includeToken) environment.GTAVMM_WIKI_SYNC_TOKEN = token;
  return environment;
}

export async function syncWikiApiDocs({ env = process.env, execFileSyncImpl = execFileSync } = {}) {
  const context = {
    repository: env.GITHUB_REPOSITORY,
    ref: env.GITHUB_REF,
    eventName: env.GITHUB_EVENT_NAME,
    enabled: env.GTAVMM_ENABLE_APPROVED_WIKI_SYNC === 'true',
    tokenAvailable: typeof env.GTAVMM_WIKI_SYNC_TOKEN === 'string' && env.GTAVMM_WIKI_SYNC_TOKEN.length > 0,
  };
  if (!validateWikiSyncContext(context)) return { status: 'disabled-or-untrusted', writes: 0 };
  const commitSha = env.GITHUB_SHA || '';
  const runnerTemp = env.RUNNER_TEMP || '';
  if (!FULL_SHA.test(commitSha) || !path.isAbsolute(runnerTemp)) throw new Error('Wiki sync source identity is invalid.');
  const sourceRoot = path.resolve('.');
  const checkedOut = run('git', ['rev-parse', 'HEAD'], { cwd: sourceRoot }, execFileSyncImpl).trim();
  if (checkedOut.toLowerCase() !== commitSha.toLowerCase()) throw new Error('Wiki sync checkout does not match the approved Source_Code commit.');

  const workRoot = path.join(runnerTemp, 'gtavmm-wiki-sync');
  const apiFile = path.join(runnerTemp, 'gtavmm-api-reference.md');
  const helper = path.join(sourceRoot, '.github', 'scripts', 'generate-api-docs.mjs');
  run(process.execPath, [helper, '--source-root', sourceRoot, '--out', apiFile, '--repo', REPOSITORY, '--ref', commitSha], {
    cwd: sourceRoot,
  }, execFileSyncImpl);
  const apiInfo = await lstat(apiFile);
  if (!apiInfo.isFile() || apiInfo.isSymbolicLink() || apiInfo.size > MAX_PAGE_BYTES) {
    throw new Error('Generated API reference is not a bounded regular file.');
  }
  const generated = await readFile(apiFile);
  if (generated.length > MAX_PAGE_BYTES || generated.includes(0)) throw new Error('Generated API reference content is invalid.');
  await mkdir(workRoot, { recursive: false });

  const askpassPath = path.join(runnerTemp, 'gtavmm-wiki-askpass.sh');
  await writeFile(askpassPath,
    '#!/bin/sh\ncase "$1" in\n  *Username*) printf \'%s\\n\' x-access-token ;;\n  *Password*) printf \'%s\\n\' "$GTAVMM_WIKI_SYNC_TOKEN" ;;\n  *) exit 1 ;;\nesac\n',
    { encoding: 'utf8', flag: 'wx', mode: 0o700 });
  run('chmod', ['700', askpassPath], {}, execFileSyncImpl);
  const askpassEnv = gitEnvironment({ askpassPath, includeToken: true, token: env.GTAVMM_WIKI_SYNC_TOKEN });
  run('git', ['clone', '--origin', 'origin', wikiCloneUrl(REPOSITORY), workRoot], {
    env: askpassEnv,
    stdio: ['ignore', 'ignore', 'pipe'],
  }, execFileSyncImpl);
  const status = run('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], { cwd: workRoot }, execFileSyncImpl);
  if (status !== '') throw new Error('Wiki checkout is not clean before the API page update.');
  const branch = validateWikiBranch(run('git', ['symbolic-ref', '--short', 'HEAD'], { cwd: workRoot }, execFileSyncImpl).trim());
  const pagePath = path.join(workRoot, PAGE_NAME);
  const exists = await regularFileOrMissing(pagePath);
  if (exists && (await readFile(pagePath)).equals(generated)) return { status: 'no-change', writes: 0 };
  await writeFile(pagePath, generated, { encoding: 'utf8' });
  const changed = run('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], { cwd: workRoot }, execFileSyncImpl);
  if (changed !== ' M ' + PAGE_NAME + '\0' && changed !== '?? ' + PAGE_NAME + '\0') {
    throw new Error('Wiki sync changed an unexpected path.');
  }
  run('git', ['add', '--', PAGE_NAME], { cwd: workRoot }, execFileSyncImpl);
  run('git', ['diff', '--cached', '--check', '--', PAGE_NAME], { cwd: workRoot }, execFileSyncImpl);
  const staged = run('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], { cwd: workRoot }, execFileSyncImpl);
  if (staged !== 'M  ' + PAGE_NAME + '\0') throw new Error('Wiki staged diff contains an unexpected path or state.');
  run('git', ['-c', 'user.name=OpenAI-Codex', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'commit', '-m', 'docs: sync API reference from ' + commitSha.slice(0, 12)], { cwd: workRoot }, execFileSyncImpl);
  run('git', wikiPushArgs(branch), {
    cwd: workRoot,
    env: askpassEnv,
    stdio: ['ignore', 'ignore', 'pipe'],
  }, execFileSyncImpl);
  return { status: 'synced', writes: 1, page: PAGE_NAME, sourceSha: commitSha.toLowerCase() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  syncWikiApiDocs().then(result => {
    console.log('Approved Wiki API sync: ' + result.status + '; writes=' + result.writes + '.');
  }).catch(error => {
    console.error('Approved Wiki API sync stopped safely: ' + error.message);
    process.exitCode = 1;
  });
}
