// OpenAI-Codex
// OpenAI-Codex_Responsible: Website

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getMessages, SUPPORTED_LOCALES } from '../src/scripts/remake/demo/messages.mjs';
import { getAppPolicyCopy } from '../src/scripts/remake/demo/app-policy.mjs';
import { getOverlayViewportBounds } from '../src/scripts/remake/demo/overlay-bounds.mjs';

test('preview overlays stay inside the visible preview and below sticky navigation', () => {
	assert.deepEqual(
		getOverlayViewportBounds({ left: -20, top: 30, right: 430, bottom: 900 }, 390, 844, 72),
		{ left: 0, top: 72, width: 390, height: 772 },
	);
	assert.deepEqual(
		getOverlayViewportBounds({ left: 24, top: 180, right: 360, bottom: 600 }, 390, 844, 64),
		{ left: 24, top: 180, width: 336, height: 420 },
	);
	assert.deepEqual(
		getOverlayViewportBounds({ left: -80, top: -500, right: 300, bottom: -20 }, 390, 844, 60),
		{ left: 0, top: 60, width: 300, height: 0 },
	);
});

test('all 18 preview locales provide the review-draft status and accessible demo copy', () => {
	assert.equal(SUPPORTED_LOCALES.length, 18);
	for (const locale of SUPPORTED_LOCALES) {
		const copy = getMessages(locale);
		assert.ok(copy.policyDraftStatus, `${locale} policy status`);
		assert.ok(copy.policyDraftStatus.length > 12, `${locale} policy status is informative`);
		assert.ok(copy.demoBadge, `${locale} memory-only badge`);
	}
});

test('virtual App policy preview contains the current seven terms and six privacy summaries', () => {
	for (const locale of ['en', 'zh-TW']) {
		assert.equal(getAppPolicyCopy(locale, 'terms').length, 7, `${locale} terms count`);
		assert.equal(getAppPolicyCopy(locale, 'privacy').length, 6, `${locale} privacy count`);
	}
	const privacy = getAppPolicyCopy('en', 'privacy').map(([, text]) => text).join(' ');
	assert.match(privacy, /size-based rotation/);
	assert.match(privacy, /checked when logging or reading/);
	assert.doesNotMatch(privacy, /clears itself every three days/i);
	assert.equal(getAppPolicyCopy('ja', 'terms'), null, 'Full App policy text remains limited to its two source languages.');
});

test('redesigned landing page removes Starlight duplicate title, footer, and skip link', async () => {
	const [zhHome, enHome, title, skip, footer, layout] = await Promise.all([
		readFile(new URL('../src/content/docs/index.mdx', import.meta.url), 'utf8'),
		readFile(new URL('../src/content/docs/en/index.mdx', import.meta.url), 'utf8'),
		readFile(new URL('../src/components/SitePageTitle.astro', import.meta.url), 'utf8'),
		readFile(new URL('../src/components/SiteSkipLink.astro', import.meta.url), 'utf8'),
		readFile(new URL('../src/components/DocsFooter.astro', import.meta.url), 'utf8'),
		readFile(new URL('../src/components/RemakeHome.astro', import.meta.url), 'utf8'),
	]);
	assert.doesNotMatch(zhHome, /^hero:/m);
	assert.doesNotMatch(enHome, /^hero:/m);
	assert.match(title, /!isRemakeLanding/);
	assert.match(skip, /!isRemakeLanding/);
	assert.match(footer, /!isRemakeLanding/);
	assert.match(layout, /nav\.sidebar/);
	assert.match(layout, /\.main-frame/);
	assert.match(layout, /padding: 0 !important/);
	assert.equal((layout.match(/class="skip-link"/g) ?? []).length, 1, 'One visible custom skip link is rendered on the homepage.');
});

test('integrated preview repositions overlays and mobile navigation on scroll and resize', async () => {
	const [demo, styles] = await Promise.all([
		readFile(new URL('../src/scripts/remake/demo/index.mjs', import.meta.url), 'utf8'),
		readFile(new URL('../src/styles/desktop-demo.css', import.meta.url), 'utf8'),
	]);
	assert.match(demo, /window\.addEventListener\("scroll", syncOverlayBounds, true\)/);
	assert.match(demo, /window\.addEventListener\("resize", syncOverlayBounds\)/);
	assert.match(demo, /getOverlayViewportBounds\(rect/);
	assert.match(demo, /panel\.style\.position = "fixed"/);
	assert.match(styles, /\.demo-overlay \{ position: fixed/);
	assert.match(styles, /\.demo-drawer \{ position: absolute/);
	assert.match(styles, /\.demo-env-badge \{ display: inline-flex/);
});

test('website workflow excludes pull requests from Pages setup, artifact upload, and deployment', async () => {
	const workflow = await readFile(new URL('../.github/workflows/site-build.yml', import.meta.url), 'utf8');
	const guard = /if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/GTAV_Mods_Manager_Website'/g;
	assert.equal([...workflow.matchAll(guard)].length, 3);
	assert.match(workflow, /npm ci --ignore-scripts/);
	assert.match(workflow, /npm audit --audit-level=high/);
});
