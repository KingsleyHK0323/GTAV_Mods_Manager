// OpenAI-Codex_Release & DevOps Manager
// All installer identities and GitHub replies are in-memory fixtures.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  collectDraftAssets, createGithubApi, prepareDraftRelease, reviewSource, selectDraftRelease,
} from './prepare-release.mjs';

const repository = 'KingsleyHK0323/GTAV_Mods_Manager';
const owner = 'KingsleyHK0323';
const commit = 'a'.repeat(40);
const tag = 'review-' + commit;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async file => (await readFile(new URL(file, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
const fixture = name => {
  const data = Buffer.from('Synthetic ' + name);
  return { name, size: data.length, sha256: sha256(data), data };
};
const groups = {
  titles: [fixture('CHANGELOG-COMMITS.md')],
  nsis: [fixture('GTAV Mods Setup.exe')],
  deb: [fixture('GTAV.deb')],
  dmg: [fixture('GTAV.dmg')],
  linux: [fixture('gtavmm-app-linux.tar.gz')],
  'installers-windows': [fixture('GTAV.msi'), fixture('GTAV Setup.exe')],
};
const notesDigest = groups.titles[0].sha256;
const collect = (overrides = {}, review = true, digest = notesDigest) =>
  collectDraftAssets('memory', digest, review, async (directory, extensions, strict) => {
    const key = path.basename(directory);
    if (key !== 'installers-windows') assert.equal(strict, true);
    const files = overrides[key] ?? groups[key];
    for (const item of files) assert.ok(extensions.includes(path.extname(item.name)));
    return files;
  });

test('owner-only dispatch requires the exact protected source, switch and complete SHA', () => {
  const env = {
    GH_REPOSITORY: repository, GITHUB_REPOSITORY: repository, GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_REF: 'refs/heads/Source_Code', GITHUB_REF_PROTECTED: 'true', GITHUB_ACTOR: owner,
    GITHUB_TRIGGERING_ACTOR: owner, ENABLE_REVIEW_DRAFT: 'true', EXPECTED_SHA: commit, GITHUB_SHA: commit,
  };
  assert.equal(reviewSource(env), commit);
  for (const key of Object.keys(env)) assert.throws(() => reviewSource({ ...env, [key]: '' }), /explicit owner/);
  for (const change of [
    { GITHUB_ACTOR: 'external' }, { GITHUB_TRIGGERING_ACTOR: 'external' },
    { GITHUB_REF: 'refs/tags/v1.2.3' }, { GITHUB_REF_PROTECTED: 'false' },
    { EXPECTED_SHA: 'b'.repeat(40) }, { GITHUB_SHA: 'abc', EXPECTED_SHA: 'abc' },
    { GH_REPOSITORY: 'a/fork' }, { GITHUB_EVENT_NAME: 'pull_request' },
  ]) assert.throws(() => reviewSource({ ...env, ...change }), /explicit owner/);
});

test('three-platform review and stable Windows drafts both require the exact title attachment', async () => {
  const review = await collect();
  assert.deepEqual(review.map(asset => asset.name), [
    'GTAV.Mods.Setup.exe', 'GTAV.deb', 'GTAV.dmg', 'gtavmm-app-linux.tar.gz', 'CHANGELOG-COMMITS.md', 'SHA256SUMS-review.txt',
  ]);
  assert.equal(review.at(-1).data.toString(), review.slice(0, -1).map(a => a.sha256 + '  ' + a.name + '\n').join(''));
  const stable = await collect({}, false);
  assert.deepEqual(stable.map(asset => asset.name), ['GTAV.msi', 'GTAV.Setup.exe', 'SHA256SUMS-windows.txt', 'CHANGELOG-COMMITS.md']);
  for (const key of ['titles', 'nsis', 'deb', 'dmg', 'linux']) {
    await assert.rejects(collect({ [key]: [] }));
    await assert.rejects(collect({ [key]: [...groups[key], ...groups[key]] }));
  }
  await assert.rejects(collect({ linux: [fixture('unrelated.gz')] }));
  await assert.rejects(collect({ titles: [fixture('README.md')] }));
  await assert.rejects(collect({}, true, 'c'.repeat(64)));
  await assert.rejects(collect({}, false, 'c'.repeat(64)));
});

function mockRegistry(t) {
  const state = {
    branch: { name: 'Source_Code', protected: true, commit: { sha: commit } },
    refs: [], release: null, posts: [], assets: [], bytes: new Map(), reads: [],
  };
  t.mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const url = new URL(String(input));
    assert.ok(['api.github.com', 'uploads.github.com'].includes(url.hostname));
    const prefix = '/repos/' + repository;
    assert.ok(url.pathname.startsWith(prefix + '/'));
    const route = url.pathname.slice(prefix.length);
    const method = init.method ?? 'GET';
    assert.ok(['GET', 'POST'].includes(method));
    if (method === 'POST') {
      state.posts.push(route);
      if (route === '/releases') {
        assert.equal(state.release, null);
        const request = JSON.parse(init.body);
        assert.equal(request.tag_name, tag);
        assert.equal(request.target_commitish, commit);
        assert.equal(request.draft, true);
        assert.equal(request.prerelease, false);
        assert.equal(request.generate_release_notes, false);
        state.release = {
          ...request, id: 23, author: { login: 'github-actions[bot]' }, published_at: null,
          upload_url: 'https://uploads.github.com' + prefix + '/releases/23/assets{?name,label}',
        };
        return Response.json(state.release, { status: 201 });
      }
      assert.equal(url.hostname, 'uploads.github.com');
      assert.equal(route, '/releases/23/assets');
      const name = url.searchParams.get('name');
      assert.equal(state.assets.some(item => item.name === name), false);
      const item = { id: state.assets.length + 1, name, size: init.body.length, state: 'uploaded' };
      state.assets.push(item);
      state.bytes.set(item.id, init.body);
      return Response.json(item, { status: 201 });
    }
    if (route === '/branches/Source_Code') return Response.json(state.branch);
    if (route === '/git/matching-refs/tags/' + tag) return Response.json(state.refs);
    if (route === '/releases') return Response.json(state.release ? [state.release] : []);
    if (route === '/releases/23') return Response.json(state.release);
    if (route === '/releases/23/assets') return Response.json(state.assets);
    if (route.startsWith('/releases/assets/')) {
      const id = Number(route.split('/').at(-1));
      state.reads.push(id);
      return new Response(state.bytes.get(id));
    }
    throw new Error('Unexpected fixture route.');
  });
  const api = createGithubApi({ repository, commit, tag, reviewCommit: commit, token: 'fixture' });
  state.run = async () => prepareDraftRelease({ tag, expectedAssets: await collect(), reviewCommit: commit, api });
  return state;
}

test('review creates one draft, verifies all six assets, and retries entirely read-only', async t => {
  const state = mockRegistry(t);
  const result = await state.run();
  assert.equal(result.releaseId, 23);
  assert.deepEqual(state.posts, ['/releases', ...Array(6).fill('/releases/23/assets')]);
  assert.deepEqual(state.reads, [1, 2, 3, 4, 5, 6]);
  state.posts.length = 0;
  assert.equal((await state.run()).releaseId, 23);
  state.bytes.set(1, Buffer.alloc(state.bytes.get(1).length));
  await assert.rejects(state.run(), /contents do not match/);
  state.assets.pop();
  await assert.rejects(state.run(), /left untouched/);
  state.release.draft = false;
  await assert.rejects(state.run(), /draft state/);
  assert.deepEqual(state.posts, []);
});

test('no writes on stale source, lost protection, ref collision or unrelated existing draft', async t => {
  const state = mockRegistry(t);
  state.branch.commit.sha = 'f'.repeat(40);
  await assert.rejects(state.run(), /has moved/);
  state.branch.commit.sha = commit;
  state.branch.protected = false;
  await assert.rejects(state.run(), /no longer protected/);
  state.branch.protected = true;
  state.refs = [{ ref: 'refs/tags/' + tag }];
  await assert.rejects(state.run(), /occupied/);
  state.refs = [];
  state.release = { id: 23, tag_name: tag, draft: true, prerelease: false, target_commitish: commit };
  await assert.rejects(state.run(), /owner, target/);
  state.release = { ...state.release, tag_name: 'another', name: 'GTAV Mods Manager ' + tag };
  await assert.rejects(state.run(), /already targets/);
  assert.deepEqual(state.posts, []);
  assert.throws(() => selectDraftRelease([], tag));
  assert.throws(() => createGithubApi({ repository, token: 'fixture', commit, reviewCommit: commit, tag: 'v1.0.0' }));
});

test('both writers require the reviewed script hash, same-run artifacts, and read-only validation gates', async () => {
  const writer = await read('./prepare-release.mjs');
  const review = await read('../workflows/review-draft.yml');
  const stable = await read('../workflows/release.yml');
  const notes = await read('../workflows/release-notes-preview.yml');
  const builds = await read('../workflows/build-verification.yml');
  assert.match(review, /on:\n  workflow_dispatch:\n    inputs:\n      expected_sha:/);
  assert.match(review, /needs: \[authorize, test-gate, notes, platforms\]/);
  assert.equal(review.match(/vars\.GTAVMM_ENABLE_REVIEW_DRAFT == 'true'/g).length, 2);
  assert.equal(review.match(/github\.triggering_actor == github\.repository_owner/g).length, 2);
  assert.match(review, /uses: \.\/\.github\/workflows\/build-verification.yml/);
  assert.match(review, /cancel-in-progress: false/);
  for (const prefix of ['unsigned-nsis', 'unsigned-deb', 'unsigned-dmg', 'linux-executable']) {
    assert.ok(review.includes('download "' + prefix + '-$GITHUB_SHA"'));
  }
  assert.match(stable, /- "!v1\.0\.0-beta"/);
  assert.match(stable, /- build-windows\n      - notes/);
  assert.match(stable, /download installers-windows installers-windows/);
  assert.match(notes, /workflow_call:[\s\S]*notes_sha256:/);
  assert.match(builds, /workflow_call:[\s\S]*pull_request:[\s\S]*push:/);
  for (const [workflow, key] of [[review, 'draft'], [stable, 'publish-release']]) {
    const job = workflow.split('\n  ' + key + ':\n')[1];
    assert.match(workflow, /uses: \.\/\.github\/workflows\/ci.yml/);
    assert.match(workflow, /uses: \.\/\.github\/workflows\/release-notes-preview.yml/);
    assert.equal(workflow.match(/contents: write/g).length, 1);
    assert.match(job, /actions: read\n      contents: write/);
    assert.match(job, /gh run download "\$GITHUB_RUN_ID"/);
    assert.match(job, /needs\.notes\.outputs\.notes_sha256/);
    assert.ok(job.includes(sha256(writer) + '  $writer" | sha256sum --check --strict\n          node "$writer"'));
    assert.doesNotMatch(job, /checkout@|npm |cargo |git (?:push|tag)|gh release|--clobber|workflow_run|pull_request_target/);
    assert.equal((job.match(/uses:/g) ?? []).length, 1);
    assert.match(job, /uses: actions\/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce/);
  }
  assert.doesNotMatch(writer, /draft:\s*false|method:\s*['"](?:PUT|PATCH|DELETE)['"]|\/git\/refs['"]/);
});
