// OpenAI-Codex: Discover every script unit test and run Node with an argv array, never a shell.
import { spawnSync } from 'node:child_process';
import { lstat, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEST_SUFFIX = '.test.mjs';
const MAX_TEST_FILES = 500;
const MAX_DIRECTORY_DEPTH = 8;

export async function discoverAutomationTestFiles(scriptRoot, fsApi = { lstat, readdir }) {
  if (typeof scriptRoot !== 'string' || !path.isAbsolute(scriptRoot) ||
      !fsApi || typeof fsApi.lstat !== 'function' || typeof fsApi.readdir !== 'function') {
    throw new Error('Automation test discovery input is invalid.');
  }
  const root = path.resolve(scriptRoot);
  const rootInfo = await fsApi.lstat(root);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    throw new Error('The automation script directory is invalid.');
  }
  const files = [];

  async function visit(directory, depth) {
    if (depth > MAX_DIRECTORY_DEPTH) throw new Error('Automation test discovery exceeded its depth limit.');
    const entries = await fsApi.readdir(directory, { withFileTypes: true });
    if (!Array.isArray(entries)) throw new Error('Automation test directory listing is invalid.');
    entries.sort((left, right) => left.name.localeCompare(right.name, 'en'));
    for (const entry of entries) {
      if (!entry || typeof entry.name !== 'string' || entry.name === '.' || entry.name === '..' ||
          entry.name.includes('/') || entry.name.includes('\\')) {
        throw new Error('Automation test directory contains an unsafe entry.');
      }
      if (entry.isSymbolicLink()) throw new Error('Automation script links are not allowed in test discovery.');
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(fullPath, depth + 1);
      } else if (entry.isFile() && entry.name.endsWith(TEST_SUFFIX)) {
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.test\.mjs$/.test(entry.name)) {
          throw new Error('Automation test filename is outside the supported pattern.');
        }
        const relative = path.relative(root, fullPath).split(path.sep).join('/');
        if (!/^([A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*\.test\.mjs$/.test(relative)) {
          throw new Error('Automation test path is outside the supported pattern.');
        }
        files.push('.github/scripts/' + relative);
        if (files.length > MAX_TEST_FILES) throw new Error('Automation test discovery exceeded its file limit.');
      }
    }
  }

  await visit(root, 0);
  if (files.length === 0) throw new Error('No automation script unit tests were found.');
  return files.sort((left, right) => left.localeCompare(right, 'en'));
}

export function runAutomationScriptTests({ files, repositoryRoot, spawnSyncImpl = spawnSync, executable = process.execPath }) {
  if (!Array.isArray(files) || files.length === 0 ||
      files.some((file) => typeof file !== 'string' || !/^\.github\/scripts\/(?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*\.test\.mjs$/.test(file)) ||
      typeof repositoryRoot !== 'string' || !path.isAbsolute(repositoryRoot) ||
      typeof spawnSyncImpl !== 'function' || typeof executable !== 'string' || !executable) {
    throw new Error('Automation test execution input is invalid.');
  }
  const result = spawnSyncImpl(executable, ['--test', ...files], {
    cwd: repositoryRoot,
    stdio: 'inherit',
    shell: false,
  });
  if (!result || result.error || result.status !== 0) {
    throw new Error('The discovered automation script tests failed.');
  }
  return { count: files.length };
}

async function main() {
  if (process.argv.length !== 2) throw new Error('This test runner accepts no arguments.');
  const scriptRoot = path.dirname(fileURLToPath(import.meta.url));
  const repositoryRoot = path.resolve(scriptRoot, '../..');
  const files = await discoverAutomationTestFiles(scriptRoot);
  console.log('Running ' + files.length + ' discovered .github/scripts unit test files.');
  runAutomationScriptTests({ files, repositoryRoot });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error('Automation test discovery failed: ' + error.message);
    process.exitCode = 1;
  });
}
