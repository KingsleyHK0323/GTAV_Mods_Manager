// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Build a self-contained document for the opaque-origin preview iframe.

export const DESKTOP_PREVIEW_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src data:',
  'font-src data:',
  "connect-src 'none'",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

const SAFETY_BOOTSTRAP = String.raw`(() => {
  const params = new URLSearchParams(location.search);
  const language = params.get('lang') === 'zh-TW' ? 'zh-TW' : 'en';
  const chinese = language === 'zh-TW';
  const notice = document.getElementById('preview-safety-note');
  const copy = chinese
    ? '純記憶體預覽：不會存取檔案或連線。條款、安裝與其他按鈕只影響暫存範例，不會記錄接受、寫入檔案、啟用 AI 或保存憑證。'
    : 'Memory-only preview: no files or network. Terms, install, and other buttons change only this sample; they do not record acceptance, write files, enable AI, or store credentials.';
  document.documentElement.lang = language;
  document.documentElement.dir = 'ltr';
  notice.textContent = copy;

  const block = (message) => Promise.reject(new DOMException(message, 'NotAllowedError'));
  try {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: false,
      get: () => Object.freeze({ writeText: () => block(copy) }),
    });
  } catch {}
  try {
    Object.defineProperty(window, 'open', { configurable: false, value: () => null });
  } catch {}
  window.fetch = () => block(copy);
  window.XMLHttpRequest = class {
    open() { throw new DOMException(copy, 'NetworkError'); }
    send() { throw new DOMException(copy, 'NetworkError'); }
  };
  window.WebSocket = class { constructor() { throw new DOMException(copy, 'NetworkError'); } };
  window.EventSource = class { constructor() { throw new DOMException(copy, 'NetworkError'); } };

  const isSecret = (input) => {
    const label = input.labels ? Array.from(input.labels, (item) => item.textContent || '').join(' ') : '';
    const identifyingText = [input.type, input.name, input.id, input.placeholder,
      input.getAttribute('aria-label'), label].join(' ');
    return input.type.toLowerCase() === 'password' || /api[\s_-]*key|access[\s_-]*token|secret|credential/i.test(identifyingText);
  };
  const disableSecrets = (scope) => {
    if (scope instanceof HTMLInputElement && isSecret(scope)) {
      scope.value = '';
      scope.disabled = true;
      scope.autocomplete = 'off';
      scope.setAttribute('aria-disabled', 'true');
    }
    if (scope.querySelectorAll) {
      for (const input of scope.querySelectorAll('input')) disableSecrets(input);
    }
  };
  disableSecrets(document);
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'childList') for (const node of record.addedNodes) disableSecrets(node);
      if (record.type === 'attributes' && record.target instanceof HTMLInputElement) disableSecrets(record.target);
    }
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['type', 'name', 'id', 'placeholder', 'aria-label'],
  });
  document.addEventListener('beforeinput', (event) => {
    if (event.target instanceof HTMLInputElement && isSecret(event.target)) {
      event.preventDefault();
      event.target.value = '';
      event.target.disabled = true;
    }
  }, true);
  document.addEventListener('click', (event) => {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    const href = anchor?.getAttribute('href') || '';
    if (anchor && /^(?:https?:|\/\/|mailto:|ftp:|data:)/i.test(href)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notice.textContent = copy;
    }
  }, true);
  document.addEventListener('submit', (event) => event.preventDefault(), true);
})();`;

function escapeScriptEndTag(source) {
  return source.replace(/<\/script/gi, '<\\/script');
}

export function renderDesktopPreviewDocument(bundle) {
  if (typeof bundle !== 'string' || !bundle.trim()) throw new TypeError('A bundled App script is required.');
  const bootstrap = escapeScriptEndTag(SAFETY_BOOTSTRAP);
  const appBundle = escapeScriptEndTag(bundle);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${DESKTOP_PREVIEW_CSP}">
  <meta http-equiv="Permissions-Policy" content="clipboard-read=(), clipboard-write=()">
  <title>GTAV Mods Manager memory-only desktop preview</title>
  <style>
    html, body { width: 100%; min-width: 0; height: 100%; min-height: 0; margin: 0; overflow: hidden; }
    body { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100vh; height: 100dvh; }
    #preview-safety-note { position: sticky; inset-block-start: 0; z-index: 2147483647; padding: 8px 12px; border-block-end: 1px solid #b8c7d6; background: #fff7ed; color: #3b2511; font: 12px/1.5 system-ui, sans-serif; }
    #root { position: relative; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; }
    html body #root > .app { height: 100%; min-height: 0; }
    #root .fullscreen,
    #root .drawer-backdrop,
    #root .modal-backdrop,
    #root .toast { position: absolute; }
  </style>
</head>
<body>
  <div id="preview-safety-note" role="note" aria-live="polite"></div>
  <script>${bootstrap}</script>
  <div id="root"></div>
  <script>${appBundle}</script>
</body>
</html>`;
}
