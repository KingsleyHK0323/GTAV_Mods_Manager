// OpenAI-Codex

export const SUPPORTED_LOCALES = Object.freeze([
  'zh-TW', 'en', 'zh-CN', 'ja', 'ko', 'es', 'fr', 'de', 'it', 'pt-BR',
  'ru', 'pl', 'nl', 'tr', 'id', 'vi', 'th', 'ar',
]);

export const LOCALE_NAMES = Object.freeze({
  'zh-TW': '繁體中文', en: 'English', 'zh-CN': '简体中文', ja: '日本語', ko: '한국어',
  es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', 'pt-BR': 'Português (Brasil)',
  ru: 'Русский', pl: 'Polski', nl: 'Nederlands', tr: 'Türkçe', id: 'Bahasa Indonesia',
  vi: 'Tiếng Việt', th: 'ไทย', ar: 'العربية',
});

export const bannerAlt = Object.freeze({
  'zh-TW': 'Kingsley 的 GTAV Mods Manager 橫幅：夕照城市上方有橙色 V 標誌，底部寫有 GTAV Mods Manager 與 By Kingsley。',
  en: 'GTAV Mods Manager by Kingsley: an orange V emblem over a city at dusk, with the project name and creator credit.',
  'zh-CN': 'Kingsley 的 GTAV Mods Manager 横幅：夕照城市上方有橙色 V 标志，底部写有 GTAV Mods Manager 与 By Kingsley。',
  ja: 'Kingsley による GTAV Mods Manager のバナー。夕暮れの街にオレンジ色の V のロゴが重なり、下部にプロジェクト名と作者名があります。',
  ko: 'Kingsley의 GTAV Mods Manager 배너입니다. 황혼의 도시 위에 주황색 V 로고가 있고 아래에 프로젝트명과 제작자 표기가 있습니다.',
  es: 'Banner de GTAV Mods Manager por Kingsley: un emblema V naranja sobre una ciudad al anochecer, con el nombre del proyecto y el crédito.',
  fr: 'Bannière GTAV Mods Manager par Kingsley : un emblème V orange sur une ville au crépuscule, avec le nom du projet et le crédit.',
  de: 'GTAV Mods Manager-Banner von Kingsley: ein orangefarbenes V-Emblem über einer Stadt bei Dämmerung, mit Projektname und Urheberangabe.',
  it: 'Banner di GTAV Mods Manager di Kingsley: un emblema V arancione su una città al crepuscolo, con il nome del progetto e il credito.',
  'pt-BR': 'Banner do GTAV Mods Manager por Kingsley: um emblema V laranja sobre uma cidade ao anoitecer, com o nome do projeto e os créditos.',
  ru: 'Баннер GTAV Mods Manager от Kingsley: оранжевая эмблема V над городом в сумерках, внизу название проекта и имя автора.',
  pl: 'Baner GTAV Mods Manager autorstwa Kingsleya: pomarańczowy emblemat V nad miastem o zmierzchu, z nazwą projektu i podpisem autora.',
  nl: 'GTAV Mods Manager-banner van Kingsley: een oranje V-embleem boven een stad bij zonsondergang, met de projectnaam en makersvermelding.',
  tr: 'Kingsley imzalı GTAV Mods Manager afişi: gün batımındaki şehrin üzerinde turuncu bir V amblemi, altta proje adı ve yapımcı kredisi.',
  id: 'Banner GTAV Mods Manager oleh Kingsley: lambang V oranye di atas kota saat senja, dengan nama proyek dan kredit pembuat.',
  vi: 'Biểu ngữ GTAV Mods Manager của Kingsley: biểu tượng V màu cam trên thành phố lúc hoàng hôn, kèm tên dự án và ghi công tác giả.',
  th: 'แบนเนอร์ GTAV Mods Manager โดย Kingsley: สัญลักษณ์ V สีส้มเหนือเมืองยามพลบค่ำ พร้อมชื่อโครงการและเครดิตผู้สร้าง',
  ar: 'لافتة GTAV Mods Manager من Kingsley: شعار V برتقالي فوق مدينة عند الغسق، مع اسم المشروع ونسبة العمل إلى منشئه.',
});

export const DESKTOP_PREVIEW_LABELS = Object.freeze({
  'zh-TW': '桌面版 1:1 預覽',
  en: 'Desktop 1:1 preview',
  'zh-CN': '桌面版 1:1 预览',
  ja: 'デスクトップ版 1:1 プレビュー',
  ko: '데스크톱 1:1 미리보기',
  es: 'Vista previa de escritorio 1:1',
  fr: 'Aperçu du bureau 1:1',
  de: '1:1-Desktopvorschau',
  it: 'Anteprima desktop 1:1',
  'pt-BR': 'Prévia do desktop 1:1',
  ru: 'Предпросмотр настольного приложения 1:1',
  pl: 'Podgląd aplikacji 1:1',
  nl: 'Desktopvoorbeeld 1:1',
  tr: '1:1 masaüstü önizlemesi',
  id: 'Pratinjau desktop 1:1',
  vi: 'Bản xem trước máy tính 1:1',
  th: 'ตัวอย่างเดสก์ท็อป 1:1',
  ar: 'معاينة سطح المكتب 1:1',
});

const MESSAGE_KEYS = Object.freeze([
  'skip', 'navFlow', 'navModes', 'navGuides', 'navLegal', 'languageLabel',
  'eyebrow', 'heroTitle', 'heroLead', 'heroDemo', 'heroRelease',
  'workspaceTitle', 'workspaceNote', 'demoPendingTitle', 'demoPendingBody',
  'workflowTitle', 'workflowLead', 'tabLegacy', 'tabLspdfr', 'tabRestricted',
  'detailLegacy', 'detailLspdfr', 'detailRestricted', 'supportTitle', 'supportBody',
  'releaseDetails', 'dialogTitle', 'dialogBody', 'close',
  'guidesTitle', 'guidesLead', 'quickStart', 'releaseGuide', 'modesGuide', 'privacyGuide', 'legalGuide', 'docsLanguageNotice',
  'legalTitle', 'legalDraft', 'legalAvailability', 'lastUpdated',
  'contactTitle', 'contactLead', 'githubProfile', 'discord', 'email', 'unofficial', 'copyright', 'unsupportedLanguage',
]);

const MESSAGE_ROWS = Object.freeze({
  'zh-TW': [
    '跳至主要內容', '流程', '支援模式', '指南', '法務', '語言',
    'WINDOWS BETA · v1.0.0-beta', '先看清楚，再管理模組。', 'GTAV Mods Manager 是 Windows 桌面版 Beta。先了解實際發行內容、支援範圍與限制，再決定是否安裝。', '開啟互動示範', '查看正式發行頁',
    '在瀏覽器試用範例工作區', '僅使用虛構的記憶體資料；不讀取遊戲或系統檔案、不下載、不儲存，也不呼叫外部服務。', '示範元件正在整合', '互動示範由獨立設計元件提供。接入後會顯示於此；目前不模仿尚未提供的 App 控制項。',
    '先理解流程，再選擇模式', '以可逆的示範了解工作順序；真實 App 的結果依安裝版本與模組而異。', 'Legacy 單人模式', 'LSPDFR', 'FiveM／Enhanced',
    '開發文件列為主要開發方向；個別模組與版本仍須自行核對。', '安裝規則與 Legacy 單人模式分開；不代表每個 LSPDFR 模組都相容。', '目前仍在開發或受限，請勿當成已支援功能。',
    'Windows x64 Beta 的實際範圍', '公開的 v1.0.0-beta 發行頁提供 Windows x64 EXE 與 MSI。支援遊戲版本沒有統一保證；開發文件將 Legacy 單人模式與 LSPDFR 列為方向，FiveM／Enhanced 仍在開發或受限。請以所選版本的發行說明為準。', '查看版本細節', 'v1.0.0-beta 發行資訊', '發行頁列出的 Windows x64 EXE、MSI 與校驗資訊才是實際提供內容；此版本沒有 Linux 安裝檔。安裝檔目前未簽章。版本間功能可能不同，沒有任何通用 GTA V 遊戲版本相容範圍的保證。', '關閉',
    '保留的雙語指南', '完整產品文件仍提供繁體中文與英文；下方連結會前往現有 Astro 文件路由。', '快速開始', '發行狀態', '支援模式與限制', '桌面 App 隱私文件', '互動示範', '此網站提供 18 種介面的翻譯；完整產品文件目前僅有繁體中文與英文。',
    '法務與政策草稿', '草稿待擁有者核定 · 最後更新：2026 年 12 月 13 日', '此語言尚無完整法務翻譯。下方不會靜默顯示其他語言內容；請選擇 English 或繁體中文閱讀完整草稿。', '最後更新',
    '聯絡與回饋', '選擇你偏好的公開管道。GitHub、Discord 與電子郵件服務各自適用其政策。', 'GitHub 個人頁', 'Discord 社群', '公開電子郵件', '獨立社群專案，未獲 GTA 官方或相關權利人背書。', '© 2026 Kingsley', '所選語言不受支援；目前明確顯示繁體中文。請使用語言選單選擇一種支援語言。',
  ],
  en: [
    'Skip to main content', 'Workflow', 'Modes', 'Guides', 'Legal', 'Language',
    'WINDOWS BETA · v1.0.0-beta', 'See the process before you manage mods.', 'GTAV Mods Manager is a Windows desktop beta. Review the published release, supported scope, and limits before deciding whether to install it.', 'Explore the sample workspace', 'View the published release',
    'Try a sample workspace in your browser', 'Fictional in-memory data only. No game or system files, downloads, storage, or external service calls.', 'Demo component is being integrated', 'The interactive sample is supplied by a separate design component. It will appear here after integration; this page does not imitate unavailable app controls.',
    'Understand the flow, then choose a mode', 'Use a reversible sample to see the sequence. Real app results depend on the installed version and mod.', 'Legacy single-player', 'LSPDFR', 'FiveM / Enhanced',
    'Listed as a main development focus; check each mod and version separately.', 'Installation rules are separate from Legacy single-player; this does not guarantee that a particular LSPDFR mod is compatible.', 'Still in development or restricted. Do not treat these as supported features.',
    'What the Windows x64 beta covers', 'The published v1.0.0-beta release page lists Windows x64 EXE and MSI installers. No universal game-version compatibility is guaranteed. Development docs list Legacy single-player and LSPDFR as focus areas; FiveM and Enhanced remain in development or restricted. Check the notes for the exact release.', 'View release details', 'v1.0.0-beta release facts', 'The release page is the source for the Windows x64 EXE, MSI, and any checksums actually provided; this version has no Linux installer. The installers are currently unsigned. Features can vary by release, and no universal GTA V game-build range is promised.', 'Close',
    'Existing bilingual guides', 'Full product guides remain available in Traditional Chinese and English. These links open the existing Astro documentation routes.', 'Quick start', 'Release status', 'Supported modes and limits', 'Desktop app privacy guide', 'Interactive demo', 'The site interface is translated into 18 locales. Full product documentation is currently available only in Traditional Chinese and English.',
    'Legal and policy drafts', 'Draft for owner review · Last updated: December 13, 2026', 'Full legal text is currently available in English and Traditional Chinese only. No other language is silently substituted; choose English or Traditional Chinese to read the full draft.', 'Last updated',
    'Contact and feedback', 'Choose a public contact channel. GitHub, Discord, and email providers apply their own policies.', 'GitHub profile', 'Discord community', 'Public email', 'Independent community project; not endorsed by GTA or its rights holders.', '© 2026 Kingsley', 'This language is not supported. Traditional Chinese is shown explicitly; choose a supported language from the selector.',
  ],
  'zh-CN': [
    '跳到主要内容', '流程', '支持模式', '指南', '法律', '语言',
    'WINDOWS BETA · v1.0.0-beta', '先看清流程，再管理模组。', 'GTAV Mods Manager 是 Windows 桌面 Beta 版。请先查看正式发布内容、支持范围和限制，再决定是否安装。', '体验交互演示', '查看正式发布页',
    '在浏览器体验示例工作区', '仅使用虚构的内存数据；不读取游戏或系统文件、不下载、不存储，也不调用外部服务。', '演示组件正在接入', '交互示例由独立设计组件提供。接入后会显示在此；目前不会伪装成尚未提供的 App 控件。',
    '先了解流程，再选择模式', '通过可撤销的示例了解步骤；实际 App 结果取决于安装版本和模组。', 'Legacy 单人模式', 'LSPDFR', 'FiveM／Enhanced',
    '开发文档列为主要开发方向；请分别核对模组与版本。', '安装规则与 Legacy 单人模式不同；不保证特定 LSPDFR 模组兼容。', '仍在开发或受限，不要视为已支持功能。',
    'Windows x64 Beta 的实际范围', '公开的 v1.0.0-beta 发布页列有 Windows x64 EXE 和 MSI。没有统一的游戏版本兼容保证。开发文档将 Legacy 单人模式和 LSPDFR 列为方向；FiveM 和 Enhanced 仍在开发或受限。请以对应版本说明为准。', '查看版本详情', 'v1.0.0-beta 发布信息', '发布页才是 Windows x64 EXE、MSI 和实际校验信息的来源；此版本没有 Linux 安装程序。安装程序目前未签名。各版本功能可能不同，也不保证通用的 GTA V 游戏版本范围。', '关闭',
    '现有双语指南', '完整产品指南仍提供繁体中文和英语；以下链接会打开现有 Astro 文档。', '快速开始', '发布状态', '支持模式与限制', '桌面 App 隐私指南', '交互演示', '网站界面提供 18 种语言；完整产品文档目前只有繁体中文和英语。',
    '法律与政策草稿', '草稿待所有者审核 · 最后更新：2026年12月13日', '完整法律文本目前仅提供英语和繁体中文。不会静默替换成其他语言；请选择 English 或繁体中文查看完整草稿。', '最后更新',
    '联系与反馈', '选择公开联系渠道。GitHub、Discord 和电子邮件服务各自适用其政策。', 'GitHub 个人主页', 'Discord 社群', '公开电子邮件', '独立社群项目，未获 GTA 或相关权利人背书。', '© 2026 Kingsley', '不支持所选语言；当前明确显示繁体中文。请从语言选单选择支持的语言。',
  ],
  ja: [
    '本文へ移動', '流れ', 'モード', 'ガイド', '法務', '言語',
    'WINDOWS BETA · v1.0.0-beta', '流れを確かめてから、Mod を管理。', 'GTAV Mods Manager は Windows デスクトップ版のベータです。導入前に公開リリース、対応範囲、制限をご確認ください。', 'サンプルを操作', '公開リリースを見る',
    'ブラウザーでサンプルを確認', '架空のメモリー内データのみを使用します。ゲームやシステムのファイル、ダウンロード、保存、外部サービス呼び出しはありません。', 'デモを準備中', '対話型サンプルは別のデザインモジュールが提供します。連携後にここへ表示します。未提供のアプリ機能を装うことはありません。',
    '流れを見てからモードを選択', '元に戻せるサンプルで手順を確認します。実際の結果はアプリの版と Mod によって異なります。', 'Legacy シングルプレイヤー', 'LSPDFR', 'FiveM / Enhanced',
    '開発資料で主な開発対象とされています。Mod と版ごとに確認してください。', 'Legacy シングルプレイヤーとは別の導入規則です。個々の LSPDFR Mod の互換性は保証しません。', '開発中または制限中です。対応済み機能として扱わないでください。',
    'Windows x64 ベータの範囲', '公開された v1.0.0-beta のリリースページには Windows x64 EXE と MSI が記載されています。ゲーム版の一律の互換性保証はありません。開発資料では Legacy シングルプレイヤーと LSPDFR が重点領域で、FiveM と Enhanced は開発中または制限中です。各版の説明をご確認ください。', 'リリース詳細', 'v1.0.0-beta の情報', 'Windows x64 EXE、MSI、実際に掲載されたチェックサムはリリースページで確認してください。この版に Linux インストーラーはありません。インストーラーは現在未署名です。機能は版ごとに異なり、共通の GTA V ゲームビルド範囲は保証されません。', '閉じる',
    '既存の二言語ガイド', '製品ガイドは引き続き繁体字中国語と英語で提供します。リンクは既存の Astro ドキュメントを開きます。', 'クイックスタート', 'リリース状況', '対応モードと制限', 'デスクトップアプリのプライバシー', 'インタラクティブデモ', 'サイトの UI は 18 言語です。製品ドキュメント全文は現在、繁体字中国語と英語のみです。',
    '法務・ポリシー草稿', '所有者の確認待ち · 最終更新：2026年12月13日', '法務全文は現在、英語と繁体字中国語のみです。他言語への置き換えは行いません。英語または繁体字中国語を選択してください。', '最終更新',
    '連絡・フィードバック', '公開連絡先を選択してください。GitHub、Discord、メール各社のポリシーが適用されます。', 'GitHub プロフィール', 'Discord コミュニティ', '公開メール', '独立したコミュニティプロジェクトであり、GTA または権利者の公認を受けていません。', '© 2026 Kingsley', '選択した言語は未対応です。繁体字中国語を表示中です。選択メニューから対応言語を選んでください。',
  ],
  ko: [
    '본문으로 건너뛰기', '흐름', '모드', '가이드', '법률', '언어',
    'WINDOWS BETA · v1.0.0-beta', '흐름을 먼저 보고 모드를 관리하세요.', 'GTAV Mods Manager는 Windows 데스크톱 베타입니다. 설치를 결정하기 전에 공개 릴리스와 지원 범위, 제한을 확인하세요.', '샘플 둘러보기', '공개 릴리스 보기',
    '브라우저에서 샘플 작업 공간 보기', '가상의 메모리 데이터만 사용합니다. 게임이나 시스템 파일을 읽지 않고, 다운로드·저장·외부 서비스 호출을 하지 않습니다.', '데모 구성 요소 통합 중', '대화형 샘플은 별도 디자인 구성 요소가 제공합니다. 통합 후 이곳에 표시되며, 제공되지 않는 앱 기능을 흉내 내지 않습니다.',
    '흐름을 이해한 뒤 모드 선택', '되돌릴 수 있는 샘플로 순서를 살펴보세요. 실제 앱 결과는 버전과 모드에 따라 다릅니다.', 'Legacy 싱글 플레이어', 'LSPDFR', 'FiveM / Enhanced',
    '개발 문서의 주요 개발 대상입니다. 모드와 버전을 따로 확인하세요.', 'Legacy 싱글 플레이어와 설치 규칙이 다릅니다. 특정 LSPDFR 모드의 호환성을 보장하지 않습니다.', '개발 중이거나 제한되어 있습니다. 지원 기능으로 간주하지 마세요.',
    'Windows x64 베타의 실제 범위', '공개 v1.0.0-beta 릴리스 페이지에 Windows x64 EXE와 MSI가 있습니다. 게임 버전 호환성을 일괄 보장하지 않습니다. 개발 문서는 Legacy 싱글 플레이어와 LSPDFR을 중점으로 안내하며 FiveM과 Enhanced는 개발 중이거나 제한됩니다. 해당 릴리스 안내를 확인하세요.', '릴리스 세부 정보', 'v1.0.0-beta 릴리스 정보', '실제 Windows x64 EXE, MSI 및 체크섬은 릴리스 페이지를 확인하세요. 이 버전에는 Linux 설치 파일이 없습니다. 설치 파일은 현재 서명되지 않았습니다. 기능은 릴리스마다 다를 수 있으며 GTA V 빌드 범위를 보장하지 않습니다.', '닫기',
    '기존 이중 언어 가이드', '제품 문서는 계속 번체 중국어와 영어로 제공됩니다. 링크는 기존 Astro 문서로 이동합니다.', '빠른 시작', '릴리스 상태', '지원 모드 및 제한', '데스크톱 앱 개인정보 안내', '대화형 데모', '사이트 UI는 18개 언어로 번역되어 있습니다. 전체 제품 문서는 현재 번체 중국어와 영어만 제공합니다.',
    '법률 및 정책 초안', '소유자 검토 대기 · 최종 업데이트: 2026년 12월 13일', '전체 법률 문서는 현재 영어와 번체 중국어만 제공됩니다. 다른 언어로 조용히 대체하지 않습니다. 전체 초안을 보려면 English 또는 번체 중국어를 선택하세요.', '최종 업데이트',
    '연락 및 의견', '공개 연락 채널을 선택하세요. GitHub, Discord, 이메일 서비스에는 각자의 정책이 적용됩니다.', 'GitHub 프로필', 'Discord 커뮤니티', '공개 이메일', 'GTA 또는 권리자의 승인을 받지 않은 독립 커뮤니티 프로젝트입니다.', '© 2026 Kingsley', '선택한 언어는 지원되지 않습니다. 번체 중국어를 명시적으로 표시합니다. 언어 선택기에서 지원 언어를 고르세요.',
  ],
  es: [
    'Saltar al contenido principal', 'Flujo', 'Modos', 'Guías', 'Legal', 'Idioma',
    'WINDOWS BETA · v1.0.0-beta', 'Comprueba el proceso antes de gestionar mods.', 'GTAV Mods Manager es una beta de escritorio para Windows. Revisa la versión publicada, el alcance y los límites antes de instalarla.', 'Explorar la muestra', 'Ver la versión publicada',
    'Prueba un espacio de muestra en el navegador', 'Solo datos ficticios en memoria. No lee archivos del juego ni del sistema, no descarga, no guarda y no llama a servicios externos.', 'Integración de la demo en curso', 'La muestra interactiva la aporta un componente de diseño independiente. Aparecerá aquí al integrarse; esta página no simula controles de la app que aún no están disponibles.',
    'Entiende el flujo y luego elige un modo', 'Usa una muestra reversible para conocer los pasos. El resultado real depende de la versión instalada y del mod.', 'Legacy para un jugador', 'LSPDFR', 'FiveM / Enhanced',
    'Las guías de desarrollo lo señalan como foco principal. Comprueba cada mod y versión.', 'Las reglas de instalación son distintas de Legacy; no garantizan la compatibilidad de un mod LSPDFR concreto.', 'Aún en desarrollo o restringido. No lo consideres una función disponible.',
    'Alcance de la beta Windows x64', 'La página pública de v1.0.0-beta enumera instaladores EXE y MSI para Windows x64. No se garantiza compatibilidad con una versión concreta del juego. La documentación de desarrollo se centra en Legacy y LSPDFR; FiveM y Enhanced siguen en desarrollo o restringidos. Consulta las notas de cada versión.', 'Ver detalles', 'Datos de v1.0.0-beta', 'La página de la versión indica los EXE, MSI y sumas de comprobación realmente disponibles; esta versión no tiene instalador para Linux. Los instaladores no están firmados actualmente. Las funciones pueden variar y no se promete un rango universal de compilaciones de GTA V.', 'Cerrar',
    'Guías bilingües existentes', 'La documentación completa del producto sigue en chino tradicional e inglés. Estos enlaces abren las rutas Astro existentes.', 'Inicio rápido', 'Estado de versiones', 'Modos y límites', 'Privacidad de la app de escritorio', 'Demo interactiva', 'La interfaz del sitio está traducida a 18 idiomas. La documentación completa del producto solo está disponible en chino tradicional e inglés.',
    'Borradores legales y políticas', 'Pendiente de aprobación del propietario · Actualizado: 13 de diciembre de 2026', 'El texto legal completo solo está disponible en inglés y chino tradicional. No se muestra otra traducción como sustituto; elige English o chino tradicional para leer el borrador completo.', 'Última actualización',
    'Contacto y comentarios', 'Elige un canal público. GitHub, Discord y el proveedor de correo tienen sus propias políticas.', 'Perfil de GitHub', 'Comunidad de Discord', 'Correo público', 'Proyecto comunitario independiente; no está respaldado por GTA ni por sus titulares de derechos.', '© 2026 Kingsley', 'Este idioma no está disponible. Se muestra explícitamente chino tradicional; elige un idioma compatible en el selector.',
  ],
  fr: [
    'Aller au contenu principal', 'Parcours', 'Modes', 'Guides', 'Mentions', 'Langue',
    'WINDOWS BETA · v1.0.0-beta', 'Comprenez le parcours avant de gérer vos mods.', 'GTAV Mods Manager est une bêta de bureau pour Windows. Consultez la version publiée, son périmètre et ses limites avant toute installation.', 'Explorer la démonstration', 'Voir la version publiée',
    'Essayez un espace de démonstration dans le navigateur', 'Données fictives en mémoire uniquement. Aucun fichier du jeu ou du système n’est lu, aucun téléchargement ni stockage, aucun appel à un service externe.', 'Intégration de la démo en cours', 'La démonstration interactive est fournie par un composant de conception séparé. Elle apparaîtra ici après intégration ; cette page ne simule pas de commandes indisponibles.',
    'Comprenez le parcours, puis choisissez un mode', 'Une démonstration réversible présente les étapes. Le résultat réel dépend de la version installée et du mod.', 'Legacy solo', 'LSPDFR', 'FiveM / Enhanced',
    'Indiqué comme priorité du développement. Vérifiez chaque mod et version.', 'Les règles d’installation diffèrent de Legacy solo ; la compatibilité d’un mod LSPDFR précis n’est pas garantie.', 'En développement ou limité. Ne le considérez pas comme pris en charge.',
    'Périmètre de la bêta Windows x64', 'La page publique v1.0.0-beta répertorie des installateurs EXE et MSI Windows x64. Aucune compatibilité générale avec une version du jeu n’est garantie. La documentation de développement cible Legacy solo et LSPDFR ; FiveM et Enhanced restent en développement ou limités. Consultez les notes de la version concernée.', 'Détails de la version', 'Informations v1.0.0-beta', 'La page de publication indique les fichiers EXE, MSI et sommes de contrôle réellement disponibles ; cette version n’a pas d’installateur Linux. Les installateurs ne sont pas signés actuellement. Les fonctions peuvent varier et aucune plage universelle de versions de GTA V n’est promise.', 'Fermer',
    'Guides bilingues existants', 'La documentation complète du produit reste disponible en chinois traditionnel et en anglais. Ces liens ouvrent les routes Astro existantes.', 'Démarrage rapide', 'État des versions', 'Modes et limites', 'Confidentialité de l’application', 'Démo interactive', 'L’interface du site est traduite en 18 langues. La documentation complète du produit n’est actuellement disponible qu’en chinois traditionnel et en anglais.',
    'Brouillons juridiques et politiques', 'À valider par le propriétaire · Mise à jour : 13 décembre 2026', 'Le texte juridique complet est disponible en anglais et en chinois traditionnel uniquement. Aucune autre langue n’est affichée en remplacement ; choisissez English ou le chinois traditionnel pour lire le brouillon complet.', 'Dernière mise à jour',
    'Contact et commentaires', 'Choisissez un canal public. GitHub, Discord et le fournisseur de messagerie appliquent leurs propres politiques.', 'Profil GitHub', 'Communauté Discord', 'E-mail public', 'Projet communautaire indépendant, non approuvé par GTA ni par ses titulaires de droits.', '© 2026 Kingsley', 'Cette langue n’est pas prise en charge. Le chinois traditionnel est affiché explicitement ; choisissez une langue disponible.',
  ],
  de: [
    'Zum Hauptinhalt', 'Ablauf', 'Modi', 'Anleitungen', 'Rechtliches', 'Sprache',
    'WINDOWS BETA · v1.0.0-beta', 'Erst den Ablauf verstehen, dann Mods verwalten.', 'GTAV Mods Manager ist eine Windows-Desktop-Beta. Prüfe vor der Installation die veröffentlichte Version, den Umfang und die Grenzen.', 'Beispiel ausprobieren', 'Veröffentlichte Version ansehen',
    'Beispielarbeitsbereich im Browser testen', 'Nur fiktive Daten im Arbeitsspeicher. Keine Spiel- oder Systemdateien, Downloads, Speicherung oder externen Dienstaufrufe.', 'Demo-Komponente wird integriert', 'Die interaktive Demo stammt aus einer separaten Designkomponente. Nach der Integration erscheint sie hier; nicht verfügbare App-Funktionen werden nicht nachgebildet.',
    'Ablauf ansehen und dann Modus wählen', 'Ein umkehrbares Beispiel zeigt die Schritte. Das echte Ergebnis hängt von App-Version und Mod ab.', 'Legacy Einzelspieler', 'LSPDFR', 'FiveM / Enhanced',
    'In den Entwicklungsunterlagen als Schwerpunkt genannt. Prüfe jedes Mod und jede Version einzeln.', 'Andere Installationsregeln als Legacy Einzelspieler; keine Garantie für die Kompatibilität eines bestimmten LSPDFR-Mods.', 'Noch in Entwicklung oder eingeschränkt. Nicht als unterstützte Funktion verstehen.',
    'Umfang der Windows-x64-Beta', 'Die öffentliche Version v1.0.0-beta listet Windows-x64-EXE- und MSI-Installer. Eine allgemeine Kompatibilität mit Spielversionen wird nicht zugesichert. Entwicklungsunterlagen nennen Legacy Einzelspieler und LSPDFR als Schwerpunkt; FiveM und Enhanced sind noch in Entwicklung oder eingeschränkt. Beachte die Hinweise zur jeweiligen Version.', 'Versionsdetails ansehen', 'Fakten zu v1.0.0-beta', 'Die Release-Seite nennt die tatsächlich verfügbaren Windows-x64-EXE-, MSI-Dateien und Prüfsummen; diese Version hat keinen Linux-Installer. Die Installer sind derzeit unsigniert. Funktionen können je Release variieren; ein allgemeiner GTA-V-Buildbereich wird nicht versprochen.', 'Schließen',
    'Bestehende zweisprachige Anleitungen', 'Die vollständige Produktdokumentation bleibt auf Traditionellem Chinesisch und Englisch verfügbar. Diese Links öffnen bestehende Astro-Routen.', 'Schnellstart', 'Release-Status', 'Modi und Grenzen', 'Datenschutz der Desktop-App', 'Interaktive Demo', 'Die Website-Oberfläche ist in 18 Sprachen übersetzt. Die vollständige Produktdokumentation gibt es derzeit nur auf Traditionellem Chinesisch und Englisch.',
    'Rechts- und Richtlinienentwürfe', 'Zur Prüfung durch den Eigentümer · Aktualisiert: 13. Dezember 2026', 'Der vollständige Rechtstext ist derzeit nur auf Englisch und Traditionellem Chinesisch verfügbar. Es wird keine andere Sprache stillschweigend eingesetzt; wähle English oder Traditionelles Chinesisch.', 'Zuletzt aktualisiert',
    'Kontakt und Feedback', 'Wähle einen öffentlichen Kontaktweg. Für GitHub, Discord und E-Mail gelten jeweils eigene Richtlinien.', 'GitHub-Profil', 'Discord-Community', 'Öffentliche E-Mail', 'Unabhängiges Community-Projekt; nicht von GTA oder Rechteinhabern unterstützt.', '© 2026 Kingsley', 'Diese Sprache wird nicht unterstützt. Traditionelles Chinesisch wird ausdrücklich angezeigt; wähle eine unterstützte Sprache.',
  ],
  it: [
    'Vai al contenuto principale', 'Percorso', 'Modalità', 'Guide', 'Note legali', 'Lingua',
    'WINDOWS BETA · v1.0.0-beta', 'Conosci il flusso prima di gestire le mod.', 'GTAV Mods Manager è una beta desktop per Windows. Prima di installarlo, consulta la versione pubblicata, l’ambito di supporto e i limiti.', 'Esplora il campione', 'Vedi la versione pubblicata',
    'Prova un’area campione nel browser', 'Solo dati fittizi in memoria. Nessun file di gioco o di sistema letto, nessun download o salvataggio, nessuna chiamata a servizi esterni.', 'Demo in integrazione', 'La demo interattiva è fornita da un componente di design separato. Apparirà qui dopo l’integrazione; questa pagina non simula controlli dell’app non disponibili.',
    'Osserva il flusso e scegli una modalità', 'Un esempio reversibile mostra i passaggi. I risultati reali dipendono dalla versione installata e dalla mod.', 'Legacy giocatore singolo', 'LSPDFR', 'FiveM / Enhanced',
    'Indicato come obiettivo principale nei documenti di sviluppo. Verifica ogni mod e versione.', 'Regole d’installazione diverse da Legacy; non garantisce la compatibilità di una specifica mod LSPDFR.', 'Ancora in sviluppo o con restrizioni. Non considerarle funzioni supportate.',
    'Ambito della beta Windows x64', 'La release pubblica v1.0.0-beta elenca installer EXE e MSI per Windows x64. Non è garantita la compatibilità con una versione di gioco specifica. I documenti di sviluppo indicano Legacy e LSPDFR come aree principali; FiveM ed Enhanced sono in sviluppo o limitati. Consulta le note della versione scelta.', 'Dettagli release', 'Informazioni v1.0.0-beta', 'La pagina della release è la fonte per EXE, MSI e checksum effettivamente disponibili; questa versione non ha un installer Linux. Gli installer sono al momento senza firma. Le funzioni variano tra versioni e non è dichiarato un intervallo universale di build di GTA V.', 'Chiudi',
    'Guide bilingui esistenti', 'La documentazione completa del prodotto resta in cinese tradizionale e inglese. I link aprono le route Astro esistenti.', 'Avvio rapido', 'Stato release', 'Modalità e limiti', 'Privacy dell’app desktop', 'Demo interattiva', 'L’interfaccia del sito è tradotta in 18 lingue. La documentazione completa del prodotto è disponibile solo in cinese tradizionale e inglese.',
    'Bozze legali e politiche', 'Da approvare dal proprietario · Aggiornato: 13 dicembre 2026', 'Il testo legale completo è disponibile solo in inglese e cinese tradizionale. Nessun’altra lingua viene mostrata in sostituzione; scegli English o cinese tradizionale.', 'Ultimo aggiornamento',
    'Contatti e feedback', 'Scegli un canale pubblico. GitHub, Discord e il provider e-mail applicano le proprie politiche.', 'Profilo GitHub', 'Community Discord', 'E-mail pubblica', 'Progetto comunitario indipendente, non approvato da GTA o dai titolari dei diritti.', '© 2026 Kingsley', 'Questa lingua non è supportata. Il cinese tradizionale è mostrato esplicitamente; scegli una lingua supportata.',
  ],
  'pt-BR': [
    'Ir para o conteúdo principal', 'Fluxo', 'Modos', 'Guias', 'Legal', 'Idioma',
    'WINDOWS BETA · v1.0.0-beta', 'Entenda o fluxo antes de gerenciar mods.', 'GTAV Mods Manager é uma versão beta para desktop Windows. Confira o lançamento público, o escopo e os limites antes de instalar.', 'Explorar a demonstração', 'Ver o lançamento público',
    'Teste um espaço de exemplo no navegador', 'Somente dados fictícios em memória. Não lê arquivos do jogo ou do sistema, não baixa, não armazena e não chama serviços externos.', 'Componente da demo em integração', 'A demonstração interativa vem de um componente de design separado. Ela será exibida aqui após a integração; a página não imita controles indisponíveis do app.',
    'Entenda o fluxo e depois escolha o modo', 'Um exemplo reversível mostra as etapas. O resultado real depende da versão instalada e do mod.', 'Legacy para um jogador', 'LSPDFR', 'FiveM / Enhanced',
    'Indicado como foco principal nos documentos de desenvolvimento. Confira cada mod e versão.', 'As regras de instalação diferem de Legacy; não há garantia de compatibilidade para um mod LSPDFR específico.', 'Ainda em desenvolvimento ou com restrições. Não considere um recurso compatível.',
    'Escopo da beta Windows x64', 'A versão pública v1.0.0-beta lista instaladores EXE e MSI para Windows x64. Não há garantia universal para versões do jogo. Os documentos de desenvolvimento apontam Legacy e LSPDFR como foco; FiveM e Enhanced continuam em desenvolvimento ou restritos. Consulte as notas da versão escolhida.', 'Ver detalhes', 'Informações de v1.0.0-beta', 'A página da versão mostra os arquivos EXE, MSI e hashes realmente disponíveis; esta versão não tem instalador Linux. Os instaladores não são assinados no momento. Os recursos variam por versão e não há promessa de uma faixa universal de builds do GTA V.', 'Fechar',
    'Guias bilíngues existentes', 'A documentação completa do produto continua em chinês tradicional e inglês. Os links abrem as rotas Astro existentes.', 'Início rápido', 'Status da versão', 'Modos e limites', 'Privacidade do app desktop', 'Demo interativa', 'A interface do site está traduzida para 18 idiomas. A documentação completa do produto está disponível apenas em chinês tradicional e inglês.',
    'Rascunhos legais e políticas', 'Aguardando aprovação do proprietário · Atualizado em 13 de dezembro de 2026', 'O texto legal completo está disponível somente em inglês e chinês tradicional. Nenhum idioma é substituído silenciosamente; escolha English ou chinês tradicional.', 'Última atualização',
    'Contato e feedback', 'Escolha um canal público. GitHub, Discord e o serviço de e-mail têm políticas próprias.', 'Perfil do GitHub', 'Comunidade do Discord', 'E-mail público', 'Projeto comunitário independente, sem endosso do GTA ou de seus titulares de direitos.', '© 2026 Kingsley', 'Este idioma não é compatível. O chinês tradicional é exibido explicitamente; escolha um idioma compatível no seletor.',
  ],
  ru: [
    'Перейти к основному содержимому', 'Порядок', 'Режимы', 'Руководства', 'Правовая информация', 'Язык',
    'WINDOWS BETA · v1.0.0-beta', 'Сначала разберитесь в процессе, затем управляйте модами.', 'GTAV Mods Manager — бета-версия приложения для Windows. Перед установкой проверьте опубликованный выпуск, область поддержки и ограничения.', 'Открыть демонстрацию', 'Посмотреть выпуск',
    'Пример рабочей области в браузере', 'Только вымышленные данные в памяти. Файлы игры и системы не читаются, загрузок и сохранения нет, внешние сервисы не вызываются.', 'Демо-компонент интегрируется', 'Интерактивный пример предоставляет отдельный дизайн-компонент. Он появится здесь после интеграции; недоступные функции приложения не имитируются.',
    'Изучите процесс и выберите режим', 'Обратимый пример показывает последовательность. Реальный результат зависит от версии приложения и мода.', 'Legacy одиночная игра', 'LSPDFR', 'FiveM / Enhanced',
    'Указано в документации как основное направление разработки. Проверяйте каждый мод и версию.', 'Правила установки отличаются от Legacy; совместимость конкретного мода LSPDFR не гарантируется.', 'В разработке или ограничено. Не считайте эти функции поддерживаемыми.',
    'Область поддержки Windows x64 Beta', 'На странице публичного выпуска v1.0.0-beta указаны установщики EXE и MSI для Windows x64. Универсальная совместимость с версиями игры не гарантируется. Документация разработки выделяет Legacy и LSPDFR; FiveM и Enhanced ещё разрабатываются или ограничены. Сверяйтесь с примечаниями нужной версии.', 'Подробности выпуска', 'Сведения о v1.0.0-beta', 'На странице выпуска указаны фактически доступные EXE, MSI и контрольные суммы; в этой версии нет установщика Linux. Установщики сейчас не подписаны. Возможности различаются по версиям; универсальный диапазон сборок GTA V не обещается.', 'Закрыть',
    'Существующие двуязычные руководства', 'Полная документация продукта остаётся на традиционном китайском и английском. Ссылки ведут к существующим страницам Astro.', 'Быстрый старт', 'Статус выпуска', 'Режимы и ограничения', 'Конфиденциальность приложения', 'Интерактивное демо', 'Интерфейс сайта переведён на 18 языков. Полная документация продукта сейчас доступна только на традиционном китайском и английском.',
    'Правовые черновики и политики', 'Ожидает утверждения владельцем · Обновлено: 13 декабря 2026 г.', 'Полный юридический текст сейчас доступен только на английском и традиционном китайском. Другой язык не подставляется незаметно; выберите English или традиционный китайский.', 'Последнее обновление',
    'Контакты и отзывы', 'Выберите открытый канал связи. Для GitHub, Discord и электронной почты действуют отдельные политики.', 'Профиль GitHub', 'Сообщество Discord', 'Публичная почта', 'Независимый проект сообщества; не одобрен GTA или правообладателями.', '© 2026 Kingsley', 'Этот язык не поддерживается. Явно отображается традиционный китайский; выберите язык из списка.',
  ],
  pl: [
    'Przejdź do treści głównej', 'Przebieg', 'Tryby', 'Poradniki', 'Prawo', 'Język',
    'WINDOWS BETA · v1.0.0-beta', 'Najpierw poznaj przebieg, potem zarządzaj modami.', 'GTAV Mods Manager to desktopowa beta dla Windows. Przed instalacją sprawdź wydanie publiczne, zakres i ograniczenia.', 'Otwórz przykład', 'Zobacz wydanie publiczne',
    'Wypróbuj przykładowy obszar w przeglądarce', 'Wyłącznie fikcyjne dane w pamięci. Bez odczytu plików gry lub systemu, pobierania, zapisu i wywołań zewnętrznych usług.', 'Trwa integracja demo', 'Interaktywny przykład dostarcza osobny komponent projektowy. Pojawi się tu po integracji; strona nie udaje niedostępnych funkcji aplikacji.',
    'Poznaj przebieg i wybierz tryb', 'Odwracalny przykład pokazuje kolejność. Wynik aplikacji zależy od wersji i moda.', 'Legacy dla jednego gracza', 'LSPDFR', 'FiveM / Enhanced',
    'W dokumentacji rozwoju wskazane jako główny obszar. Sprawdź osobno każdy mod i wersję.', 'Inne zasady instalacji niż Legacy; brak gwarancji zgodności konkretnego moda LSPDFR.', 'Wciąż w rozwoju lub ograniczone. Nie traktuj jako obsługiwanych funkcji.',
    'Zakres bety Windows x64', 'Publiczne wydanie v1.0.0-beta wymienia instalatory EXE i MSI dla Windows x64. Nie ma ogólnej gwarancji zgodności wersji gry. Dokumentacja rozwoju wskazuje Legacy i LSPDFR; FiveM i Enhanced pozostają w rozwoju lub są ograniczone. Sprawdź informacje dla wybranego wydania.', 'Szczegóły wydania', 'Informacje o v1.0.0-beta', 'Strona wydania podaje faktyczne pliki EXE, MSI i sumy kontrolne; ta wersja nie ma instalatora Linux. Instalatory nie są obecnie podpisane. Funkcje mogą się różnić; nie podajemy uniwersalnego zakresu kompilacji GTA V.', 'Zamknij',
    'Istniejące poradniki dwujęzyczne', 'Pełna dokumentacja produktu pozostaje po chińsku tradycyjnym i angielsku. Linki otwierają istniejące trasy Astro.', 'Szybki start', 'Status wydania', 'Tryby i ograniczenia', 'Prywatność aplikacji', 'Interaktywne demo', 'Interfejs strony ma 18 wersji językowych. Pełna dokumentacja produktu jest obecnie tylko po chińsku tradycyjnym i angielsku.',
    'Projekty informacji prawnych', 'Do zatwierdzenia przez właściciela · Aktualizacja: 13 grudnia 2026 r.', 'Pełny tekst prawny jest obecnie dostępny tylko po angielsku i chińsku tradycyjnym. Nie podstawiamy po cichu innego języka; wybierz English lub chiński tradycyjny.', 'Ostatnia aktualizacja',
    'Kontakt i opinie', 'Wybierz publiczny kanał kontaktu. GitHub, Discord i poczta mają własne zasady.', 'Profil GitHub', 'Społeczność Discord', 'Publiczny e-mail', 'Niezależny projekt społecznościowy, niezatwierdzony przez GTA ani właścicieli praw.', '© 2026 Kingsley', 'Ten język nie jest obsługiwany. Jawnie wyświetlany jest chiński tradycyjny; wybierz obsługiwany język.',
  ],
  nl: [
    'Ga naar de hoofdinhoud', 'Stappen', 'Modi', 'Gidsen', 'Juridisch', 'Taal',
    'WINDOWS BETA · v1.0.0-beta', 'Bekijk eerst de werkwijze en beheer dan mods.', 'GTAV Mods Manager is een Windows-desktopbeta. Bekijk de gepubliceerde release, het bereik en de beperkingen voordat je installeert.', 'Bekijk de demo', 'Bekijk de gepubliceerde release',
    'Probeer een voorbeeldwerkruimte in de browser', 'Alleen fictieve gegevens in het geheugen. Geen game- of systeembestanden, downloads, opslag of externe serviceaanroepen.', 'Demo-onderdeel wordt geïntegreerd', 'De interactieve demo komt uit een afzonderlijk ontwerpcomponent. Na integratie verschijnt die hier; deze pagina doet geen onbeschikbare app-functies na.',
    'Begrijp de stappen en kies een modus', 'Een omkeerbaar voorbeeld laat de volgorde zien. Het echte resultaat hangt af van de app-versie en mod.', 'Legacy singleplayer', 'LSPDFR', 'FiveM / Enhanced',
    'In ontwikkeldocumentatie genoemd als hoofdprioriteit. Controleer elke mod en versie apart.', 'Andere installatieregels dan Legacy; compatibiliteit van een specifieke LSPDFR-mod is niet gegarandeerd.', 'Nog in ontwikkeling of beperkt. Beschouw dit niet als ondersteunde functie.',
    'Bereik van de Windows x64-beta', 'De openbare v1.0.0-beta-release vermeldt Windows x64 EXE- en MSI-installers. Er is geen algemene garantie voor gameversies. Ontwikkeldocumentatie richt zich op Legacy en LSPDFR; FiveM en Enhanced zijn nog in ontwikkeling of beperkt. Raadpleeg de notities van de gekozen release.', 'Bekijk releasedetails', 'Feiten over v1.0.0-beta', 'De releasepagina vermeldt de werkelijk beschikbare EXE-, MSI-bestanden en hashes; deze versie heeft geen Linux-installer. De installers zijn momenteel niet ondertekend. Functies verschillen per release; er wordt geen universeel GTA V-buildbereik beloofd.', 'Sluiten',
    'Bestaande tweetalige gidsen', 'De volledige productdocumentatie blijft beschikbaar in Traditioneel Chinees en Engels. Links openen bestaande Astro-routes.', 'Snel starten', 'Releasestatus', 'Modi en grenzen', 'Privacy van desktop-app', 'Interactieve demo', 'De site-interface is vertaald in 18 talen. Volledige productdocumentatie is momenteel alleen in Traditioneel Chinees en Engels beschikbaar.',
    'Juridische en beleidsconcepten', 'Wacht op goedkeuring van eigenaar · Bijgewerkt: 13 december 2026', 'Volledige juridische tekst is momenteel alleen beschikbaar in het Engels en Traditioneel Chinees. Er wordt niet stilzwijgend een andere taal getoond; kies English of Traditioneel Chinees.', 'Laatst bijgewerkt',
    'Contact en feedback', 'Kies een openbaar kanaal. GitHub, Discord en e-mailproviders hebben eigen beleid.', 'GitHub-profiel', 'Discord-community', 'Openbaar e-mailadres', 'Onafhankelijk communityproject; niet onderschreven door GTA of de rechthebbenden.', '© 2026 Kingsley', 'Deze taal wordt niet ondersteund. Traditioneel Chinees wordt expliciet getoond; kies een ondersteunde taal.',
  ],
  tr: [
    'Ana içeriğe geç', 'Akış', 'Modlar', 'Kılavuzlar', 'Yasal', 'Dil',
    'WINDOWS BETA · v1.0.0-beta', 'Modları yönetmeden önce akışı görün.', 'GTAV Mods Manager, Windows masaüstü için beta sürümdür. Kurmadan önce yayımlanan sürümü, kapsamı ve sınırları inceleyin.', 'Örnek alanı aç', 'Yayımlanan sürümü gör',
    'Tarayıcıda örnek çalışma alanını deneyin', 'Yalnızca bellekteki kurmaca veriler. Oyun veya sistem dosyası okunmaz; indirme, depolama veya harici servis çağrısı yapılmaz.', 'Demo bileşeni entegre ediliyor', 'Etkileşimli örnek ayrı bir tasarım bileşeniyle sağlanır. Entegrasyondan sonra burada görünür; mevcut olmayan uygulama kontrolleri taklit edilmez.',
    'Akışı anlayıp bir mod seçin', 'Geri alınabilir örnek sırayı gösterir. Gerçek sonuç uygulama sürümüne ve moda bağlıdır.', 'Legacy tek oyunculu', 'LSPDFR', 'FiveM / Enhanced',
    'Geliştirme belgelerinde ana odak olarak belirtilir. Her modu ve sürümü ayrı kontrol edin.', 'Kurulum kuralları Legacy’den farklıdır; belirli bir LSPDFR modunun uyumluluğu garanti edilmez.', 'Geliştirme aşamasında veya kısıtlıdır. Desteklenen özellik saymayın.',
    'Windows x64 beta kapsamı', 'Herkese açık v1.0.0-beta sürüm sayfası Windows x64 EXE ve MSI kurulumlarını listeler. Oyun sürümü uyumluluğu genel olarak garanti edilmez. Geliştirme belgeleri Legacy ve LSPDFR’ı odak olarak gösterir; FiveM ve Enhanced geliştirme aşamasında veya kısıtlıdır. Seçtiğiniz sürümün notlarını kontrol edin.', 'Sürüm ayrıntıları', 'v1.0.0-beta bilgileri', 'Gerçekte sunulan EXE, MSI ve sağlanan özetler sürüm sayfasında listelenir; bu sürümde Linux kurulum dosyası yoktur. Kurulum dosyaları şu an imzasızdır. Özellikler sürüme göre değişebilir; genel bir GTA V derleme aralığı vaat edilmez.', 'Kapat',
    'Mevcut iki dilli kılavuzlar', 'Tam ürün belgeleri Geleneksel Çince ve İngilizce olarak kalır. Bağlantılar mevcut Astro yollarını açar.', 'Hızlı başlangıç', 'Sürüm durumu', 'Modlar ve sınırlar', 'Masaüstü uygulaması gizliliği', 'Etkileşimli demo', 'Site arayüzü 18 dile çevrilmiştir. Tam ürün belgeleri şu anda yalnızca Geleneksel Çince ve İngilizcedir.',
    'Yasal ve politika taslakları', 'Sahip onayı bekleniyor · Güncelleme: 13 Aralık 2026', 'Tam yasal metin şu anda yalnızca İngilizce ve Geleneksel Çince olarak sunulur. Başka bir dil sessizce gösterilmez; tam taslak için English veya Geleneksel Çince seçin.', 'Son güncelleme',
    'İletişim ve geri bildirim', 'Herkese açık bir kanal seçin. GitHub, Discord ve e-posta sağlayıcılarının kendi politikaları vardır.', 'GitHub profili', 'Discord topluluğu', 'Herkese açık e-posta', 'Bağımsız topluluk projesidir; GTA veya hak sahipleri tarafından onaylanmamıştır.', '© 2026 Kingsley', 'Bu dil desteklenmiyor. Geleneksel Çince açıkça gösteriliyor; seçiciden desteklenen bir dil seçin.',
  ],
  id: [
    'Lewati ke konten utama', 'Alur', 'Mode', 'Panduan', 'Hukum', 'Bahasa',
    'WINDOWS BETA · v1.0.0-beta', 'Pahami alurnya sebelum mengelola mod.', 'GTAV Mods Manager adalah beta desktop Windows. Periksa rilis publik, cakupan dukungan, dan batasannya sebelum memasang.', 'Jelajahi contoh', 'Lihat rilis publik',
    'Coba ruang kerja contoh di browser', 'Hanya data fiktif di memori. Tidak membaca file game atau sistem, mengunduh, menyimpan, atau memanggil layanan eksternal.', 'Komponen demo sedang diintegrasikan', 'Contoh interaktif disediakan komponen desain terpisah. Komponen muncul di sini setelah integrasi; halaman ini tidak meniru kontrol aplikasi yang belum tersedia.',
    'Pahami alur lalu pilih mode', 'Contoh yang dapat dibatalkan menunjukkan urutan. Hasil aplikasi nyata bergantung pada versi dan mod.', 'Legacy pemain tunggal', 'LSPDFR', 'FiveM / Enhanced',
    'Dokumen pengembangan menyebutnya fokus utama. Periksa setiap mod dan versi secara terpisah.', 'Aturan pemasangan berbeda dari Legacy; kompatibilitas mod LSPDFR tertentu tidak dijamin.', 'Masih dikembangkan atau dibatasi. Jangan anggap sebagai fitur yang didukung.',
    'Cakupan beta Windows x64', 'Halaman rilis publik v1.0.0-beta mencantumkan installer EXE dan MSI Windows x64. Tidak ada jaminan kompatibilitas umum untuk versi game. Dokumen pengembangan berfokus pada Legacy dan LSPDFR; FiveM dan Enhanced masih dikembangkan atau dibatasi. Periksa catatan rilis yang dipilih.', 'Lihat detail rilis', 'Fakta rilis v1.0.0-beta', 'Halaman rilis mencantumkan EXE, MSI, dan checksum yang benar-benar tersedia; versi ini tidak memiliki installer Linux. Installer saat ini belum ditandatangani. Fitur dapat berbeda per rilis; tidak ada rentang build GTA V universal yang dijanjikan.', 'Tutup',
    'Panduan dwibahasa yang ada', 'Dokumentasi produk lengkap tetap tersedia dalam Bahasa Tionghoa Tradisional dan Inggris. Tautan membuka rute Astro yang sudah ada.', 'Mulai cepat', 'Status rilis', 'Mode dan batasan', 'Privasi aplikasi desktop', 'Demo interaktif', 'Antarmuka situs diterjemahkan ke 18 bahasa. Dokumentasi produk lengkap saat ini hanya tersedia dalam Bahasa Tionghoa Tradisional dan Inggris.',
    'Draf hukum dan kebijakan', 'Menunggu persetujuan pemilik · Diperbarui: 13 Desember 2026', 'Teks hukum lengkap saat ini hanya tersedia dalam Bahasa Inggris dan Tionghoa Tradisional. Bahasa lain tidak ditampilkan sebagai pengganti diam-diam; pilih English atau Tionghoa Tradisional.', 'Terakhir diperbarui',
    'Kontak dan masukan', 'Pilih kanal kontak publik. GitHub, Discord, dan penyedia email memiliki kebijakan masing-masing.', 'Profil GitHub', 'Komunitas Discord', 'Email publik', 'Proyek komunitas independen; tidak didukung GTA atau pemegang haknya.', '© 2026 Kingsley', 'Bahasa ini tidak didukung. Bahasa Tionghoa Tradisional ditampilkan secara eksplisit; pilih bahasa yang didukung.',
  ],
  vi: [
    'Bỏ qua đến nội dung chính', 'Quy trình', 'Chế độ', 'Hướng dẫn', 'Pháp lý', 'Ngôn ngữ',
    'WINDOWS BETA · v1.0.0-beta', 'Xem quy trình trước khi quản lý mod.', 'GTAV Mods Manager là bản beta desktop cho Windows. Hãy xem bản phát hành, phạm vi hỗ trợ và giới hạn trước khi cài đặt.', 'Khám phá bản mẫu', 'Xem bản phát hành',
    'Thử không gian mẫu trong trình duyệt', 'Chỉ dùng dữ liệu hư cấu trong bộ nhớ. Không đọc tệp game hay hệ thống, không tải xuống, lưu trữ hoặc gọi dịch vụ bên ngoài.', 'Đang tích hợp thành phần demo', 'Bản mẫu tương tác do thành phần thiết kế riêng cung cấp. Thành phần sẽ xuất hiện sau khi tích hợp; trang này không giả lập các điều khiển app chưa có.',
    'Hiểu quy trình rồi chọn chế độ', 'Bản mẫu có thể hoàn tác cho thấy trình tự. Kết quả thực tế tùy phiên bản app và mod.', 'Legacy chơi đơn', 'LSPDFR', 'FiveM / Enhanced',
    'Tài liệu phát triển xác định đây là trọng tâm. Hãy kiểm tra từng mod và phiên bản.', 'Quy tắc cài đặt khác Legacy; không đảm bảo tương thích với một mod LSPDFR cụ thể.', 'Đang phát triển hoặc bị giới hạn. Không coi là tính năng được hỗ trợ.',
    'Phạm vi beta Windows x64', 'Trang phát hành công khai v1.0.0-beta liệt kê bộ cài EXE và MSI cho Windows x64. Không có bảo đảm tương thích chung cho phiên bản game. Tài liệu phát triển tập trung vào Legacy và LSPDFR; FiveM và Enhanced vẫn đang phát triển hoặc bị hạn chế. Hãy xem ghi chú bản phát hành.', 'Xem chi tiết', 'Thông tin v1.0.0-beta', 'Trang phát hành là nguồn cho EXE, MSI và mã kiểm tra thực sự có; phiên bản này không có bộ cài Linux. Bộ cài hiện chưa được ký. Tính năng có thể khác theo bản phát hành; không hứa hẹn dải bản dựng GTA V chung.', 'Đóng',
    'Hướng dẫn song ngữ hiện có', 'Tài liệu sản phẩm đầy đủ vẫn có bằng tiếng Trung Phồn thể và tiếng Anh. Liên kết mở các tuyến Astro hiện có.', 'Bắt đầu nhanh', 'Trạng thái phát hành', 'Chế độ và giới hạn', 'Quyền riêng tư ứng dụng desktop', 'Demo tương tác', 'Giao diện trang có 18 ngôn ngữ. Tài liệu sản phẩm đầy đủ hiện chỉ có tiếng Trung Phồn thể và tiếng Anh.',
    'Bản nháp pháp lý và chính sách', 'Chờ chủ sở hữu phê duyệt · Cập nhật: 13 tháng 12 năm 2026', 'Văn bản pháp lý đầy đủ hiện chỉ có tiếng Anh và tiếng Trung Phồn thể. Không âm thầm thay bằng ngôn ngữ khác; hãy chọn English hoặc tiếng Trung Phồn thể.', 'Cập nhật lần cuối',
    'Liên hệ và góp ý', 'Chọn kênh công khai. GitHub, Discord và nhà cung cấp email có chính sách riêng.', 'Hồ sơ GitHub', 'Cộng đồng Discord', 'Email công khai', 'Dự án cộng đồng độc lập, không được GTA hoặc chủ sở hữu quyền chứng thực.', '© 2026 Kingsley', 'Ngôn ngữ này chưa được hỗ trợ. Tiếng Trung Phồn thể đang được hiển thị rõ ràng; hãy chọn ngôn ngữ được hỗ trợ.',
  ],
  th: [
    'ข้ามไปยังเนื้อหาหลัก', 'ขั้นตอน', 'โหมด', 'คู่มือ', 'กฎหมาย', 'ภาษา',
    'WINDOWS BETA · v1.0.0-beta', 'ดูขั้นตอนก่อนจัดการม็อด', 'GTAV Mods Manager เป็นเบตาสำหรับเดสก์ท็อป Windows ตรวจสอบรุ่นที่เผยแพร่ ขอบเขตการรองรับ และข้อจำกัดก่อนติดตั้ง', 'ลองตัวอย่าง', 'ดูรุ่นที่เผยแพร่',
    'ทดลองพื้นที่ตัวอย่างในเบราว์เซอร์', 'ใช้ข้อมูลสมมติในหน่วยความจำเท่านั้น ไม่อ่านไฟล์เกมหรือระบบ ไม่ดาวน์โหลด ไม่บันทึก และไม่เรียกบริการภายนอก', 'กำลังเชื่อมต่อส่วนสาธิต', 'ตัวอย่างโต้ตอบมาจากส่วนออกแบบแยกต่างหาก เมื่อเชื่อมต่อแล้วจะแสดงที่นี่ หน้านี้ไม่จำลองการควบคุมแอปที่ยังไม่มี',
    'เข้าใจขั้นตอนแล้วเลือกโหมด', 'ตัวอย่างที่ย้อนกลับได้แสดงลำดับการทำงาน ผลจริงขึ้นกับรุ่นแอปและม็อด', 'Legacy ผู้เล่นคนเดียว', 'LSPDFR', 'FiveM / Enhanced',
    'เอกสารพัฒนาระบุเป็นจุดเน้นหลัก ตรวจสอบม็อดและรุ่นแต่ละรายการ', 'มีกฎติดตั้งต่างจาก Legacy ไม่รับประกันว่าม็อด LSPDFR รายใดจะเข้ากันได้', 'ยังอยู่ระหว่างพัฒนาหรือถูกจำกัด อย่าถือว่าเป็นฟีเจอร์ที่รองรับแล้ว',
    'ขอบเขตเบตา Windows x64', 'หน้าเผยแพร่สาธารณะ v1.0.0-beta ระบุไฟล์ติดตั้ง EXE และ MSI สำหรับ Windows x64 ไม่มีการรับประกันความเข้ากันได้กับรุ่นเกมโดยทั่วไป เอกสารพัฒนามุ่งที่ Legacy และ LSPDFR ส่วน FiveM และ Enhanced ยังพัฒนาหรือถูกจำกัด โปรดดูหมายเหตุของรุ่นที่เลือก', 'ดูรายละเอียดรุ่น', 'ข้อมูล v1.0.0-beta', 'หน้าเผยแพร่เป็นแหล่งข้อมูลไฟล์ EXE, MSI และค่าแฮชที่มีจริง รุ่นนี้ไม่มีตัวติดตั้ง Linux ขณะนี้ตัวติดตั้งยังไม่มีลายเซ็น ฟีเจอร์อาจต่างกันในแต่ละรุ่น และไม่มีการรับประกันช่วงบิลด์ GTA V แบบครอบคลุม', 'ปิด',
    'คู่มือสองภาษาที่มีอยู่', 'เอกสารผลิตภัณฑ์ฉบับเต็มยังมีภาษาจีนตัวเต็มและอังกฤษ ลิงก์จะเปิดเส้นทาง Astro ที่มีอยู่', 'เริ่มต้นอย่างรวดเร็ว', 'สถานะรุ่น', 'โหมดและข้อจำกัด', 'ความเป็นส่วนตัวแอปเดสก์ท็อป', 'ตัวอย่างโต้ตอบ', 'ส่วนติดต่อเว็บไซต์แปลเป็น 18 ภาษา เอกสารผลิตภัณฑ์ฉบับเต็มขณะนี้มีเฉพาะภาษาจีนตัวเต็มและอังกฤษ',
    'ร่างกฎหมายและนโยบาย', 'รอเจ้าของอนุมัติ · ปรับปรุงล่าสุด 13 ธันวาคม 2026', 'ข้อความกฎหมายฉบับเต็มขณะนี้มีเฉพาะภาษาอังกฤษและจีนตัวเต็ม จะไม่แทนด้วยภาษาอื่นโดยไม่แจ้ง โปรดเลือก English หรือจีนตัวเต็ม', 'ปรับปรุงล่าสุด',
    'ติดต่อและข้อเสนอแนะ', 'เลือกช่องทางสาธารณะ GitHub, Discord และผู้ให้บริการอีเมลมีนโยบายของตนเอง', 'โปรไฟล์ GitHub', 'ชุมชน Discord', 'อีเมลสาธารณะ', 'โครงการชุมชนอิสระ ไม่ได้รับการรับรองจาก GTA หรือเจ้าของสิทธิ์', '© 2026 Kingsley', 'ไม่รองรับภาษานี้ ขณะนี้แสดงภาษาจีนตัวเต็มอย่างชัดเจน โปรดเลือกภาษาที่รองรับ',
  ],
  ar: [
    'انتقل إلى المحتوى الرئيسي', 'الخطوات', 'الأوضاع', 'الأدلة', 'المعلومات القانونية', 'اللغة',
    'WINDOWS BETA · v1.0.0-beta', 'افهم الخطوات قبل إدارة الإضافات.', 'GTAV Mods Manager إصدار تجريبي لسطح مكتب Windows. راجع الإصدار المنشور والنطاق والقيود قبل التثبيت.', 'استكشف العينة', 'عرض الإصدار المنشور',
    'جرّب مساحة عينة في المتصفح', 'بيانات خيالية في الذاكرة فقط. لا تتم قراءة ملفات اللعبة أو النظام، ولا تنزيل أو تخزين أو استدعاء خدمات خارجية.', 'يجري دمج مكوّن العرض', 'يوفر مكوّن تصميم مستقل العينة التفاعلية. ستظهر هنا بعد دمجها؛ لا تحاكي الصفحة عناصر تحكم غير متاحة في التطبيق.',
    'افهم المسار ثم اختر الوضع', 'توضح عينة قابلة للتراجع ترتيب الخطوات. تعتمد النتيجة الفعلية على إصدار التطبيق والإضافة.', 'Legacy لاعب فردي', 'LSPDFR', 'FiveM / Enhanced',
    'تحددها وثائق التطوير كأولوية رئيسية. تحقق من كل إضافة وإصدار على حدة.', 'قواعد التثبيت مختلفة عن Legacy؛ لا يوجد ضمان لتوافق إضافة LSPDFR معينة.', 'ما زالت قيد التطوير أو مقيّدة. لا تعتبرها ميزات مدعومة.',
    'نطاق الإصدار التجريبي Windows x64', 'تسرد صفحة الإصدار العام v1.0.0-beta مثبّتات EXE وMSI لنظام Windows x64. لا يوجد ضمان عام للتوافق مع إصدارات اللعبة. تركز وثائق التطوير على Legacy وLSPDFR؛ أما FiveM وEnhanced فما زالا قيد التطوير أو مقيّدين. راجع ملاحظات الإصدار المحدد.', 'تفاصيل الإصدار', 'معلومات v1.0.0-beta', 'صفحة الإصدار هي مصدر ملفات EXE وMSI وقيم التحقق المتاحة فعلياً؛ لا يتضمن هذا الإصدار مثبّت Linux. المثبّتات غير موقعة حالياً. تختلف الميزات حسب الإصدار ولا نعد بنطاق عام لإصدارات GTA V.', 'إغلاق',
    'الأدلة الثنائية الحالية', 'تبقى وثائق المنتج الكاملة متاحة بالصينية التقليدية والإنجليزية. تفتح الروابط مسارات Astro الحالية.', 'البدء السريع', 'حالة الإصدار', 'الأوضاع والقيود', 'خصوصية تطبيق سطح المكتب', 'العرض التفاعلي', 'واجهة الموقع مترجمة إلى 18 لغة. وثائق المنتج الكاملة متاحة حالياً بالصينية التقليدية والإنجليزية فقط.',
    'مسودات قانونية وسياسات', 'بانتظار موافقة المالك · آخر تحديث: 13 ديسمبر 2026', 'النص القانوني الكامل متاح حالياً بالإنجليزية والصينية التقليدية فقط. لا نستبدله بلغة أخرى دون توضيح؛ اختر English أو الصينية التقليدية لقراءة المسودة الكاملة.', 'آخر تحديث',
    'التواصل والملاحظات', 'اختر قناة عامة. لكل من GitHub وDiscord والبريد الإلكتروني سياساته الخاصة.', 'ملف GitHub', 'مجتمع Discord', 'البريد العام', 'مشروع مجتمعي مستقل؛ غير معتمد من GTA أو أصحاب الحقوق.', '© 2026 Kingsley', 'هذه اللغة غير مدعومة. تظهر الصينية التقليدية بوضوح؛ اختر لغة مدعومة من القائمة.',
  ],
});

export const messages = Object.freeze(Object.fromEntries(
  SUPPORTED_LOCALES.map((locale) => {
    const row = MESSAGE_ROWS[locale];
    if (!row || row.length !== MESSAGE_KEYS.length || row.some((value) => typeof value !== 'string' || !value.trim())) {
      throw new Error(`Translation table is incomplete for ${locale}.`);
    }
    return [locale, Object.freeze(Object.fromEntries(MESSAGE_KEYS.map((key, index) => [key, row[index]])))];
  }),
));

export const LEGAL_LOCALES = Object.freeze(['zh-TW', 'en']);
export const LEGAL_SECTION_KEYS = Object.freeze([
  'terms', 'privacy', 'cookies', 'disclaimer', 'copyright', 'community', 'affiliate', 'accessibility',
]);

const LEGAL_TITLE_ROWS = Object.freeze({
  'zh-TW': ['服務條款', '隱私權政策', 'Cookie 與本機儲存', '免責聲明', '版權與下架通知', '社群守則', '聯盟連結揭露', '無障礙聲明'],
  en: ['Terms of Service', 'Privacy Policy', 'Cookies and Storage', 'Disclaimer', 'Copyright and Takedown', 'Community Guidelines', 'Affiliate Disclosure', 'Accessibility Statement'],
  'zh-CN': ['服务条款', '隐私政策', 'Cookie 与本地存储', '免责声明', '版权与下架通知', '社群守则', '联盟链接披露', '无障碍声明'],
  ja: ['利用規約', 'プライバシー', 'Cookie と保存領域', '免責事項', '著作権と削除申請', 'コミュニティ規則', 'アフィリエイト開示', 'アクセシビリティ声明'],
  ko: ['서비스 약관', '개인정보 보호', '쿠키 및 저장소', '면책 조항', '저작권 및 삭제 요청', '커뮤니티 지침', '제휴 공개', '접근성 안내'],
  es: ['Términos del servicio', 'Privacidad', 'Cookies y almacenamiento', 'Aviso legal', 'Derechos de autor y retirada', 'Normas de la comunidad', 'Divulgación de afiliación', 'Accesibilidad'],
  fr: ['Conditions d’utilisation', 'Confidentialité', 'Cookies et stockage', 'Avis de non-responsabilité', 'Droits d’auteur et retrait', 'Règles de la communauté', 'Divulgation d’affiliation', 'Accessibilité'],
  de: ['Nutzungsbedingungen', 'Datenschutz', 'Cookies und Speicher', 'Haftungshinweis', 'Urheberrecht und Entfernung', 'Community-Regeln', 'Affiliate-Hinweis', 'Barrierefreiheit'],
  it: ['Termini del servizio', 'Privacy', 'Cookie e archiviazione', 'Esclusione di responsabilità', 'Copyright e rimozione', 'Regole della community', 'Dichiarazione affiliati', 'Accessibilità'],
  'pt-BR': ['Termos de serviço', 'Privacidade', 'Cookies e armazenamento', 'Aviso legal', 'Direitos autorais e remoção', 'Regras da comunidade', 'Divulgação de afiliados', 'Acessibilidade'],
  ru: ['Условия использования', 'Конфиденциальность', 'Файлы cookie и хранилище', 'Отказ от ответственности', 'Авторское право и удаление', 'Правила сообщества', 'Раскрытие партнёрства', 'Доступность'],
  pl: ['Warunki korzystania', 'Prywatność', 'Pliki cookie i pamięć', 'Zastrzeżenie', 'Prawa autorskie i usunięcie', 'Zasady społeczności', 'Ujawnienie afiliacji', 'Dostępność'],
  nl: ['Gebruiksvoorwaarden', 'Privacy', 'Cookies en opslag', 'Disclaimer', 'Auteursrecht en verwijdering', 'Communityrichtlijnen', 'Affiliatevermelding', 'Toegankelijkheid'],
  tr: ['Hizmet koşulları', 'Gizlilik', 'Çerezler ve depolama', 'Sorumluluk reddi', 'Telif hakkı ve kaldırma', 'Topluluk kuralları', 'Bağlı kuruluş açıklaması', 'Erişilebilirlik bildirimi'],
  id: ['Ketentuan layanan', 'Privasi', 'Cookie dan penyimpanan', 'Penafian', 'Hak cipta dan penghapusan', 'Pedoman komunitas', 'Pengungkapan afiliasi', 'Pernyataan aksesibilitas'],
  vi: ['Điều khoản dịch vụ', 'Quyền riêng tư', 'Cookie và lưu trữ', 'Tuyên bố miễn trừ', 'Bản quyền và gỡ bỏ', 'Quy tắc cộng đồng', 'Công bố liên kết tiếp thị', 'Tuyên bố trợ năng'],
  th: ['ข้อกำหนดการใช้บริการ', 'ความเป็นส่วนตัว', 'คุกกี้และพื้นที่จัดเก็บ', 'ข้อจำกัดความรับผิด', 'ลิขสิทธิ์และการนำออก', 'แนวทางชุมชน', 'การเปิดเผยลิงก์พันธมิตร', 'คำชี้แจงการเข้าถึง'],
  ar: ['شروط الخدمة', 'الخصوصية', 'ملفات تعريف الارتباط والتخزين', 'إخلاء المسؤولية', 'حقوق النشر وطلبات الإزالة', 'إرشادات المجتمع', 'الإفصاح عن الروابط التابعة', 'بيان إمكانية الوصول'],
});

export const legalTitles = Object.freeze(Object.fromEntries(
  SUPPORTED_LOCALES.map((locale) => {
    const row = LEGAL_TITLE_ROWS[locale];
    if (!row || row.length !== LEGAL_SECTION_KEYS.length) throw new Error(`Legal labels are incomplete for ${locale}.`);
    return [locale, Object.freeze(Object.fromEntries(LEGAL_SECTION_KEYS.map((key, index) => [key, row[index]])))];
  }),
));

export function resolveLocale(search) {
  const requested = new URLSearchParams(search).get('lang');
  if (requested === null) return Object.freeze({ locale: 'zh-TW', requested: null, unsupported: false });
  if (SUPPORTED_LOCALES.includes(requested)) return Object.freeze({ locale: requested, requested, unsupported: false });
  return Object.freeze({ locale: 'zh-TW', requested, unsupported: true });
}

export function directionFor(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`Unsupported locale: ${locale}`);
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function languageHref(currentHref, locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`Unsupported locale: ${locale}`);
  const target = new URL(currentHref);
  target.searchParams.set('lang', locale);
  return target.href;
}
