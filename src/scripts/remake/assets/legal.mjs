// OpenAI-Codex
// Website-specific legal drafts. They require owner review before publication.

export const LEGAL_COPY = Object.freeze({
  en: Object.freeze({
    terms: Object.freeze({
      paragraphs: [
        "This draft applies to this website and its browser demonstration. It does not replace the separate terms shown by the desktop App. The website provides project information and a fictional, memory-only interface preview; it does not install or operate mods.",
        "The website currently has no user accounts, checkout, or on-site user submissions. There is no sign-up or purchase flow, so this static site does not ask visitors to accept these draft terms. Do not use the demonstration as an instruction to change game files.",
        "The owner may revise, move, or remove website material. To the extent permitted by applicable law, this website and its information are provided without implied warranties, and the owner proposes excluding indirect or consequential loss arising from use of the site. Nothing in this draft excludes liability that cannot lawfully be excluded or limited. The owner must approve this proposed limitation. No governing law or court has been selected for these website terms; the owner must review that point before adoption.",
        "The desktop App has a separate first-run terms and privacy screen. Any acceptance there applies to the App as presented in that screen and is not collected by this website.",
      ],
    }),
    privacy: Object.freeze({
      paragraphs: [
        "This static website has no account, payment form, contact form, comments, user-submitted content, advertising, analytics, or tracking script. Its language selection is carried in the page URL, and the demonstration keeps sample changes in memory until the page is reloaded.",
        "The site is intended for GitHub Pages hosting. GitHub may process connection data such as IP address and request metadata to provide and protect the service. GitHub describes processing that may involve the United States and other locations with applicable safeguards. The project has not set a separate retention period; GitHub's own practices apply. See GitHub Pages information and the GitHub privacy statement.",
        "Opening GitHub, Discord, or another external link takes you to a separate service with its own privacy terms. Choosing the email link opens your configured mail application; if you send a message, its contents are handled by your email provider and the recipient. The project has not set a retention period for support, feedback, or rights requests.",
        "To ask for access to, a copy or export of, correction to, or deletion of information you sent directly to the project, email kingsleygithub@outlook.com, the public project contact for privacy requests. Identify the request, describe the message or information and an approximate date, and give a reply address. Never email passwords or API keys. The project does not ask for identity documents; do not attach them. The owner can review only information under project control; the website cannot inspect or delete data held by GitHub, Discord, an email provider, or your browser. The website does not use browser storage for personal profiles; documentation interface preferences are described in Cookies and storage. Demonstration state resets on reload. Use your browser's site-data controls if you want to clear those preferences. Contact each external provider about data in its service.",
      ],
    }),
    cookies: Object.freeze({
      paragraphs: [
        "The website does not intentionally set application cookies. Its language selection uses the lang URL query parameter, and demonstration state exists only in memory and resets when the page reloads. No optional analytics or advertising scripts are included in the project source. The hosting provider may still process request data or apply service-level behavior.",
        "The redesigned home and the existing documentation are served by the same Astro website. The Starlight documentation interface uses localStorage key starlight-theme for the selected appearance; localStorage has no automatic expiry and remains until browser data is cleared. It uses sessionStorage key sl-sidebar-state for sidebar open state and position in the current tab session; sessionStorage ends with that tab session. These keys store interface preferences, not a user profile or demonstration changes. A previous deployment check found no Set-Cookie response header at that time; this does not guarantee future hosting behavior.",
        "GitHub Pages and linked providers operate their own infrastructure. Check their current notices for service-level storage and request handling.",
      ],
    }),
    disclaimer: Object.freeze({
      paragraphs: [
        "Website text is general project information, not professional, legal, security, or compatibility advice. It may be incomplete or change as releases evolve. The interactive demonstration uses fictional sample data and cannot confirm that a mod, game build, or installation is safe or supported.",
        "The public desktop release is a Windows x64 Beta. The current public release page is the authority for the installers and checksums it actually lists. There is no Linux installer for that release, its installers are unsigned, and the project does not promise a universal GTA V game-build compatibility range. Feature availability can differ by release.",
        "This is an independent community project and is not endorsed by or affiliated with Rockstar Games, Take-Two Interactive, or their subsidiaries. External links lead to services and material controlled by other parties. Their content, availability, security, and handling of information are outside the project's control; review their policies and assess links before use.",
      ],
    }),
    copyright: Object.freeze({
      paragraphs: [
        "© 2026 Kingsley. Website-authored text and visual content are offered under Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0); website source code is offered under PolyForm Noncommercial License 1.0.0. For licensed content, give appropriate credit, link to the license, identify changes, use it non-commercially, and distribute adaptations under the same license without adding restrictions that limit its granted rights. Third-party marks and separately credited material remain with their respective owners; these licenses do not grant rights to Grand Theft Auto or other third-party marks.",
        "To report material you believe infringes your rights, email kingsleygithub@outlook.com. A proposed notice should identify the material and its location, explain the right claimed and basis for the request, provide a reply address, and include enough information for the owner to review it. The owner may ask for clarification and may restrict or remove material after review.",
        "This is a draft process for owner approval, not a promise of a statutory procedure, response deadline, or particular outcome. No retention period has been set for these messages. A reporter may follow up through the same email thread or the relevant hosting platform's reporting tools. A license may grant rights that this notice cannot narrow. Automated copying must respect that license and applicable law; do not bypass access controls or overload the hosting service. The project may use reasonable technical measures to protect service availability, but those measures do not revoke rights granted by the stated content license.",
      ],
    }),
    community: Object.freeze({
      paragraphs: [
        "This website has no forum, comments, account system, or user-submitted content. These draft guidelines describe expected conduct when choosing to participate in the project's GitHub or Discord spaces; each platform's own terms and moderation tools also apply.",
      ],
      list: [
        "Do not post threats, targeted harassment, hateful abuse, unlawful material, malware, or content that exposes another person's private information.",
        "Do not spam, impersonate others, disrupt project work, or use automated activity to overload or abuse community services.",
        "Use the reporting controls available on GitHub or Discord for platform issues. For a project-related concern, email kingsleygithub@outlook.com. Platform operators control their services; the project owner may act only in spaces the project owner manages, after review.",
        "Possible actions in project-managed spaces include requesting content changes, removing material, or restricting participation in that space after review. The project owner cannot moderate parts of GitHub or Discord they do not manage or control other third-party services. No response time or appeal outcome is promised; ask the owner to review a decision through the same platform channel or email thread.",
      ],
    }),
    affiliate: Object.freeze({
      paragraphs: [
        "The project currently has no affiliate links, referral commissions, paid recommendations, sponsorships, or gifts. Links to the project repository, releases, profile, Discord community, and public email are not compensated recommendations.",
        "If this changes, the owner should update this statement and clearly label affected recommendations before publication. This section is a disclosure draft for the current project facts and does not imply that other linked services endorse the project.",
      ],
    }),
    accessibility: Object.freeze({
      paragraphs: [
        "The design target is Web Content Accessibility Guidelines (WCAG) 2.2 Level AA. This is a target, not a certification or a claim that every page currently conforms. The project has not completed a full assistive-technology audit of this candidate.",
        "Known limits include long legal text, incomplete assistive-technology coverage, and product documentation currently available in Traditional Chinese and English only. The browser demonstration is illustrative and may not match every behavior or accessibility detail of the desktop App.",
        "Report an accessibility barrier to kingsleygithub@outlook.com or through the project GitHub repository. Include the page, the task you were trying to complete, and an optional way to reply. No dedicated accessibility office or response deadline has been set.",
      ],
    }),
  }),
  "zh-TW": Object.freeze({
    terms: Object.freeze({
      paragraphs: [
        "本草稿適用於本網站及其瀏覽器示範，不取代桌面 App 顯示的獨立條款。網站提供專案資訊及虛構、僅存在記憶體的介面預覽；不會安裝或操作模組。",
        "網站目前沒有使用者帳號、結帳或站內投稿功能。此靜態網站沒有註冊或購買流程，因此不會要求訪客接受本草稿條款。請勿把互動示範當成修改遊戲檔案的指示。",
        "擁有者可能修訂、移動或移除網站內容。在適用法律允許範圍內，本網站及其資訊不提供默示擔保；擁有者提議排除因使用網站而生的間接或衍生損失。本草稿不排除法律不得排除或限制的責任，且此限制須由擁有者核定。本網站條款尚未選定準據法或管轄法院；擁有者須在採用前核定此項。",
        "桌面 App 有獨立的首次啟動條款與隱私畫面。在該畫面接受的內容適用於畫面所述的 App，不會由本網站收集接受紀錄。",
      ],
    }),
    privacy: Object.freeze({
      paragraphs: [
        "此靜態網站沒有帳號、付款表單、聯絡表單、留言、使用者投稿、廣告、分析或追蹤程式。網站語言放在頁面 URL；互動示範的變更僅存在記憶體，重新載入後重設。",
        "網站預定由 GitHub Pages 託管。GitHub 可能為提供及保護服務而處理 IP 位址、請求中繼資料等連線資料。GitHub 說明資料處理可能涉及美國及其他地區，並採取適用的保護機制。本專案未訂定獨立保存期限；以 GitHub 自身作法為準。請參閱 GitHub Pages 說明與 GitHub 隱私聲明。",
        "開啟 GitHub、Discord 或其他外部連結後，即進入受其自身隱私條款規範的服務。選擇電子郵件連結會開啟你設定的郵件程式；若你寄出郵件，內容會由郵件供應商與收件者處理。本專案尚未訂定支援、意見回饋或權利申請信件的保存期限。",
        "如要查閱、取得直接寄給專案資料的副本或匯出、更正資料，或要求刪除，請寄至 kingsleygithub@outlook.com；這是隱私申請的公開專案聯絡信箱。請說明申請項目、相關郵件或資料及大約日期，並留下回覆地址。請勿以電子郵件寄送密碼或 API 金鑰。本專案不要求身分證件，請勿附上。擁有者只能檢視專案控制範圍內的資料；網站無法檢視或刪除 GitHub、Discord、郵件供應商或你的瀏覽器所持有的資料。本網站不使用瀏覽器儲存個人檔案；文件介面偏好另見 Cookies 與儲存。示範狀態會在重新載入後重設。若想清除上述偏好，請使用瀏覽器的網站資料設定。外部服務中的資料請向該服務供應商申請。",
      ],
    }),
    cookies: Object.freeze({
      paragraphs: [
        "本網站不會刻意設定應用程式 Cookie。語言透過 lang URL 查詢參數選取；互動示範狀態只存在記憶體，重新載入頁面即重設。專案原始碼未加入選用分析或廣告程式；託管服務仍可能處理連線資料或有服務層級行為。",
        "新版首頁與既有文件由同一個 Astro 網站提供。Starlight 文件介面使用 localStorage 鍵 starlight-theme 儲存外觀選擇；localStorage 沒有自動到期時間，會一直保留到瀏覽器資料被清除。它使用 sessionStorage 鍵 sl-sidebar-state 記錄目前分頁工作階段的側欄開合狀態與位置；分頁工作階段結束後即失效。這些是介面偏好，不是使用者個人檔案或示範變更。先前一次部署核查當時未發現 Set-Cookie 回應標頭；這不保證託管服務未來的行為。",
        "GitHub Pages 與外連服務各自營運其基礎設施。服務層級的儲存與請求處理，請查閱服務方當前說明。",
      ],
    }),
    disclaimer: Object.freeze({
      paragraphs: [
        "網站內容是一般專案資訊，不是專業、法律、安全或相容性建議。內容可能不完整，也可能隨版本更新。互動示範使用虛構範例資料，無法確認模組、遊戲版本或安裝環境是否安全或受支援。",
        "目前公開桌面版本為 Windows x64 Beta。實際提供的安裝檔及校驗值，以公開發行頁列出的內容為準。此版本沒有 Linux 安裝程式，安裝程式尚未簽章，且專案不保證通用的 GTA V 遊戲版本相容範圍。功能可能因發行版本而異。",
        "本專案為獨立社群專案，未獲 Rockstar Games、Take-Two Interactive 或其子公司背書，亦與其無隸屬關係。外部連結前往由其他單位控制的服務與內容；內容、可用性、安全及資料處理均非本專案所能控制，使用前請查看其政策並自行評估連結。",
      ],
    }),
    copyright: Object.freeze({
      paragraphs: [
        "© 2026 Kingsley。網站自行撰寫的文字與視覺內容採 Creative Commons 姓名標示－非商業性－相同方式分享 4.0 國際（CC BY-NC-SA 4.0）授權；網站原始碼採 PolyForm Noncommercial License 1.0.0。使用受授權內容時，請適當署名、連結授權、標明修改、僅作非商業使用，並以相同授權散布改作，且不得增加限制已授予權利的條件。第三方標誌及另有標示的素材仍屬各自權利人；上述授權不授予 Grand Theft Auto 或其他第三方商標權利。",
        "若你認為本網站內容侵害你的權利，請寄至 kingsleygithub@outlook.com。建議通知中指出內容及所在位置、說明主張的權利與理由、提供回覆地址，並附上足以供擁有者審查的資料。擁有者可能要求補充資訊，並於審查後限制或移除內容。",
        "這是待擁有者核定的流程草稿，不承諾法定程序、回覆期限或特定結果。此類郵件沒有既定保存期限。申請者可透過同一郵件往來或相關託管平台的檢舉工具追蹤。授權條款已授予的權利不會被本通知縮減；自動擷取須遵守該授權及適用法律，且不得繞過存取控制或使託管服務過載。專案可使用合理技術措施保護服務可用性，但不得因此撤銷明示內容授權已授予的權利。",
      ],
    }),
    community: Object.freeze({
      paragraphs: [
        "本網站沒有論壇、留言、帳號或使用者投稿。以下草擬守則描述參與專案 GitHub 或 Discord 社群時的行為期待；各平台本身的條款與管理工具仍適用。",
      ],
      list: [
        "不得發布威脅、針對個人的騷擾、仇恨攻擊、違法內容、惡意軟體或揭露他人隱私的內容。",
        "不得洗版、冒充他人、妨礙專案工作，或以自動化活動癱瘓、濫用社群服務。",
        "平台本身的問題，請使用 GitHub 或 Discord 提供的檢舉工具。與專案有關的疑慮，請寄至 kingsleygithub@outlook.com。平台營運者管理其自身服務；擁有者只可在其管理的空間於審查後採取措施。",
        "可能措施包括要求調整內容、移除違規材料，或限制在專案管理的空間參與。擁有者不管理 GitHub 或 Discord 的其他區域，也無法控制第三方服務。不承諾回覆時間或申訴結果；可透過同一平台管道或電子郵件往來請擁有者重新檢視決定。",
      ],
    }),
    affiliate: Object.freeze({
      paragraphs: [
        "本專案目前沒有聯盟連結、推薦佣金、付費推薦、贊助或贈品。專案儲存庫、發行頁、個人頁面、Discord 社群及公開信箱連結均無報酬。",
        "若日後情況改變，擁有者應在發布前更新本聲明，並清楚標示受影響的推薦內容。本節是依目前專案事實撰寫的揭露草稿，不表示其他連結服務背書本專案。",
      ],
    }),
    accessibility: Object.freeze({
      paragraphs: [
        "本網站以《Web Content Accessibility Guidelines》（WCAG）2.2 AA 為設計目標；這是目標，不是認證，也不代表目前每一頁都符合。此候選版本尚未完成完整的輔助科技稽核。",
        "已知限制包括法律文字較長、輔助科技測試尚未涵蓋所有情境，以及產品文件目前僅提供繁體中文和英文。瀏覽器示範僅供說明，可能無法呈現桌面 App 的所有操作或無障礙細節。",
        "如遇使用障礙，請寄至 kingsleygithub@outlook.com，或透過專案 GitHub 回報。可附上頁面、嘗試完成的工作及可選的回覆方式。本專案尚未設立無障礙專責單位或回覆期限。",
      ],
    }),
  }),
});
