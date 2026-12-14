// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Static website shell and demo lifecycle. This module makes no network requests.

import { mountDemo } from "../demo/index.mjs";
import { LEGAL_COPY } from "./legal.mjs";
import {
  LEGAL_LOCALES,
  LEGAL_SECTION_KEYS,
  LOCALE_NAMES,
  DESKTOP_PREVIEW_LABELS,
  SUPPORTED_LOCALES,
  bannerAlt,
  directionFor,
  languageHref,
  legalTitles,
  messages,
  resolveLocale,
} from "./i18n.mjs";
import { localeFromCurrentUrl, renderNotFound } from "./not-found.mjs";
import { desktopPreviewHref as buildDesktopPreviewHref, docsHref as buildDocsHref } from "./routes.mjs";

const REPO_RELEASES = "https://github.com/KingsleyHK0323/GTAV_Mods_Manager/releases";
const PROJECT_REPO = "https://github.com/KingsleyHK0323/GTAV_Mods_Manager";
const PROJECT_PROFILE = "https://github.com/KingsleyHK0323";
const DISCORD = "https://discord.gg/aaUQVJeCgC";
const EMAIL = "mailto:kingsleygithub@outlook.com";
const OFFICIAL_PAGES = "https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages";
const OFFICIAL_PRIVACY = "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";
const FOOTER_COPY = Object.freeze({
  "zh-TW": ["專案儲存庫", "託管資訊", "GitHub 隱私聲明"],
  en: ["Project repository", "Hosting information", "GitHub privacy statement"],
  "zh-CN": ["项目仓库", "托管信息", "GitHub 隐私声明"],
  ja: ["プロジェクトリポジトリ", "ホスティング情報", "GitHub のプライバシーに関する声明"],
  ko: ["프로젝트 저장소", "호스팅 정보", "GitHub 개인정보 보호정책"],
  es: ["Repositorio del proyecto", "Información del alojamiento", "Declaración de privacidad de GitHub"],
  fr: ["Dépôt du projet", "Informations sur l’hébergement", "Déclaration de confidentialité de GitHub"],
  de: ["Projekt-Repository", "Informationen zum Hosting", "GitHub-Datenschutzerklärung"],
  it: ["Repository del progetto", "Informazioni sull’hosting", "Informativa sulla privacy di GitHub"],
  "pt-BR": ["Repositório do projeto", "Informações de hospedagem", "Declaração de privacidade do GitHub"],
  ru: ["Репозиторий проекта", "Информация о хостинге", "Заявление GitHub о конфиденциальности"],
  pl: ["Repozytorium projektu", "Informacje o hostingu", "Oświadczenie GitHub o ochronie prywatności"],
  nl: ["Projectrepository", "Hostinginformatie", "Privacyverklaring van GitHub"],
  tr: ["Proje deposu", "Barındırma bilgileri", "GitHub gizlilik bildirimi"],
  id: ["Repositori proyek", "Informasi hosting", "Pernyataan privasi GitHub"],
  vi: ["Kho dự án", "Thông tin lưu trữ", "Tuyên bố quyền riêng tư của GitHub"],
  th: ["คลังโครงการ", "ข้อมูลการโฮสต์", "คำชี้แจงความเป็นส่วนตัวของ GitHub"],
  ar: ["مستودع المشروع", "معلومات الاستضافة", "بيان الخصوصية لدى GitHub"],
});

let activeDemoDispose = null;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function basePath() {
  return location.pathname === "/GTAV_Mods_Manager" || location.pathname.startsWith("/GTAV_Mods_Manager/")
    ? "/GTAV_Mods_Manager/"
    : "/";
}

function docsHref(locale, slug = "") {
  return buildDocsHref(basePath(), locale, slug);
}

function resolvePageLocale() {
  const resolved = resolveLocale(location.search);
  if (resolved.requested === null && /(?:^|\/)en(?:\/|$)/.test(location.pathname)) {
    return Object.freeze({ locale: "en", requested: null, unsupported: false });
  }
  return resolved;
}

function getCopy(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new RangeError("Unsupported website locale: " + locale);
  return messages[locale];
}

function localeSelect(locale) {
  return '<label class="language-picker"><span>' + escapeHtml(messages[locale].languageLabel) +
    '</span><select id="site-language" aria-label="' + escapeHtml(messages[locale].languageLabel) + '">' +
    SUPPORTED_LOCALES.map((code) => '<option value="' + code + '"' + (locale === code ? " selected" : "") + ">" +
      escapeHtml(LOCALE_NAMES[code]) + "</option>").join("") + "</select></label>";
}

function renderLegalSectionLinks(locale) {
  if (LEGAL_LOCALES.includes(locale)) {
    return LEGAL_SECTION_KEYS.map((key) =>
      '<a href="#legal-' + key + '">' + escapeHtml(legalTitles[locale][key]) + "</a>",
    ).join("");
  }
  return LEGAL_SECTION_KEYS.map((key) => {
    const label = escapeHtml(legalTitles[locale][key]);
    const english = basePath() + "?lang=en#legal-" + key;
    const traditional = basePath() + "?lang=zh-TW#legal-" + key;
    return '<div class="legal-language-row"><strong>' + label + '</strong><span><a href="' + english +
      '">English</a><a href="' + traditional + '" lang="zh-TW">繁體中文</a></span></div>';
  }).join("");
}

function buildSite(locale, unsupportedNotice) {
  const t = getCopy(locale);
  const logo = basePath() + "assets/app-icon.jpg";
  const banner = basePath() + "assets/social-preview.jpg";
  const heroTitle = locale === "zh-TW"
    ? escapeHtml(t.heroTitle).replace("管理", '<span class="keep-word">管理</span>')
    : escapeHtml(t.heroTitle);
  const langWarning = unsupportedNotice
    ? '<p class="language-warning" role="status">' + escapeHtml(t.unsupportedLanguage) + "</p>"
    : "";
  const legalNotice = LEGAL_LOCALES.includes(locale)
    ? ""
    : '<p class="legal-availability">' + escapeHtml(t.legalAvailability) + "</p>";
  const desktopRoute = buildDesktopPreviewHref(basePath(), locale);
  return '<a class="skip-link" href="#main-content">' + escapeHtml(t.skip) + "</a>" +
    '<header class="site-header"><a class="brand" href="' + basePath() + '?lang=' + encodeURIComponent(locale) + '">' +
    '<img src="' + logo + '" width="38" height="38" alt="" decoding="async"><span>GTAV Mods Manager</span></a>' +
    '<nav class="site-nav" aria-label="' + escapeHtml(t.navFlow) + '"><a href="#workflow">' + escapeHtml(t.navFlow) +
    '</a><a href="#support">' + escapeHtml(t.navModes) + '</a><a href="#guides">' + escapeHtml(t.navGuides) +
    '</a><a href="#legal">' + escapeHtml(t.navLegal) + "</a></nav>" + localeSelect(locale) + "</header>" +
    langWarning +
    '<div id="main-content" class="site-main-content" tabindex="-1"><section class="hero-section"><div class="hero-copy"><p class="eyebrow">' + escapeHtml(t.eyebrow) +
    '</p><h1>' + heroTitle + '</h1><p class="hero-lead">' + escapeHtml(t.heroLead) +
    '</p><div class="hero-actions"><a class="button button-primary" href="' + REPO_RELEASES + '" target="_blank" rel="noopener noreferrer">' +
    escapeHtml(t.heroRelease) + '</a><a class="button button-secondary" href="#interactive-demo">' + escapeHtml(t.heroDemo) +
    '</a></div><p class="hero-fineprint">' + escapeHtml(t.unofficial) + '</p></div><figure class="hero-visual"><img src="' + banner +
    '" width="1730" height="909" alt="' + escapeHtml(bannerAlt[locale]) + '" decoding="async" fetchpriority="high"></figure></section>' +
    '<section class="not-content demo-stage section-wrap" id="interactive-demo" aria-labelledby="demo-stage-title"><div class="section-heading demo-stage-heading">' +
    '<div><h2 id="demo-stage-title">' + escapeHtml(t.workspaceTitle) +
    '</h2></div><div class="demo-stage-actions"><a class="text-link" href="' + docsHref(locale, "demo") + '">' +
    escapeHtml(t.heroDemo) + '</a><a class="button button-secondary" href="' + desktopRoute + '">' +
    escapeHtml(DESKTOP_PREVIEW_LABELS[locale]) + '</a></div></div><div id="demo-root" class="not-content"></div></section>' +
    '<section class="workflow-section section-wrap" id="workflow"><div class="section-heading"><div><p class="eyebrow">' +
    escapeHtml(t.navFlow) + '</p><h2>' + escapeHtml(t.workflowTitle) + '</h2><p>' + escapeHtml(t.workflowLead) + '</p></div></div>' +
    '<ol class="workflow-line"><li><span>01</span><div><h3>' + escapeHtml(t.tabLegacy) + '</h3><p>' + escapeHtml(t.detailLegacy) +
    '</p></div></li><li><span>02</span><div><h3>' + escapeHtml(t.tabLspdfr) + '</h3><p>' + escapeHtml(t.detailLspdfr) +
    '</p></div></li><li><span>03</span><div><h3>' + escapeHtml(t.tabRestricted) + '</h3><p>' + escapeHtml(t.detailRestricted) +
    '</p></div></li></ol></section>' +
    '<section class="support-section section-wrap" id="support"><div class="section-heading"><div><p class="eyebrow">' +
    escapeHtml(t.navModes) + '</p><h2>' + escapeHtml(t.supportTitle) + '</h2><p>' + escapeHtml(t.supportBody) + '</p></div>' +
    '<a class="button button-secondary" href="' + docsHref(locale, "release-status") + '">' + escapeHtml(t.releaseDetails) + '</a></div>' +
    '<div class="support-strip"><div><span class="mode-mark mode-legacy"></span><strong>' + escapeHtml(t.tabLegacy) +
    '</strong><p>' + escapeHtml(t.detailLegacy) + '</p></div><div><span class="mode-mark mode-lspdfr"></span><strong>' +
    escapeHtml(t.tabLspdfr) + '</strong><p>' + escapeHtml(t.detailLspdfr) + '</p></div><div><span class="mode-mark mode-restricted"></span><strong>' +
    escapeHtml(t.tabRestricted) + '</strong><p>' + escapeHtml(t.detailRestricted) + '</p></div></div>' +
    '<div class="release-detail"><div><strong>' + escapeHtml(t.releaseGuide) + '</strong><p>' + escapeHtml(t.dialogBody) +
    '</p></div><a class="text-link" href="' + REPO_RELEASES + '" target="_blank" rel="noopener noreferrer">' +
    escapeHtml(t.releaseDetails) + '</a></div></section>' +
    '<section class="guides-section section-wrap" id="guides"><div class="section-heading"><div><p class="eyebrow">' +
    escapeHtml(t.navGuides) + '</p><h2>' + escapeHtml(t.guidesTitle) + '</h2><p>' + escapeHtml(t.guidesLead) + '</p></div></div>' +
    '<p class="doc-language-note">' + escapeHtml(t.docsLanguageNotice) + '</p><div class="guide-links">' +
    '<a href="' + docsHref(locale, "quick-start") + '"><span>01</span><strong>' + escapeHtml(t.quickStart) + '</strong><span aria-hidden="true">↗</span></a>' +
    '<a href="' + docsHref(locale, "release-status") + '"><span>02</span><strong>' + escapeHtml(t.releaseGuide) + '</strong><span aria-hidden="true">↗</span></a>' +
    '<a href="' + docsHref(locale, "supported-modes") + '"><span>03</span><strong>' + escapeHtml(t.modesGuide) + '</strong><span aria-hidden="true">↗</span></a>' +
    '<a href="' + docsHref(locale, "privacy") + '"><span>04</span><strong>' + escapeHtml(t.privacyGuide) + '</strong><span aria-hidden="true">↗</span></a>' +
    '<a href="' + docsHref(locale, "demo") + '"><span>05</span><strong>' + escapeHtml(t.legalGuide) + '</strong><span aria-hidden="true">↗</span></a>' +
    '</div></section>' +
    '<section class="legal-section section-wrap" id="legal"><div class="section-heading"><div><p class="eyebrow">' +
    escapeHtml(t.navLegal) + '</p><h2>' + escapeHtml(t.legalTitle) + '</h2><p>' + escapeHtml(t.legalDraft) + '</p></div>' +
    '<div class="legal-date"><span>' + escapeHtml(t.lastUpdated) + '</span><strong>2026-12-13</strong></div></div>' +
    legalNotice + '<nav class="legal-index" aria-label="' +
    escapeHtml(t.navLegal) + '">' + renderLegalSectionLinks(locale) + '</nav><div id="legal-sections"></div></section>' +
    '<section class="contact-section section-wrap" id="contact"><div><p class="eyebrow">' + escapeHtml(t.contactTitle) +
    '</p><h2>' + escapeHtml(t.contactTitle) + '</h2><p>' + escapeHtml(t.contactLead) + '</p></div>' +
    '<div class="contact-links"><a href="' + PROJECT_PROFILE + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t.githubProfile) + '</a>' +
    '<a href="' + DISCORD + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t.discord) + '</a>' +
    '<a href="' + EMAIL + '">' + escapeHtml(t.email) + '</a></div></section></div>' +
    '<footer class="site-footer"><div class="footer-primary"><a class="brand" href="' + basePath() + '?lang=' + encodeURIComponent(locale) + '"><img src="' + logo +
    '" width="32" height="32" alt="" loading="lazy"><span>GTAV Mods Manager</span></a><span>' + escapeHtml(t.copyright) +
    '</span><p>' + escapeHtml(t.unofficial) + '</p></div><div class="footer-links"><strong>' + escapeHtml(t.navLegal) +
    '</strong>' + renderLegalSectionLinks(locale) + '</div><div class="footer-links"><strong>' + escapeHtml(t.navGuides) +
    '</strong><a href="#guides">' + escapeHtml(t.navGuides) + '</a><a href="' + docsHref(locale, "demo") +
    '">' + escapeHtml(t.legalGuide) + '</a><a href="' + REPO_RELEASES + '" target="_blank" rel="noopener noreferrer">' +
    escapeHtml(t.heroRelease) + '</a><a href="' + PROJECT_REPO + '" target="_blank" rel="noopener noreferrer">' +
    escapeHtml(FOOTER_COPY[locale][0]) + '</a></div><div class="footer-links"><strong>' +
    escapeHtml(FOOTER_COPY[locale][1]) + '</strong><a href="' + OFFICIAL_PAGES +
    '" target="_blank" rel="noopener noreferrer">GitHub Pages</a><a href="' + OFFICIAL_PRIVACY +
    '" target="_blank" rel="noopener noreferrer">' + escapeHtml(FOOTER_COPY[locale][2]) + '</a></div></footer>';
}

function renderLegal(locale) {
  const target = document.getElementById("legal-sections");
  if (!target) return;
  target.replaceChildren();
  if (!LEGAL_LOCALES.includes(locale)) return;
  for (const key of LEGAL_SECTION_KEYS) {
    const article = document.createElement("article");
    article.className = "legal-article";
    article.id = "legal-" + key;
    const heading = document.createElement("h3");
    heading.textContent = legalTitles[locale][key];
    article.append(heading);
    const content = LEGAL_COPY[locale][key];
    const paragraphs = content.paragraphs;
    for (const text of paragraphs) {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      article.append(paragraph);
    }
    if (content?.list) {
      const list = document.createElement("ul");
      for (const item of content.list) {
        const li = document.createElement("li");
        li.textContent = item;
        list.append(li);
      }
      article.append(list);
    }
    if (key === "copyright") {
      const licenseLinks = document.createElement("p");
      const contentLicense = document.createElement("a");
      contentLicense.href = docsHref(locale, "licenses");
      contentLicense.textContent = "CC BY-NC-SA 4.0";
      const sourceLicense = document.createElement("a");
      sourceLicense.href = docsHref(locale, "licenses");
      sourceLicense.textContent = "PolyForm Noncommercial 1.0.0";
      licenseLinks.append(contentLicense, document.createTextNode(" · "), sourceLicense);
      article.append(licenseLinks);
    }
    target.append(article);
  }
}

function updateMetadata(locale) {
  const t = messages[locale];
  document.documentElement.lang = locale;
  document.documentElement.dir = directionFor(locale);
  document.title = t.heroTitle + " — GTAV Mods Manager";
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = t.heroLead;
  const image = document.querySelector('meta[property="og:image"]');
  if (image) image.content = new URL(basePath() + "assets/social-preview.jpg", location.origin).href;
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = new URL(location.pathname, location.origin).href;
}

function mountSite(locale, unsupportedNotice = false, focusLanguage = false) {
  if (activeDemoDispose) activeDemoDispose();
  const shell = document.getElementById("site-shell");
  if (!shell) return;
  shell.innerHTML = buildSite(locale, unsupportedNotice);
  renderLegal(locale);
  updateMetadata(locale);
  const demoRoot = document.getElementById("demo-root");
  if (demoRoot) activeDemoDispose = mountDemo(demoRoot, { locale });
  const selector = document.getElementById("site-language");
  selector?.addEventListener("change", () => {
    const href = languageHref(location.href, selector.value);
    history.pushState(null, "", href);
    mountSite(selector.value, false, true);
  });
  if (focusLanguage) document.getElementById("site-language")?.focus({ preventScroll: true });
}

function applyUrlLocale() {
  const page = document.getElementById("not-found") ? "not-found" : "site";
  const resolved = page === "not-found" ? localeFromCurrentUrl() : resolvePageLocale();
  if (page === "not-found") {
    if (activeDemoDispose) activeDemoDispose();
    renderNotFound(document.getElementById("not-found"), resolved.locale, resolved.unsupported);
  }
  else mountSite(resolved.locale, resolved.unsupported);
}

applyUrlLocale();
window.addEventListener("popstate", applyUrlLocale);
