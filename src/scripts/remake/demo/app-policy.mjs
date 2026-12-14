// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Read-only review summaries copied from the App locale snapshot; this preview never records acceptance.

const COPY = Object.freeze({
  en: Object.freeze({
    terms: Object.freeze([
      ["1. Warranty and liability", "The Software is provided as-is, without warranty, to the fullest extent permitted by law. The full license contains the applicable no-liability terms; this summary does not replace it."],
      ["2. Official distribution", "The project's official distribution channel is GitHub Releases, which provides a SHA-256 checksum file. This does not promise that every copy is safe or supported."],
      ["3. Your responsibilities", "Review mods and files before installing. The project does not vet or guarantee third-party mod content; review write or replacement actions before confirming them."],
      ["4. Prohibited uses", "Do not use or distribute the Software for commercial purposes not permitted by its license, circumvent game security or anti-cheat protections, distribute malicious mod content, or convert or redistribute assets without the necessary rights."],
      ["5. Changes and account status", "The project may change, suspend, or discontinue features. The desktop app has no project account. A revised terms version requires active acceptance before management features reopen."],
      ["6. Age and affiliation", "The app does not verify age. GTAV Mods Manager is independent and is not affiliated with or endorsed by Rockstar Games or Take-Two Interactive."],
      ["7. Current links and rights contact", "As reviewed on 2026-12-14, the project has no commissions, sponsorships, paid recommendations, or gifts, and its links do not generate commissions. The full terms describe a proposed rights-report route, not an adopted formal procedure; no response time or message-retention period is set."],
    ]),
    privacy: Object.freeze([
      ["1. Local operation and scope", "Core features use local files and a local database. This source review identified no project account, first-party application server, or telemetry; network requests are made by features you choose."],
      ["2. User-requested network features", "The Settings update and GitHub mod-source checks run only when you request them and send release or repository information to GitHub. Optional AI features send the text you choose to the configured provider. The CLI can create a GitHub report draft; the desktop app does not submit crash reports automatically."],
      ["3. Limited path replacement", "Diagnosis and CLI report drafts replace the current user's home-directory path with <home>; other identifying text may remain. Translation sends selected INI/XML text and extracted DLL strings without de-identification."],
      ["4. Credentials and optional AI", "AI is disabled by default. An API key you provide is stored through the operating system credential store, not in the application database or a plaintext configuration file."],
      ["5. Local data and log handling", "The database and logs are in the app-specific data directory; the log uses size-based rotation. A three-day cleanup interval is checked when logging or reading the log occurs, so it is not a fixed expiry date. Game files and backups use local paths."],
      ["6. Contact and data requests", "You may privately email a request to access, copy or export, correct, or delete information in a message you sent to the project. The project cannot retrieve local app records. Email and GitHub control their own service data. No response time or message-retention period is set."],
    ]),
  }),
  "zh-TW": Object.freeze({
    terms: Object.freeze([
      ["1. 擔保與責任", "在法律允許的最大範圍內，本軟體按「現狀」提供，不附任何擔保。授權全文載有適用的免責責任條款；本摘要不會取代授權。"],
      ["2. 官方發行", "本專案官方發行管道是 GitHub Releases，並提供 SHA-256 校驗檔。這不代表承諾每個副本都安全或獲得支援。"],
      ["3. 使用者責任", "安裝前請檢查模組與檔案。本專案不審核或保證第三方模組內容；確認寫入或取代檔案的操作前，請先檢查。"],
      ["4. 禁止用途", "不得將本軟體用於其授權不允許的商業用途、規避遊戲安全或反作弊保護、散布惡意模組，或在沒有必要權利時轉換或再散布資產。"],
      ["5. 功能變更與帳戶狀態", "專案未來可能變更、暫停或停止功能。桌面 App 沒有專案帳戶。條款版本修訂後，必須主動接受新版本才能重新使用管理功能。"],
      ["6. 年齡與隸屬關係", "App 不進行年齡驗證。GTAV Mods Manager 為獨立專案，未獲 Rockstar Games 或 Take-Two Interactive 背書，亦與其無隸屬關係。"],
      ["7. 目前連結與權利聯絡方式", "截至 2026-12-14 審閱，專案沒有佣金、贊助、付費推薦或贈品，專案連結也不會產生佣金。全文所列權利通報路由仍是建議草案，並非已採行的正式程序；未設定回覆時間或訊息保存期限。"],
    ]),
    privacy: Object.freeze([
      ["1. 本機操作與適用範圍", "核心功能使用本機檔案與資料庫。本次原始碼審閱未發現專案帳號、第一方應用程式伺服器或遙測；網路請求由您選擇的功能發出。"],
      ["2. 使用者要求的網路功能", "設定中的更新與 GitHub 模組來源查詢只會在您要求時執行，並將發行或儲存庫資訊傳送至 GitHub。可選 AI 功能會將您選取的文字送至設定的供應商。CLI 可建立 GitHub 回報草稿；桌面 App 不會自動提交崩潰回報。"],
      ["3. 有限的路徑替換", "診斷與 CLI 回報草稿會將目前使用者的家目錄路徑替換為 <home>；其他識別資訊仍可能保留。翻譯會未經去識別化傳送所選 INI/XML 文字與 DLL 擷取字串。"],
      ["4. 憑證與可選 AI", "AI 預設關閉。您提供的 API 金鑰會透過作業系統憑證儲存區保存，不會放在應用程式資料庫或明文設定檔中。"],
      ["5. 本機資料與日誌處理", "資料庫與日誌位於 App 專屬資料目錄；日誌採大小輪替。記錄或讀取日誌時會檢查三天清理間隔，因此不是固定到期日。遊戲檔案與備份使用本機路徑。"],
      ["6. 聯絡方式與資料請求", "您可私下寄信請求查閱、取得複本或匯出、更正或刪除您寄給專案訊息中的資料。專案無法取回本機 App 記錄。電子郵件與 GitHub 的服務資料由各服務控制。未設定回覆時間或訊息保存期限。"],
    ]),
  }),
});

export function getAppPolicyCopy(locale, tab = "terms") {
  if (!Object.prototype.hasOwnProperty.call(COPY, locale)) return null;
  if (tab !== "terms" && tab !== "privacy") throw new RangeError("Unsupported App policy tab: " + tab);
  return COPY[locale][tab];
}
