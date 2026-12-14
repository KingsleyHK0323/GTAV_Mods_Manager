// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Adapt the pinned App UI to the offline sample fixture. No native bridge is imported.

import { createDesktopFixture } from './desktop-fixture.mjs';

const params = new URLSearchParams(globalThis.location?.search ?? '');
const language = params.get('lang') === 'zh-TW' ? 'zh-TW' : 'en';
const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
const fixture = createDesktopFixture({ language, theme, firstRun: true });

export function invoke(command, args = {}) {
  return fixture.invoke(command, args ?? {});
}
