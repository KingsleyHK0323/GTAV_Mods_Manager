// OpenAI-Codex
// Resolve a trusted repository item before using the shared project field and state checks.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { GitHubApiClient, buildAutomationTask, runProjectSync } from './community-automation.mjs';
import { SOURCE_REPOSITORY } from './release-dispatch/release-dispatch.mjs';
import { BASE_REF, BRANCH, SOURCE_ID, checkSource, checkCurrentHead } from './release-dispatch/source-policy.mjs';

function checkedNumber(value) {
  if ((typeof value !== 'string' && typeof value !== 'number') || !/^[1-9]\d{0,9}$/.test(String(value)) ||
      Number(value) > 2147483647) throw new Error('Invalid issue or pull request number.');
  return Number(value);
}

function mergedHere(pull) {
  return pull?.merged === true && pull.state === 'closed' && typeof pull.merged_at === 'string' &&
    Number.isFinite(Date.parse(pull.merged_at)) && pull.base?.ref === BRANCH &&
    pull.base.repo?.full_name === SOURCE_REPOSITORY && pull.base.repo.id === SOURCE_ID;
}

function selectItem(event, env) {
  checkSource(event, env);
  if (env.GITHUB_REF !== BASE_REF) throw new Error('Unexpected target branch.');
  if (env.GITHUB_EVENT_NAME === 'workflow_dispatch') {
    const { kind, number, mode } = event.inputs ?? {};
    if (!['issue', 'merged-pr'].includes(kind) || !['verify', 'sync'].includes(mode)) {
      throw new Error('Invalid project operation.');
    }
    return { kind, number: checkedNumber(number), mode };
  }
  if (env.GITHUB_EVENT_NAME === 'issues' && ['opened', 'reopened', 'closed'].includes(event.action)) {
    return { kind: 'issue', number: checkedNumber(event.issue?.number), mode: 'sync' };
  }
  if (env.GITHUB_EVENT_NAME === 'pull_request_target' && event.action === 'closed' && mergedHere(event.pull_request)) {
    return { kind: 'merged-pr', number: checkedNumber(event.pull_request.number), mode: 'sync' };
  }
  throw new Error('Unsupported project event.');
}

export async function reconcileProject({ event, env, client }) {
  const { kind, number, mode } = selectItem(event, env);
  const manual = env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  const options = buildAutomationTask('project', event, env).options;
  if (mode === 'sync' && !options.enabled) throw new Error('Project sync is disabled or lacks a token.');
  await checkCurrentHead(client, env);

  // Validate repository, type and node identity on every read, including downstream rechecks.
  const identities = new Map();
  async function getIssue(candidate) {
    const n = checkedNumber(candidate);
    const issue = await client.getIssue(n);
    if (issue?.number !== n || issue.pull_request || typeof issue.node_id !== 'string' || !issue.node_id ||
        issue.repository_url !== 'https://api.github.com/repos/' + SOURCE_REPOSITORY ||
        !['open', 'closed'].includes(issue.state) ||
        (identities.has(n) && identities.get(n) !== issue.node_id)) {
      throw new Error('Issue identity or state changed.');
    }
    identities.set(n, issue.node_id);
    return issue;
  }
  async function getPullRequest(n) {
    if (n !== number) throw new Error('Unexpected pull request number.');
    const pull = await client.getPullRequest(n);
    if (pull?.number !== n || !mergedHere(pull) || typeof pull.node_id !== 'string' || !pull.node_id ||
        (identities.has(n) && identities.get(n) !== pull.node_id)) {
      throw new Error('Expected a merged pull request targeting Source_Code.');
    }
    identities.set(n, pull.node_id);
    return pull;
  }
  async function getClosingIssues(n) {
    if (n !== number) throw new Error('Unexpected closing reference.');
    const references = await client.getClosingIssues(n);
    return references.filter(link => link?.repository?.nameWithOwner === SOURCE_REPOSITORY &&
      typeof link.id === 'string' && link.id && Number.isSafeInteger(link.number) && link.number > 0);
  }

  let selected;
  let eligible = 0;
  if (kind === 'issue') {
    const issue = await getIssue(number);
    if (!manual && issue.node_id !== event.issue.node_id) throw new Error('Issue no longer matches the event.');
    selected = { name: 'issues', action: issue.state === 'closed' ? 'closed' : 'opened', issue };
    eligible = 1;
  } else {
    const pull = await getPullRequest(number);
    if (!manual && pull.node_id !== event.pull_request.node_id) throw new Error('PR no longer matches the event.');
    selected = { name: 'pull_request_target', action: 'closed', pull_request: pull };
    if (mode === 'verify') {
      for (const link of await getClosingIssues(number)) {
        const issue = await getIssue(link.number);
        if (issue.node_id === link.id && issue.state === 'closed') eligible++;
      }
    }
  }

  if (mode === 'verify') return { status: 'verified-source', kind, number, eligible, writes: 0 };
  const checkedClient = {
    getIssue, getPullRequest, getClosingIssues,
    getProjectStatusField: (...args) => client.getProjectStatusField(...args),
    findProjectItem: (...args) => client.findProjectItem(...args),
    async addProjectItem(...args) {
      await checkCurrentHead(client, env);
      return client.addProjectItem(...args);
    },
    async updateProjectStatus(...args) {
      await checkCurrentHead(client, env);
      return client.updateProjectStatus(...args);
    },
  };
  const result = await runProjectSync(checkedClient, { ...options, event: selected });
  if (!['updated', 'already-current', 'no-linked-issues'].includes(result.status)) {
    throw new Error('Project state or configuration could not be confirmed.');
  }
  return { ...result, kind, number };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const env = process.env;
    const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
    const client = new GitHubApiClient({
      repository: SOURCE_REPOSITORY, token: env.GITHUB_TOKEN, projectsToken: env.GTAVMM_PROJECTS_TOKEN,
    });
    console.log(JSON.stringify(await reconcileProject({ event, env, client })));
  } catch {
    console.error('Project verification or sync stopped. Check the source item, branch and project settings.');
    process.exitCode = 1;
  }
}
