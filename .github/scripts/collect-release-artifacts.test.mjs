// OpenAI-Codex: Pure input tests; no files or temporary directories are written.
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { selectReleaseArtifacts } from './collect-release-artifacts.mjs';

test('Windows collection preserves MSI and NSIS EXE selection', () => {
  const selected = selectReleaseArtifacts([
    path.resolve('build', 'setup.msi'),
    path.resolve('build', 'setup.exe'),
    path.resolve('build', 'setup.exe.sig'),
  ], 'windows');
  assert.deepEqual(selected.map((item) => item.name), ['setup.exe', 'setup.msi']);
});

test('Linux collection requires AppImage, Debian, and RPM formats', () => {
  const selected = selectReleaseArtifacts([
    path.resolve('build', 'manager.rpm'),
    path.resolve('build', 'manager.AppImage'),
    path.resolve('build', 'manager.deb'),
  ], 'linux');
  assert.equal(selected.length, 3);
  assert.throws(() => selectReleaseArtifacts([
    path.resolve('build', 'manager.deb'),
  ], 'linux'), /missing the required/);
});

test('macOS collection accepts a DMG candidate only', () => {
  const selected = selectReleaseArtifacts([path.resolve('build', 'manager.dmg')], 'macos');
  assert.deepEqual(selected.map((item) => item.name), ['manager.dmg']);
});

test('collection rejects unsafe paths, duplicates, and unknown platforms', () => {
  assert.throws(() => selectReleaseArtifacts(['relative/setup.exe'], 'windows'), /non-absolute/);
  assert.throws(() => selectReleaseArtifacts([
    path.resolve('build', 'setup.exe'),
    path.resolve('other', 'setup.exe'),
  ], 'windows'), /duplicate/);
  assert.throws(() => selectReleaseArtifacts([], 'unknown'), /invalid/);
});
