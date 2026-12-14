// Candidate route helpers for localized documentation and preview links.
// OpenAI-Codex
// OpenAI-Codex_Responsible: Website

export function docsHref(basePath, locale, slug = "") {
  const base = basePath.endsWith("/") ? basePath : basePath + "/";
  if (slug === "demo" && locale !== "en" && locale !== "zh-TW") {
    return base + "demo/?lang=" + encodeURIComponent(locale);
  }
  const prefix = locale === "en" ? "en/" : "";
  return base + prefix + slug + (slug && !slug.endsWith("/") ? "/" : "");
}

export function desktopPreviewHref(basePath, locale) {
  const base = basePath.endsWith("/") ? basePath : basePath + "/";
  const appLanguage = locale === "zh-TW" ? "zh-TW" : "en";
  const route = appLanguage === "en" ? "en/desktop/" : "desktop/";
  return base + route + "?lang=" + encodeURIComponent(appLanguage);
}
