// OpenAI-Codex
// Interactive, memory-only GTAV Mods Manager interface preview.

import {
  LOCALE_NAMES,
  SAMPLE_TRANSLATIONS,
  SUPPORTED_LOCALES,
  getDirection,
  getMessages,
  resolveLocale,
} from "./messages.mjs";
import { getAppPolicyCopy } from "./app-policy.mjs";
import { getOverlayViewportBounds } from "./overlay-bounds.mjs";

const SAMPLE_ROOTS = Object.freeze({
  "legacy-sp": "E:\\GTAV\\",
  "legacy-lspdfr": "E:\\GTAV\\",
  "fivem-client": "C:\\Sample\\FiveM.app\\",
});

const PACKAGE_SAMPLES = Object.freeze({
  collision: {
    name: "Vehicle Pack Conflict Demo",
    kind: "ZIP",
    conflict: true,
    protected: false,
    failure: false,
    files: [
      ["vehicles.meta", "mods\\update\\update.rpf\\common\\data\\levels\\gta5\\"],
      ["carcols.meta", "mods\\update\\update.rpf\\common\\data\\"],
      ["sample_vehicle.yft", "mods\\update\\x64\\dlcpacks\\sample_pack\\dlc.rpf\\x64\\levels\\gta5\\vehicles.rpf\\"],
    ],
  },
  clean: {
    name: "Winter Livery Sample",
    kind: "ASI",
    conflict: false,
    protected: false,
    failure: false,
    files: [
      ["winter_livery.asi", "scripts\\winter_livery.asi"],
      ["winter_livery.ini", "scripts\\winter_livery.ini"],
    ],
  },
  protected: {
    name: "Protected File Sample",
    kind: "ASI",
    conflict: false,
    protected: true,
    failure: false,
    files: [["GTA5.exe", "GTA5.exe"]],
  },
  failure: {
    name: "Install Failure Sample",
    kind: "ZIP",
    conflict: false,
    protected: false,
    failure: true,
    files: [["sample_readme.txt", "scripts\\sample_readme.txt"]],
  },
});

const BASE_MODS = Object.freeze([
  { id: 1, name: "Menyoo PC Trainer", kind: "ASI", status: "Active", page: "legacy-sp", installed: "2026-12-08", path: "mods\\update\\x64\\dlcpacks\\menyooStuff\\dlc.rpf", source: "", notes: "Sample mod entry." },
  { id: 2, name: "ScriptHookV", kind: "DLL", status: "Disabled", page: "legacy-sp", installed: "2026-12-05", path: "dinput8.dll", source: "", notes: "" },
  { id: 3, name: "HeapAdjuster", kind: "ASI", status: "Active", page: "legacy-sp", installed: "2026-11-29", path: "HeapAdjuster.asi", source: "", notes: "" },
  { id: 4, name: "Packfile Limit Adjuster", kind: "ASI", status: "Active", page: "legacy-sp", installed: "2026-11-28", path: "PackfileLimitAdjuster.asi", source: "", notes: "" },
  { id: 5, name: "Ultimate Backup", kind: "DLL", status: "Active", page: "legacy-lspdfr", installed: "2026-12-02", path: "Plugins\\LSPDFR\\UltimateBackup.dll", source: "", notes: "" },
  { id: 6, name: "Stop The Ped", kind: "DLL", status: "Disabled", page: "legacy-lspdfr", installed: "2026-11-21", path: "Plugins\\LSPDFR\\StopThePed.dll", source: "", notes: "" },
  { id: 7, name: "Vehicle Textures Sample", kind: "ASSET", status: "Active", page: "fivem-client", installed: "2026-12-04", path: "plugins\\sample_textures\\", source: "", notes: "" },
  { id: 8, name: "Sample Audio Pack", kind: "ASSET", status: "Disabled", page: "fivem-client", installed: "2026-11-25", path: "plugins\\sample_audio\\", source: "", notes: "" },
]);

const DEFAULT_LINKS = Object.freeze([
  { id: 1, category: null, name: "Menyoo PC Trainer · sample", url: "https://mods.example.invalid/menyoo", notes: "Fictional general bookmark; never opened." },
  { id: 2, category: "mod_setup", name: "Script Hook V Setup · sample", url: "https://mods.example.invalid/setup", notes: "Fictional setup reference; verify real requirements in the App release." },
  { id: 3, category: "lspdfr", name: "LSPDFR Callout Guide · sample", url: "https://mods.example.invalid/lspdfr-guide", notes: "Fictional LSPDFR reference; never opened." },
]);

const LINK_CATEGORIES = Object.freeze(["general", "mod_setup", "lspdfr"]);
const LINK_CATEGORY_LABELS = Object.freeze({
  general: "linkTabGeneral",
  mod_setup: "linkTabSetup",
  lspdfr: "linkTabLspdfr",
});
export const ACTIVITY_EVENT_TYPES = Object.freeze(["install", "uninstall", "enable", "disable", "restore"]);
const ACTIVITY_EVENT_LABELS = Object.freeze({
  install: "eventTypeInstall",
  uninstall: "eventTypeUninstall",
  enable: "eventTypeEnable",
  disable: "eventTypeDisable",
  restore: "eventTypeRestore",
});

const RECYCLE_SAMPLES = Object.freeze([
  { id: 9, name: "Stop The Ped Sample", kind: "DLL", page: "legacy-lspdfr", installed: "Sample", path: "Plugins\\LSPDFR\\StopThePed.dll", source: "", notes: "Restorable fictional sample." },
]);

const DIAGNOSTIC_SAMPLES = Object.freeze([
  "12:04 · Sample profile loaded · no App log was read",
  "12:05 · Sample install preview completed · no file was written",
]);

const iconPaths = Object.freeze({
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
  translate: '<path d="m5 8 6 6m-7 0 6-6 2-3M2 5h12M7 2h1"/><path d="M14 21l5-11 5 11m-8-4h6"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7"/>',
  tool: '<path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 12l-3-3 3.7-2.7Z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  undo: '<path d="M3 7v6h6M4 13a8 8 0 1 0 2-6"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/>',
  trash: '<path d="M3 6h18m-2 0-1 14H6L5 6m4 0V4h6v2m-5 4v6m4-6v6"/>',
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
  })[character]);
}

function svg(name, extraClass) {
  return '<svg class="demo-icon' + (extraClass ? " " + extraClass : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    (iconPaths[name] || iconPaths.info) + "</svg>";
}

export function transitionModStatus(status) {
  if (status === "Disabled") return "Active";
  if (status === "Active") return "Disabled";
  return status;
}

export function createDemoState(locale) {
  return {
    locale: resolveLocale(locale),
    appLanguage: locale === "en" ? "en" : "zh-TW",
    theme: "light",
    mode: "legacy",
    sub: "mods",
    section: "workspace",
    menuOpen: false,
    search: "",
    filter: "all",
    tab: "mods",
    mods: BASE_MODS.map((mod) => ({ ...mod })),
    profiles: [
      { name: "Story Mode", members: [1, 3, 4] },
      { name: "LSPDFR Patrol", members: [2, 5, 6] },
    ],
    activeProfile: "Story Mode",
    links: DEFAULT_LINKS.map((link) => ({ ...link })),
    linkCategory: "general",
    editingLink: null,
    linkExportPreview: false,
    profileExportPreview: false,
    recycleBin: RECYCLE_SAMPLES.map((entry) => ({ ...entry })),
    recycleExpanded: false,
    diagnosticEntries: [...DIAGNOSTIC_SAMPLES],
    diagnosticExportPreview: false,
    events: [
      { action: "install", name: "Menyoo PC Trainer", time: "12:05", resultKey: "demoBadge" },
      { action: "enable", name: "HeapAdjuster", time: "11:42", resultKey: "demoBadge" },
    ],
    undoStack: [],
    modal: null,
    returnFocusKey: null,
    confirmUninstall: false,
    packageChoice: "collision",
    acknowledgeDemo: false,
    detailNotes: "",
    profileName: "",
    linkName: "",
    linkUrl: "",
    linkNotes: "",
    translationTarget: resolveLocale(locale),
    translated: false,
    converterPreview: false,
    editorText: "[General]\\nLoadOnStartup = true\\n",
    editorResult: "",
    hashText: "GTAV Mods Manager sample text",
    hashResult: "",
    activityTab: "events",
    eventFilter: "all",
    termsTab: "terms",
    onboardingFound: true,
    versionSampleShown: false,
    toastKey: "",
    toastTimer: 0,
  };
}

function modePage(state) {
  if (state.mode === "fivem") return "fivem-client";
  return state.sub === "lspdfr" ? "legacy-lspdfr" : "legacy-sp";
}

function routeTitle(state, t) {
  if (state.section === "settings") return t("settingsTitle");
  if (state.section === "profiles") return t("profileTitle");
  if (state.section === "translation") return t("translationTitle");
  if (state.section === "activity") return t("activityTitle");
  if (state.section === "links") return t("linksTitle");
  if (state.section === "tools") return t("toolsTitle");
  if (state.section === "converter") return t("converterTitle");
  if (state.mode === "fivem") return t("fivem") + " · " + t("client");
  if (state.sub === "lspdfr") return t("lspdfr") + " · " + t("legacy");
  return t("title");
}

function routeBreadcrumb(state, t) {
  if (state.section !== "workspace") return routeTitle(state, t);
  if (state.section === "converter") return t("fivem") + " / " + t("converter");
  if (state.mode === "fivem") return t("fivem") + " / " + t("client");
  return t("legacy") + " / " + (state.sub === "lspdfr" ? t("lspdfr") : t("spMods"));
}

function makeButton(action, label, className, focusKey, extraAttributes) {
  return '<button type="button" class="' + className + '" data-action="' + action +
    '" data-focus-key="' + focusKey + '"' + (extraAttributes ? " " + extraAttributes : "") +
    ">" + escapeHtml(label) + "</button>";
}

function navLeaf(state, mode, sub, key, label, t) {
  const isActive = state.section === "workspace" && state.mode === mode && state.sub === sub;
  return '<button type="button" class="demo-sub-button' + (sub === "lspdfr" ? " demo-lspdfr" : "") +
    '" data-action="route" data-section="workspace" data-mode="' + mode + '" data-sub="' + sub +
    '" data-active="' + String(isActive) + '" aria-current="' + (isActive ? "page" : "false") +
    '" data-focus-key="nav-' + key + '">' + escapeHtml(label) + "</button>";
}

function navMode(state, mode, label, t, locked) {
  const active = state.section === "workspace" && state.mode === mode;
  if (locked) {
    return '<div class="demo-mode-group demo-locked" data-active="false">' +
      '<button type="button" class="demo-mode-button" disabled title="' + escapeHtml(t("comingSoon")) +
      '" aria-describedby="enhanced-lock-reason">' + svg("lock") + "<span>" + escapeHtml(label) +
      '</span><span class="demo-coming">' + escapeHtml(t("comingSoon")) +
      '</span></button><span id="enhanced-lock-reason" class="demo-sr-only">' + escapeHtml(t("comingSoon")) +
      "</span></div>";
  }
  return '<div class="demo-mode-group" data-mode="' + mode + '" data-active="' + String(active) + '">' +
    '<button type="button" class="demo-mode-button" data-action="route" data-section="workspace" data-mode="' +
    mode + '" data-sub="' + (mode === "legacy" ? "mods" : "client") + '" aria-current="' +
    (active && state.sub !== "lspdfr" ? "page" : "false") + '" data-focus-key="nav-mode-' + mode +
    '"><span class="demo-mode-dot"></span><span>' + escapeHtml(label) + "</span></button>";
}

function footerLink(state, section, key, label, iconName) {
  const active = state.section === section;
  return '<button type="button" class="demo-footer-link" data-action="route" data-section="' + section +
    '" data-active="' + String(active) + '" aria-current="' + (active ? "page" : "false") +
    '" data-focus-key="nav-' + section + '">' + svg(iconName) + "<span>" + escapeHtml(label) + "</span></button>";
}

function renderSidebar(state, t) {
  const legacyActive = state.section === "workspace" && state.mode === "legacy";
  const fivemActive = state.section === "workspace" && state.mode === "fivem";
  return '<aside class="demo-sidebar" data-open="' + String(state.menuOpen) + '" aria-label="' + escapeHtml(t("menu")) + '">' +
    '<div class="demo-brand"><span class="demo-brand-mark" aria-hidden="true">V</span><span class="demo-brand-copy"><strong>' +
    escapeHtml(t("brand")) + '</strong><small>v1.0.0 <span>· win-x64</span></small></span>' +
    (state.menuOpen ? '<button type="button" class="demo-sidebar-close" data-action="menu" data-focus-key="menu-close" aria-label="' +
      escapeHtml(t("close")) + '">' + svg("close") + '</button>' : "") + '</div>' +
    '<nav class="demo-nav" aria-label="' + escapeHtml(t("menu")) + '">' +
    '<div class="demo-nav-group">' + navMode(state, "legacy", t("legacy"), t, false) +
    '<div class="demo-subnav" data-expanded="' + String(legacyActive) + '">' +
    navLeaf(state, "legacy", "mods", "sp", t("spMods"), t) +
    navLeaf(state, "legacy", "lspdfr", "lspdfr", t("lspdfr"), t) +
    "</div></div>" +
    navMode(state, "enhanced", t("enhanced"), t, true) +
    '<div class="demo-nav-group">' + navMode(state, "fivem", t("fivem"), t, false) +
    '<div class="demo-subnav" data-expanded="' + String(fivemActive) + '">' +
    navLeaf(state, "fivem", "client", "client", t("client"), t) +
    '<button type="button" class="demo-sub-button demo-unavailable" disabled title="' + escapeHtml(t("serverUnavailable")) +
    '" aria-describedby="server-lock-reason" data-focus-key="nav-server">' + escapeHtml(t("server")) +
    '<span class="demo-coming">' + escapeHtml(t("comingSoon")) + '</span></button>' +
    '<span id="server-lock-reason" class="demo-sr-only">' + escapeHtml(t("serverUnavailable")) + "</span>" +
    '<button type="button" class="demo-sub-button" data-action="route" data-section="converter" data-active="' +
    String(state.section === "converter") + '" aria-current="' + (state.section === "converter" ? "page" : "false") +
    '" data-focus-key="nav-converter">' + escapeHtml(t("converter")) + "</button>" +
    "</div></div></nav>" +
    '<div class="demo-sidebar-foot">' +
    footerLink(state, "tools", "tools", t("tools"), "tool") +
    footerLink(state, "profiles", "profiles", t("profiles"), "layers") +
    footerLink(state, "translation", "translation", t("translation"), "translate") +
    footerLink(state, "activity", "activity", t("activity"), "activity") +
    footerLink(state, "links", "links", t("links"), "link") +
    footerLink(state, "settings", "settings", t("settings"), "settings") +
    "</div></aside>";
}

function renderTopbar(state, t) {
  const breadcrumb = routeBreadcrumb(state, t);
  return '<header class="demo-topbar">' +
    '<button type="button" class="demo-menu-button" data-action="menu" data-focus-key="menu" aria-label="' +
    escapeHtml(t("menu")) + '" aria-expanded="' + String(state.menuOpen) + '">' + svg("menu") + "</button>" +
    '<div class="demo-crumb" aria-current="location">' + escapeHtml(breadcrumb) + "</div>" +
    '<span class="demo-env-badge">' + svg("info") + "<span>" + escapeHtml(t("demoBadge")) + "</span></span>" +
    (state.undoStack.length ? makeButton("undo", t("undo"), "demo-undo-topbar", "topbar-undo", "") : "") +
    '<label class="demo-search">' + svg("search") +
    '<input type="search" data-field="search" data-focus-key="search" value="' + escapeHtml(state.search) +
    '" placeholder="' + escapeHtml(t("search")) + '" aria-label="' + escapeHtml(t("search")) + '">' +
    "</label></header>";
}

function pageHead(title, subtitle, actions) {
  return '<div class="demo-page-head"><div><h2>' + escapeHtml(title) + '</h2><p>' +
    escapeHtml(subtitle) + "</p></div>" + (actions ? '<div class="demo-head-actions">' + actions + "</div>" : "") + "</div>";
}

function statCard(label, value, tone) {
  return '<div class="demo-stat" data-tone="' + (tone || "") + '"><span>' + escapeHtml(label) +
    "</span><strong>" + escapeHtml(value) + "</strong></div>";
}

function statusKey(status) {
  if (status === "Active") return "active";
  if (status === "Disabled") return "disabled";
  return "uninstalled";
}

function visibleMods(state) {
  const page = modePage(state);
  return state.mods.filter((mod) => {
    if (mod.page !== page) return false;
    if (state.filter !== "all" && statusKey(mod.status) !== state.filter) return false;
    const query = state.search.trim().toLocaleLowerCase(state.locale);
    return !query || (mod.name + " " + mod.kind + " " + mod.path).toLocaleLowerCase(state.locale).includes(query);
  });
}

function modRow(mod, t) {
  const status = statusKey(mod.status);
  const detailLabel = t("details") + ": " + mod.name;
  return "<tr>" +
    '<td data-label="' + escapeHtml(t("mod")) + '"><div class="demo-mod-name">' + escapeHtml(mod.name) + '</div><div class="demo-mod-type">.' +
    escapeHtml(mod.kind.toLowerCase()) + "</div></td>" +
    '<td data-label="' + escapeHtml(t("status")) + '"><span class="demo-pill" data-status="' + status + '"><span class="demo-status-dot"></span>' +
    escapeHtml(t(status)) + "</span></td>" +
    '<td data-label="' + escapeHtml(t("date")) + '" class="demo-mono">' + escapeHtml(mod.installed) + "</td>" +
    '<td data-label="' + escapeHtml(t("root")) + '" class="demo-path demo-mono">' + escapeHtml(SAMPLE_ROOTS[mod.page] + mod.path) + "</td>" +
    '<td data-label="' + escapeHtml(t("source")) + '" class="demo-source">' + (mod.source ? escapeHtml(mod.source) : "—") + "</td>" +
    '<td data-label="' + escapeHtml(t("actions")) + '" class="demo-row-actions"><button type="button" class="demo-details-button" data-action="details" data-id="' +
    mod.id + '" data-focus-key="mod-details-' + mod.id + '" aria-label="' + escapeHtml(detailLabel) + '">' +
    svg("info") + "<span>" + escapeHtml(t("details")) + "</span></button></td></tr>";
}

function renderHistory(state, t, mods, events = state.events) {
  if (!events.length) {
    const message = state.events.length ? t("noMatchingEvents") : t("empty");
    return '<div class="demo-empty">' + svg("activity") + "<p>" + escapeHtml(message) + "</p></div>";
  }
  return '<div class="demo-table-wrap"><table class="demo-table"><thead><tr><th scope="col">' +
    escapeHtml(t("event")) + '</th><th scope="col">' + escapeHtml(t("mod")) + '</th><th scope="col">' +
    escapeHtml(t("time")) + '</th><th scope="col">' + escapeHtml(t("result")) +
    "</th></tr></thead><tbody>" + events.slice().reverse().map((event) =>
      "<tr><td>" + escapeHtml(t(ACTIVITY_EVENT_LABELS[event.action] || event.action)) + "</td><td>" + escapeHtml(event.name) +
      '</td><td class="demo-mono">' + escapeHtml(event.time) + "</td><td>" +
      escapeHtml(t(event.resultKey || "demoBadge")) + "</td></tr>",
    ).join("") + "</tbody></table></div>";
}

function renderWorkspace(state, t) {
  const mods = visibleMods(state);
  const allPageMods = state.mods.filter((mod) => mod.page === modePage(state));
  const activeCount = allPageMods.filter((mod) => mod.status === "Active").length;
  const disabledCount = allPageMods.filter((mod) => mod.status === "Disabled").length;
  const title = routeTitle(state, t);
  const action = state.section === "converter" ? "" : makeButton("install-open", t("install"), "demo-primary-button", "install-open", "");
  const pageSubtitle = state.mode === "fivem" ? t("fivemClientSubtitle") :
    state.sub === "lspdfr" ? t("lspdfrSubtitle") : t("subtitle");
  const tabs = '<div class="demo-page-tabs" role="tablist" aria-label="' + escapeHtml(t("installedMods")) + '">' +
    '<button type="button" role="tab" id="mods-tab" aria-controls="mods-panel" tabindex="' + (state.tab === "mods" ? "0" : "-1") + '" aria-selected="' + String(state.tab === "mods") + '" data-active="' +
    String(state.tab === "mods") + '" data-action="tab" data-tab="mods" data-focus-key="tab-mods">' +
    escapeHtml(t("installedMods")) + '</button><button type="button" role="tab" id="history-tab" aria-controls="mods-panel" tabindex="' + (state.tab === "history" ? "0" : "-1") + '" aria-selected="' +
    String(state.tab === "history") + '" data-active="' + String(state.tab === "history") +
    '" data-action="tab" data-tab="history" data-focus-key="tab-history">' + escapeHtml(t("history")) + "</button></div>";
  let panelContent = "";
  if (state.tab === "history") {
    panelContent = renderHistory(state, t, mods);
  } else if (!mods.length) {
    panelContent = '<div class="demo-empty">' + svg("folder") + "<p>" +
      escapeHtml(state.search.trim() || state.filter !== "all" ? t("noResults") : t("empty")) + "</p></div>";
  } else {
    panelContent = '<div class="demo-table-wrap"><table class="demo-table"><thead><tr>' +
      '<th scope="col">' + escapeHtml(t("mod")) + '</th><th scope="col">' + escapeHtml(t("status")) +
      '</th><th scope="col">' + escapeHtml(t("date")) + '</th><th scope="col">' + escapeHtml(t("root")) +
      '</th><th scope="col">' + escapeHtml(t("source")) + '</th><th scope="col">' +
      escapeHtml(t("actions")) + "</th></tr></thead><tbody>" + mods.map((mod) => modRow(mod, t)).join("") +
      "</tbody></table></div>";
  }
  const filters = ["all", "active", "disabled", "uninstalled"].map((filter) =>
    '<button type="button" role="radio" aria-checked="' + String(state.filter === filter) +
    '" data-active="' + String(state.filter === filter) + '" data-action="filter" data-filter="' + filter +
    '" data-focus-key="filter-' + filter + '">' + escapeHtml(t(filter)) + "</button>",
  ).join("");
  const filterBar = '<div class="demo-filter-row"><div class="demo-filter-group" role="radiogroup" aria-label="' +
    escapeHtml(t("status")) + '">' + filters + "</div>" +
    '<span class="demo-count">' + escapeHtml(String(mods.length)) + " / " + escapeHtml(String(allPageMods.length)) + "</span></div>";
  return '<section class="demo-view">' +
    pageHead(title, pageSubtitle, action) +
    '<div class="demo-stats">' +
    statCard(t("installed"), String(allPageMods.length), "") +
    statCard(t("active"), String(activeCount), "accent") +
    statCard(t("disabled"), String(disabledCount), "") +
    statCard(t("review"), "0", "warn") +
    "</div>" + tabs + filterBar +
    '<section class="demo-panel" id="mods-panel" role="tabpanel" tabindex="0" aria-labelledby="' + (state.tab === "history" ? "history-tab" : "mods-tab") + '"><div class="demo-panel-head"><h2 id="mods-panel-title">' +
    escapeHtml(t("installedMods")) + '</h2><span class="demo-count">' + escapeHtml(t("demoBadge")) +
    "</span></div>" + panelContent + "</section>" +
    '<section class="demo-panel demo-panel-pad demo-recycle-panel"><div class="demo-panel-head"><h2>' + escapeHtml(t("recycleTitle")) +
    '</h2><span class="demo-count">' + escapeHtml(String(state.recycleBin.length)) + '</span></div><p>' +
    escapeHtml(t("cleanupPaused")) + '</p>' + makeButton("recycle-toggle", t("viewAll"), "demo-ghost-button", "recycle-toggle",
      'aria-expanded="' + String(state.recycleExpanded) + '"') +
    (state.recycleExpanded ? '<ul class="demo-link-list">' + (state.recycleBin.length ? state.recycleBin.map((entry) =>
      '<li class="demo-link-row"><div><strong>' + escapeHtml(entry.name) + '</strong><code>' + escapeHtml(entry.path) + '</code></div>' +
      makeButton("recycle-restore", t("restore"), "demo-ghost-button", "recycle-restore-" + entry.id, 'data-id="' + entry.id + '"') +
      '</li>',
    ).join("") : '<li class="demo-empty">' + escapeHtml(t("empty")) + '</li>') + '</ul>' : "") + '</section>' +
    '<p class="demo-page-note">' + svg("info") + "<span>" + escapeHtml(t("demoNote")) + "</span></p>" +
    "</section>";
}

function renderSettings(state, t) {
  const appLanguageOptions = ["zh-TW", "en"].map((locale) =>
    '<option value="' + locale + '"' + (state.appLanguage === locale ? " selected" : "") + ">" +
    escapeHtml(LOCALE_NAMES[locale]) + "</option>",
  ).join("");
  const versionResult = state.versionSampleShown
    ? '<p class="demo-inline-status" role="status">' + escapeHtml(t("versionSampleResult")) + "</p>"
    : "";
  return '<section class="demo-view">' + pageHead(t("settingsTitle"), t("memoryOnly"), "") +
    '<section class="demo-version-card"><div><span class="demo-eyebrow">' + escapeHtml(t("versionTitle")) +
    '</span><p>' + escapeHtml(t("versionSummary")) + '</p></div>' +
    makeButton("version-preview", t("checkVersion"), "demo-ghost-button", "version-preview", "") +
    versionResult + '</section><div class="demo-settings-grid">' +
    '<section class="demo-setting-card"><h2>' + escapeHtml(t("theme")) + '</h2><p>' +
    escapeHtml(t("system")) + '</p><label for="demo-theme" class="demo-sr-only">' + escapeHtml(t("theme")) +
    '</label><select id="demo-theme" data-field="theme" data-focus-key="theme">' +
    '<option value="light"' + (state.theme === "light" ? " selected" : "") + ">" + escapeHtml(t("light")) +
    '</option><option value="dark"' + (state.theme === "dark" ? " selected" : "") + ">" + escapeHtml(t("dark")) +
    '</option><option value="system"' + (state.theme === "system" ? " selected" : "") + ">" + escapeHtml(t("system")) +
    "</option></select></section>" +
    '<section class="demo-setting-card"><h2>' + escapeHtml(t("language")) + '</h2><p>' +
    escapeHtml(t("appLanguageNotice")) + '</p><label for="demo-app-language" class="demo-sr-only">' +
    escapeHtml(t("language")) + '</label><select id="demo-app-language" data-field="appLanguage" data-focus-key="app-language">' +
    appLanguageOptions + "</select></section>" +
    '<section class="demo-setting-card"><h2>' + escapeHtml(t("pathsTitle")) + '</h2><p>' +
    escapeHtml(t("pathsSummary")) + '</p>' + makeButton("info-open", t("details"), "demo-ghost-button", "settings-paths", 'data-panel="paths"') +
    "</section>" +
    '<section class="demo-setting-card"><h2>' + escapeHtml(t("aiTitle")) + '</h2><p>' +
    escapeHtml(t("aiSummary")) + '</p>' + makeButton("info-open", t("details"), "demo-ghost-button", "settings-ai", 'data-panel="ai"') +
    '</section><section class="demo-setting-card"><h2>' + escapeHtml(t("backup")) + '</h2><p>' +
    escapeHtml(t("developmentPending")) + '</p><span class="demo-pill demo-pill-muted">' +
    escapeHtml(t("comingSoon")) + "</span></section>" +
    '<section class="demo-setting-card"><h2>' + escapeHtml(t("promptsTitle")) + '</h2><p>' +
    escapeHtml(t("promptsSummary")) + '</p>' + makeButton("info-open", t("details"), "demo-ghost-button", "settings-prompts", 'data-panel="prompts"') +
    "</section></div><div class=\"demo-settings-previews\"><h2>" + escapeHtml(t("firstRunTitle")) + "</h2>" +
    makeButton("info-open", t("termsPreview"), "demo-ghost-button", "terms-preview", 'data-panel="terms"') +
    makeButton("info-open", t("onboardingPreview"), "demo-ghost-button", "onboarding-preview", 'data-panel="onboarding"') +
    '<p class="demo-page-note">' + svg("info") + "<span>" + escapeHtml(t("firstRunNotice")) + "</span></p></div></section>";
}

function renderProfiles(state, t) {
  const activeIndex = Math.max(0, state.profiles.findIndex((profile) => profile.name === state.activeProfile));
  const active = state.profiles[activeIndex];
  const profileRows = state.profiles.map((profile, index) => {
    const selected = index === activeIndex;
    const activeMembers = profile.members.filter((id) =>
      state.mods.some((mod) => mod.id === id && mod.status !== "Uninstalled"),
    ).length;
    return '<article class="demo-profile-row" data-active="' + String(selected) + '">' +
      '<span class="demo-profile-dot" aria-hidden="true"></span><div class="demo-profile-copy"><strong>' +
      escapeHtml(profile.name) + "</strong><small>" + escapeHtml(String(activeMembers)) + " · " +
      escapeHtml(t("installed")) + "</small></div>" +
      '<div class="demo-profile-controls">' +
      (selected ? '<span class="demo-profile-current">' + escapeHtml(t("activeProfile")) + "</span>" :
        makeButton("profile-activate", t("activate"), "demo-ghost-button", "profile-" + index, 'data-index="' + index + '"')) +
      makeButton("profile-remove", t("remove"), "demo-text-button", "profile-remove-" + index,
        'data-index="' + index + '" aria-label="' + escapeHtml(t("remove") + ": " + profile.name) + '"' +
        (state.profiles.length < 2 ? " disabled" : "")) + "</div></article>";
  }).join("");
  const memberRows = active ? state.mods.filter((mod) => mod.status !== "Uninstalled").map((mod) =>
    '<label class="demo-profile-member"><input type="checkbox" data-field="profileMember" data-profile="' +
    activeIndex + '" data-mod-id="' + mod.id + '" data-focus-key="member-' + mod.id + '"' +
    (active.members.includes(mod.id) ? " checked" : "") + '><span>' +
    escapeHtml(t("includeMod") + ": " + mod.name) + "</span></label>",
  ).join("") : '<p class="demo-empty">' + escapeHtml(t("empty")) + "</p>";
  const exportPreview = state.profileExportPreview
    ? '<pre class="demo-export-preview">' + escapeHtml(JSON.stringify(state.profiles, null, 2)) + '</pre><p class="demo-inline-status">' +
      escapeHtml(t("sampleExportNotice")) + "</p>"
    : "";
  return '<section class="demo-view">' + pageHead(t("profileTitle"), t("profileInfo"), "") +
    '<section class="demo-panel demo-panel-pad"><div class="demo-panel-head"><h2>' +
    escapeHtml(t("activeProfile")) + "</h2></div><div class=\"demo-profile-list\">" + profileRows + "</div>" +
    '<section class="demo-profile-members"><h3>' + escapeHtml(t("members")) + "</h3>" + memberRows + "</section>" +
    '<form class="demo-inline-form" data-form="profile"><label for="demo-profile-name">' +
    escapeHtml(t("newProfile")) + '</label><div><input id="demo-profile-name" type="text" maxlength="48" required value="' +
    escapeHtml(state.profileName) + '" data-field="profileName" data-focus-key="profile-name">' +
    '<button type="submit" class="demo-ghost-button" data-focus-key="profile-create">' +
    escapeHtml(t("create")) + "</button></div></form><div class=\"demo-profile-actions\">" +
    makeButton("profile-import", t("importSample"), "demo-ghost-button", "profile-import", "") +
    makeButton("profile-export", t("exportPreview"), "demo-ghost-button", "profile-export",
      'aria-expanded="' + String(state.profileExportPreview) + '"') + "</div>" + exportPreview +
    "</section></section>";
}

function renderTranslation(state, t) {
  const options = SUPPORTED_LOCALES.map((locale) =>
    '<option value="' + locale + '"' + (state.translationTarget === locale ? " selected" : "") + ">" +
    escapeHtml(LOCALE_NAMES[locale]) + "</option>",
  ).join("");
  const result = state.translated
    ? '<div class="demo-translation-result"><span>' + escapeHtml(t("output")) + "</span><strong>" +
      escapeHtml(SAMPLE_TRANSLATIONS[state.translationTarget]) + "</strong></div>"
    : "";
  return '<section class="demo-view">' + pageHead(t("translationTitle"), t("translationInfo"), "") +
    '<section class="demo-panel demo-panel-pad"><div class="demo-form-grid">' +
    '<label>' + escapeHtml(t("sourceText")) + '<input type="text" readonly value="Backup completed." aria-readonly="true"></label>' +
    '<label for="demo-translation-target">' + escapeHtml(t("targetLanguage")) +
    '<select id="demo-translation-target" data-field="translationTarget" data-focus-key="translation-target">' +
    options + "</select></label></div>" +
    makeButton("translation-preview", t("preview"), "demo-primary-button", "translation-preview", "") +
    result + '<p class="demo-inline-status" aria-live="polite">' +
    (state.translated ? escapeHtml(t("translationReady")) : escapeHtml(t("memoryOnly"))) + "</p></section></section>";
}

function renderConverter(state, t) {
  const preview = state.converterPreview
    ? '<section class="demo-tree-preview"><h2>' + escapeHtml(t("previewTree")) + '</h2><pre>sample_vehicle_resource/\\n├─ fxmanifest.lua\\n├─ data/\\n│  └─ vehicles.meta\\n└─ stream/\\n   └─ sample_vehicle.yft</pre></section>'
    : "";
  return '<section class="demo-view">' + pageHead(t("converterTitle"), t("converterInfo"), "") +
    '<section class="demo-panel demo-panel-pad"><div class="demo-form-grid">' +
    '<label>' + escapeHtml(t("converterSource")) + '<input type="text" readonly value="sample_vehicle_pack/dlc.rpf" aria-readonly="true"></label>' +
    '<label>' + escapeHtml(t("destination")) + '<input type="text" readonly value="resources/sample_vehicle_resource/" aria-readonly="true"></label>' +
    "</div>" + makeButton("converter-preview", t("buildPreview"), "demo-primary-button", "converter-preview", "") +
    preview + '<p class="demo-inline-status" aria-live="polite">' + escapeHtml(t("serverUnavailable")) +
    "</p></section></section>";
}

function renderTools(state, t) {
  return '<section class="demo-view">' + pageHead(t("toolsTitle"), t("toolsInfo"), "") +
    '<div class="demo-tool-grid"><section class="demo-panel demo-panel-pad"><h2 id="sample-editor-heading">' +
    escapeHtml(t("sampleEditor")) + '</h2><label class="demo-sr-only" for="demo-editor-text">' + escapeHtml(t("sampleEditor")) + '</label><textarea id="demo-editor-text" rows="7" data-field="editorText" data-focus-key="editor-text" spellcheck="false">' +
    escapeHtml(state.editorText) + "</textarea>" +
    makeButton("measure-text", t("measureText"), "demo-ghost-button", "measure-text", "") +
    '<p class="demo-inline-status" aria-live="polite">' + (state.editorResult ? escapeHtml(state.editorResult) : "") +
    "</p></section><section class=\"demo-panel demo-panel-pad\"><h2 id=\"hash-text-heading\">" + escapeHtml(t("hashText")) +
    '</h2><label class="demo-sr-only" for="demo-hash-text">' + escapeHtml(t("hashText")) + '</label><textarea id="demo-hash-text" rows="3" data-field="hashText" data-focus-key="hash-text" spellcheck="false">' +
    escapeHtml(state.hashText) + "</textarea>" +
    makeButton("compute-hash", t("computeHash"), "demo-ghost-button", "compute-hash", "") +
    '<output class="demo-hash-output" aria-live="polite">' + escapeHtml(state.hashResult) + "</output>" +
    '<p class="demo-inline-status">' + escapeHtml(t("fileUnavailable")) + "</p></section></div></section>";
}

function renderLinks(state, t) {
  const editing = state.links.find((link) => link.id === state.editingLink);
  const visibleLinks = filterSavedLinksByCategory(state.links, state.linkCategory);
  const tabs = LINK_CATEGORIES.map((category) => {
    const selected = state.linkCategory === category;
    return '<button type="button" role="tab" id="saved-links-tab-' + category + '" aria-controls="saved-links-panel" tabindex="' +
      (selected ? "0" : "-1") + '" aria-selected="' + String(selected) + '" data-active="' + String(selected) +
      '" data-action="link-category-tab" data-category="' + category + '" data-focus-key="link-category-' + category + '">' +
      escapeHtml(t(LINK_CATEGORY_LABELS[category])) + "</button>";
  }).join("");
  const entries = visibleLinks.length
    ? visibleLinks.map((link) =>
      '<li class="demo-link-row"><div class="demo-link-copy"><strong>' + escapeHtml(link.name) + '</strong><code>' +
      escapeHtml(link.url) + '</code>' + (link.notes ? '<p class="demo-link-note"><strong>' + escapeHtml(t("notes")) + ":</strong> " +
      escapeHtml(link.notes) + "</p>" : "") + '</div><div class="demo-link-actions">' +
      makeButton("link-edit", t("edit"), "demo-ghost-button", "link-edit-" + link.id, 'data-id="' + link.id + '"') +
      makeButton("link-remove", t("remove"), "demo-text-button", "link-remove-" + link.id,
        'data-id="' + link.id + '" aria-label="' + escapeHtml(t("remove") + ": " + link.name) + '"') + "</div></li>",
    ).join("")
    : '<li class="demo-empty">' + escapeHtml(t("empty")) + "</li>";
  const linkForm = state.linkCategory === "general" || editing
    ? '<form class="demo-link-form" data-form="link">' +
      '<label for="demo-link-name">' + escapeHtml(t("name")) + '<input id="demo-link-name" type="text" maxlength="64" required value="' +
      escapeHtml(state.linkName) + '" data-field="linkName" data-focus-key="link-name"></label>' +
      '<label for="demo-link-url">' + escapeHtml(t("url")) + '<input id="demo-link-url" type="url" required value="' +
      escapeHtml(state.linkUrl) + '" data-field="linkUrl" data-focus-key="link-url"></label>' +
      '<label for="demo-link-notes">' + escapeHtml(t("notes")) + '<textarea id="demo-link-notes" rows="2" maxlength="240" data-field="linkNotes" data-focus-key="link-notes">' +
      escapeHtml(state.linkNotes) + '</textarea></label>' +
      '<div class="demo-link-form-actions"><button type="submit" class="demo-ghost-button" data-focus-key="link-add">' +
      escapeHtml(editing ? t("saveChanges") : t("addLink")) + "</button>" +
      (editing ? makeButton("link-edit-cancel", t("cancel"), "demo-ghost-button", "link-edit-cancel", "") : "") +
      "</div></form>"
    : "";
  const exportPreview = state.linkExportPreview
    ? '<pre class="demo-export-preview">' + escapeHtml(JSON.stringify(state.links, null, 2)) + '</pre><p class="demo-inline-status">' +
      escapeHtml(t("sampleExportNotice")) + "</p>"
    : "";
  return '<section class="demo-view">' + pageHead(t("linksTitle"), t("linksInfo"), "") +
    '<div class="demo-page-tabs demo-link-category-tabs" role="tablist" aria-label="' + escapeHtml(t("linksTitle")) + '">' + tabs +
    '</div><section class="demo-panel demo-panel-pad" id="saved-links-panel" role="tabpanel" tabindex="0" aria-labelledby="saved-links-tab-' +
    state.linkCategory + '">' + linkForm + '<ul class="demo-link-list">' + entries + "</ul>" +
    makeButton("link-export", t("exportPreview"), "demo-ghost-button", "link-export",
      'aria-expanded="' + String(state.linkExportPreview) + '"') + exportPreview + "</section></section>";
}

function renderActivity(state, t) {
  const exportPreview = state.diagnosticExportPreview
    ? '<pre class="demo-export-preview">' + escapeHtml(state.diagnosticEntries.join("\n")) +
      '</pre><p class="demo-inline-status">' + escapeHtml(t("sampleExportNotice")) + "</p>"
    : "";
  const filteredEvents = filterActivityEvents(state.events, state.eventFilter);
  const eventFilter = '<div class="demo-event-filter"><label for="demo-event-filter">' + escapeHtml(t("eventFilterLabel")) +
    '<select id="demo-event-filter" data-field="eventFilter" data-focus-key="activity-filter">' +
    ["all", ...ACTIVITY_EVENT_TYPES].map((filter) => {
      const key = filter === "all" ? "eventFilterAll" : ACTIVITY_EVENT_LABELS[filter];
      return '<option value="' + filter + '"' + (state.eventFilter === filter ? " selected" : "") + ">" + escapeHtml(t(key)) + "</option>";
    }).join("") + "</select></label></div>";
  const body = state.activityTab === "diagnostic"
    ? '<p class="demo-info-block">' + escapeHtml(t("activityInfo")) + "</p>" +
      (state.diagnosticEntries.length
        ? '<ol class="demo-diagnostic-list">' + state.diagnosticEntries.map((entry) =>
          '<li><code>' + escapeHtml(entry) + "</code></li>",
        ).join("") + "</ol>"
        : '<p class="demo-empty">' + escapeHtml(t("empty")) + "</p>") +
      '<div class="demo-profile-actions">' +
      makeButton("diagnostic-export", t("exportPreview"), "demo-ghost-button", "diagnostic-export",
        'aria-expanded="' + String(state.diagnosticExportPreview) + '"') +
      makeButton("diagnostic-refresh", t("refreshSampleLogs"), "demo-ghost-button", "diagnostic-refresh", "") +
      makeButton("diagnostic-clear-open", t("clearSampleLog"), "demo-danger-button", "diagnostic-clear", "") +
      "</div>" + exportPreview
    : eventFilter + renderHistory(state, t, [], filteredEvents);
  return '<section class="demo-view">' + pageHead(t("activityTitle"), t("activityInfo"), "") +
    '<div class="demo-page-tabs" role="tablist" aria-label="' + escapeHtml(t("activityTitle")) +
    '"><button type="button" role="tab" id="activity-events-tab" aria-controls="activity-panel" tabindex="' +
    (state.activityTab === "events" ? "0" : "-1") + '" aria-selected="' + String(state.activityTab === "events") +
    '" data-action="activity-tab" data-tab="events" data-active="' +
    String(state.activityTab === "events") + '" data-focus-key="activity-events">' + escapeHtml(t("event")) +
    '</button><button type="button" role="tab" id="activity-diagnostic-tab" aria-controls="activity-panel" tabindex="' +
    (state.activityTab === "diagnostic" ? "0" : "-1") + '" aria-selected="' + String(state.activityTab === "diagnostic") +
    '" data-action="activity-tab" data-tab="diagnostic" data-active="' + String(state.activityTab === "diagnostic") +
    '" data-focus-key="activity-diagnostic">' + escapeHtml(t("diagnosticTab")) +
    '</button></div><section class="demo-panel demo-panel-pad" id="activity-panel" role="tabpanel" tabindex="0" aria-labelledby="activity-' +
    state.activityTab + '-tab">' + body + "</section></section>";
}

function renderPage(state, t) {
  if (state.section === "settings") return renderSettings(state, t);
  if (state.section === "profiles") return renderProfiles(state, t);
  if (state.section === "translation") return renderTranslation(state, t);
  if (state.section === "converter") return renderConverter(state, t);
  if (state.section === "tools") return renderTools(state, t);
  if (state.section === "links") return renderLinks(state, t);
  if (state.section === "activity") return renderActivity(state, t);
  return renderWorkspace(state, t);
}

function renderDetailModal(state, t) {
  const mod = state.mods.find((entry) => entry.id === state.modal.id);
  if (!mod) return "";
  const canEnable = mod.status === "Disabled";
  const status = statusKey(mod.status);
  const confirm = state.confirmUninstall
    ? '<div class="demo-confirm-shade" data-confirm-shade><section class="demo-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title" data-top-dialog="true">' +
      '<h2 id="confirm-title">' + escapeHtml(t("uninstall") + " · " + mod.name) + '</h2><p>' +
      escapeHtml(t("noDisk")) + '</p><div class="demo-dialog-actions">' +
      makeButton("uninstall-cancel", t("cancel"), "demo-ghost-button", "uninstall-cancel", "") +
      makeButton("uninstall-confirm", t("uninstall"), "demo-danger-button", "uninstall-confirm", "") +
      "</div></section></div>"
    : "";
  const controls = canEnable
    ? makeButton("mod-enable", t("enable"), "demo-primary-button", "mod-enable", 'data-id="' + mod.id + '"')
    : (mod.status === "Active" ? '<p class="demo-inline-status">' + escapeHtml(t("disablePending")) + "</p>" : "");
  return '<div class="demo-overlay" data-backdrop="true"><aside class="demo-drawer" role="dialog" aria-modal="true" aria-labelledby="detail-title" data-top-dialog="true">' +
    '<div class="demo-drawer-head"><div><h2 id="detail-title">' + escapeHtml(mod.name) +
    '</h2><small>.' + escapeHtml(mod.kind.toLowerCase()) + " · " + escapeHtml(mod.installed) +
    '</small></div><button type="button" class="demo-icon-button" data-action="modal-close" data-focus-key="modal-close" aria-label="' +
    escapeHtml(t("close")) + '">' + svg("close") + "</button></div>" +
    '<div class="demo-drawer-body"><section><h3>' + escapeHtml(t("status")) +
    '</h3><span class="demo-pill" data-status="' + status + '">' + escapeHtml(t(status)) + "</span></section>" +
    '<section><h3>' + escapeHtml(t("root")) + '</h3><code class="demo-path">' +
    escapeHtml(SAMPLE_ROOTS[mod.page] + mod.path) + "</code></section>" +
    '<section><h3 id="detail-notes-heading">' + escapeHtml(t("notes")) + '</h3><label class="demo-sr-only" for="demo-detail-notes">' + escapeHtml(t("notes")) + '</label><textarea id="demo-detail-notes" rows="4" data-field="detailNotes" data-focus-key="detail-notes">' +
    escapeHtml(state.detailNotes) + "</textarea>" +
    makeButton("notes-save", t("save"), "demo-ghost-button", "notes-save", "") + "</section>" +
    '<p class="demo-page-note">' + svg("info") + "<span>" + escapeHtml(t("demoNote")) + "</span></p></div>" +
    '<div class="demo-drawer-actions">' + controls +
    (mod.status !== "Uninstalled" ? makeButton("uninstall-open", t("uninstall"), "demo-danger-button", "uninstall", 'data-id="' + mod.id + '"') : "") +
    "</div>" + confirm + "</aside></div>";
}

function renderInstallModal(state, t) {
  const sample = PACKAGE_SAMPLES[state.packageChoice];
  const options = Object.keys(PACKAGE_SAMPLES).map((key) =>
    '<option value="' + key + '"' + (state.packageChoice === key ? " selected" : "") + ">" +
    escapeHtml(PACKAGE_SAMPLES[key].name) + " (." + escapeHtml(PACKAGE_SAMPLES[key].kind.toLowerCase()) + ")</option>",
  ).join("");
  const progress = '<ol class="demo-steps"><li data-state="' + (state.modal.step === "pick" ? "current" : "done") +
    '"><span>1</span>' + escapeHtml(t("package")) + '</li><li data-state="' +
    (state.modal.step === "review" ? "current" : (state.modal.step === "done" ? "done" : "pending")) +
    '"><span>2</span>' + escapeHtml(t("review")) + '</li><li data-state="' +
    (state.modal.step === "done" ? "current" : "pending") + '"><span>3</span>' +
    escapeHtml(t("result")) + "</li></ol>";
  let body = "";
  let actions = "";
  if (state.modal.step === "pick") {
    body = '<p>' + escapeHtml(t("wizardIntro")) + '</p><label for="demo-package-select">' +
      escapeHtml(t("package")) + '<select id="demo-package-select" data-field="package" data-focus-key="package-select">' +
      options + "</select></label><p class=\"demo-page-note\">" + svg("info") + "<span>" +
      escapeHtml(t("backup")) + ": " + escapeHtml(t("developmentPending")) + "</span></p>";
    actions = makeButton("modal-close", t("cancel"), "demo-ghost-button", "modal-close", "") +
      makeButton("install-continue", t("continue"), "demo-primary-button", "install-continue", "");
  } else if (state.modal.step === "review") {
    const files = sample.files.map((file) =>
      '<div class="demo-file-row"><code>' + escapeHtml(file[0]) + "</code><code>" + escapeHtml(file[1]) + "</code></div>",
    ).join("");
    body = (sample.conflict
      ? '<section class="demo-conflict" role="alert"><h3>' + svg("info") + escapeHtml(t("conflictTitle")) +
        '</h3><p>' + escapeHtml(t("conflictBody")) + '</p><code>' +
        "mods\\update\\update.rpf\\common\\data\\levels\\gta5\\vehicles.rpf\\vehicles.meta" +
        "</code><small>Sample Compatibility Patch</small></section>"
      : sample.protected
        ? '<section class="demo-conflict" role="alert"><h3>' + svg("lock") + escapeHtml(t("conflictTitle")) +
          '</h3><p>' + escapeHtml(t("blockedProtected")) + "</p></section>"
        : '<section class="demo-safe"><h3>' + svg("check") + escapeHtml(t("files")) +
          "</h3><p>" + escapeHtml(t("noDisk")) + "</p></section>") +
      '<h3 class="demo-section-heading">' + escapeHtml(t("files")) + " · " + escapeHtml(String(sample.files.length)) +
      "</h3><div class=\"demo-file-list\">" + files + "</div>" +
      '<div class="demo-scan-row"><span>' + escapeHtml(t("scanner")) + "</span><span>" +
      escapeHtml(t("demoBadge")) + "</span></div>" +
      '<label class="demo-check-row"><input type="checkbox" data-field="acknowledge" data-focus-key="acknowledge"' +
      (state.acknowledgeDemo ? " checked" : "") + "><span>" + escapeHtml(t("acknowledge")) + "</span></label>";
    actions = makeButton("modal-close", t("cancel"), "demo-ghost-button", "modal-close", "") +
      makeButton("install-simulate", t("simulate"), "demo-primary-button", "install-simulate",
        state.acknowledgeDemo ? "" : "disabled");
  } else if (state.modal.outcome === "conflict") {
    body = '<section class="demo-conflict" role="alert"><h3>' + svg("info") + escapeHtml(t("conflictTitle")) +
      '</h3><p>' + escapeHtml(t("blockedConflict")) + "</p></section>";
    actions = makeButton("modal-close", t("close"), "demo-primary-button", "modal-close", "");
  } else if (state.modal.outcome === "protected") {
    body = '<section class="demo-conflict" role="alert"><h3>' + svg("lock") + escapeHtml(t("conflictTitle")) +
      '</h3><p>' + escapeHtml(t("blockedProtected")) + "</p></section>";
    actions = makeButton("modal-close", t("close"), "demo-primary-button", "modal-close", "");
  } else if (state.modal.outcome === "failure") {
    body = '<section class="demo-conflict" role="alert"><h3>' + svg("info") + escapeHtml(t("review")) +
      '</h3><p>' + escapeHtml(t("failedResult")) + "</p></section>";
    actions = makeButton("modal-close", t("close"), "demo-primary-button", "modal-close", "");
  } else if (state.modal.outcome === "undone") {
    body = '<div class="demo-success-mark">' + svg("undo") + '</div><h3>' + escapeHtml(t("undoDone")) +
      '</h3><p>' + escapeHtml(t("noDisk")) + "</p>";
    actions = makeButton("modal-close", t("close"), "demo-primary-button", "modal-close", "");
  } else {
    body = '<div class="demo-success-mark">' + svg("check") + '</div><h3>' +
      escapeHtml(t("sampleAdded")) + '</h3><p>' + escapeHtml(t("successResult")) + "</p>";
    actions = makeButton("sample-undo", t("undo"), "demo-ghost-button", "sample-undo", "") +
      makeButton("modal-close", t("close"), "demo-primary-button", "modal-close", "");
  }
  return '<div class="demo-overlay" data-backdrop="true"><section class="demo-modal" role="dialog" aria-modal="true" aria-labelledby="install-title" data-top-dialog="true">' +
    '<div class="demo-modal-head"><div><h2 id="install-title">' + escapeHtml(t("installTitle")) +
    '</h2><span class="demo-modal-subtitle">' + escapeHtml(t("memoryOnly")) + '</span></div><button type="button" class="demo-icon-button" data-action="modal-close" data-focus-key="modal-close" aria-label="' +
    escapeHtml(t("close")) + '">' + svg("close") + "</button></div>" +
    '<div class="demo-modal-body">' + progress + body + "</div>" +
    '<div class="demo-modal-foot">' + actions + "</div></section></div>";
}

function renderModal(state, t) {
  if (!state.modal) return "";
  if (state.modal.type === "detail") return renderDetailModal(state, t);
  if (state.modal.type === "install") return renderInstallModal(state, t);
  return renderInfoModal(state, t);
}

function renderInfoModal(state, t) {
  const panel = state.modal.panel;
  let title = t("details");
  let body = "";
  if (panel === "terms") {
    title = t("firstRunTitle");
    const rows = getAppPolicyCopy(state.appLanguage, state.termsTab) || [];
    const clauses = rows.map(([heading, text]) =>
      '<section class="demo-policy-clause"><h3>' + escapeHtml(heading) + "</h3><p>" + escapeHtml(text) + "</p></section>",
    ).join("");
    body = '<p class="demo-policy-draft-status" role="note">' + escapeHtml(t("policyDraftStatus")) + '</p>' +
      '<div class="demo-page-tabs" role="tablist" aria-label="' + escapeHtml(t("firstRunTitle")) + '">' +
      '<button type="button" role="tab" id="terms-tab" aria-controls="policy-panel" tabindex="' + (state.termsTab === "terms" ? "0" : "-1") + '" aria-selected="' + String(state.termsTab === "terms") +
      '" data-active="' + String(state.termsTab === "terms") + '" data-action="terms-tab" data-tab="terms" data-focus-key="terms-tab">' +
      escapeHtml(t("termsTab")) + '</button><button type="button" role="tab" id="privacy-tab" aria-controls="policy-panel" tabindex="' + (state.termsTab === "privacy" ? "0" : "-1") + '" aria-selected="' +
      String(state.termsTab === "privacy") + '" data-active="' + String(state.termsTab === "privacy") +
      '" data-action="terms-tab" data-tab="privacy" data-focus-key="privacy-tab">' + escapeHtml(t("privacyTab")) +
      '</button></div><div class="demo-policy-preview" id="policy-panel" role="tabpanel" tabindex="0" aria-labelledby="' + state.termsTab + '-tab">' +
      (clauses ? clauses :
        '<p class="demo-info-block">' + escapeHtml(t("legalTextNotice")) + "</p>") + "</div>" +
      '<p class="demo-info-block">' + escapeHtml(t("firstRunNotice")) + "</p>" +
      makeButton("info-open", t("onboardingPreview"), "demo-primary-button", "terms-to-onboarding", 'data-panel="onboarding"');
  } else if (panel === "onboarding") {
    title = t("onboardingTitle");
    body = '<p>' + escapeHtml(t("onboardingSummary")) + "</p>" +
      '<ol class="demo-steps demo-steps-static"><li data-state="done"><span>1</span>' + escapeHtml(t("firstRunTitle")) +
      '</li><li data-state="current"><span>2</span>' + escapeHtml(t("pathsTitle")) +
      '</li><li data-state="pending"><span>3</span>' + escapeHtml(t("title")) + "</li></ol>" +
      '<section class="demo-detection-card" data-state="found"><span class="demo-success-mark">' + svg("check") +
      '</span><div><strong>' + escapeHtml(t("onboardingDetected")) + '</strong><code>C:\\Sample\\Grand Theft Auto V</code></div></section>' +
      '<button type="button" class="demo-ghost-button" disabled aria-describedby="onboarding-browse-note">' +
      escapeHtml(t("onboardingBrowse")) + '</button><p id="onboarding-browse-note" class="demo-inline-status">' +
      escapeHtml(t("onboardingNotice")) + "</p>";
  } else if (panel === "paths") {
    title = t("pathsTitle");
    body = '<p>' + escapeHtml(t("pathsSummary")) + "</p>" +
      '<div class="demo-setting-detail"><span>' + escapeHtml(t("onboardingDetected")) +
      '</span><code>C:\\Sample\\Grand Theft Auto V</code></div><p class="demo-info-block">' +
      escapeHtml(t("demoNote")) + "</p>";
  } else if (panel === "ai") {
    title = t("aiTitle");
    body = '<p>' + escapeHtml(t("aiSummary")) + "</p>" +
      '<div class="demo-setting-detail"><span>' + escapeHtml(t("disabled")) +
      '</span><span class="demo-pill demo-pill-muted">' + escapeHtml(t("comingSoon")) +
      "</span></div><p class=\"demo-info-block\">" + escapeHtml(t("fileUnavailable")) + "</p>";
  } else if (panel === "prompts") {
    title = t("promptsTitle");
    body = '<p>' + escapeHtml(t("promptsSummary")) + "</p>" +
      '<pre class="demo-prompt-sample">Translate the selected sample text. Preserve placeholders and formatting.</pre>' +
      '<p class="demo-info-block">' + escapeHtml(t("aiSummary")) + "</p>";
  } else if (panel === "diagnostic-clear") {
    title = t("clearSampleLog");
    body = '<p class="demo-info-block">' + escapeHtml(t("clearSampleConfirm")) + "</p>";
  }
  const footer = panel === "diagnostic-clear"
    ? makeButton("diagnostic-clear-cancel", t("cancel"), "demo-ghost-button", "diagnostic-clear-cancel", "") +
      makeButton("diagnostic-clear-confirm", t("clearSampleLog"), "demo-danger-button", "diagnostic-clear-confirm", "")
    : makeButton("modal-close", t("close"), "demo-primary-button", "info-close", "");
  return '<div class="demo-overlay" data-backdrop="true"><section class="demo-modal demo-info-modal" role="dialog" aria-modal="true" aria-labelledby="info-modal-title" data-top-dialog="true">' +
    '<div class="demo-modal-head"><div><h2 id="info-modal-title">' + escapeHtml(title) +
    '</h2><span class="demo-modal-subtitle">' + escapeHtml(t("memoryOnly")) +
    '</span></div><button type="button" class="demo-icon-button" data-action="modal-close" data-focus-key="modal-close" aria-label="' +
    escapeHtml(t("close")) + '">' + svg("close") + "</button></div>" +
    '<div class="demo-modal-body">' + body + '</div><div class="demo-modal-foot">' +
    footer + "</div></section></div>";
}

function renderToast(state, t) {
  if (!state.toastKey) return "";
  const undo = state.undoStack.length
    ? makeButton("undo", t("undo"), "demo-toast-action", "toast-undo", "")
    : "";
  return '<div class="demo-toast" role="status"><span>' + svg("info") + escapeHtml(t(state.toastKey)) +
    "</span>" + undo + '<button type="button" data-action="toast-close" data-focus-key="toast-close" aria-label="' +
    escapeHtml(t("close")) + '">' + svg("close") + "</button></div>";
}

export function transitionDemoStatus(state, id, nextStatus) {
  const mod = state.mods.find((entry) => entry.id === id);
  if (!mod || (nextStatus !== "Active" && nextStatus !== "Disabled" && nextStatus !== "Uninstalled")) return false;
  const before = mod.status;
  if (before === nextStatus) return false;
  state.undoStack.push({ type: "status", id, before, after: nextStatus });
  mod.status = nextStatus;
  return true;
}

export function composeSamplePath(target, name) {
  const folderOrFile = String(target || "");
  const fileName = String(name || "");
  return folderOrFile.toLowerCase().endsWith(fileName.toLowerCase())
    ? folderOrFile
    : folderOrFile + fileName;
}

export function nextSampleModId(state) {
  return Math.max(0, ...state.mods.map((entry) => entry.id), ...(state.recycleBin || []).map((entry) => entry.id)) + 1;
}

export function createSavedLinkDraft(link) {
  return { name: link.name, url: link.url, notes: link.notes ?? "" };
}

export function applySavedLinkDraft(link, draft) {
  return {
    ...link,
    name: String(draft.name ?? link.name).trim(),
    url: String(draft.url ?? link.url).trim(),
    notes: String(draft.notes ?? link.notes ?? "").trim(),
  };
}

export function filterSavedLinksByCategory(links, category) {
  return links.filter((link) => (link.category ?? "general") === category);
}

export function filterActivityEvents(events, filter) {
  if (filter === "all") return events.slice();
  if (!ACTIVITY_EVENT_TYPES.includes(filter)) return [];
  return events.filter((event) => event.action === filter);
}

function nextTime(state) {
  const minute = String((state.events.length * 7 + 5) % 60).padStart(2, "0");
  return "12:" + minute;
}

function addEvent(state, action, name, resultKey) {
  state.events.push({ action, name, time: nextTime(state), resultKey: resultKey || "demoBadge" });
}

export function restoreRecycleSample(state, id) {
  const index = state.recycleBin.findIndex((entry) => entry.id === id);
  if (index < 0) return null;
  const [entry] = state.recycleBin.splice(index, 1);
  state.mods.push({ ...entry, status: "Disabled" });
  state.undoStack.push({ type: "restore", id: entry.id, entry });
  addEvent(state, "restore", entry.name, "statusUpdated");
  return entry;
}

export function applyDemoUndo(state) {
  const change = state.undoStack.pop();
  if (!change) return null;
  let name = "";
  if (change.type === "status") {
    const mod = state.mods.find((entry) => entry.id === change.id);
    if (mod) {
      name = mod.name;
      mod.status = change.before;
    }
  } else if (change.type === "install") {
    const mod = state.mods.find((entry) => entry.id === change.id);
    name = mod ? mod.name : "";
    state.mods = state.mods.filter((entry) => entry.id !== change.id);
  } else if (change.type === "restore") {
    const mod = state.mods.find((entry) => entry.id === change.id);
    name = mod ? mod.name : change.entry.name;
    state.mods = state.mods.filter((entry) => entry.id !== change.id);
    if (!state.recycleBin.some((entry) => entry.id === change.id)) state.recycleBin.push({ ...change.entry });
  } else if (change.type === "profile") {
    name = change.beforeName;
    state.activeProfile = change.beforeName;
    for (const mod of state.mods) {
      if (Object.prototype.hasOwnProperty.call(change.beforeStatuses, mod.id)) {
        mod.status = change.beforeStatuses[mod.id];
      }
    }
  }
  addEvent(state, "undo", name || "Sample change", "undoDone");
  return name || "Sample change";
}

function focusableElements(dialog) {
  return Array.from(dialog.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex='-1'])"));
}

export function mountDemo(root, { locale = "zh-TW" } = {}) {
  if (!root || typeof root.replaceChildren !== "function") {
    throw new TypeError("mountDemo requires a DOM root element");
  }
  const state = createDemoState(locale);
  let disposed = false;

  function copy() {
    return getMessages(state.locale);
  }

  function toast(key) {
    state.toastKey = key;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      if (disposed) return;
      const toastElement = root.querySelector(".demo-toast");
      if (toastElement && toastElement.contains(document.activeElement)) {
        toast(key);
        return;
      }
      state.toastKey = "";
      render();
    }, 5200);
  }

  function render(focusKey) {
    if (disposed) return;
    const active = root.contains(document.activeElement) ? document.activeElement : null;
    const previousKey = active && active.dataset ? active.dataset.focusKey : "";
    const selectionStart = active && typeof active.selectionStart === "number" ? active.selectionStart : null;
    const selectionEnd = active && typeof active.selectionEnd === "number" ? active.selectionEnd : null;
    const t = (key) => {
      const messages = copy();
      if (!Object.prototype.hasOwnProperty.call(messages, key)) {
        throw new Error("Missing demo message: " + state.locale + "/" + key);
      }
      return messages[key];
    };
    const appClass = "gtavmm-demo";
    const html = '<div class="demo-app" data-theme="' + state.theme + '" data-mode="' +
      (state.mode === "fivem" || state.section === "converter" ? "fivem" : "legacy") +
      '" data-lspdfr="' + String(state.sub === "lspdfr" && state.mode === "legacy") + '">' +
      renderSidebar(state, t) +
      (state.menuOpen ? '<button type="button" class="demo-sidebar-scrim" data-action="menu" aria-label="' + escapeHtml(t("close")) + '"></button>' : "") +
      '<section class="demo-main" aria-label="' + escapeHtml(t("title")) + '"><div class="demo-topbar-wrap">' + renderTopbar(state, t) + "</div>" +
      '<div class="demo-content">' + renderPage(state, t) + "</div></section></div>" +
      renderModal(state, t) + renderToast(state, t) +
      '<div class="demo-sr-only" aria-live="polite" aria-atomic="true">' +
      (state.toastKey ? escapeHtml(t(state.toastKey)) : "") + "</div>";
    root.innerHTML = '<section class="' + appClass + '" data-theme="' + state.theme + '" lang="' + state.locale + '" dir="' +
      getDirection(state.locale) + '" data-locale="' + state.locale + '">' + html + "</section>";
    syncOverlayBounds();
    const wanted = focusKey || previousKey;
    const dialogs = Array.from(root.querySelectorAll('[data-top-dialog="true"]'));
    const dialog = dialogs[dialogs.length - 1];
    const target = (wanted ? root.querySelector('[data-focus-key="' + wanted + '"]') : null) ||
      (dialog ? focusableElements(dialog)[0] : null);
    if (target && (focusKey || active || dialog)) {
      if (focusKey === "menu" || focusKey === "nav-mode-legacy") {
        target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      }
      target.focus({ preventScroll: true });
      if (selectionStart !== null && typeof target.setSelectionRange === "function") {
        try { target.setSelectionRange(selectionStart, selectionEnd); } catch {}
      }
    }
  }

  function syncOverlayBounds() {
    const rect = root.getBoundingClientRect();
    const fixedHeader = document.querySelector("#site-shell .site-header, .page > .header");
    const headerBottom = fixedHeader?.getBoundingClientRect().bottom ?? 0;
    const bounds = getOverlayViewportBounds(rect, window.innerWidth, window.innerHeight, headerBottom);
    const overlay = root.querySelector(".demo-overlay");
    if (overlay) {
      overlay.style.left = bounds.left + "px";
      overlay.style.top = bounds.top + "px";
      overlay.style.width = bounds.width + "px";
      overlay.style.height = bounds.height + "px";
    }

    const sidebar = root.querySelector('.demo-sidebar[data-open="true"]');
    const scrim = root.querySelector(".demo-sidebar-scrim");
    if (!sidebar || !window.matchMedia("(max-width: 720px)").matches) return;
    const isRtl = root.querySelector(".gtavmm-demo")?.dir === "rtl";
    const sidebarWidth = Math.min(248, window.innerWidth * 0.82, bounds.width);
    for (const panel of [sidebar, scrim].filter(Boolean)) {
      panel.style.position = "fixed";
      panel.style.top = bounds.top + "px";
      panel.style.bottom = "auto";
      panel.style.height = bounds.height + "px";
      panel.style.maxHeight = bounds.height + "px";
    }
    sidebar.style.width = sidebarWidth + "px";
    sidebar.style.zIndex = "202";
    sidebar.style.transform = "translateX(0)";
    sidebar.style.visibility = "visible";
    scrim?.style.setProperty("inset", "auto");
    if (isRtl) {
      const right = window.innerWidth - bounds.left - bounds.width;
      sidebar.style.right = right + "px";
      sidebar.style.left = "auto";
      scrim?.style.setProperty("right", right + "px");
      scrim?.style.setProperty("left", "auto");
    } else {
      sidebar.style.left = bounds.left + "px";
      sidebar.style.right = "auto";
      scrim?.style.setProperty("left", bounds.left + "px");
      scrim?.style.setProperty("right", "auto");
    }
    if (scrim) scrim.style.zIndex = "201";
  }

  function openModal(type, event, details) {
    const opener = event.target.closest("[data-focus-key]");
    state.returnFocusKey = opener ? opener.dataset.focusKey : "";
    state.modal = type === "detail" ? { type: "detail", id: Number(details.id) } : { type: "install", step: "pick" };
    state.confirmUninstall = false;
    state.acknowledgeDemo = false;
    if (type === "detail") {
      const mod = state.mods.find((entry) => entry.id === Number(details.id));
      state.detailNotes = mod ? mod.notes : "";
    }
    render(type === "detail" ? "modal-close" : "package-select");
  }

  function closeModal() {
    const focusKey = state.returnFocusKey;
    state.modal = null;
    state.confirmUninstall = false;
    state.acknowledgeDemo = false;
    state.returnFocusKey = "";
    render(focusKey);
    if (focusKey) {
      const returnTarget = root.querySelector('[data-focus-key="' + focusKey + '"]');
      returnTarget?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  }

  function undoLast() {
    if (!applyDemoUndo(state)) return;
    state.toastKey = "undoDone";
  }

  async function calculateHash() {
    const buttonKey = "compute-hash";
    try {
      if (!globalThis.crypto || !globalThis.crypto.subtle) throw new Error("SHA-256 unavailable");
      const bytes = new TextEncoder().encode(state.hashText);
      const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
      state.hashResult = Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
      if (!disposed) render(buttonKey);
    } catch {
      state.hashResult = copy().fileUnavailable;
      if (!disposed) render(buttonKey);
    }
  }

  function handleClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target || !root.contains(target) || disposed) return;
    const action = target.dataset.action;
    const id = Number(target.dataset.id);
    if (action === "route") {
      const menuWasOpen = state.menuOpen;
      state.section = target.dataset.section;
      if (target.dataset.mode) {
        state.mode = target.dataset.mode;
        state.sub = target.dataset.sub || (target.dataset.mode === "legacy" ? "mods" : "client");
        state.tab = "mods";
        state.filter = "all";
      }
      state.menuOpen = false;
      if (menuWasOpen) {
        render("menu");
        return;
      }
    } else if (action === "menu") {
      state.menuOpen = !state.menuOpen;
      render(state.menuOpen ? "nav-mode-legacy" : "menu");
      return;
    } else if (action === "filter") {
      state.filter = target.dataset.filter;
    } else if (action === "tab") {
      state.tab = target.dataset.tab;
    } else if (action === "activity-tab") {
      state.activityTab = target.dataset.tab;
    } else if (action === "link-category-tab") {
      const category = target.dataset.category;
      if (!LINK_CATEGORIES.includes(category)) return;
      state.linkCategory = category;
      state.editingLink = null;
      state.linkName = "";
      state.linkUrl = "";
      state.linkNotes = "";
      state.linkExportPreview = false;
    } else if (action === "details") {
      openModal("detail", event, target.dataset);
      return;
    } else if (action === "install-open") {
      openModal("install", event, target.dataset);
      return;
    } else if (action === "info-open") {
      if (!state.modal) state.returnFocusKey = target.dataset.focusKey || "";
      state.modal = { type: "info", panel: target.dataset.panel || "terms" };
      state.confirmUninstall = false;
      render(state.modal.panel === "terms" ? "terms-tab" : "modal-close");
      return;
    } else if (action === "modal-close") {
      closeModal();
      return;
    } else if (action === "install-continue") {
      if (state.modal && state.modal.type === "install") state.modal.step = "review";
      render("acknowledge");
      return;
    } else if (action === "install-simulate") {
      const sample = PACKAGE_SAMPLES[state.packageChoice];
      if (sample.conflict || sample.protected || sample.failure) {
        state.modal.outcome = sample.conflict ? "conflict" : sample.protected ? "protected" : "failure";
        state.modal.step = "done";
        toast(sample.conflict ? "blockedConflict" : sample.protected ? "blockedProtected" : "failedResult");
        render("modal-close");
        return;
      }
      const idNew = nextSampleModId(state);
      const mod = {
        id: idNew,
        name: sample.name,
        kind: sample.kind,
        status: "Active",
        page: modePage(state),
        installed: "Demo",
        path: composeSamplePath(sample.files[0][1], sample.files[0][0]),
        source: "",
        notes: "Added by the in-memory demonstration.",
      };
      state.mods.push(mod);
      state.undoStack.push({ type: "install", id: idNew });
      addEvent(state, "install", mod.name, "sampleAdded");
      state.modal.step = "done";
      state.modal.outcome = "success";
      state.acknowledgeDemo = false;
      toast("sampleAdded");
    } else if (action === "sample-undo") {
      undoLast();
      if (state.modal && state.modal.type === "install") {
        state.modal.step = "done";
        state.modal.outcome = "undone";
      }
      render("modal-close");
      return;
    } else if (action === "undo") {
      undoLast();
      render("search");
      return;
    } else if (action === "mod-enable") {
      const mod = state.mods.find((entry) => entry.id === id);
      if (mod && transitionDemoStatus(state, id, "Active")) {
        addEvent(state, "enable", mod.name, "statusUpdated");
        toast("statusUpdated");
      }
    } else if (action === "uninstall-open") {
      state.confirmUninstall = true;
      render("uninstall-cancel");
      return;
    } else if (action === "uninstall-cancel") {
      state.confirmUninstall = false;
      render("uninstall");
      return;
    } else if (action === "uninstall-confirm") {
      const mod = state.mods.find((entry) => entry.id === id || (state.modal && entry.id === state.modal.id));
      if (mod && transitionDemoStatus(state, mod.id, "Uninstalled")) {
        addEvent(state, "uninstall", mod.name, "statusUpdated");
        toast("statusUpdated");
      }
      state.confirmUninstall = false;
    } else if (action === "notes-save") {
      const mod = state.modal && state.mods.find((entry) => entry.id === state.modal.id);
      if (mod) mod.notes = state.detailNotes;
      toast("statusUpdated");
    } else if (action === "profile-activate") {
      const profile = state.profiles[Number(target.dataset.index)];
      if (profile) {
        const beforeStatuses = {};
        for (const mod of state.mods) {
          if (mod.status !== "Uninstalled") {
            beforeStatuses[mod.id] = mod.status;
            mod.status = profile.members.includes(mod.id) ? "Active" : "Disabled";
          }
        }
        const beforeName = state.activeProfile;
        state.undoStack.push({ type: "profile", beforeName, beforeStatuses });
        state.activeProfile = profile.name;
        addEvent(state, "enable", profile.name, "profileActivated");
        toast("profileActivated");
      }
    } else if (action === "profile-remove") {
      const index = Number(target.dataset.index);
      if (state.profiles.length > 1 && state.profiles[index]) {
        const [removed] = state.profiles.splice(index, 1);
        if (removed.name === state.activeProfile) state.activeProfile = state.profiles[0].name;
        toast("profileActivated");
      }
    } else if (action === "profile-import") {
      const baseName = "Imported sample profile";
      let name = baseName;
      let suffix = 2;
      while (state.profiles.some((profile) => profile.name === name)) name = baseName + " " + suffix++;
      state.profiles.push({ name, members: [7, 8] });
      state.activeProfile = name;
      toast("importedSample");
      render("profile-import");
      return;
    } else if (action === "profile-export") {
      state.profileExportPreview = !state.profileExportPreview;
    } else if (action === "recycle-toggle") {
      state.recycleExpanded = !state.recycleExpanded;
    } else if (action === "recycle-restore") {
      const entry = restoreRecycleSample(state, id);
      if (entry) {
        toast("statusUpdated");
      }
    } else if (action === "translation-preview") {
      state.translated = true;
      toast("translationReady");
    } else if (action === "terms-tab") {
      state.termsTab = target.dataset.tab === "privacy" ? "privacy" : "terms";
    } else if (action === "version-preview") {
      state.versionSampleShown = true;
    } else if (action === "converter-preview") {
      state.converterPreview = true;
    } else if (action === "measure-text") {
      state.editorResult = copy().characters + ": " + Array.from(state.editorText).length;
    } else if (action === "compute-hash") {
      void calculateHash();
      return;
    } else if (action === "link-remove") {
      state.links = state.links.filter((link) => link.id !== id);
      if (state.editingLink === id) {
        state.editingLink = null;
        state.linkName = "";
        state.linkUrl = "";
        state.linkNotes = "";
      }
      toast("linkRemoved");
    } else if (action === "link-edit") {
      state.editingLink = id;
      const link = state.links.find((entry) => entry.id === id);
      const draft = link ? createSavedLinkDraft(link) : { name: "", url: "" };
      state.linkName = draft.name;
      state.linkUrl = draft.url;
      state.linkNotes = draft.notes ?? "";
      render("link-name");
      return;
    } else if (action === "link-edit-cancel") {
      state.editingLink = null;
      state.linkName = "";
      state.linkUrl = "";
      state.linkNotes = "";
    } else if (action === "link-export") {
      state.linkExportPreview = !state.linkExportPreview;
    } else if (action === "diagnostic-export") {
      state.diagnosticExportPreview = !state.diagnosticExportPreview;
    } else if (action === "diagnostic-refresh") {
      state.diagnosticEntries = [...DIAGNOSTIC_SAMPLES];
      state.diagnosticExportPreview = false;
      toast("statusUpdated");
    } else if (action === "diagnostic-clear-open") {
      state.returnFocusKey = target.dataset.focusKey;
      state.modal = { type: "info", panel: "diagnostic-clear" };
      render("diagnostic-clear-confirm");
      return;
    } else if (action === "diagnostic-clear-cancel") {
      closeModal();
      return;
    } else if (action === "diagnostic-clear-confirm") {
      state.diagnosticEntries = [];
      state.diagnosticExportPreview = false;
      state.modal = null;
      toast("statusUpdated");
      render(state.returnFocusKey);
      state.returnFocusKey = "";
      return;
    } else if (action === "toast-close") {
      state.toastKey = "";
      if (state.toastTimer) clearTimeout(state.toastTimer);
    }
    render();
  }

  function handleInput(event) {
    const field = event.target.dataset.field;
    if (!field) return;
    if (field === "search") {
      state.search = event.target.value;
      render("search");
    } else if (field === "detailNotes") {
      state.detailNotes = event.target.value;
    } else if (field === "profileName") {
      state.profileName = event.target.value;
    } else if (field === "linkName") {
      state.linkName = event.target.value;
    } else if (field === "linkUrl") {
      state.linkUrl = event.target.value;
    } else if (field === "linkNotes") {
      state.linkNotes = event.target.value;
    } else if (field === "editorText") {
      state.editorText = event.target.value;
    } else if (field === "hashText") {
      state.hashText = event.target.value;
    }
  }

  function handleChange(event) {
    const field = event.target.dataset.field;
    if (field === "eventFilter") {
      const value = event.target.value;
      state.eventFilter = value === "all" || ACTIVITY_EVENT_TYPES.includes(value) ? value : "all";
      render("activity-filter");
    } else if (field === "theme") {
      state.theme = event.target.value;
      render("theme");
    } else if (field === "appLanguage") {
      state.appLanguage = event.target.value === "en" ? "en" : "zh-TW";
      render("app-language");
    } else if (field === "translationTarget") {
      state.translationTarget = resolveLocale(event.target.value);
      state.translated = false;
      render("translation-target");
    } else if (field === "package") {
      state.packageChoice = Object.prototype.hasOwnProperty.call(PACKAGE_SAMPLES, event.target.value)
        ? event.target.value : "collision";
      state.acknowledgeDemo = false;
      render("package-select");
    } else if (field === "acknowledge") {
      state.acknowledgeDemo = event.target.checked;
      render("acknowledge");
    } else if (field === "profileMember") {
      const profile = state.profiles[Number(event.target.dataset.profile)];
      const modId = Number(event.target.dataset.modId);
      if (profile && Number.isInteger(modId)) {
        const hasMember = profile.members.includes(modId);
        if (event.target.checked && !hasMember) profile.members.push(modId);
        if (!event.target.checked && hasMember) profile.members = profile.members.filter((id) => id !== modId);
        render(event.target.dataset.focusKey);
      }
    }
  }

  function handleSubmit(event) {
    const form = event.target.closest("[data-form]");
    if (!form || !root.contains(form)) return;
    event.preventDefault();
    if (form.dataset.form === "profile" && state.profileName.trim()) {
      const name = state.profileName.trim();
      state.profiles.push({
        name,
        members: state.mods.filter((mod) => mod.status === "Active").map((mod) => mod.id),
      });
      state.profileName = "";
      toast("profileActivated");
      render("profile-name");
    } else if (form.dataset.form === "link" && state.linkName.trim() && state.linkUrl.trim()) {
      if (state.editingLink !== null) {
        const link = state.links.find((entry) => entry.id === state.editingLink);
        if (link) {
          Object.assign(link, applySavedLinkDraft(link, {
            name: state.linkName, url: state.linkUrl, notes: state.linkNotes,
          }));
        }
        state.editingLink = null;
        toast("statusUpdated");
      } else {
        state.links.push({
          id: Math.max(0, ...state.links.map((link) => link.id)) + 1,
          category: null,
          name: state.linkName.trim(),
          url: state.linkUrl.trim(),
          notes: state.linkNotes.trim(),
        });
        toast("linkAdded");
      }
      state.linkName = "";
      state.linkUrl = "";
      state.linkNotes = "";
      render("link-name");
    }
  }

  function handleKeydown(event) {
    if (disposed) return;
    if (event.key === "Escape") {
      if (state.menuOpen) {
        event.preventDefault();
        state.menuOpen = false;
        render("menu");
        return;
      }
      if (!state.modal) return;
      event.preventDefault();
      if (state.confirmUninstall) {
        state.confirmUninstall = false;
        render("uninstall");
      } else {
        closeModal();
      }
      return;
    }
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) &&
        event.target instanceof Element && event.target.matches('[role="tab"]')) {
      const tablist = event.target.closest('[role="tablist"]');
      const tabs = tablist ? Array.from(tablist.querySelectorAll('[role="tab"]:not([disabled])')) : [];
      const currentIndex = tabs.indexOf(event.target);
      if (tabs.length > 1 && currentIndex >= 0) {
        const rtl = root.querySelector(".gtavmm-demo")?.dir === "rtl";
        const forward = event.key === "ArrowRight" ? (rtl ? -1 : 1) :
          event.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
        const index = event.key === "Home" ? 0 :
          event.key === "End" ? tabs.length - 1 :
          (currentIndex + forward + tabs.length) % tabs.length;
        event.preventDefault();
        tabs[index].focus();
        tabs[index].click();
      }
      return;
    }
    if (event.key !== "Tab") return;
    if (state.menuOpen && window.matchMedia("(max-width: 720px)").matches) {
      const sidebar = root.querySelector('.demo-sidebar[data-open="true"]');
      const items = sidebar ? focusableElements(sidebar) : [];
      if (!items.length) return;
      const firstMenuItem = items[0];
      const lastMenuItem = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === firstMenuItem || !sidebar.contains(document.activeElement))) {
        event.preventDefault();
        lastMenuItem.focus();
      } else if (!event.shiftKey && (document.activeElement === lastMenuItem || !sidebar.contains(document.activeElement))) {
        event.preventDefault();
        firstMenuItem.focus();
      }
      return;
    }
    if (!state.modal) return;
    const dialogs = Array.from(root.querySelectorAll('[data-top-dialog="true"]'));
    const dialog = dialogs[dialogs.length - 1];
    if (!dialog) return;
    const elements = focusableElements(dialog);
    if (!elements.length) return;
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleBackdrop(event) {
    const backdrop = event.target.closest('[data-backdrop="true"]');
    if (!backdrop || event.target !== backdrop || state.confirmUninstall) return;
    closeModal();
  }

  root.addEventListener("click", handleClick);
  root.addEventListener("input", handleInput);
  root.addEventListener("change", handleChange);
  root.addEventListener("submit", handleSubmit);
  root.addEventListener("click", handleBackdrop, true);
  document.addEventListener("keydown", handleKeydown);
  window.addEventListener("scroll", syncOverlayBounds, true);
  window.addEventListener("resize", syncOverlayBounds);

  render();

  return function dispose() {
    disposed = true;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    root.removeEventListener("click", handleClick);
    root.removeEventListener("input", handleInput);
    root.removeEventListener("change", handleChange);
    root.removeEventListener("submit", handleSubmit);
    root.removeEventListener("click", handleBackdrop, true);
    document.removeEventListener("keydown", handleKeydown);
    window.removeEventListener("scroll", syncOverlayBounds, true);
    window.removeEventListener("resize", syncOverlayBounds);
    root.replaceChildren();
  };
}
