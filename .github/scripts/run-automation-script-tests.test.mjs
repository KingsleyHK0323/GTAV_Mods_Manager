// OpenAI-Codex: Pure discovery fixtures and a fake process runner avoid running nested tests here.
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { discoverAutomationTestFiles, runAutomationScriptTests } from './run-automation-script-tests.mjs';

function entry(name, kind) {
  return {
    name,
    isDirectory: () => kind === 'directory',
    isFile: () => kind === 'file',
    isSymbolicLink: () => kind === 'link',
  };
}

function fakeFs(root, tree) {
  return {
    async lstat(path) {
      return {
        isDirectory: () => path === root,
        isSymbolicLink: () => false,
      };
    },
    async readdir(path) {
      const entries = tree[path];
      if (!entries) throw new Error('Unexpected fake directory.');
      return entries;
    },
  };
}

test('discovers every nested unit test with a stable relative path', async () => {
  const root = path.resolve('repo-root', '.github', 'scripts');
  const nested = path.join(root, 'nested');
  const fsApi = fakeFs(root, {
    [root]: [entry('b.test.mjs', 'file'), entry('nested', 'directory'), entry('helper.mjs', 'file')],
    [nested]: [entry('a.test.mjs', 'file'), entry('fixture.json', 'file')],
  });
  assert.deepEqual(await discoverAutomationTestFiles(root, fsApi), [
    '.github/scripts/b.test.mjs',
    '.github/scripts/nested/a.test.mjs',
  ]);
});

test('rejects symbolic links, unsafe names, missing directories, and empty discovery', async () => {
  const root = path.resolve('repo-root', '.github', 'scripts');
  await assert.rejects(discoverAutomationTestFiles(root, fakeFs(root, {
    [root]: [entry('outside.test.mjs', 'link')],
  })), /links are not allowed/);
  await assert.rejects(discoverAutomationTestFiles(root, fakeFs(root, {
    [root]: [entry('bad name.test.mjs', 'file')],
  })), /filename is outside/);
  await assert.rejects(discoverAutomationTestFiles(root, fakeFs(root, { [root]: [entry('readme.md', 'file')] })), /No automation/);
  await assert.rejects(discoverAutomationTestFiles(root, {
    async lstat() { return { isDirectory: () => false, isSymbolicLink: () => false }; },
    async readdir() { return []; },
  }), /directory is invalid/);
});

test('passes all discovered files as separate argv items without a shell', () => {
  const calls = [];
  const files = ['.github/scripts/a.test.mjs', '.github/scripts/nested/b.test.mjs'];
  const result = runAutomationScriptTests({
    files,
    repositoryRoot: path.resolve('repo-root'),
    executable: process.execPath,
    spawnSyncImpl(...args) {
      calls.push(args);
      return { status: 0 };
    },
  });
  assert.deepEqual(result, { count: 2 });
  assert.deepEqual(calls[0][1], ['--test', ...files]);
  assert.equal(calls[0][2].shell, false);
  assert.equal(calls[0][2].cwd, path.resolve('repo-root'));
});

test('rejects shell-shaped test paths and failed runners', () => {
  assert.throws(() => runAutomationScriptTests({
    files: ['.github/scripts/a.test.mjs && whoami'],
    repositoryRoot: path.resolve('repo-root'),
  }), /input is invalid/);
  assert.throws(() => runAutomationScriptTests({
    files: ['.github/scripts/a.test.mjs'],
    repositoryRoot: path.resolve('repo-root'),
    spawnSyncImpl: () => ({ status: 1 }),
  }), /tests failed/);
});
