import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { invoke } from "@tauri-apps/api/core";
import { SUPPORTED_LANGUAGES } from "../i18n";
import { PromptLibraryModal } from "../components/PromptLibraryModal";
import { SettingsModal } from "../components/SettingsModal";
import { ThemePanel, GamePathsPanel, BackupPanel } from "../components/SettingsPanels";
import type { AiProviderKind, AiSettings, UpdateCheckResult } from "../types";
import pkg from "../../package.json";
import termsEn from "../legal/TERMS.en.md?raw";
import termsZhTw from "../legal/TERMS.zh-TW.md?raw";
import privacyEn from "../legal/PRIVACY.en.md?raw";
import privacyZhTw from "../legal/PRIVACY.zh-TW.md?raw";

// OpenAI-Codex

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  "zh-TW": "繁體中文",
};

/** Read from package.json so the shown version cannot drift from the build. */
const APP_VERSION: string = pkg.version;
const thirdPartyNoticeLoaders = import.meta.glob("../legal/THIRD_PARTY_NOTICES.txt", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

function withoutSignatureComment(text: string): string {
  return text
    .replace(/&lt;home&gt;/g, "<home>")
    .replace(/\n<!-- OpenAI-Codex -->\s*$/, "");
}

// OpenAI-Codex: Keep selectable providers aligned with the Rust provider adapters.
const AI_PROVIDER_OPTIONS = [
  { id: "ollama", label: "settings.ai_provider_ollama" },
  { id: "ollama_cloud", label: "settings.ai_provider_ollama_cloud" },
  { id: "openai", label: "settings.ai_provider_openai" },
  { id: "anthropic", label: "settings.ai_provider_anthropic" },
  { id: "deepseek", label: "settings.ai_provider_deepseek" },
  { id: "openrouter", label: "settings.ai_provider_openrouter" },
  { id: "google_ai", label: "settings.ai_provider_google_ai" },
  { id: "nvidia", label: "settings.ai_provider_nvidia" },
] as const;

const AI_PROVIDER_LABELS: Record<
  AiProviderKind,
  | "settings.ai_provider_ollama"
  | "settings.ai_provider_ollama_cloud"
  | "settings.ai_provider_openai"
  | "settings.ai_provider_anthropic"
  | "settings.ai_provider_deepseek"
  | "settings.ai_provider_openrouter"
  | "settings.ai_provider_google_ai"
  | "settings.ai_provider_nvidia"
  | "settings.ai_provider_cloud"
> = {
  ollama: "settings.ai_provider_ollama",
  ollama_cloud: "settings.ai_provider_ollama_cloud",
  openai: "settings.ai_provider_openai",
  anthropic: "settings.ai_provider_anthropic",
  deepseek: "settings.ai_provider_deepseek",
  openrouter: "settings.ai_provider_openrouter",
  google_ai: "settings.ai_provider_google_ai",
  nvidia: "settings.ai_provider_nvidia",
  cloud: "settings.ai_provider_cloud",
};

function providerNeedsApiKey(provider: AiProviderKind): boolean {
  return provider !== "ollama";
}

function providerRequiresModel(provider: AiProviderKind): boolean {
  return provider !== "ollama" && provider !== "cloud";
}

/** Only the fields the card faces summarise. */
interface CardSettings {
  default_auto_backup: boolean;
  game_install_path_override: string | null;
}

type CardId = "theme" | "language" | "paths" | "ai" | "backup" | "prompts";

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  );

  const [promptLibraryOpen, setPromptLibraryOpen] = useState(false);
  // Which card's panel is open. The design's Settings is a grid of cards that
  // each open their own panel, rather than one long stack — with six areas the
  // stack made everything equally prominent and equally easy to miss.
  type Card = CardId | null;
  const [openCard, setOpenCard] = useState<Card>(null);
  // The card faces read stored settings directly. They are re-read whenever a
  // panel closes rather than being pushed up from the panels, so a panel that
  // saves as you go does not also have to report every field it touched.
  const [themeChoice, setThemeChoice] = useState<string>("system");
  const [settings, setSettings] = useState<CardSettings | null>(null);
  // OpenAI-Codex_Responsible: Source_Code; OpenAI-Codex_dialog_evidence.
  const [settingsEpoch, setSettingsEpoch] = useState(0);
  const [settingsReady, setSettingsReady] = useState(false);
  const settingsGeneration = useRef(0);

  useEffect(() => {
    const changed = () => {
      settingsGeneration.current += 1;
      setSettingsReady(false);
      setSettingsEpoch((value) => value + 1);
    };
    window.addEventListener("gtavmm:settings-changed", changed);
    return () => window.removeEventListener("gtavmm:settings-changed", changed);
  }, []);

  useEffect(() => {
    if (openCard !== null) return;
    const request = ++settingsGeneration.current;
    setSettingsReady(false);
    invoke<{ theme: string | null }>("load_startup_state")
      .then((st) => setThemeChoice(st.theme ?? "system"))
      .catch(() => undefined);
    invoke<CardSettings>("load_user_settings")
      .then((value) => {
        if (request === settingsGeneration.current) { setSettings(value); setSettingsReady(true); }
      })
      .catch(() => {
        if (request === settingsGeneration.current) { setSettings(null); setSettingsReady(false); }
      });
    return () => {
      if (request === settingsGeneration.current) settingsGeneration.current += 1;
    };
  }, [openCard, settingsEpoch]);

  const [aiSettings, setAiSettings] = useState<AiSettings | null>(null);
  const [aiHasKey, setAiHasKey] = useState(false);
  const [aiProviderChoice, setAiProviderChoice] = useState<AiProviderKind>("ollama");
  const [aiModel, setAiModel] = useState("");
  const [aiEndpoint, setAiEndpoint] = useState("");
  const [aiApiKey, setAiApiKey] = useState("");
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const [diagnoseContext, setDiagnoseContext] = useState("");
  const [diagnoseResult, setDiagnoseResult] = useState<string | null>(null);
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnoseError, setDiagnoseError] = useState<string | null>(null);

  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [legalDocument, setLegalDocument] = useState<"terms" | "privacy" | "thirdParty" | null>(null);
  const [thirdPartyText, setThirdPartyText] = useState<string | null>(null);
  const [thirdPartyLoading, setThirdPartyLoading] = useState(false);

  async function showThirdPartyNotices() {
    setLegalDocument("thirdParty");
    setThirdPartyText(null);
    setThirdPartyLoading(true);
    const loadNotice = Object.values(thirdPartyNoticeLoaders)[0];
    if (!loadNotice) {
      setThirdPartyText(t("settings.legal_notice_missing"));
      setThirdPartyLoading(false);
      return;
    }
    try {
      setThirdPartyText(await loadNotice());
    } catch {
      setThirdPartyText(t("settings.legal_notice_load_failed"));
    } finally {
      setThirdPartyLoading(false);
    }
  }

  async function checkForUpdate() {
    setUpdateChecking(true);
    setUpdateError(null);
    setUpdateResult(null);
    try {
      const result = await invoke<UpdateCheckResult>("check_for_update");
      setUpdateResult(result);
    } catch (e) {
      setUpdateError(String(e));
    } finally {
      setUpdateChecking(false);
    }
  }

  function loadAiSettings() {
    invoke<AiSettings>("ai_load_settings")
      .then((s) => {
        setAiSettings(s);
        const provider = s.provider ?? "ollama";
        setAiProviderChoice(provider);
        setAiModel((s.provider === "ollama" ? s.ollama_model : s.cloud_model) ?? "");
        setAiEndpoint(s.cloud_endpoint ?? "");
        invoke<boolean>("ai_has_provider_api_key", { provider })
          .then(setAiHasKey)
          .catch(() => setAiHasKey(false));
      })
      .catch(() => {
        // No Tauri runtime (plain browser preview) — leave the AI panel in its
        // not-yet-loaded state rather than showing a scary error for something
        // that's expected outside the real app.
      });
  }

  useEffect(() => {
    loadAiSettings();
  }, []);

  function selectAiProvider(provider: AiProviderKind) {
    if (provider === aiProviderChoice) return;
    setAiProviderChoice(provider);
    setAiModel("");
    setAiApiKey("");
    setAiError(null);
    setAiHasKey(false);
    invoke<boolean>("ai_has_provider_api_key", { provider })
      .then(setAiHasKey)
      .catch(() => setAiHasKey(false));
  }

  async function enableAi() {
    setAiBusy(true);
    setAiError(null);
    setAiStatus(null);
    try {
      if (providerRequiresModel(aiProviderChoice) && !aiModel.trim()) {
        throw new Error(t("settings.ai_model_required"));
      }
      if (providerNeedsApiKey(aiProviderChoice) && !aiApiKey.trim() && !aiHasKey) {
        throw new Error(t("settings.ai_api_key_required"));
      }
      if (providerNeedsApiKey(aiProviderChoice) && aiApiKey.trim()) {
        await invoke("ai_set_provider_api_key", {
          provider: aiProviderChoice,
          key: aiApiKey.trim(),
        });
        setAiApiKey("");
      }
      await invoke("ai_enable", {
        provider: aiProviderChoice,
        model: aiModel.trim() || null,
        cloudEndpoint: aiProviderChoice === "cloud" ? aiEndpoint.trim() || null : null,
      });
      setAiStatus(t("settings.ai_enabled_status"));
      loadAiSettings();
    } catch (e) {
      setAiError(String(e));
    } finally {
      setAiBusy(false);
    }
  }

  async function disableAi() {
    setAiBusy(true);
    setAiError(null);
    try {
      await invoke("ai_disable");
      loadAiSettings();
    } catch (e) {
      setAiError(String(e));
    } finally {
      setAiBusy(false);
    }
  }

  async function runDiagnose() {
    if (!diagnoseContext.trim()) return;
    setDiagnosing(true);
    setDiagnoseError(null);
    setDiagnoseResult(null);
    try {
      const result = await invoke<string>("ai_diagnose", { rawContext: diagnoseContext });
      setDiagnoseResult(result);
    } catch (e) {
      setDiagnoseError(String(e));
    } finally {
      setDiagnosing(false);
    }
  }

  async function changeLanguage(lang: string) {
    // Switch immediately (instant feedback, and lets this work in a plain browser
    // preview with no Tauri runtime) — persistence to user_settings.language happens
    // in the background afterward, separately from the visible language switch.
    await i18n.changeLanguage(lang);
    setSaveState("saving");
    try {
      // Real IPC — persists via the already-tested gtavmm_core::settings module, not
      // just localStorage.
      await invoke("set_language", { language: lang });
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 1500);
    } catch (e) {
      setSaveState("error");
      console.error(e);
    }
  }

  // Each card shows its current value on the face, so the grid answers "what is
  // this set to" without opening six panels to find out.
  const CARDS: { id: CardId; icon: string; value: () => string }[] = [
    { id: "theme", icon: "#i-moon", value: () => t(`settingsCards.theme_${themeChoice}`) },
    {
      id: "language",
      icon: "#i-globe",
      value: () => LANGUAGE_LABELS[i18n.resolvedLanguage ?? "en"] ?? (i18n.resolvedLanguage ?? "en"),
    },
    {
      id: "paths",
      icon: "#i-folder",
      value: () => !settingsReady || !settings
        ? t("settingsCards.paths_value_unavailable")
        : settings.game_install_path_override
          ? t("settingsCards.paths_value_override")
          : t("settingsCards.paths_value_detected"),
    },
    {
      id: "ai",
      icon: "#i-bot",
      value: () =>
        aiSettings?.enabled ? t("settingsCards.ai_value_on") : t("settingsCards.ai_value_off"),
    },
    {
      id: "backup",
      icon: "#i-archive",
      // OpenAI-Codex_dialog_evidence: This is the last loaded preference, not a live guarantee.
      value: () => !settingsReady || !settings
        ? t("settingsCards.backup_preference_unavailable")
        : t(settings.default_auto_backup ? "settingsCards.backup_value_on" : "settingsCards.backup_value_off"),
    },
    { id: "prompts", icon: "#i-file-text", value: () => t("settingsCards.prompts_value") },
  ];

  return (
    <section className="view" data-shown="true">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("settings.title")}</h1>
        </div>
      </div>

      {/* App identity and update check, above the grid: version and install
          location are things you look up rather than change. */}
      <div
        className="panel"
        style={{
          padding: "var(--card-pad)",
          marginBottom: "var(--gap)",
          display: "flex",
          alignItems: "center",
          gap: "var(--space-4)",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontWeight: 650 }}>
            {t("brand.name")}{" "}
            <span className="mono" style={{ color: "var(--text-faint)", fontWeight: 400 }}>
              v{APP_VERSION}
            </span>
          </div>
          <div className="page-sub" style={{ margin: "2px 0 0" }}>
            {t("settings.update_section_intro")}
          </div>
        </div>
        <button className="btn-ghost" type="button" onClick={checkForUpdate} disabled={updateChecking}>
          {updateChecking ? t("settings.update_checking") : t("settings.update_check_button")}
        </button>
      </div>
      {updateError && <p className="error">{updateError}</p>}
      {updateResult && (
        <p className="page-sub" style={{ marginBottom: "var(--gap)" }}>
          {updateResult.update_available ? (
            <>
              {t("settings.update_available", { version: updateResult.latest_version })}{" "}
              <a href={updateResult.platform_download_url ?? updateResult.release_url} target="_blank" rel="noopener noreferrer">
                {t("settings.update_download_link")}
              </a>
            </>
          ) : (
            t("settings.update_up_to_date", { version: updateResult.current_version })
          )}
        </p>
      )}

      <details className="panel settings-legal-about">
        <summary>{t("settings.legal_about_title")}</summary>
        <div className="settings-legal-about-body">
          <p className="page-sub">{t("settings.legal_copyright")}</p>
          <p className="page-sub">{t("settings.legal_version", { version: APP_VERSION })}</p>
          <p className="page-sub">{t("settings.legal_draft_notice")}</p>
          <p className="page-sub">{t("settings.legal_accessibility_statement")}</p>
          <div className="settings-legal-actions" role="group" aria-label={t("settings.legal_documents")}>
            <button className="btn-ghost" type="button" aria-pressed={legalDocument === "terms"} onClick={() => setLegalDocument("terms")}>
              {t("settings.legal_terms_button")}
            </button>
            <button className="btn-ghost" type="button" aria-pressed={legalDocument === "privacy"} onClick={() => setLegalDocument("privacy")}>
              {t("settings.legal_privacy_button")}
            </button>
            <button className="btn-ghost" type="button" aria-pressed={legalDocument === "thirdParty"} onClick={showThirdPartyNotices}>
              {thirdPartyLoading ? t("settings.legal_notices_loading") : t("settings.legal_notices_button")}
            </button>
          </div>
          <p className="page-sub settings-legal-contact">
            <a href="mailto:kingsleygithub@outlook.com?subject=GTAV%20Mods%20Manager%20support">{t("settings.legal_support_email")}</a>
            {" · "}
            <a href="mailto:kingsleygithub@outlook.com?subject=GTAV%20Mods%20Manager%20IP%20notice">{t("settings.legal_ip_email")}</a>
            {" · "}
            <a href="mailto:kingsleygithub@outlook.com?subject=GTAV%20Mods%20Manager%20accessibility%20feedback">{t("settings.legal_accessibility_email")}</a>
            {" · "}
            <a href="https://github.com/KingsleyHK0323/GTAV_Mods_Manager/issues" target="_blank" rel="noopener noreferrer">{t("settings.legal_issue_link")}</a>
          </p>
          {legalDocument && (
            <section className="settings-legal-document" aria-label={t("settings.legal_document_view")}>
              <h3>{t(legalDocument === "terms" ? "settings.legal_terms_button" : legalDocument === "privacy" ? "settings.legal_privacy_button" : "settings.legal_notices_button")}</h3>
              {legalDocument === "thirdParty" ? (
                <>
                  {thirdPartyLoading && <p role="status" aria-live="polite">{t("settings.legal_notices_loading")}</p>}
                  {thirdPartyText !== null && <pre className="settings-legal-text" dir="auto" tabIndex={0}>{thirdPartyText}</pre>}
                </>
              ) : (
                <pre className="settings-legal-text" dir="auto" tabIndex={0}>
                  {withoutSignatureComment(legalDocument === "terms"
                    ? (i18n.language.startsWith("zh") ? termsZhTw : termsEn)
                    : (i18n.language.startsWith("zh") ? privacyZhTw : privacyEn))}
                </pre>
              )}
            </section>
          )}
        </div>
      </details>

      <div className="settings-grid">
        {CARDS.map((c) => (
          <button key={c.id} className="setting-card" type="button" onClick={() => setOpenCard(c.id)}>
            <span className="sc-icon">
              <svg className="icon icon-lg" aria-hidden="true">
                <use href={c.icon} />
              </svg>
            </span>
            <span className="sc-title">{t(`settingsCards.${c.id}_title`)}</span>
            <span className="sc-desc">{t(`settingsCards.${c.id}_desc`)}</span>
            {/* OpenAI-Codex_ui_report_review: Show the paused backup setting on its card. */}
            {c.id === "backup" && <span className="sc-desc">{t("settingsCards.backup_paused_label")}</span>}
            <span className="sc-value">{c.value()}</span>
          </button>
        ))}
      </div>

      {openCard === "theme" && <ThemePanel onClose={() => setOpenCard(null)} />}
      {openCard === "paths" && <GamePathsPanel onClose={() => setOpenCard(null)} />}
      {openCard === "backup" && <BackupPanel onClose={() => setOpenCard(null)} />}

      {openCard === "language" && (
        <SettingsModal title={t("settingsCards.language_title")} onClose={() => setOpenCard(null)}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>
          {t("settings.language_label")}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              className="btn-ghost"
              data-active={String(i18n.language === lang)}
              style={
                i18n.language === lang
                  ? { borderColor: "var(--accent)", color: "var(--accent)" }
                  : undefined
              }
              onClick={() => changeLanguage(lang)}
            >
              {LANGUAGE_LABELS[lang] ?? lang}
            </button>
          ))}
        </div>
        {saveState === "saving" && <p style={{ marginTop: 10 }}>{t("settings.saving")}</p>}
        {saveState === "saved" && (
          <p style={{ marginTop: 10, color: "var(--success)" }}>{t("settings.saved")}</p>
        )}
        {saveState === "error" && (
          <p className="error" style={{ marginTop: 10 }}>
            Failed to save (no Tauri runtime in this preview?)
          </p>
        )}
        </SettingsModal>
      )}

      {openCard === "ai" && (
        <SettingsModal title={t("settingsCards.ai_title")} wide onClose={() => setOpenCard(null)}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>
          {t("settings.ai_section_label")}
        </div>
        <p className="page-sub" style={{ marginBottom: 14 }}>{t("settings.ai_section_intro")}</p>

        <button className="btn-ghost" type="button" onClick={() => setPromptLibraryOpen(true)} style={{ marginBottom: 14 }}>
          {t("promptLibrary.open_button")}
        </button>

        {aiSettings?.enabled ? (
          <>
            <p>
              {t("settings.ai_currently_enabled", {
                provider: aiSettings.provider ? t(AI_PROVIDER_LABELS[aiSettings.provider]) : "",
                model: aiSettings.provider === "ollama" ? aiSettings.ollama_model : aiSettings.cloud_model,
              })}
            </p>
            <button className="btn-ghost" type="button" onClick={disableAi} disabled={aiBusy}>
              {t("settings.ai_disable_button")}
            </button>
          </>
        ) : (
          <>
            <div className="radio-row" style={{ marginBottom: 14 }}>
              {AI_PROVIDER_OPTIONS.map(({ id: provider, label }) => (
                <div
                  key={provider}
                  className="radio-card"
                  data-active={String(aiProviderChoice === provider)}
                  onClick={() => selectAiProvider(provider)}
                >
                  {t(label)}
                </div>
              ))}
              {aiProviderChoice === "cloud" && (
                <div
                  className="radio-card"
                  data-active="true"
                  onClick={() => selectAiProvider("cloud")}
                >
                  {t("settings.ai_provider_cloud")}
                </div>
              )}
            </div>

            {providerNeedsApiKey(aiProviderChoice) && (
              <p className="diagnosis-disclaimer" style={{ margin: "0 0 12px" }}>
                {t("settings.ai_cloud_notice")}
              </p>
            )}

            <div className="field-group">
              <label>{t("settings.ai_model_label")}</label>
              <input
                type="text"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder={aiProviderChoice === "ollama" ? "llama3" : t("settings.ai_model_placeholder")}
              />
            </div>

            {aiProviderChoice === "cloud" && (
              <>
                <div className="field-group">
                  <label>{t("settings.ai_endpoint_label")}</label>
                  <input
                    type="text"
                    value={aiEndpoint}
                    onChange={(e) => setAiEndpoint(e.target.value)}
                    placeholder="https://openrouter.ai/api/v1/chat/completions"
                  />
                </div>
                <div className="field-group">
                  <label>
                    {t("settings.ai_api_key_label")}{" "}
                    {aiHasKey && (
                      <span style={{ color: "var(--success)", fontWeight: 600 }}>
                        {t("settings.ai_api_key_already_set")}
                      </span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={aiApiKey}
                    onChange={(e) => setAiApiKey(e.target.value)}
                    placeholder={t("settings.ai_api_key_placeholder")}
                  />
                </div>
              </>
            )}

            {providerNeedsApiKey(aiProviderChoice) && aiProviderChoice !== "cloud" && (
              <div className="field-group">
                <label>
                  {t("settings.ai_api_key_label")} {" "}
                  {aiHasKey && (
                    <span style={{ color: "var(--success)", fontWeight: 600 }}>
                      {t("settings.ai_api_key_already_set")}
                    </span>
                  )}
                </label>
                <input
                  type="password"
                  value={aiApiKey}
                  onChange={(e) => setAiApiKey(e.target.value)}
                  placeholder={t("settings.ai_api_key_placeholder")}
                />
              </div>
            )}

            <button
              className="btn-primary"
              type="button"
              onClick={enableAi}
              disabled={aiBusy || (providerRequiresModel(aiProviderChoice) && !aiModel.trim()) ||
                (providerNeedsApiKey(aiProviderChoice) && !aiApiKey.trim() && !aiHasKey)}
            >
              {aiBusy ? t("settings.ai_enabling") : t("settings.ai_enable_button")}
            </button>
          </>
        )}

        {aiStatus && (
          <p style={{ marginTop: 10, color: "var(--success)" }}>{aiStatus}</p>
        )}
        {aiError && <p className="error" style={{ marginTop: 10 }}>{aiError}</p>}

      {aiSettings?.enabled && (
        <div style={{ marginTop: "var(--space-5)", borderTop: "1px solid var(--border)", paddingTop: "var(--space-5)" }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>
            {t("settings.ai_diagnose_label")}
          </div>
          <p className="page-sub" style={{ marginBottom: 10 }}>{t("settings.ai_diagnose_intro")}</p>
          <div className="field-group">
            <textarea
              rows={6}
              value={diagnoseContext}
              onChange={(e) => setDiagnoseContext(e.target.value)}
              placeholder={t("settings.ai_diagnose_placeholder")}
            />
          </div>
          <button className="btn-ai" type="button" onClick={runDiagnose} disabled={diagnosing}>
            {diagnosing ? t("settings.ai_diagnosing") : t("settings.ai_diagnose_button")}
          </button>
          {diagnoseError && <p className="error" style={{ marginTop: 10 }}>{diagnoseError}</p>}
          {diagnoseResult && (
            <div className="diagnosis-box" style={{ marginTop: 14 }}>
              <div className="src">{t("settings.ai_diagnosis_source")}</div>
              {diagnoseResult}
              <p className="diagnosis-disclaimer">{t("settings.ai_diagnosis_disclaimer")}</p>
            </div>
          )}
        </div>
      )}

        </SettingsModal>
      )}

      <PromptLibraryModal
        open={promptLibraryOpen || openCard === "prompts"}
        onClose={() => {
          setPromptLibraryOpen(false);
          setOpenCard(null);
        }}
      />
    </section>
  );
}
