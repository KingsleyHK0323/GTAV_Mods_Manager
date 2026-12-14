// OpenAI-Codex: Select only expected Tauri installer formats and copy them into the job artifact.
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PLATFORM_RULES = Object.freeze({
  windows: { extensions: ['.msi', '.exe'], required: [] },
  macos: { extensions: ['.dmg'], required: ['.dmg'] },
  linux: { extensions: ['.appimage', '.deb', '.rpm'], required: ['.appimage', '.deb', '.rpm'] },
});

function validateName(name) {
  if (typeof name !== 'string' || name.length > 255 ||
      !/^[A-Za-z0-9](?:[A-Za-z0-9 ._-]*[A-Za-z0-9_-])?$/.test(name)) {
    throw new Error('Tauri returned an unsafe installer filename.');
  }
  return name;
}

export function selectReleaseArtifacts(artifactPaths, platform) {
  const rule = PLATFORM_RULES[platform];
  if (!rule || !Array.isArray(artifactPaths)) {
    throw new Error('Tauri artifact paths or target platform are invalid.');
  }
  const selected = [];
  const names = new Set();
  for (const value of artifactPaths) {
    if (typeof value !== 'string' || !path.isAbsolute(value)) {
      throw new Error('Tauri returned a non-absolute artifact path.');
    }
    const name = validateName(path.basename(value));
    if (!rule.extensions.includes(path.extname(name).toLowerCase())) continue;
    const key = name.toLowerCase();
    if (names.has(key)) throw new Error('Tauri returned duplicate installer filenames.');
    names.add(key);
    selected.push({ sourcePath: value, name });
  }
  const found = new Set(selected.map((item) => path.extname(item.name).toLowerCase()));
  for (const extension of rule.required) {
    if (!found.has(extension)) {
      throw new Error(platform + ' build is missing the required ' + extension + ' artifact.');
    }
  }
  if (selected.length === 0) throw new Error('Tauri did not report a supported installer artifact.');
  return selected.sort((left, right) => left.name.localeCompare(right.name, 'en'));
}

export async function copyReleaseArtifacts({ artifactPaths, platform, runnerTemp }) {
  if (typeof runnerTemp !== 'string' || !path.isAbsolute(runnerTemp)) {
    throw new Error('Runner temporary directory is invalid.');
  }
  const selected = selectReleaseArtifacts(artifactPaths, platform);
  const outputDirectory = path.join(path.resolve(runnerTemp), 'release-assets', 'installers-' + platform);
  await mkdir(outputDirectory, { recursive: true });
  for (const item of selected) {
    const info = await lstat(item.sourcePath);
    if (!info.isFile() || info.isSymbolicLink() || info.size <= 0) {
      throw new Error('Tauri installer artifact is invalid or empty.');
    }
    await copyFile(item.sourcePath, path.join(outputDirectory, item.name), constants.COPYFILE_EXCL);
  }
  return outputDirectory;
}

async function main() {
  const artifactPaths = JSON.parse(process.env.TAURI_ARTIFACT_PATHS || 'null');
  const platform = process.env.RELEASE_PLATFORM || '';
  const runnerTemp = process.env.RUNNER_TEMP || '';
  const destination = await copyReleaseArtifacts({ artifactPaths, platform, runnerTemp });
  console.log('Collected ' + platform + ' installer candidates into ' + destination + '.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error('Release artifact collection failed: ' + error.message);
    process.exitCode = 1;
  });
}
