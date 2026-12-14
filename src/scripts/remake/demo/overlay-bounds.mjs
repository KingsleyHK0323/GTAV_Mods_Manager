// OpenAI-Codex
// OpenAI-Codex_Responsible: Website

export function getOverlayViewportBounds(rect, viewportWidth, viewportHeight, minTop = 0) {
  const width = Number.isFinite(viewportWidth) ? Math.max(0, viewportWidth) : 0;
  const height = Number.isFinite(viewportHeight) ? Math.max(0, viewportHeight) : 0;
  const left = Math.max(0, Math.min(width, rect.left));
  const right = Math.max(left, Math.min(width, rect.right));
  const top = Math.min(height, Math.max(0, minTop, rect.top));
  const bottom = Math.max(top, Math.min(height, rect.bottom));
  return { left, top, width: right - left, height: bottom - top };
}
