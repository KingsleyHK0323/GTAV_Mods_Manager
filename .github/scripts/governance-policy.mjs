// OpenAI-Codex
// Compare a supplied snapshot offline. No GitHub requests, mutations, or credential access.
import { fileURLToPath } from 'node:url';

const REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
const BRANCH = 'Source_Code';
const CHECK = 'build-and-test (windows-latest)';
const ACTIONS_APP = 15368;
const OWNER = '@KingsleyHK0323';
const PATHS = ['/.github/', '/Cargo.toml', '/Cargo.lock', '/crates/', '/packages/'];

function routingMatches(text) {
  if (typeof text !== 'string') return undefined;
  const rules = text.split(/\r?\n/).map(line => line.trim())
    .filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/));
  // Compare the complete policy. An extra, later rule can override an earlier owner.
  return rules.length === PATHS.length && PATHS.every(path =>
    rules.some(rule => rule.length === 2 && rule[0] === path && rule[1] === OWNER));
}

export function compareGovernanceSettings(snapshot) {
  const { repository, branch, protection, codeOwners } = snapshot ?? {};
  if (repository?.full_name !== REPOSITORY || repository.default_branch !== BRANCH ||
      branch?.name !== BRANCH || typeof branch.commit?.sha !== 'string' ||
      !/^[0-9a-f]{40}$/.test(branch.commit.sha)) {
    throw new Error('Expected the target repository and its Source_Code revision.');
  }
  const results = {};
  function check(key, actual, expected = true) {
    results[key] = typeof actual !== 'boolean' ? 'unknown' : actual === expected ? 'pass' : 'gap';
  }
  function scanning(key, status) {
    check(key, ['enabled', 'disabled'].includes(status) ? status === 'enabled' : undefined);
  }
  const security = repository.security_and_analysis;
  scanning('secretScanning', security?.secret_scanning?.status);
  scanning('pushProtection', security?.secret_scanning_push_protection?.status);
  check('branchProtected', branch.protected);
  const required = protection?.required_status_checks;
  check('strictChecks', required?.strict);
  const matching = Array.isArray(required?.checks)
    ? required.checks.filter(entry => entry?.context === CHECK) : undefined;
  check('requiredActionsCheck', matching && matching.length === 1 && matching[0].app_id === ACTIONS_APP);
  check('forcePushBlocked', protection?.allow_force_pushes?.enabled, false);
  check('deletionsBlocked', protection?.allow_deletions?.enabled, false);
  check('adminsCovered', protection?.enforce_admins?.enabled);
  const sameRevision = codeOwners?.revision === branch.commit.sha;
  check('ownerRoutes', sameRevision ? routingMatches(codeOwners?.text) : undefined);
  check('ownerWriteAccess', sameRevision ? codeOwners?.ownerHasWriteAccess : undefined);
  // A single owner cannot provide an independent approval on their own pull request.
  const approvals = protection?.required_pull_request_reviews;
  const requiredReview = approvals === null ? false : approvals?.require_code_owner_reviews;
  check('independentReviewIfRequired', requiredReview === false ? true
    : requiredReview === true && sameRevision ? codeOwners?.independentOwnerAvailable : undefined);

  const counts = { pass: 0, gap: 0, unknown: 0 };
  for (const result of Object.values(results)) counts[result]++;
  return { repository: REPOSITORY, branch: BRANCH, revision: branch.commit.sha, results, counts };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    let input = '';
    for await (const chunk of process.stdin.setEncoding('utf8')) {
      input += chunk;
      if (input.length > 1024 * 1024) throw new Error('Oversized snapshot.');
    }
    const report = compareGovernanceSettings(JSON.parse(input));
    console.log(JSON.stringify(report, null, 2));
    if (report.counts.gap || report.counts.unknown) process.exitCode = 1;
  } catch {
    console.error('Invalid or incomplete repository snapshot.');
    process.exitCode = 2;
  }
}
