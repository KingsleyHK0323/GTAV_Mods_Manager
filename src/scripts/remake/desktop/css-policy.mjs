// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Only inlined data URLs may remain in the opaque-origin desktop stylesheet.

export function assertInlineCssAssets(css) {
  if (typeof css !== 'string') throw new TypeError('Compiled CSS must be text.');
  const urls = [...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi)]
    .map((match) => (match[1] ?? match[2] ?? match[3] ?? '').trim());
  if (urls.some((url) => !url.startsWith('data:'))) {
    throw new Error('The desktop stylesheet contains a non-inline asset URL.');
  }
  return urls.length;
}
