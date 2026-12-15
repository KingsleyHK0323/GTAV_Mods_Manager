// OpenAI-Codex: Pure maintenance planning and reviewed pull-request safeguards.
import { createHash } from 'node:crypto';

export const SOURCE_REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
export const SOURCE_BRANCH = 'Source_Code';
const SHA_PATTERN = /^[a-f0-9]{40}$/i;
const SAFE_PATH_PART = /^[A-Za-z0-9._-]+$/;
const TRUSTED_EVENTS = new Set(['push', 'schedule', 'workflow_dispatch']);

function isTrustedMaintenanceAuthor(user) {
  return (user?.id === 41898282 && user.login === 'github-actions[bot]' && user.type === 'Bot') ||
    (user?.id === 157894869 && user.login === 'KingsleyHK0323' && user.type === 'User');
}

export function isTrustedWritebackContext({ repository, ref, eventName, enabled }) {
  return repository === SOURCE_REPOSITORY && ref === 'refs/heads/' + SOURCE_BRANCH &&
    TRUSTED_EVENTS.has(eventName) && enabled === true;
}

export function validateMaintenancePaths(kind, paths, trackedRustPaths = []) {
  if (!['rustfmt', 'readme-release'].includes(kind) || !Array.isArray(paths) ||
      !Array.isArray(trackedRustPaths)) {
    throw new Error('Maintenance path validation input is invalid.');
  }
  const tracked = new Set(trackedRustPaths);
  const seen = new Set();
  for (const file of paths) {
    if (typeof file !== 'string' || file.length === 0 || file.length > 240 ||
        file.startsWith('/') || file.includes('\\') || /[\u0000-\u001f\u007f]/.test(file) ||
        file.split('/').some((part) => part === '.' || part === '..' || !SAFE_PATH_PART.test(part))) {
      throw new Error('Maintenance change contains an unsafe path.');
    }
    const normalized = file.toLowerCase();
    if (seen.has(normalized)) throw new Error('Maintenance change contains a duplicate path.');
    seen.add(normalized);
    if (kind === 'rustfmt') {
      if (!file.startsWith('crates/') || !file.endsWith('.rs') || !tracked.has(file)) {
        throw new Error('Rust formatting is limited to tracked Rust files under crates/.');
      }
    } else if (file !== 'README.md') {
      throw new Error('README release updates are limited to README.md.');
    }
  }
  return [...paths].sort((left, right) => left.localeCompare(right, 'en'));
}

export function assertReadmeMarkerScope(before, after, expected) {
  if (typeof before !== 'string' || typeof after !== 'string' || typeof expected !== 'string' ||
      after !== expected || before === after) {
    throw new Error('README change does not match the generated release-marker update.');
  }
  const start = '<!-- gtavmm-latest-release:start -->';
  const end = '<!-- gtavmm-latest-release:end -->';
  const startAt = before.indexOf(start);
  const endAt = before.indexOf(end);
  if (startAt < 0 || endAt <= startAt || before.lastIndexOf(start) !== startAt || before.lastIndexOf(end) !== endAt) {
    throw new Error('README release markers are missing or ambiguous.');
  }
  const afterStart = after.indexOf(start);
  const afterEnd = after.indexOf(end);
  if (afterStart !== startAt || afterEnd < afterStart || after.lastIndexOf(start) !== afterStart ||
      after.lastIndexOf(end) !== afterEnd ||
      before.slice(0, startAt) !== after.slice(0, afterStart) ||
      before.slice(endAt + end.length) !== after.slice(afterEnd + end.length)) {
    throw new Error('README update changed content outside the release-marker block.');
  }
  return true;
}

export function buildMaintenancePlan({
  kind,
  baseSha,
  repository,
  ref,
  eventName,
  enabled,
  files,
  trackedRustPaths = [],
  readmeBefore,
  expectedReadmeAfter,
}) {
  if (!['rustfmt', 'readme-release'].includes(kind) || !SHA_PATTERN.test(baseSha || '') ||
      repository !== SOURCE_REPOSITORY || !Array.isArray(files)) {
    throw new Error('Maintenance plan input is invalid.');
  }
  const paths = validateMaintenancePaths(kind, files.map((file) => file?.path), trackedRustPaths);
  const byPath = new Map();
  for (const file of files) {
    if (!file || typeof file !== 'object' || typeof file.path !== 'string' || typeof file.content !== 'string') {
      throw new Error('Maintenance file content is invalid.');
    }
    byPath.set(file.path, file.content);
  }
  if (kind === 'readme-release' && files.length > 0) {
    if (files.length !== 1 || files[0].path !== 'README.md') {
      throw new Error('README release update must contain one README.md change.');
    }
    assertReadmeMarkerScope(readmeBefore, files[0].content, expectedReadmeAfter);
  }
  const changes = paths.map((filePath) => ({ path: filePath, content: byPath.get(filePath) }));
  const patch = createHash('sha256');
  patch.update(baseSha.toLowerCase() + '\0' + kind + '\0');
  for (const file of changes) {
    patch.update(file.path + '\0');
    patch.update(file.content, 'utf8');
    patch.update('\0');
  }
  const patchSha256 = patch.digest('hex');
  const base = baseSha.toLowerCase();
  const changed = changes.length > 0;
  return Object.freeze({
    kind,
    repository,
    baseBranch: SOURCE_BRANCH,
    baseSha: base,
    files: changes,
    changed,
    patchSha256,
    branch: changed ? 'codex/' + kind + '-' + base.slice(0, 12) + '-' + patchSha256.slice(0, 12) : null,
    writebackAllowed: isTrustedWritebackContext({ repository, ref, eventName, enabled }),
  });
}

function expectedBlobSha(content) {
  const bytes = Buffer.from(content, 'utf8');
  return createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}

function indexTree(tree) {
  if (!tree || tree.truncated === true || !Array.isArray(tree.tree)) {
    throw new Error('Git tree response is incomplete.');
  }
  const entries = new Map();
  for (const item of tree.tree) {
    if (!item || typeof item.path !== 'string' || typeof item.sha !== 'string' ||
        !['tree', 'blob', 'commit'].includes(item.type) ||
        !['040000', '100644', '100755', '120000', '160000'].includes(item.mode) || entries.has(item.path)) {
      throw new Error('Git tree response contains invalid entries.');
    }
    if (item.type !== 'tree') entries.set(item.path, { sha: item.sha, mode: item.mode, type: item.type });
  }
  return entries;
}

async function verifyExistingBranch(plan, branchSha, api) {
  const [baseCommit, branchCommit] = await Promise.all([
    api.getCommit(plan.baseSha),
    api.getCommit(branchSha),
  ]);
  if (branchCommit.sha !== branchSha || !Array.isArray(branchCommit.parents) ||
      branchCommit.parents.length !== 1 || branchCommit.parents[0]?.sha !== plan.baseSha ||
      typeof baseCommit.tree?.sha !== 'string' || typeof branchCommit.tree?.sha !== 'string') {
    throw new Error('Existing maintenance branch does not match its recorded base.');
  }
  const [baseTree, branchTree] = await Promise.all([
    api.getTree(baseCommit.tree.sha),
    api.getTree(branchCommit.tree.sha),
  ]);
  const base = indexTree(baseTree);
  const head = indexTree(branchTree);
  const changed = [...new Set([...base.keys(), ...head.keys()])]
    .filter((filePath) => {
      const before = base.get(filePath);
      const after = head.get(filePath);
      return !before || !after || before.sha !== after.sha || before.mode !== after.mode || before.type !== after.type;
    })
    .sort((left, right) => left.localeCompare(right, 'en'));
  const expectedPaths = plan.files.map((file) => file.path).sort((left, right) => left.localeCompare(right, 'en'));
  if (changed.length !== expectedPaths.length || changed.some((filePath, index) => filePath !== expectedPaths[index])) {
    throw new Error('Existing maintenance branch contains a different change set.');
  }
  for (const file of plan.files) {
    const item = head.get(file.path);
    if (!item || item.type !== 'blob' || item.mode !== '100644' || item.sha !== expectedBlobSha(file.content)) {
      throw new Error('Existing maintenance branch content does not match this preview.');
    }
  }
  return true;
}

function validatePullRequest(pr, plan) {
  if (!pr || pr.state !== 'open' || typeof pr.draft !== 'boolean' || !isTrustedMaintenanceAuthor(pr.user) ||
      pr.head?.ref !== plan.branch || pr.base?.ref !== plan.baseBranch ||
      pr.head?.repo?.full_name !== plan.repository || pr.base?.repo?.full_name !== plan.repository ||
      !SHA_PATTERN.test(pr.head?.sha || '') || pr.base?.sha !== plan.baseSha ||
      typeof pr.node_id !== 'string' || !pr.node_id || typeof pr.html_url !== 'string') {
    throw new Error('GitHub returned an invalid maintenance pull request.');
  }
  let url;
  try { url = new URL(pr.html_url); } catch { throw new Error('GitHub returned an invalid pull request URL.'); }
  if (url.origin !== 'https://github.com' || url.username || url.password || url.hash || url.search ||
      !/^\/KingsleyHK0323\/GTAV_Mods_Manager\/pull\/[1-9]\d*$/.test(url.pathname)) {
    throw new Error('GitHub returned an unexpected pull request URL.');
  }
  return pr;
}

export async function createOrReuseDraftMaintenancePr(plan, api, { createDraft = false } = {}) {
  if (!plan || !plan.writebackAllowed || !plan.changed) {
    return { status: plan?.changed ? 'preview-only' : 'no-changes', pullRequest: null };
  }
  if (!api || typeof api.listPullRequests !== 'function' || typeof api.getBranch !== 'function' ||
      typeof api.getCommit !== 'function' || typeof api.getTree !== 'function' ||
      typeof api.createBranchCommit !== 'function' || (createDraft && typeof api.createDraftPullRequest !== 'function')) {
    throw new Error('Maintenance pull-request API is incomplete.');
  }

  async function findExisting() {
    const prs = await api.listPullRequests(plan.branch, plan.baseBranch);
    if (!Array.isArray(prs) || prs.length >= 100) throw new Error('Maintenance pull-request listing is incomplete.');
    if (prs.length > 1) throw new Error('Multiple open pull requests use the maintenance branch.');
    if (!prs.length) return null;
    const pr = prs[0];
    if (!pr || pr.head?.ref !== plan.branch || pr.base?.ref !== plan.baseBranch ||
        pr.head?.repo?.full_name !== plan.repository || pr.base?.repo?.full_name !== plan.repository ||
        !isTrustedMaintenanceAuthor(pr.user) || !SHA_PATTERN.test(pr.head?.sha || '') || typeof pr.node_id !== 'string' ||
        !pr.node_id || typeof pr.html_url !== 'string') {
      throw new Error('GitHub returned an unexpected maintenance pull request.');
    }
    if (pr.state === 'open') return validatePullRequest(pr, plan);
    if (pr.state === 'closed') return { closed: true, pr };
    throw new Error('GitHub returned an unknown maintenance pull-request state.');
  }

  async function assertBaseCurrent() {
    const base = await api.getBranch(plan.baseBranch);
    if (!base || base.sha !== plan.baseSha) {
      throw new Error('Source_Code changed since preview; rerun against the new base.');
    }
  }

  async function reuseExisting(pr) {
    if (pr.closed) return { status: 'closed-existing', pullRequest: pr.pr };
    await assertBaseCurrent();
    const branch = await api.getBranch(plan.branch);
    if (!branch || branch.sha !== pr.head.sha || pr.base.sha !== plan.baseSha) {
      throw new Error('Existing maintenance pull request has a stale or replaced head.');
    }
    await verifyExistingBranch(plan, branch.sha, api);
    const currentPr = await findExisting();
    const currentBranch = await api.getBranch(plan.branch);
    if (!currentPr || currentPr.closed || !currentBranch || currentBranch.sha !== branch.sha ||
        currentPr.node_id !== pr.node_id || currentPr.user.id !== pr.user.id ||
        currentPr.head.sha !== branch.sha || currentPr.base.sha !== plan.baseSha) {
      throw new Error('Existing maintenance pull request changed during verification.');
    }
    await assertBaseCurrent();
    return { status: 'reused', pullRequest: currentPr };
  }

  const existing = await findExisting();
  if (existing) return reuseExisting(existing);

  // One outstanding review per kind, even when the default branch advances.
  if (typeof api.listOpenMaintenance !== 'function') throw new Error('Missing maintenance review check.');
  const pending = await api.listOpenMaintenance(plan.baseBranch);
  if (!Array.isArray(pending) || pending.length >= 100) throw new Error('Open review list is incomplete.');
  const branchPattern = new RegExp('^codex/' + plan.kind + '-[a-f0-9]{12}-[a-f0-9]{12}$');
  const matching = pending.filter(pr => pr?.state === 'open' && pr.base?.ref === plan.baseBranch &&
    pr.base?.repo?.full_name === plan.repository && pr.head?.repo?.full_name === plan.repository &&
    branchPattern.test(pr.head.ref || ''));
  if (matching.some(pr => !isTrustedMaintenanceAuthor(pr.user))) {
    throw new Error('Open maintenance review has an untrusted author.');
  }
  if (matching.length) {
    return { status: 'pending-review', pullRequest: null };
  }

  let branch = await api.getBranch(plan.branch);
  if (!branch) {
    await assertBaseCurrent();
    try {
      branch = await api.createBranchCommit(plan);
    } catch (error) {
      branch = await api.getBranch(plan.branch);
      if (!branch) throw error;
    }
  }
  if (!branch || typeof branch.sha !== 'string' || !SHA_PATTERN.test(branch.sha)) {
    throw new Error('Maintenance branch creation returned an invalid commit.');
  }
  await verifyExistingBranch(plan, branch.sha, api);
  await assertBaseCurrent();

  const racedPullRequest = await findExisting();
  if (racedPullRequest) return reuseExisting(racedPullRequest);

  await assertBaseCurrent();
  const finalBranch = await api.getBranch(plan.branch);
  if (!finalBranch || finalBranch.sha !== branch.sha) {
    throw new Error('Maintenance branch changed before pull-request creation.');
  }
  await verifyExistingBranch(plan, finalBranch.sha, api);
  await assertBaseCurrent();

  // Hosted maintenance has read-only PR access. Never request broader repository-wide approval rights.
  if (createDraft !== true) {
    return { status: 'branch-ready', branch: plan.branch, sha: finalBranch.sha, pullRequest: null };
  }
  const files = plan.files.map((file) => '- `' + file.path + '`').join('\n');
  const pullRequest = await api.createDraftPullRequest({
    head: plan.branch,
    base: plan.baseBranch,
    draft: true,
    title: 'chore: prepare ' + plan.kind + ' maintenance preview',
    body: [
      '## Source_Code maintenance preview', '',
      'Base commit: `' + plan.baseSha + '`',
      'Patch SHA-256: `' + plan.patchSha256 + '`', '',
      'Changed files:', files, '',
      'Review the complete diff before merging. This draft is never merged automatically.',
    ].join('\n'),
  });
  const created = validatePullRequest(pullRequest, plan);
  if (created.head.sha !== finalBranch.sha) {
    throw new Error('Created maintenance pull request has an unexpected head.');
  }
  const checked = await reuseExisting(created);
  return { ...checked, status: 'created' };
}

// OpenAI-Codex: API client is instantiated only by the trusted, explicitly enabled workflow job.
export function createMaintenanceGithubApi({ repository, token, fetchImpl = globalThis.fetch }) {
  if (repository !== SOURCE_REPOSITORY || typeof token !== 'string' || !token || typeof fetchImpl !== 'function') {
    throw new Error('Maintenance GitHub API context is invalid.');
  }
  const baseUrl = 'https://api.github.com/repos/' + SOURCE_REPOSITORY;

  async function request(endpoint, { method = 'GET', body, allowNotFound = false } = {}) {
    let response;
    try {
      response = await fetchImpl(baseUrl + endpoint, {
        method,
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error('Maintenance GitHub API request failed.');
    }
    if (allowNotFound && response.status === 404) return null;
    if (response.status < 200 || response.status >= 300) {
      throw new Error('Maintenance GitHub API returned HTTP ' + response.status + '.');
    }
    let text;
    try { text = await response.text(); } catch { throw new Error('Maintenance GitHub API response is invalid.'); }
    if (text.length > 16 * 1024 * 1024) throw new Error('Maintenance GitHub API response exceeded its limit.');
    try { return JSON.parse(text); } catch { throw new Error('Maintenance GitHub API returned invalid JSON.'); }
  }

  function refPath(branch) {
    return '/git/ref/heads/' + branch.split('/').map(encodeURIComponent).join('/');
  }

  return {
    async listOpenMaintenance(base) {
      if (base !== SOURCE_BRANCH) throw new Error('Maintenance review base is invalid.');
      return request('/pulls?state=open&base=' + encodeURIComponent(base) + '&per_page=100&page=1');
    },
    async listPullRequests(branch, base) {
      const owner = SOURCE_REPOSITORY.split('/')[0];
      const endpoint = '/pulls?state=all&head=' + encodeURIComponent(owner + ':' + branch) +
        '&base=' + encodeURIComponent(base) + '&per_page=100&page=1';
      return request(endpoint);
    },
    async getBranch(branch) {
      const ref = await request(refPath(branch), { allowNotFound: true });
      if (!ref) return null;
      if (ref.ref !== 'refs/heads/' + branch || !SHA_PATTERN.test(ref.object?.sha || '')) {
        throw new Error('GitHub returned an invalid branch reference.');
      }
      return { sha: ref.object.sha.toLowerCase() };
    },
    async getCommit(sha) {
      if (!SHA_PATTERN.test(sha || '')) throw new Error('GitHub commit lookup is invalid.');
      return request('/git/commits/' + sha);
    },
    async getTree(sha) {
      if (!SHA_PATTERN.test(sha || '')) throw new Error('GitHub tree lookup is invalid.');
      return request('/git/trees/' + sha + '?recursive=1');
    },
    async createBranchCommit(plan) {
      const baseCommit = await request('/git/commits/' + plan.baseSha);
      if (!SHA_PATTERN.test(baseCommit.tree?.sha || '')) throw new Error('GitHub base tree is invalid.');
      const entries = [];
      for (const file of plan.files) {
        const blob = await request('/git/blobs', {
          method: 'POST', body: { content: file.content, encoding: 'utf-8' },
        });
        if (!SHA_PATTERN.test(blob.sha || '') || blob.sha !== expectedBlobSha(file.content)) {
          throw new Error('GitHub created an unexpected maintenance blob.');
        }
        entries.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const tree = await request('/git/trees', {
        method: 'POST', body: { base_tree: baseCommit.tree.sha, tree: entries },
      });
      if (!SHA_PATTERN.test(tree.sha || '')) throw new Error('GitHub created an invalid maintenance tree.');
      const identity = { name: 'github-actions[bot]', email: '41898282+github-actions[bot]@users.noreply.github.com' };
      const commit = await request('/git/commits', {
        method: 'POST',
        body: {
          message: 'chore: prepare ' + plan.kind + ' maintenance preview\n\nBase: ' + plan.baseSha +
            '\nPatch-SHA256: ' + plan.patchSha256,
          tree: tree.sha,
          parents: [plan.baseSha],
          author: identity,
          committer: identity,
        },
      });
      if (!SHA_PATTERN.test(commit.sha || '')) throw new Error('GitHub created an invalid maintenance commit.');
      const reference = await request('/git/refs', {
        method: 'POST',
        body: { ref: 'refs/heads/' + plan.branch, sha: commit.sha },
      });
      if (reference.ref !== 'refs/heads/' + plan.branch || reference.object?.sha !== commit.sha) {
        throw new Error('GitHub created an unexpected maintenance branch.');
      }
      return { sha: commit.sha.toLowerCase() };
    },
  };
}
