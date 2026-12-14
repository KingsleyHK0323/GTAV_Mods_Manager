import { useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { invoke } from "@tauri-apps/api/core";
import termsEn from "../legal/TERMS.en.md?raw";
import termsZhTw from "../legal/TERMS.zh-TW.md?raw";
import privacyEn from "../legal/PRIVACY.en.md?raw";
import privacyZhTw from "../legal/PRIVACY.zh-TW.md?raw";

// OpenAI-Codex

interface TermsGateProps {
  onAccepted: () => void;
}

/**
 * Shown before anything else until the current terms are accepted.
 *
 * Acceptance is stored as a version rather than a flag, so revising the text
 * can deliberately ask again instead of either passing on stale consent or
 * forcing everyone to re-accept with no way to tell the difference.
 *
 * Wide windows use a split pane. Narrow or short windows reflow to one column;
 * expanding the full document lets the page scroll so its ending stays reachable.
 */
export function TermsGate({ onAccepted }: TermsGateProps) {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState<"terms" | "privacy">("terms");
  const [agreed, setAgreed] = useState(false);
  const [fullDocumentOpen, setFullDocumentOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const termsTabRef = useRef<HTMLButtonElement>(null);
  const privacyTabRef = useRef<HTMLButtonElement>(null);

  // Terms and privacy are long prose rather than interface labels, so they live
  // as numbered clause keys instead of being threaded through <Trans>.
  const clauses = tab === "terms" ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6];
  const isTraditionalChinese = i18n.language.startsWith("zh");
  const fullDocument = tab === "terms"
    ? (isTraditionalChinese ? termsZhTw : termsEn)
    : (isTraditionalChinese ? privacyZhTw : privacyEn);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = event.key === "Home"
      ? "terms"
      : event.key === "End"
        ? "privacy"
        : tab === "terms"
          ? "privacy"
          : "terms";
    setTab(next);
    (next === "terms" ? termsTabRef : privacyTabRef).current?.focus();
  }

  async function accept() {
    setBusy(true);
    setError(null);
    try {
      await invoke("accept_terms");
      onAccepted();
    } catch (e) {
      setError(String(e));
      setBusy(false);
    }
  }

  return (
    <div className="fullscreen terms-gate" data-shown="true">
      <div className="fullscreen-inner terms-gate-inner">
        <div className="page-head">
          <div>
            <h1 className="page-title">{t("terms.title")}</h1>
            <p className="page-sub">{t("terms.subtitle")}</p>
            <p className="page-sub">{t("terms.review_version")}</p>
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        <div className="split-shell terms-gate-shell" data-full-document-open={String(fullDocumentOpen)}>
          <div className="split-side">
            <div className="page-tabs" style={{ border: "none", marginBottom: "var(--space-4)" }} role="tablist" aria-label={t("terms.tablist_label")}>
              <button
                ref={termsTabRef}
                className="page-tab"
                type="button"
                role="tab"
                id="terms-tab"
                data-active={String(tab === "terms")}
                aria-selected={tab === "terms"}
                aria-controls="legal-panel"
                tabIndex={tab === "terms" ? 0 : -1}
                onKeyDown={handleTabKeyDown}
                onClick={() => setTab("terms")}
              >
                {t("terms.tab_terms")}
              </button>
              <button
                ref={privacyTabRef}
                className="page-tab"
                type="button"
                role="tab"
                id="privacy-tab"
                data-active={String(tab === "privacy")}
                aria-selected={tab === "privacy"}
                aria-controls="legal-panel"
                tabIndex={tab === "privacy" ? 0 : -1}
                onKeyDown={handleTabKeyDown}
                onClick={() => setTab("privacy")}
              >
                {t("terms.tab_privacy")}
              </button>
            </div>

            <div className="terms-gate-applicability">
              <div className="eyebrow terms-gate-applicability-label" style={{ marginBottom: "var(--space-3)" }}>
                {t("terms.applies_to")}
              </div>
              <div className="terms-gate-applicability-list" style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                {(["legacy", "enhanced", "fivem"] as const).map((m) => (
                  <div className="mini-mode" data-mode={m} key={m}>
                    <span className="mode-dot" />
                    {t(`nav.${m}`)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            className="split-body"
            id="legal-panel"
            role="tabpanel"
            aria-labelledby={tab === "terms" ? "terms-tab" : "privacy-tab"}
            tabIndex={0}
          >
            <div className="split-scroll" data-shown="true" tabIndex={0}>
              {clauses.map((n) => (
                <div key={`${tab}-${n}`}>
                  <h4>{t(`terms.${tab}_${n}_head`)}</h4>
                  <p>{t(`terms.${tab}_${n}_body`)}</p>
                </div>
              ))}
              <details className="terms-full-document" onToggle={(event) => setFullDocumentOpen(event.currentTarget.open)}>
                <summary>{t("terms.full_document")}</summary>
                <pre className="terms-full-document-text" dir="auto" tabIndex={0} aria-label={t("terms.full_document_text")}>
                  {fullDocument
                    .replace(/&lt;home&gt;/g, "<home>")
                    .replace(/\n<!-- OpenAI-Codex -->\s*$/, "")}
                </pre>
              </details>
            </div>

            <div className="split-foot">
              <label className="agree-label">
                <input
                  id="terms-agreement"
                  className="agree-checkbox-input"
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.currentTarget.checked)}
                />
                <span className="agree-check" aria-hidden="true" aria-checked={agreed}>
                  {agreed ? "✓" : ""}
                </span>
                {t("terms.agree_label")}
              </label>
              <button
                className="btn-primary terms-gate-continue"
                type="button"
                disabled={!agreed || busy}
                onClick={accept}
              >
                {busy ? t("terms.saving") : t("terms.continue")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
