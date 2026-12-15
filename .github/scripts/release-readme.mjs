// OpenAI-Codex: Update only the bounded published-release block in README.md.

const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/;
const MARKER_START = '<!-- gtavmm-latest-release:start -->';
const MARKER_END = '<!-- gtavmm-latest-release:end -->';

function validateRepository(repository) {
  if (typeof repository !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    throw new Error('Release README repository is invalid.');
  }
  return repository;
}

export function renderLatestReleaseBlock(release, repository) {
  const repo = validateRepository(repository);
  if (!release || release.draft !== false || typeof release.tag_name !== 'string' ||
      !RELEASE_TAG.test(release.tag_name) || typeof release.published_at !== 'string' ||
      (release.asset_count !== undefined && (!Number.isSafeInteger(release.asset_count) || release.asset_count < 0)) ||
      !Number.isFinite(Date.parse(release.published_at))) {
    throw new Error('Latest published release metadata is invalid.');
  }
  const date = new Date(Date.parse(release.published_at)).toISOString().slice(0, 10);
  const href = 'https://github.com/' + repo + '/releases/tag/' + encodeURIComponent(release.tag_name);
  return [
    '### Latest published release',
    '',
    '- Version: [' + release.tag_name + '](' + href + ')',
    '- Published: ' + date,
    ...(release.asset_count === undefined ? [] : ['- [Release assets](' + href + '): ' + release.asset_count]),
  ].join('\n');
}

export function updateRelease(readme, release, repository = 'KingsleyHK0323/GTAV_Mods_Manager') {
  if (typeof readme !== 'string') throw new Error('README source is invalid.');
  const startCount = readme.split(MARKER_START).length - 1;
  const endCount = readme.split(MARKER_END).length - 1;
  if (startCount !== 1 || endCount !== 1) throw new Error('README release markers must occur exactly once.');
  const start = readme.indexOf(MARKER_START);
  const end = readme.indexOf(MARKER_END);
  if (end <= start || readme.indexOf(MARKER_START, start + MARKER_START.length) !== -1) {
    throw new Error('README release marker order is invalid.');
  }
  const content = renderLatestReleaseBlock(release, repository);
  return readme.slice(0, start + MARKER_START.length) + '\n' + content + '\n' + readme.slice(end);
}
