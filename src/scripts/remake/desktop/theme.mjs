// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Theme selection stays in the current iframe and is never persisted.

function selectedTheme() {
  return new URLSearchParams(globalThis.location?.search ?? '').get('theme') === 'dark' ? 'dark' : 'light';
}

function resolvedTheme(preference) {
  if (preference === 'dark' || preference === 'light') return preference;
  return globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(preference) {
  document.documentElement.setAttribute('data-theme', resolvedTheme(preference));
}

export function applyStartupTheme(preference = 'system') {
  const selected = selectedTheme();
  applyTheme(preference === 'system' ? selected : preference);
}
