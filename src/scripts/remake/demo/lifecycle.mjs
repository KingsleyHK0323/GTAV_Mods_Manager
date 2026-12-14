// Page lifecycle helpers for the standalone memory-only preview.
// OpenAI-Codex

export function shouldDisposeDemoOnPageHide(event) {
  return event?.persisted !== true;
}
