// OpenAI-Codex
// Additional interface copy for settings and first-run previews.

const ROW_KEYS = Object.freeze([
  "pathsTitle", "pathsSummary", "aiTitle", "aiSummary", "promptsTitle", "promptsSummary",
  "versionTitle", "versionSummary", "checkVersion", "versionSampleResult",
  "termsPreview", "onboardingPreview", "firstRunTitle", "termsTab", "privacyTab",
  "firstRunNotice", "onboardingTitle", "onboardingSummary", "onboardingDetected",
  "onboardingBrowse", "onboardingContinue", "onboardingNotice", "legalTextNotice",
  "blockedConflict", "blockedProtected", "failedResult", "successResult",
]);

const INTERACTION_KEYS = Object.freeze([
  "recycleTitle", "viewAll", "restore", "cleanupPaused", "edit", "importSample",
  "exportPreview", "members", "includeMod", "clearSampleLog", "refreshSampleLogs",
  "clearSampleConfirm", "sampleExportNotice", "importedSample",
]);

const ACTION_KEYS = Object.freeze([
  "diagnosticTab", "saveChanges", "bulkEnable", "selectMod", "selectVisible",
  "classificationPaused", "category", "pathSaved", "browseDisabled",
]);

const POLICY_DRAFT_COPY = Object.freeze({
  "zh-TW": "App 法務畫面預覽 · 第 2 版審閱草稿 · 純模擬；不會真實接受或記錄任何條款。",
  en: "App policy screen preview · review draft 2 · simulation only; no terms are actually accepted or recorded.",
  "zh-CN": "App 法务界面预览 · 第 2 版审阅草稿 · 纯模拟；不会真实接受或记录任何条款。",
  ja: "App のポリシー画面プレビュー・第 2 版レビュー草稿・シミュレーションのみ。規約への実際の同意や記録は行いません。",
  ko: "App 정책 화면 미리보기 · 검토 초안 2판 · 시뮬레이션 전용이며 약관에 실제로 동의하거나 기록하지 않습니다.",
  es: "Vista previa de la pantalla legal de la app · borrador de revisión 2 · solo simulación; no se acepta ni registra ningún término.",
  fr: "Aperçu de l’écran juridique de l’app · projet de révision 2 · simulation uniquement ; aucune condition n’est réellement acceptée ni enregistrée.",
  de: "Vorschau des App-Rechtsbildschirms · Prüfentwurf 2 · nur Simulation; es werden keine Bedingungen tatsächlich akzeptiert oder gespeichert.",
  it: "Anteprima della schermata legale dell’app · bozza di revisione 2 · solo simulazione; nessun termine viene accettato o registrato davvero.",
  "pt-BR": "Prévia da tela jurídica do app · rascunho de revisão 2 · apenas simulação; nenhum termo é aceito ou registrado de verdade.",
  ru: "Предпросмотр юридического экрана приложения · черновик проверки 2 · только симуляция; условия не принимаются и не сохраняются.",
  pl: "Podgląd ekranu prawnego aplikacji · projekt do przeglądu 2 · tylko symulacja; warunki nie są faktycznie akceptowane ani zapisywane.",
  nl: "Voorbeeld van het juridische app-scherm · beoordelingsconcept 2 · alleen simulatie; er worden geen voorwaarden echt geaccepteerd of opgeslagen.",
  tr: "Uygulamanın yasal ekranı önizlemesi · 2. inceleme taslağı · yalnızca simülasyon; hiçbir koşul gerçekten kabul edilmez veya kaydedilmez.",
  id: "Pratinjau layar kebijakan App · draf tinjauan 2 · hanya simulasi; tidak ada ketentuan yang benar-benar disetujui atau dicatat.",
  vi: "Xem trước màn hình chính sách của App · bản nháp rà soát 2 · chỉ mô phỏng; không có điều khoản nào được chấp nhận hoặc ghi nhận thật.",
  th: "ตัวอย่างหน้าข้อกำหนดของแอป · ร่างตรวจทานฉบับที่ 2 · เป็นเพียงการจำลอง ไม่มีการยอมรับหรือบันทึกข้อกำหนดจริง",
  ar: "معاينة شاشة السياسات في التطبيق · مسودة المراجعة 2 · محاكاة فقط؛ لا يتم قبول أي شروط فعليًا أو تسجيلها.",
});

const ACTION_COPY = Object.freeze({
  "zh-TW": ["診斷紀錄", "儲存變更", "啟用所選項目", "選取模組", "選取目前顯示的模組", "模組分類功能暫停中，分類資訊尚未提供。", "分類", "範例路徑已在本頁更新。", "此示範停用資料夾瀏覽功能。"],
  en: ["Diagnostics", "Save changes", "Enable selected", "Select mod", "Select visible mods", "Mod classification is paused; categories are unavailable.", "Category", "The sample path changed on this page only.", "Folder browsing is disabled in this preview."],
  "zh-CN": ["诊断记录", "保存更改", "启用所选项目", "选择模组", "选择当前显示的模组", "模组分类功能已暂停，暂不提供分类信息。", "分类", "示例路径仅在本页更新。", "此预览已停用文件夹浏览功能。"],
  ja: ["診断ログ", "変更を保存", "選択項目を有効化", "Mod を選択", "表示中の Mod を選択", "Mod の分類機能は一時停止中です。分類情報は利用できません。", "分類", "サンプルのパスはこのページ内だけで変更されました。", "このプレビューではフォルダー参照を無効にしています。"],
  ko: ["진단 로그", "변경 사항 저장", "선택 항목 활성화", "모드 선택", "현재 표시된 모드 선택", "모드 분류 기능이 일시 중지되어 분류 정보를 사용할 수 없습니다.", "분류", "샘플 경로는 이 페이지에서만 변경되었습니다.", "이 미리보기에서는 폴더 찾아보기가 비활성화되어 있습니다."],
  es: ["Diagnóstico", "Guardar cambios", "Activar seleccionados", "Seleccionar mod", "Seleccionar mods visibles", "La clasificación de mods está pausada; las categorías no están disponibles.", "Categoría", "La ruta de ejemplo solo cambió en esta página.", "La exploración de carpetas está desactivada en esta vista."],
  fr: ["Diagnostic", "Enregistrer les modifications", "Activer la sélection", "Sélectionner le mod", "Sélectionner les mods visibles", "La classification des mods est suspendue ; les catégories sont indisponibles.", "Catégorie", "Le chemin d’exemple a changé sur cette page uniquement.", "La navigation dans les dossiers est désactivée dans cet aperçu."],
  de: ["Diagnose", "Änderungen speichern", "Ausgewählte aktivieren", "Mod auswählen", "Sichtbare Mods auswählen", "Die Mod-Klassifizierung ist pausiert; Kategorien sind nicht verfügbar.", "Kategorie", "Der Beispielpfad wurde nur auf dieser Seite geändert.", "Die Ordnerauswahl ist in dieser Vorschau deaktiviert."],
  it: ["Diagnostica", "Salva modifiche", "Attiva selezionati", "Seleziona mod", "Seleziona mod visibili", "La classificazione dei mod è sospesa; le categorie non sono disponibili.", "Categoria", "Il percorso di esempio è stato modificato solo in questa pagina.", "La selezione delle cartelle è disattivata in questa anteprima."],
  "pt-BR": ["Diagnóstico", "Salvar alterações", "Ativar selecionados", "Selecionar mod", "Selecionar mods visíveis", "A classificação de mods está pausada; as categorias estão indisponíveis.", "Categoria", "O caminho de exemplo mudou somente nesta página.", "A navegação por pastas está desativada nesta prévia."],
  ru: ["Диагностика", "Сохранить изменения", "Включить выбранные", "Выбрать мод", "Выбрать видимые моды", "Классификация модов приостановлена; категории недоступны.", "Категория", "Пример пути изменён только на этой странице.", "Выбор папки в этом просмотре отключён."],
  pl: ["Diagnostyka", "Zapisz zmiany", "Włącz wybrane", "Wybierz mod", "Wybierz widoczne mody", "Klasyfikacja modów jest wstrzymana; kategorie są niedostępne.", "Kategoria", "Przykładowa ścieżka została zmieniona tylko na tej stronie.", "Wybieranie folderów jest wyłączone w tym podglądzie."],
  nl: ["Diagnostiek", "Wijzigingen opslaan", "Geselecteerde inschakelen", "Mod selecteren", "Zichtbare mods selecteren", "Modclassificatie is gepauzeerd; categorieën zijn niet beschikbaar.", "Categorie", "Het voorbeeldpad is alleen op deze pagina gewijzigd.", "Mappen bladeren is uitgeschakeld in deze preview."],
  tr: ["Tanılama", "Değişiklikleri kaydet", "Seçilenleri etkinleştir", "Modu seç", "Görünen modları seç", "Mod sınıflandırması duraklatıldı; kategoriler kullanılamıyor.", "Kategori", "Örnek yol yalnızca bu sayfada değiştirildi.", "Bu önizlemede klasörlere göz atma devre dışı."],
  id: ["Diagnostik", "Simpan perubahan", "Aktifkan yang dipilih", "Pilih mod", "Pilih mod yang terlihat", "Klasifikasi mod dijeda; kategori tidak tersedia.", "Kategori", "Jalur contoh hanya berubah di halaman ini.", "Penelusuran folder dinonaktifkan di pratinjau ini."],
  vi: ["Chẩn đoán", "Lưu thay đổi", "Bật mục đã chọn", "Chọn mod", "Chọn các mod đang hiển thị", "Tính năng phân loại mod đang tạm dừng; danh mục hiện không khả dụng.", "Danh mục", "Đường dẫn mẫu chỉ thay đổi trên trang này.", "Tính năng duyệt thư mục đã tắt trong bản xem trước này."],
  th: ["บันทึกการวินิจฉัย", "บันทึกการเปลี่ยนแปลง", "เปิดใช้รายการที่เลือก", "เลือกม็อด", "เลือกรายการที่แสดง", "หยุดการจัดหมวดหมู่ม็อดชั่วคราว จึงยังไม่มีข้อมูลหมวดหมู่", "หมวดหมู่", "เปลี่ยนเส้นทางตัวอย่างเฉพาะในหน้านี้", "ปิดการเรียกดูโฟลเดอร์ในตัวอย่างนี้"],
  ar: ["السجلات التشخيصية", "حفظ التغييرات", "تفعيل المحدد", "تحديد التعديل", "تحديد التعديلات الظاهرة", "تصنيف التعديلات متوقف مؤقتًا؛ الفئات غير متاحة.", "الفئة", "تغيّر المسار التجريبي في هذه الصفحة فقط.", "تصفح المجلدات معطل في هذه المعاينة."],
});

const PREVIEW_EXTENSION_COPY = Object.freeze({
  "zh-TW": "擴充示範：此回收區面板只呈現記憶體範例，並非 App 主工作區的固定區塊。",
  en: "Preview extension: this recycle panel contains memory-only samples and is not a fixed App workspace section.",
  "zh-CN": "扩展示例：此回收区面板仅显示内存示例，并非 App 主工作区的固定部分。",
  ja: "プレビュー拡張機能：このリサイクル欄はメモリ内のサンプルのみを表示し、App の固定ワークスペース領域ではありません。",
  ko: "미리보기 확장: 이 재활용 패널은 메모리 샘플만 표시하며 App 작업 공간의 고정 영역이 아닙니다.",
  es: "Extensión de la vista previa: este panel de reciclaje solo contiene muestras en memoria y no es una sección fija del espacio de trabajo de la app.",
  fr: "Extension de l’aperçu : ce panneau de recyclage contient uniquement des exemples en mémoire et ne fait pas partie de l’espace de travail fixe de l’app.",
  de: "Vorschau-Erweiterung: Dieses Papierkorb-Panel enthält nur Speicherdaten und ist kein fester Bereich des App-Arbeitsbereichs.",
  it: "Estensione dell’anteprima: questo pannello del cestino contiene solo esempi in memoria e non è una sezione fissa dell’area di lavoro dell’app.",
  "pt-BR": "Extensão da prévia: este painel da lixeira contém apenas exemplos na memória e não é uma seção fixa do espaço de trabalho do app.",
  ru: "Дополнение к просмотру: эта панель корзины содержит только примеры в памяти и не является постоянной частью рабочей области приложения.",
  pl: "Rozszerzenie podglądu: panel kosza zawiera tylko przykłady w pamięci i nie jest stałą częścią obszaru roboczego aplikacji.",
  nl: "Preview-uitbreiding: dit prullenbakpaneel bevat alleen voorbeelden in het geheugen en is geen vast onderdeel van de app-werkruimte.",
  tr: "Önizleme uzantısı: bu geri dönüşüm paneli yalnızca bellekteki örnekleri içerir ve uygulamanın sabit çalışma alanı bölümü değildir.",
  id: "Ekstensi pratinjau: panel daur ulang ini hanya berisi contoh di memori dan bukan bagian tetap ruang kerja aplikasi.",
  vi: "Phần mở rộng của bản xem trước: bảng thùng rác này chỉ chứa dữ liệu mẫu trong bộ nhớ, không phải mục cố định của không gian làm việc trong ứng dụng.",
  th: "ส่วนขยายตัวอย่าง: แผงถังรีไซเคิลนี้มีเพียงข้อมูลตัวอย่างในหน่วยความจำ ไม่ใช่ส่วนถาวรของพื้นที่ทำงานในแอป",
  ar: "إضافة للمعاينة: تعرض لوحة سلة المحذوفات عينات في الذاكرة فقط وليست قسمًا ثابتًا في مساحة عمل التطبيق.",
});

const LINK_ACTIVITY_KEYS = Object.freeze([
  "linkTabGeneral", "linkTabSetup", "linkTabLspdfr", "eventFilterLabel", "eventFilterAll",
  "eventTypeInstall", "eventTypeUninstall", "eventTypeEnable", "eventTypeDisable",
  "eventTypeRestore", "noMatchingEvents",
]);

const LINK_ACTIVITY_COPY = Object.freeze({
  "zh-TW": ["一般", "模組 Setup 建議", "LSPDFR 模組", "依事件篩選", "所有事件", "安裝", "解除安裝", "啟用", "停用", "還原", "沒有符合此篩選條件的事件。"],
  en: ["General", "Mod Setup Suggestions", "LSPDFR Mods", "Filter by event", "All events", "Install", "Uninstall", "Enable", "Disable", "Restore", "No events match this filter."],
  "zh-CN": ["一般", "模组设置建议", "LSPDFR 模组", "按事件筛选", "全部事件", "安装", "卸载", "启用", "停用", "还原", "没有符合此筛选条件的事件。"],
  ja: ["一般", "Mod のセットアップ提案", "LSPDFR Mod", "イベントで絞り込む", "すべてのイベント", "インストール", "アンインストール", "有効化", "無効化", "復元", "この条件に一致するイベントはありません。"],
  ko: ["일반", "모드 설정 제안", "LSPDFR 모드", "이벤트별 필터", "모든 이벤트", "설치", "제거", "활성화", "비활성화", "복원", "이 필터와 일치하는 이벤트가 없습니다."],
  es: ["General", "Sugerencias de configuración de mods", "Mods de LSPDFR", "Filtrar por evento", "Todos los eventos", "Instalar", "Desinstalar", "Activar", "Desactivar", "Restaurar", "Ningún evento coincide con este filtro."],
  fr: ["Général", "Suggestions de configuration des mods", "Mods LSPDFR", "Filtrer par événement", "Tous les événements", "Installer", "Désinstaller", "Activer", "Désactiver", "Restaurer", "Aucun événement ne correspond à ce filtre."],
  de: ["Allgemein", "Mod-Setup-Vorschläge", "LSPDFR-Mods", "Nach Ereignis filtern", "Alle Ereignisse", "Installieren", "Deinstallieren", "Aktivieren", "Deaktivieren", "Wiederherstellen", "Keine Ereignisse entsprechen diesem Filter."],
  it: ["Generale", "Suggerimenti di configurazione mod", "Mod LSPDFR", "Filtra per evento", "Tutti gli eventi", "Installa", "Disinstalla", "Attiva", "Disattiva", "Ripristina", "Nessun evento corrisponde a questo filtro."],
  "pt-BR": ["Geral", "Sugestões de configuração de mods", "Mods LSPDFR", "Filtrar por evento", "Todos os eventos", "Instalar", "Desinstalar", "Ativar", "Desativar", "Restaurar", "Nenhum evento corresponde a este filtro."],
  ru: ["Общие", "Советы по настройке модов", "Моды LSPDFR", "Фильтр по событию", "Все события", "Установка", "Удаление", "Включение", "Отключение", "Восстановление", "Нет событий, соответствующих фильтру."],
  pl: ["Ogólne", "Sugestie konfiguracji modów", "Mody LSPDFR", "Filtruj według zdarzenia", "Wszystkie zdarzenia", "Instalacja", "Odinstalowanie", "Włączenie", "Wyłączenie", "Przywrócenie", "Brak zdarzeń pasujących do tego filtra."],
  nl: ["Algemeen", "Mods-installatiesuggesties", "LSPDFR-mods", "Filteren op gebeurtenis", "Alle gebeurtenissen", "Installeren", "Verwijderen", "Inschakelen", "Uitschakelen", "Herstellen", "Geen gebeurtenissen voldoen aan dit filter."],
  tr: ["Genel", "Mod Kurulum Önerileri", "LSPDFR Modları", "Etkinliğe göre filtrele", "Tüm etkinlikler", "Yükleme", "Kaldırma", "Etkinleştirme", "Devre dışı bırakma", "Geri yükleme", "Bu filtreyle eşleşen etkinlik yok."],
  id: ["Umum", "Saran penyiapan mod", "Mod LSPDFR", "Filter berdasarkan peristiwa", "Semua peristiwa", "Instal", "Copot", "Aktifkan", "Nonaktifkan", "Pulihkan", "Tidak ada peristiwa yang cocok dengan filter ini."],
  vi: ["Chung", "Gợi ý thiết lập mod", "Mod LSPDFR", "Lọc theo sự kiện", "Tất cả sự kiện", "Cài đặt", "Gỡ cài đặt", "Bật", "Tắt", "Khôi phục", "Không có sự kiện nào khớp với bộ lọc này."],
  th: ["ทั่วไป", "คำแนะนำการตั้งค่า Mod", "ม็อด LSPDFR", "กรองตามเหตุการณ์", "เหตุการณ์ทั้งหมด", "ติดตั้ง", "ถอนการติดตั้ง", "เปิดใช้งาน", "ปิดใช้งาน", "กู้คืน", "ไม่มีเหตุการณ์ที่ตรงกับตัวกรองนี้"],
  ar: ["عام", "اقتراحات إعداد التعديلات", "تعديلات LSPDFR", "التصفية حسب الحدث", "كل الأحداث", "تثبيت", "إلغاء التثبيت", "تفعيل", "تعطيل", "استعادة", "لا توجد أحداث تطابق عامل التصفية هذا."],
});

export const EXTRA_KEYS = Object.freeze([
  ...ROW_KEYS,
  "lspdfrSubtitle", "fivemClientSubtitle", "linkRemoved", "appLanguageNotice",
  ...INTERACTION_KEYS, ...ACTION_KEYS, ...LINK_ACTIVITY_KEYS,
  "policyDraftStatus",
]);

const ROWS = Object.freeze({
  "zh-TW": [
    "遊戲路徑", "範例安裝位置；不會讀取或選取資料夾。", "AI 助理", "目前停用；不會收集金鑰或送出文字。", "提示詞庫", "範例提示詞；不會呼叫 AI。",
    "版本", "固定範例狀態；不執行線上檢查。", "模擬版本檢查", "範例：目前預覽版本 v1.0.0-beta。未連線，也未查詢更新。",
    "檢視首次啟動條款", "預覽首次設定", "開始之前", "服務條款", "隱私權",
    "這是 App 畫面的唯讀示範。請勿在此同意任何條款；此頁不會記錄同意狀態。", "尋找遊戲安裝位置", "App 會先嘗試偵測，再提供選取資料夾的流程。此示範不會偵測或開啟資料夾。", "已偵測到（虛構範例）", "瀏覽資料夾（停用）", "繼續（示範）", "首次啟動順序：條款與隱私 → 安裝位置 → 主畫面。此預覽可直接開啟主畫面。", "App 條款文字僅提供繁體中文與英文。此語言只翻譯介面，不會替代法律文字。",
    "已阻止：偵測到其他模組使用相同目標；未安裝範例。", "已阻止：受保護檔案不可覆寫；未安裝範例。", "範例結果：模擬失敗；未安裝範例。", "範例結果：成功加入記憶體清單；未寫入檔案。",
  ],
  en: [
    "Game paths", "Sample install location; no folders are read or selected.", "AI assistant", "Disabled in this preview; no keys are collected and no text is sent.", "Prompt library", "Sample prompts only; no AI request is made.",
    "Version", "Fixed sample status; no live check is performed.", "Simulate version check", "Sample: preview version v1.0.0-beta. No connection or update query was made.",
    "Review first-run terms", "Preview first-run setup", "Before you start", "Terms", "Privacy",
    "Read-only preview of the App screen. Do not accept terms here; this page does not record consent.", "Find your installs", "The App tries detection first, then offers a folder selection flow. This preview detects nothing and opens no folder.", "Detected (fictional sample)", "Browse for a folder (disabled)", "Continue (sample)", "First-run order: terms and privacy → install location → main screen. This preview opens directly to the main screen.", "App terms are available in Traditional Chinese and English only. This interface translation does not replace legal text.",
    "Blocked: another mod uses the same target; the sample was not installed.", "Blocked: protected files cannot be overwritten; the sample was not installed.", "Sample result: simulated failure; the sample was not installed.", "Sample result: added to the in-memory list; no files were written.",
  ],
  "zh-CN": [
    "游戏路径", "示例安装位置；不会读取或选择文件夹。", "AI 助手", "此预览中已停用；不会收集密钥或发送文本。", "提示词库", "仅为示例提示词；不会调用 AI。",
    "版本", "固定示例状态；不执行在线检查。", "模拟版本检查", "示例：当前预览版本 v1.0.0-beta。未连接，也未查询更新。",
    "查看首次启动条款", "预览首次设置", "开始之前", "服务条款", "隐私",
    "这是 App 界面的只读示范。请勿在此同意任何条款；此页不会记录同意状态。", "查找游戏安装位置", "App 会先尝试检测，再提供选择文件夹的流程。此示范不会检测或打开文件夹。", "已检测到（虚构示例）", "浏览文件夹（停用）", "继续（示例）", "首次启动顺序：条款与隐私 → 安装位置 → 主界面。此预览可直接打开主界面。", "App 条款仅提供繁体中文和英语。此界面翻译不会替代法律文本。",
    "已阻止：其他模组使用相同目标；未安装示例。", "已阻止：受保护文件不可覆盖；未安装示例。", "示例结果：模拟失败；未安装示例。", "示例结果：已加入内存列表；未写入文件。",
  ],
  ja: [
    "ゲームのパス", "サンプルのインストール場所。フォルダーの読み取りや選択は行いません。", "AI アシスタント", "このプレビューでは無効です。キーを収集せず、テキストも送信しません。", "プロンプトライブラリ", "サンプルのみ。AI リクエストは行いません。",
    "バージョン", "固定サンプルの状態です。オンライン確認は行いません。", "バージョン確認をシミュレート", "サンプル：プレビュー版 v1.0.0-beta。接続も更新確認も行っていません。",
    "初回起動の規約を見る", "初回設定をプレビュー", "開始前に", "利用規約", "プライバシー",
    "アプリ画面の読み取り専用プレビューです。ここで規約に同意しないでください。同意状態は記録されません。", "インストール先を探す", "アプリは最初に検出を試し、その後フォルダー選択を案内します。このプレビューでは検出もフォルダーを開く操作もありません。", "検出済み（架空の例）", "フォルダーを参照（無効）", "続行（サンプル）", "初回起動の順序：規約とプライバシー → インストール先 → メイン画面。このプレビューはメイン画面を直接表示します。", "アプリの規約本文は繁体字中国語と英語のみです。この UI 翻訳は法的文面の代わりにはなりません。",
    "ブロック：別の Mod が同じ場所を使用しています。サンプルはインストールされませんでした。", "ブロック：保護対象ファイルは上書きできません。サンプルはインストールされませんでした。", "サンプル結果：失敗をシミュレートしました。インストールされませんでした。", "サンプル結果：メモリー内の一覧に追加しました。ファイルは書き込まれていません。",
  ],
  ko: [
    "게임 경로", "샘플 설치 위치이며 폴더를 읽거나 선택하지 않습니다.", "AI 도우미", "이 미리보기에서는 비활성화되어 있으며 키를 수집하거나 텍스트를 보내지 않습니다.", "프롬프트 라이브러리", "샘플 프롬프트만 표시하며 AI 요청은 없습니다.",
    "버전", "고정 샘플 상태이며 온라인 확인은 하지 않습니다.", "버전 확인 시뮬레이션", "샘플: 미리보기 버전 v1.0.0-beta. 연결하거나 업데이트를 조회하지 않았습니다.",
    "첫 실행 약관 보기", "첫 설정 미리보기", "시작하기 전에", "이용 약관", "개인정보",
    "앱 화면의 읽기 전용 미리보기입니다. 여기서 약관에 동의하지 마세요. 동의 상태를 기록하지 않습니다.", "설치 위치 찾기", "앱은 먼저 자동 탐지를 시도한 뒤 폴더 선택을 제공합니다. 이 미리보기는 탐지하거나 폴더를 열지 않습니다.", "탐지됨 (가상 샘플)", "폴더 찾아보기 (비활성화)", "계속 (샘플)", "첫 실행 순서: 약관 및 개인정보 → 설치 위치 → 메인 화면. 이 미리보기는 메인 화면으로 바로 열립니다.", "앱 약관 전문은 번체 중국어와 영어로만 제공됩니다. 이 UI 번역은 법률 문구를 대체하지 않습니다.",
    "차단됨: 다른 모드가 같은 대상을 사용 중입니다. 샘플을 설치하지 않았습니다.", "차단됨: 보호 파일은 덮어쓸 수 없습니다. 샘플을 설치하지 않았습니다.", "샘플 결과: 실패를 시뮬레이션했습니다. 설치하지 않았습니다.", "샘플 결과: 메모리 목록에 추가했습니다. 파일은 쓰지 않았습니다.",
  ],
  es: [
    "Rutas del juego", "Ubicación de instalación de ejemplo; no se leen ni seleccionan carpetas.", "Asistente de IA", "Desactivado en esta vista; no se recopilan claves ni se envía texto.", "Biblioteca de prompts", "Solo prompts de ejemplo; no se llama a la IA.",
    "Versión", "Estado de ejemplo fijo; no se comprueba en línea.", "Simular comprobación de versión", "Ejemplo: versión de vista previa v1.0.0-beta. No se conectó ni consultó ninguna actualización.",
    "Ver términos de primer inicio", "Vista previa de configuración inicial", "Antes de empezar", "Términos", "Privacidad",
    "Vista de solo lectura de la pantalla de la app. No aceptes términos aquí; esta página no registra el consentimiento.", "Buscar instalaciones", "La app intenta detectar primero y después ofrece seleccionar una carpeta. Esta vista no detecta ni abre carpetas.", "Detectada (muestra ficticia)", "Buscar carpeta (desactivado)", "Continuar (muestra)", "Orden inicial: términos y privacidad → ubicación del juego → pantalla principal. Esta vista abre directamente la pantalla principal.", "Los términos de la app solo están en chino tradicional e inglés. Esta traducción de interfaz no sustituye el texto legal.",
    "Bloqueado: otro mod usa el mismo destino; no se instaló la muestra.", "Bloqueado: no se pueden sobrescribir archivos protegidos; no se instaló la muestra.", "Resultado de ejemplo: fallo simulado; no se instaló la muestra.", "Resultado de ejemplo: añadido a la lista en memoria; no se escribieron archivos.",
  ],
  fr: [
    "Chemins du jeu", "Emplacement d’installation fictif ; aucun dossier n’est lu ni sélectionné.", "Assistant IA", "Désactivé dans cet aperçu ; aucune clé n’est collectée et aucun texte n’est envoyé.", "Bibliothèque de prompts", "Prompts d’exemple uniquement ; aucun appel à l’IA.",
    "Version", "État d’exemple fixe ; aucune vérification en ligne.", "Simuler la vérification de version", "Exemple : version d’aperçu v1.0.0-beta. Aucune connexion ni recherche de mise à jour.",
    "Voir les conditions du premier démarrage", "Aperçu de la configuration initiale", "Avant de commencer", "Conditions", "Confidentialité",
    "Aperçu en lecture seule de l’écran de l’application. N’acceptez rien ici ; aucun consentement n’est enregistré.", "Trouver les installations", "L’application tente d’abord une détection, puis propose de choisir un dossier. Cet aperçu ne détecte rien et n’ouvre aucun dossier.", "Détecté (exemple fictif)", "Parcourir les dossiers (désactivé)", "Continuer (exemple)", "Ordre initial : conditions et confidentialité → emplacement du jeu → écran principal. Cet aperçu ouvre directement l’écran principal.", "Le texte des conditions de l’application est disponible en chinois traditionnel et en anglais seulement. Cette traduction de l’interface ne remplace pas le texte juridique.",
    "Bloqué : un autre mod utilise la même cible ; l’exemple n’a pas été installé.", "Bloqué : les fichiers protégés ne peuvent pas être remplacés ; l’exemple n’a pas été installé.", "Résultat d’exemple : échec simulé ; l’exemple n’a pas été installé.", "Résultat d’exemple : ajouté à la liste en mémoire ; aucun fichier écrit.",
  ],
  de: [
    "Spielpfade", "Beispiel-Installationsort; es werden keine Ordner gelesen oder ausgewählt.", "KI-Assistent", "In dieser Vorschau deaktiviert; es werden keine Schlüssel erfasst und keine Texte gesendet.", "Prompt-Bibliothek", "Nur Beispiel-Prompts; keine KI-Anfrage.",
    "Version", "Fester Beispielstatus; keine Online-Prüfung.", "Versionsprüfung simulieren", "Beispiel: Vorschauversion v1.0.0-beta. Keine Verbindung und keine Update-Abfrage.",
    "Bedingungen beim ersten Start ansehen", "Ersteinrichtung anzeigen", "Bevor du startest", "Nutzungsbedingungen", "Datenschutz",
    "Schreibgeschützte Vorschau des App-Bildschirms. Stimme hier nicht zu; diese Seite speichert keine Zustimmung.", "Installationen suchen", "Die App versucht zuerst eine Erkennung und bietet danach eine Ordnerauswahl. Diese Vorschau erkennt nichts und öffnet keinen Ordner.", "Erkannt (fiktives Beispiel)", "Ordner auswählen (deaktiviert)", "Weiter (Beispiel)", "Erststart: Bedingungen und Datenschutz → Spielpfad → Hauptbildschirm. Diese Vorschau öffnet direkt den Hauptbildschirm.", "Der vollständige App-Rechtstext ist nur auf Traditionellem Chinesisch und Englisch verfügbar. Diese UI-Übersetzung ersetzt keinen Rechtstext.",
    "Blockiert: Eine andere Mod verwendet dasselbe Ziel; das Beispiel wurde nicht installiert.", "Blockiert: Geschützte Dateien dürfen nicht überschrieben werden; das Beispiel wurde nicht installiert.", "Beispielergebnis: Fehler simuliert; das Beispiel wurde nicht installiert.", "Beispielergebnis: Zur In-Memory-Liste hinzugefügt; keine Dateien geschrieben.",
  ],
  it: [
    "Percorsi del gioco", "Percorso di installazione di esempio; nessuna cartella viene letta o selezionata.", "Assistente IA", "Disattivato in questa anteprima; nessuna chiave raccolta né testo inviato.", "Libreria di prompt", "Solo prompt di esempio; nessuna richiesta IA.",
    "Versione", "Stato di esempio fisso; nessun controllo online.", "Simula controllo versione", "Esempio: versione di anteprima v1.0.0-beta. Nessuna connessione o ricerca aggiornamenti.",
    "Visualizza i termini del primo avvio", "Anteprima della configurazione iniziale", "Prima di iniziare", "Termini", "Privacy",
    "Anteprima di sola lettura della schermata dell’app. Non accettare i termini qui; il consenso non viene registrato.", "Trova le installazioni", "L’app tenta prima il rilevamento, poi offre la scelta di una cartella. Questa anteprima non rileva né apre cartelle.", "Rilevato (esempio fittizio)", "Sfoglia cartelle (disattivato)", "Continua (esempio)", "Primo avvio: termini e privacy → percorso del gioco → schermata principale. Questa anteprima apre direttamente la schermata principale.", "Il testo completo dei termini dell’app è solo in cinese tradizionale e inglese. Questa traduzione UI non sostituisce il testo legale.",
    "Bloccato: un’altra mod usa la stessa destinazione; l’esempio non è stato installato.", "Bloccato: i file protetti non possono essere sovrascritti; l’esempio non è stato installato.", "Risultato di esempio: errore simulato; esempio non installato.", "Risultato di esempio: aggiunto all’elenco in memoria; nessun file scritto.",
  ],
  "pt-BR": [
    "Caminhos do jogo", "Local de instalação de exemplo; nenhuma pasta é lida ou selecionada.", "Assistente de IA", "Desativado nesta prévia; nenhuma chave é coletada e nenhum texto é enviado.", "Biblioteca de prompts", "Somente prompts de exemplo; nenhuma chamada à IA.",
    "Versão", "Status fixo de exemplo; nenhuma verificação online.", "Simular verificação de versão", "Exemplo: versão de prévia v1.0.0-beta. Nenhuma conexão ou consulta de atualização foi feita.",
    "Ver termos da primeira inicialização", "Prévia da configuração inicial", "Antes de começar", "Termos", "Privacidade",
    "Prévia somente leitura da tela do app. Não aceite termos aqui; esta página não registra consentimento.", "Encontrar instalações", "O app tenta detectar primeiro e depois oferece selecionar uma pasta. Esta prévia não detecta nem abre pastas.", "Detectado (amostra fictícia)", "Procurar pasta (desativado)", "Continuar (amostra)", "Ordem inicial: termos e privacidade → local do jogo → tela principal. Esta prévia abre diretamente a tela principal.", "O texto dos termos do app está disponível somente em chinês tradicional e inglês. Esta tradução da interface não substitui o texto legal.",
    "Bloqueado: outro mod usa o mesmo destino; a amostra não foi instalada.", "Bloqueado: arquivos protegidos não podem ser sobrescritos; a amostra não foi instalada.", "Resultado de exemplo: falha simulada; a amostra não foi instalada.", "Resultado de exemplo: adicionado à lista em memória; nenhum arquivo foi gravado.",
  ],
  ru: [
    "Пути игры", "Пример места установки; папки не читаются и не выбираются.", "ИИ-помощник", "В этом просмотре отключён; ключи не собираются, текст не отправляется.", "Библиотека запросов", "Только примеры запросов; ИИ не вызывается.",
    "Версия", "Фиксированный пример; онлайн-проверка не выполняется.", "Смоделировать проверку версии", "Пример: версия просмотра v1.0.0-beta. Подключения и запроса обновлений не было.",
    "Условия первого запуска", "Предпросмотр начальной настройки", "Перед началом", "Условия", "Конфиденциальность",
    "Предпросмотр экрана приложения только для чтения. Не принимайте здесь условия; согласие не сохраняется.", "Найти установки", "Сначала приложение пытается найти игру, затем предлагает выбрать папку. Этот просмотр ничего не ищет и не открывает.", "Найдено (фиктивный пример)", "Выбрать папку (отключено)", "Продолжить (пример)", "Первый запуск: условия и конфиденциальность → путь игры → главный экран. Этот просмотр сразу открывает главный экран.", "Полный текст условий приложения доступен только на традиционном китайском и английском. Перевод интерфейса не заменяет юридический текст.",
    "Заблокировано: другая модификация использует эту цель; пример не установлен.", "Заблокировано: защищённые файлы нельзя перезаписывать; пример не установлен.", "Результат примера: смоделирован сбой; пример не установлен.", "Результат примера: добавлено в список в памяти; файлы не записывались.",
  ],
  pl: [
    "Ścieżki gry", "Przykładowa lokalizacja instalacji; foldery nie są odczytywane ani wybierane.", "Asystent AI", "Wyłączony w tym podglądzie; klucze nie są zbierane, tekst nie jest wysyłany.", "Biblioteka promptów", "Tylko przykładowe prompty; brak wywołań AI.",
    "Wersja", "Stały stan przykładowy; brak sprawdzania online.", "Symuluj sprawdzenie wersji", "Przykład: wersja podglądu v1.0.0-beta. Nie nawiązano połączenia ani nie sprawdzono aktualizacji.",
    "Zobacz warunki pierwszego uruchomienia", "Podgląd konfiguracji początkowej", "Zanim zaczniesz", "Warunki", "Prywatność",
    "Podgląd ekranu aplikacji tylko do odczytu. Nie akceptuj tu warunków; strona nie zapisuje zgody.", "Znajdź instalacje", "Aplikacja najpierw próbuje wykryć instalację, a potem umożliwia wybór folderu. Ten podgląd niczego nie wykrywa ani nie otwiera.", "Wykryto (fikcyjny przykład)", "Przeglądaj foldery (wyłączone)", "Kontynuuj (przykład)", "Pierwsze uruchomienie: warunki i prywatność → ścieżka gry → ekran główny. Ten podgląd od razu pokazuje ekran główny.", "Pełny tekst warunków aplikacji jest dostępny tylko po chińsku tradycyjnym i angielsku. Tłumaczenie UI nie zastępuje tekstu prawnego.",
    "Zablokowano: inny mod używa tego samego celu; przykład nie został zainstalowany.", "Zablokowano: chronionych plików nie można nadpisać; przykład nie został zainstalowany.", "Wynik przykładu: symulowany błąd; przykład nie został zainstalowany.", "Wynik przykładu: dodano do listy w pamięci; pliki nie zostały zapisane.",
  ],
  nl: [
    "Gamepaden", "Voorbeeldinstallatielocatie; mappen worden niet gelezen of gekozen.", "AI-assistent", "Uitgeschakeld in deze preview; er worden geen sleutels verzameld of teksten verzonden.", "Promptbibliotheek", "Alleen voorbeeldprompts; geen AI-aanroep.",
    "Versie", "Vaste voorbeeldstatus; geen online controle.", "Versiecontrole simuleren", "Voorbeeld: previewversie v1.0.0-beta. Er is geen verbinding gemaakt of update gecontroleerd.",
    "Voorwaarden bij eerste start bekijken", "Eerste installatie bekijken", "Voordat je begint", "Voorwaarden", "Privacy",
    "Alleen-lezen-preview van het App-scherm. Accepteer hier niets; deze pagina bewaart geen toestemming.", "Installaties zoeken", "De App probeert eerst detectie en biedt daarna mapselectie. Deze preview detecteert niets en opent geen mappen.", "Gevonden (fictief voorbeeld)", "Map kiezen (uitgeschakeld)", "Doorgaan (voorbeeld)", "Eerste start: voorwaarden en privacy → gamepad → hoofdscherm. Deze preview opent direct het hoofdscherm.", "De volledige App-voorwaarden zijn alleen in Traditioneel Chinees en Engels beschikbaar. Deze UI-vertaling vervangt geen juridische tekst.",
    "Geblokkeerd: een andere mod gebruikt hetzelfde doel; het voorbeeld is niet geïnstalleerd.", "Geblokkeerd: beveiligde bestanden kunnen niet worden overschreven; het voorbeeld is niet geïnstalleerd.", "Voorbeeldresultaat: mislukking gesimuleerd; het voorbeeld is niet geïnstalleerd.", "Voorbeeldresultaat: toegevoegd aan de lijst in geheugen; er zijn geen bestanden geschreven.",
  ],
  tr: [
    "Oyun yolları", "Örnek kurulum konumu; klasörler okunmaz veya seçilmez.", "Yapay zekâ asistanı", "Bu önizlemede devre dışı; anahtar toplanmaz ve metin gönderilmez.", "İstem kitaplığı", "Yalnızca örnek istemler; yapay zekâ çağrısı yok.",
    "Sürüm", "Sabit örnek durumu; çevrimiçi denetim yapılmaz.", "Sürüm denetimini simüle et", "Örnek: önizleme sürümü v1.0.0-beta. Bağlantı kurulmadı ve güncelleme sorgulanmadı.",
    "İlk açılış koşullarını görüntüle", "İlk kurulumu önizle", "Başlamadan önce", "Koşullar", "Gizlilik",
    "Uygulama ekranının salt okunur önizlemesidir. Burada koşulları kabul etmeyin; bu sayfa onay kaydetmez.", "Kurulumları bul", "Uygulama önce algılamayı dener, sonra klasör seçimi sunar. Bu önizleme algılama yapmaz veya klasör açmaz.", "Bulundu (kurmaca örnek)", "Klasöre göz at (devre dışı)", "Devam (örnek)", "İlk açılış sırası: koşullar ve gizlilik → oyun yolu → ana ekran. Bu önizleme doğrudan ana ekranı açar.", "Uygulama koşullarının tam metni yalnızca Geleneksel Çince ve İngilizcedir. Bu arayüz çevirisi hukuki metnin yerini almaz.",
    "Engellendi: başka bir mod aynı hedefi kullanıyor; örnek kurulmadı.", "Engellendi: korunan dosyaların üzerine yazılamaz; örnek kurulmadı.", "Örnek sonucu: hata simüle edildi; örnek kurulmadı.", "Örnek sonucu: bellek içi listeye eklendi; hiçbir dosya yazılmadı.",
  ],
  id: [
    "Jalur game", "Lokasi instalasi contoh; folder tidak dibaca atau dipilih.", "Asisten AI", "Dinonaktifkan dalam pratinjau ini; kunci tidak dikumpulkan dan teks tidak dikirim.", "Pustaka prompt", "Hanya prompt contoh; tidak ada permintaan AI.",
    "Versi", "Status contoh tetap; tidak ada pemeriksaan daring.", "Simulasikan pemeriksaan versi", "Contoh: versi pratinjau v1.0.0-beta. Tidak ada koneksi atau pemeriksaan pembaruan.",
    "Lihat ketentuan awal", "Pratinjau penyiapan awal", "Sebelum memulai", "Ketentuan", "Privasi",
    "Pratinjau layar App hanya-baca. Jangan menyetujui ketentuan di sini; halaman ini tidak menyimpan persetujuan.", "Cari instalasi", "App mencoba mendeteksi terlebih dahulu, lalu menawarkan pemilihan folder. Pratinjau ini tidak mendeteksi atau membuka folder.", "Terdeteksi (contoh fiktif)", "Telusuri folder (dinonaktifkan)", "Lanjutkan (contoh)", "Urutan awal: ketentuan dan privasi → lokasi game → layar utama. Pratinjau ini langsung membuka layar utama.", "Teks lengkap ketentuan App hanya tersedia dalam Bahasa Tionghoa Tradisional dan Inggris. Terjemahan UI ini bukan pengganti teks hukum.",
    "Diblokir: mod lain memakai target yang sama; contoh tidak dipasang.", "Diblokir: file terlindungi tidak dapat ditimpa; contoh tidak dipasang.", "Hasil contoh: kegagalan disimulasikan; contoh tidak dipasang.", "Hasil contoh: ditambahkan ke daftar dalam memori; tidak ada file yang ditulis.",
  ],
  vi: [
    "Đường dẫn trò chơi", "Vị trí cài đặt mẫu; không đọc hoặc chọn thư mục.", "Trợ lý AI", "Đã tắt trong bản xem trước; không thu thập khóa hoặc gửi văn bản.", "Thư viện prompt", "Chỉ là prompt mẫu; không gọi AI.",
    "Phiên bản", "Trạng thái mẫu cố định; không kiểm tra trực tuyến.", "Mô phỏng kiểm tra phiên bản", "Mẫu: phiên bản xem trước v1.0.0-beta. Không kết nối hoặc truy vấn cập nhật.",
    "Xem điều khoản khởi chạy lần đầu", "Xem trước thiết lập ban đầu", "Trước khi bắt đầu", "Điều khoản", "Quyền riêng tư",
    "Bản xem trước chỉ đọc của màn hình App. Không chấp nhận điều khoản ở đây; trang này không ghi nhận sự đồng ý.", "Tìm bản cài đặt", "App thử tự phát hiện trước rồi cung cấp luồng chọn thư mục. Bản xem trước này không phát hiện hoặc mở thư mục.", "Đã phát hiện (mẫu hư cấu)", "Duyệt thư mục (đã tắt)", "Tiếp tục (mẫu)", "Thứ tự lần đầu: điều khoản và quyền riêng tư → vị trí trò chơi → màn hình chính. Bản xem trước mở thẳng màn hình chính.", "Toàn văn điều khoản App chỉ có tiếng Trung Phồn thể và tiếng Anh. Bản dịch giao diện này không thay thế văn bản pháp lý.",
    "Đã chặn: mod khác dùng cùng mục tiêu; mẫu chưa được cài.", "Đã chặn: không thể ghi đè tệp được bảo vệ; mẫu chưa được cài.", "Kết quả mẫu: mô phỏng thất bại; mẫu chưa được cài.", "Kết quả mẫu: đã thêm vào danh sách trong bộ nhớ; không ghi tệp.",
  ],
  th: [
    "เส้นทางเกม", "ตำแหน่งติดตั้งตัวอย่าง; ไม่มีการอ่านหรือเลือกโฟลเดอร์", "ผู้ช่วย AI", "ปิดใช้งานในตัวอย่างนี้ ไม่มีการเก็บคีย์หรือส่งข้อความ", "คลังพรอมต์", "พรอมต์ตัวอย่างเท่านั้น ไม่มีการเรียก AI",
    "เวอร์ชัน", "สถานะตัวอย่างคงที่ ไม่มีการตรวจสอบออนไลน์", "จำลองการตรวจสอบเวอร์ชัน", "ตัวอย่าง: เวอร์ชันตัวอย่าง v1.0.0-beta ไม่มีการเชื่อมต่อหรือค้นหาอัปเดต",
    "ดูข้อกำหนดการเริ่มครั้งแรก", "ดูตัวอย่างการตั้งค่าเริ่มต้น", "ก่อนเริ่มต้น", "ข้อกำหนด", "ความเป็นส่วนตัว",
    "ตัวอย่างหน้าจอ App แบบอ่านอย่างเดียว โปรดอย่ายอมรับข้อกำหนดที่นี่ หน้านี้ไม่บันทึกความยินยอม", "ค้นหาการติดตั้ง", "App จะลองตรวจหา ก่อนเสนอขั้นตอนเลือกโฟลเดอร์ ตัวอย่างนี้ไม่ตรวจหาและไม่เปิดโฟลเดอร์", "ตรวจพบ (ตัวอย่างสมมติ)", "เรียกดูโฟลเดอร์ (ปิดใช้งาน)", "ดำเนินการต่อ (ตัวอย่าง)", "ลำดับเริ่มครั้งแรก: ข้อกำหนดและความเป็นส่วนตัว → ตำแหน่งเกม → หน้าหลัก ตัวอย่างนี้เปิดหน้าหลักโดยตรง", "ข้อความข้อกำหนด App ฉบับเต็มมีเฉพาะภาษาจีนตัวเต็มและอังกฤษ คำแปล UI นี้ไม่ใช้แทนข้อความกฎหมาย",
    "ถูกบล็อก: ม็อดอื่นใช้เป้าหมายเดียวกัน จึงไม่ได้ติดตั้งตัวอย่าง", "ถูกบล็อก: ไม่สามารถเขียนทับไฟล์ที่ได้รับการปกป้อง จึงไม่ได้ติดตั้งตัวอย่าง", "ผลตัวอย่าง: จำลองความล้มเหลว ไม่ได้ติดตั้งตัวอย่าง", "ผลตัวอย่าง: เพิ่มในรายการในหน่วยความจำ ไม่มีการเขียนไฟล์",
  ],
  ar: [
    "مسارات اللعبة", "موقع تثبيت تجريبي؛ لا تُقرأ المجلدات ولا يتم اختيارها.", "مساعد الذكاء الاصطناعي", "معطّل في هذه المعاينة؛ لا تُجمع مفاتيح ولا يُرسل نص.", "مكتبة المطالبات", "مطالبات تجريبية فقط؛ لا يتم استدعاء الذكاء الاصطناعي.",
    "الإصدار", "حالة تجريبية ثابتة؛ لا يُجرى فحص عبر الإنترنت.", "محاكاة فحص الإصدار", "مثال: إصدار المعاينة v1.0.0-beta. لم يحدث اتصال أو استعلام عن تحديث.",
    "عرض شروط التشغيل الأول", "معاينة الإعداد الأولي", "قبل البدء", "الشروط", "الخصوصية",
    "معاينة للقراءة فقط لشاشة التطبيق. لا توافق على الشروط هنا؛ لا تسجل هذه الصفحة أي موافقة.", "البحث عن عمليات التثبيت", "يحاول التطبيق الكشف أولًا ثم يتيح اختيار مجلد. لا تكشف هذه المعاينة شيئًا ولا تفتح مجلدًا.", "تم الكشف (مثال خيالي)", "استعراض مجلد (معطّل)", "متابعة (مثال)", "ترتيب التشغيل الأول: الشروط والخصوصية ← موقع اللعبة ← الشاشة الرئيسية. تفتح هذه المعاينة الشاشة الرئيسية مباشرة.", "النص الكامل لشروط التطبيق متاح بالصينية التقليدية والإنجليزية فقط. ترجمة الواجهة هذه لا تحل محل النص القانوني.",
    "محظور: تعديل آخر يستخدم الهدف نفسه؛ لم يتم تثبيت المثال.", "محظور: لا يمكن استبدال الملفات المحمية؛ لم يتم تثبيت المثال.", "نتيجة مثال: تمت محاكاة فشل؛ لم يتم تثبيت المثال.", "نتيجة مثال: أضيف إلى القائمة في الذاكرة؛ لم تُكتب ملفات.",
  ],
});

const APP_LANGUAGE_NOTICES = Object.freeze({
  "zh-TW": "App 介面僅支援繁體中文與英文；此網站示範介面另有 18 種語言。",
  en: "The App interface supports Traditional Chinese and English. This website demo has 18 locales.",
  "zh-CN": "App 界面仅支持繁体中文和英语；本网站示范界面另有 18 种语言。",
  ja: "App の UI は繁体字中国語と英語に対応します。ウェブサイトのデモ UI は 18 言語です。",
  ko: "App UI는 번체 중국어와 영어를 지원합니다. 이 웹사이트 데모 UI는 18개 언어를 제공합니다.",
  es: "La interfaz de la App admite chino tradicional e inglés. La demo del sitio tiene 18 idiomas.",
  fr: "L’interface de l’App est en chinois traditionnel et en anglais. La démo du site propose 18 langues.",
  de: "Die App-Oberfläche unterstützt Traditionelles Chinesisch und Englisch. Die Website-Demo bietet 18 Sprachen.",
  it: "L’interfaccia dell’App supporta cinese tradizionale e inglese. La demo del sito ha 18 lingue.",
  "pt-BR": "A interface do App aceita chinês tradicional e inglês. A demonstração do site tem 18 idiomas.",
  ru: "Интерфейс приложения доступен на традиционном китайском и английском. Веб-демо поддерживает 18 языков.",
  pl: "Interfejs aplikacji obsługuje tradycyjny chiński i angielski. Demo witryny ma 18 języków.",
  nl: "De App-interface ondersteunt Traditioneel Chinees en Engels. De websitedemo heeft 18 talen.",
  tr: "Uygulama arayüzü Geleneksel Çince ve İngilizceyi destekler. Site demosu 18 dil sunar.",
  id: "Antarmuka App mendukung Bahasa Tionghoa Tradisional dan Inggris. Demo situs ini memiliki 18 bahasa.",
  vi: "Giao diện App hỗ trợ tiếng Trung Phồn thể và tiếng Anh. Bản demo trang web có 18 ngôn ngữ.",
  th: "หน้าตา App รองรับภาษาจีนตัวเต็มและอังกฤษ ส่วนตัวอย่างเว็บไซต์มี 18 ภาษา",
  ar: "تدعم واجهة التطبيق الصينية التقليدية والإنجليزية. تتوفر معاينة الموقع بـ 18 لغة.",
});

const INTERACTION_COPY = Object.freeze({
  "zh-TW": ["資源回收筒", "檢視全部", "還原範例", "Beta 版已暫停自動清理。", "編輯", "匯入範例配置檔", "預覽匯出內容", "配置檔成員", "將此範例模組納入配置檔", "清除範例診斷紀錄", "重新整理範例紀錄", "只清除本次預覽中模擬的診斷紀錄？不會更動檔案或 App 紀錄。", "這是唯讀文字預覽；不會建立檔案或複製內容。", "範例配置檔已加入本次預覽。"],
  en: ["Recycle Bin", "View all", "Restore sample", "Automatic cleanup is paused in this Beta.", "Edit", "Import sample profile", "Preview export", "Profile members", "Include this sample mod in the profile", "Clear sample diagnostic log", "Refresh sample log", "Clear only the simulated diagnostic entries in this preview? No files or App logs will be changed.", "This is a read-only text preview; no file is created and nothing is copied.", "The sample profile was added to this preview."],
  "zh-CN": ["回收站", "查看全部", "还原示例", "Beta 版已暂停自动清理。", "编辑", "导入示例配置档", "预览导出内容", "配置档成员", "将此示例模组加入配置档", "清除示例诊断记录", "刷新示例记录", "只清除本次预览中模拟的诊断记录？不会更改文件或 App 记录。", "这是只读文本预览；不会创建文件或复制内容。", "示例配置档已加入本次预览。"],
  ja: ["ごみ箱", "すべて表示", "サンプルを復元", "この Beta では自動クリーンアップを一時停止しています。", "編集", "サンプルプロファイルをインポート", "エクスポートをプレビュー", "プロファイルのメンバー", "このサンプル Mod をプロファイルに含める", "サンプル診断ログを消去", "サンプルログを更新", "このプレビュー内の模擬診断項目だけを消去しますか？ファイルや App のログは変更されません。", "読み取り専用のテキストプレビューです。ファイル作成やコピーは行いません。", "サンプルプロファイルをこのプレビューに追加しました。"],
  ko: ["휴지통", "모두 보기", "샘플 복원", "이 Beta에서는 자동 정리가 일시 중지되었습니다.", "편집", "샘플 프로필 가져오기", "내보내기 미리 보기", "프로필 구성원", "이 샘플 모드를 프로필에 포함", "샘플 진단 로그 지우기", "샘플 로그 새로 고침", "이 미리보기의 모의 진단 항목만 지울까요? 파일이나 App 로그는 변경되지 않습니다.", "읽기 전용 텍스트 미리보기입니다. 파일을 만들거나 내용을 복사하지 않습니다.", "샘플 프로필을 이 미리보기에 추가했습니다."],
  es: ["Papelera", "Ver todo", "Restaurar muestra", "La limpieza automática está pausada en esta beta.", "Editar", "Importar perfil de muestra", "Vista previa de exportación", "Miembros del perfil", "Incluir este mod de muestra en el perfil", "Borrar el registro de diagnóstico de muestra", "Actualizar el registro de muestra", "¿Borrar solo las entradas de diagnóstico simuladas de esta vista? No se modificarán archivos ni registros de la App.", "Es una vista de texto de solo lectura; no se crea ningún archivo ni se copia contenido.", "El perfil de muestra se añadió a esta vista."],
  fr: ["Corbeille", "Tout afficher", "Restaurer l’exemple", "Le nettoyage automatique est suspendu dans cette bêta.", "Modifier", "Importer un profil d’exemple", "Aperçu de l’exportation", "Membres du profil", "Inclure ce mod d’exemple dans le profil", "Effacer le journal de diagnostic d’exemple", "Actualiser le journal d’exemple", "Effacer uniquement les entrées de diagnostic simulées de cet aperçu ? Aucun fichier ni journal de l’App ne sera modifié.", "Aperçu textuel en lecture seule : aucun fichier n’est créé et rien n’est copié.", "Le profil d’exemple a été ajouté à cet aperçu."],
  de: ["Papierkorb", "Alle anzeigen", "Beispiel wiederherstellen", "Die automatische Bereinigung ist in dieser Beta pausiert.", "Bearbeiten", "Beispielprofil importieren", "Exportvorschau", "Profilmitglieder", "Dieses Beispielmod in das Profil aufnehmen", "Beispiel-Diagnoseprotokoll leeren", "Beispielprotokoll aktualisieren", "Nur die simulierten Diagnoseeinträge dieser Vorschau löschen? Dateien und App-Protokolle bleiben unverändert.", "Schreibgeschützte Textvorschau; es wird keine Datei erstellt und nichts kopiert.", "Das Beispielprofil wurde dieser Vorschau hinzugefügt."],
  it: ["Cestino", "Mostra tutto", "Ripristina esempio", "La pulizia automatica è sospesa in questa Beta.", "Modifica", "Importa profilo di esempio", "Anteprima esportazione", "Membri del profilo", "Includi questo mod di esempio nel profilo", "Cancella il registro diagnostico di esempio", "Aggiorna il registro di esempio", "Cancellare solo le voci diagnostiche simulate di questa anteprima? Nessun file o registro dell’App verrà modificato.", "Anteprima di testo in sola lettura: non viene creato alcun file né copiato contenuto.", "Il profilo di esempio è stato aggiunto a questa anteprima."],
  "pt-BR": ["Lixeira", "Ver tudo", "Restaurar amostra", "A limpeza automática está pausada nesta Beta.", "Editar", "Importar perfil de exemplo", "Prévia da exportação", "Membros do perfil", "Incluir este mod de exemplo no perfil", "Limpar log de diagnóstico de exemplo", "Atualizar log de exemplo", "Limpar somente as entradas de diagnóstico simuladas desta prévia? Nenhum arquivo ou log do App será alterado.", "Prévia de texto somente leitura; nenhum arquivo é criado e nada é copiado.", "O perfil de exemplo foi adicionado a esta prévia."],
  ru: ["Корзина", "Показать всё", "Восстановить пример", "В этой Beta автоматическая очистка приостановлена.", "Изменить", "Импортировать пример профиля", "Предпросмотр экспорта", "Участники профиля", "Добавить этот пример мода в профиль", "Очистить пример диагностического журнала", "Обновить пример журнала", "Удалить только смоделированные записи диагностики в этом просмотре? Файлы и журналы App не изменятся.", "Текстовый предпросмотр только для чтения: файл не создаётся, содержимое не копируется.", "Пример профиля добавлен в этот просмотр."],
  pl: ["Kosz", "Pokaż wszystko", "Przywróć przykład", "W tej wersji Beta automatyczne czyszczenie jest wstrzymane.", "Edytuj", "Importuj przykładowy profil", "Podgląd eksportu", "Członkowie profilu", "Uwzględnij ten przykładowy mod w profilu", "Wyczyść przykładowy dziennik diagnostyczny", "Odśwież przykładowy dziennik", "Usunąć tylko symulowane wpisy diagnostyczne z tego podglądu? Pliki ani dzienniki App nie zostaną zmienione.", "Podgląd tekstu tylko do odczytu; plik nie zostanie utworzony ani nic skopiowane.", "Przykładowy profil dodano do tego podglądu."],
  nl: ["Prullenbak", "Alles bekijken", "Voorbeeld herstellen", "Automatisch opschonen is gepauzeerd in deze Beta.", "Bewerken", "Voorbeeldprofiel importeren", "Exportvoorbeeld", "Profielleden", "Deze voorbeeldmod in het profiel opnemen", "Voorbeeldlogboek wissen", "Voorbeeldlogboek vernieuwen", "Alleen de gesimuleerde diagnose-items uit deze preview wissen? Bestanden en App-logboeken blijven ongewijzigd.", "Alleen-lezen tekstvoorbeeld; er wordt geen bestand gemaakt en niets gekopieerd.", "Het voorbeeldprofiel is aan deze preview toegevoegd."],
  tr: ["Geri Dönüşüm Kutusu", "Tümünü görüntüle", "Örneği geri yükle", "Bu Beta sürümünde otomatik temizlik duraklatıldı.", "Düzenle", "Örnek profili içe aktar", "Dışa aktarma önizlemesi", "Profil üyeleri", "Bu örnek modu profile ekle", "Örnek tanılama günlüğünü temizle", "Örnek günlüğü yenile", "Yalnızca bu önizlemedeki benzetilmiş tanılama kayıtları temizlensin mi? Dosyalar veya App günlükleri değişmez.", "Salt okunur metin önizlemesi; dosya oluşturulmaz ve içerik kopyalanmaz.", "Örnek profil bu önizlemeye eklendi."],
  id: ["Tempat Sampah", "Lihat semua", "Pulihkan contoh", "Pembersihan otomatis dijeda dalam Beta ini.", "Edit", "Impor profil contoh", "Pratinjau ekspor", "Anggota profil", "Sertakan mod contoh ini dalam profil", "Hapus log diagnostik contoh", "Segarkan log contoh", "Hapus hanya entri diagnostik simulasi dari pratinjau ini? Tidak ada file atau log App yang diubah.", "Pratinjau teks hanya-baca; tidak ada file yang dibuat dan konten tidak disalin.", "Profil contoh ditambahkan ke pratinjau ini."],
  vi: ["Thùng rác", "Xem tất cả", "Khôi phục mẫu", "Tự động dọn dẹp đang tạm dừng trong bản Beta này.", "Chỉnh sửa", "Nhập hồ sơ mẫu", "Xem trước nội dung xuất", "Thành viên hồ sơ", "Đưa mod mẫu này vào hồ sơ", "Xóa nhật ký chẩn đoán mẫu", "Làm mới nhật ký mẫu", "Chỉ xóa các mục chẩn đoán mô phỏng trong bản xem trước này? Không tệp hay nhật ký App nào bị thay đổi.", "Bản xem trước văn bản chỉ đọc; không tạo tệp và không sao chép nội dung.", "Đã thêm hồ sơ mẫu vào bản xem trước này."],
  th: ["ถังรีไซเคิล", "ดูทั้งหมด", "กู้คืนตัวอย่าง", "หยุดการล้างข้อมูลอัตโนมัติไว้ใน Beta นี้", "แก้ไข", "นำเข้าโปรไฟล์ตัวอย่าง", "ดูตัวอย่างการส่งออก", "สมาชิกโปรไฟล์", "รวมม็อดตัวอย่างนี้ในโปรไฟล์", "ล้างบันทึกวินิจฉัยตัวอย่าง", "รีเฟรชบันทึกตัวอย่าง", "ลบเฉพาะรายการวินิจฉัยจำลองในตัวอย่างนี้หรือไม่ จะไม่มีการเปลี่ยนไฟล์หรือบันทึกของ App", "ตัวอย่างข้อความแบบอ่านอย่างเดียว ไม่สร้างไฟล์และไม่คัดลอกข้อมูล", "เพิ่มโปรไฟล์ตัวอย่างในการแสดงตัวอย่างนี้แล้ว"],
  ar: ["سلة المحذوفات", "عرض الكل", "استعادة العينة", "تم إيقاف التنظيف التلقائي مؤقتًا في هذا الإصدار التجريبي.", "تعديل", "استيراد ملف تعريف تجريبي", "معاينة التصدير", "أعضاء ملف التعريف", "ضم هذا التعديل التجريبي إلى الملف", "مسح سجل التشخيص التجريبي", "تحديث السجل التجريبي", "هل تريد مسح إدخالات التشخيص المحاكاة في هذه المعاينة فقط؟ لن تتغير الملفات أو سجلات التطبيق.", "معاينة نصية للقراءة فقط؛ لا يُنشأ ملف ولا يُنسخ أي محتوى.", "أُضيف ملف التعريف التجريبي إلى هذه المعاينة."],
});

const LINK_REMOVED = Object.freeze({
  "zh-TW": "已從本次預覽移除範例連結。", en: "The sample link was removed from this preview.",
  "zh-CN": "已从本次预览中移除示例链接。", ja: "サンプルリンクをこのプレビューから削除しました。",
  ko: "이 미리보기에서 샘플 링크를 제거했습니다.", es: "Se quitó el enlace de ejemplo de esta vista.",
  fr: "Le lien d’exemple a été retiré de cet aperçu.", de: "Der Beispiel-Link wurde aus dieser Vorschau entfernt.",
  it: "Il link di esempio è stato rimosso da questa anteprima.", "pt-BR": "O link de exemplo foi removido desta prévia.",
  ru: "Примерная ссылка удалена из этого просмотра.", pl: "Przykładowy link usunięto z tego podglądu.",
  nl: "De voorbeeldlink is uit deze preview verwijderd.", tr: "Örnek bağlantı bu önizlemeden kaldırıldı.",
  id: "Tautan contoh dihapus dari pratinjau ini.", vi: "Đã xóa liên kết mẫu khỏi bản xem trước này.",
  th: "นำลิงก์ตัวอย่างออกจากหน้าตัวอย่างนี้แล้ว", ar: "أُزيل الرابط التجريبي من هذه المعاينة.",
});

const MODE_SUBTITLES = Object.freeze({
  "zh-TW": ["LSPDFR 範例清單使用獨立的安裝位置；請逐一核對模組與發行版本，並非保證相容。", "此預覽以虛構資料呈現 FiveM Client；正式支援依發行版本而異，請查看該版本說明。"],
  en: ["LSPDFR uses a separate sample install list. Check each mod and release; compatibility is not guaranteed.", "This preview uses fictional FiveM Client data. Published support varies by release; check that release's notes."],
  "zh-CN": ["LSPDFR 示例列表使用独立的安装位置；请逐一核对模组与发行版本，并非保证兼容。", "此预览以虚构数据呈现 FiveM Client；正式支持依发行版本而异，请查看该版本说明。"],
  ja: ["LSPDFR は別のサンプル導入先を使います。各 Mod とリリースを確認してください。互換性は保証されません。", "このプレビューは架空の FiveM Client データを使います。公開版の対応状況はリリースごとに異なります。"],
  ko: ["LSPDFR은 별도의 샘플 설치 목록을 사용합니다. 각 모드와 릴리스를 확인하세요. 호환성은 보장되지 않습니다.", "이 미리보기는 가상의 FiveM Client 데이터를 사용합니다. 공개 지원 범위는 릴리스마다 다르므로 해당 안내를 확인하세요."],
  es: ["LSPDFR usa una lista de instalación de ejemplo aparte. Comprueba cada mod y versión; no se garantiza compatibilidad.", "Esta vista usa datos ficticios de FiveM Client. El soporte publicado varía por versión; consulta sus notas."],
  fr: ["LSPDFR utilise une liste d’installation d’exemple distincte. Vérifiez chaque mod et version ; aucune compatibilité n’est garantie.", "Cet aperçu utilise des données fictives FiveM Client. Le support publié varie selon la version ; consultez ses notes."],
  de: ["LSPDFR nutzt eine separate Beispiel-Installationsliste. Prüfe jede Mod und Version; Kompatibilität ist nicht garantiert.", "Diese Vorschau nutzt fiktive FiveM-Client-Daten. Der veröffentlichte Support unterscheidet sich je Version; prüfe deren Hinweise."],
  it: ["LSPDFR usa un elenco d’installazione di esempio separato. Verifica ogni mod e release; la compatibilità non è garantita.", "Questa anteprima usa dati FiveM Client fittizi. Il supporto pubblicato varia per release; consulta le relative note."],
  "pt-BR": ["LSPDFR usa uma lista de instalação de exemplo separada. Confira cada mod e versão; não há garantia de compatibilidade.", "Esta prévia usa dados fictícios do FiveM Client. O suporte publicado varia por versão; consulte as notas correspondentes."],
  ru: ["Для LSPDFR используется отдельный список примеров установки. Проверяйте каждый мод и выпуск; совместимость не гарантируется.", "В этом просмотре используются фиктивные данные FiveM Client. Поддержка зависит от выпуска; сверяйтесь с его описанием."],
  pl: ["LSPDFR ma osobną przykładową listę instalacji. Sprawdź każdy mod i wydanie; zgodność nie jest gwarantowana.", "Ten podgląd używa fikcyjnych danych FiveM Client. Zakres wsparcia zależy od wydania; sprawdź jego opis."],
  nl: ["LSPDFR gebruikt een aparte voorbeeldinstallatielijst. Controleer elke mod en release; compatibiliteit is niet gegarandeerd.", "Deze preview gebruikt fictieve FiveM Client-gegevens. Ondersteuning verschilt per release; controleer de releasenotities."],
  tr: ["LSPDFR ayrı bir örnek kurulum listesi kullanır. Her modu ve sürümü denetleyin; uyumluluk garanti edilmez.", "Bu önizleme kurmaca FiveM Client verileri kullanır. Yayımlanan destek sürüme göre değişir; sürüm notlarını inceleyin."],
  id: ["LSPDFR memakai daftar instalasi contoh yang terpisah. Periksa setiap mod dan rilis; kompatibilitas tidak dijamin.", "Pratinjau ini memakai data FiveM Client fiktif. Dukungan publik berbeda per rilis; periksa catatan rilisnya."],
  vi: ["LSPDFR dùng danh sách cài đặt mẫu riêng. Hãy kiểm tra từng mod và bản phát hành; không đảm bảo tương thích.", "Bản xem trước dùng dữ liệu FiveM Client hư cấu. Phạm vi hỗ trợ công bố tùy bản phát hành; hãy xem ghi chú bản đó."],
  th: ["LSPDFR ใช้รายการติดตั้งตัวอย่างแยกต่างหาก โปรดตรวจสอบม็อดและรุ่นทีละรายการ ไม่มีการรับประกันความเข้ากันได้", "ตัวอย่างนี้ใช้ข้อมูล FiveM Client สมมติ ขอบเขตการรองรับแตกต่างกันตามรุ่น โปรดอ่านบันทึกรุ่นนั้น"],
  ar: ["يستخدم LSPDFR قائمة تثبيت تجريبية منفصلة. تحقّق من كل تعديل وإصدار؛ لا يوجد ضمان للتوافق.", "تستخدم هذه المعاينة بيانات خيالية لـ FiveM Client. يختلف الدعم المنشور حسب الإصدار؛ راجع ملاحظاته."],
});

export function getExtraMessages(locale) {
  const row = ROWS[locale];
  const interactions = INTERACTION_COPY[locale];
  const actions = ACTION_COPY[locale];
  const linkActivity = LINK_ACTIVITY_COPY[locale];
  if (!row || row.length !== ROW_KEYS.length || row.some((value) => !value.trim()) ||
      !interactions || interactions.length !== INTERACTION_KEYS.length || interactions.some((value) => !value.trim()) ||
      !actions || actions.length !== ACTION_KEYS.length || actions.some((value) => !value.trim()) ||
      !linkActivity || linkActivity.length !== LINK_ACTIVITY_KEYS.length || linkActivity.some((value) => !value.trim()) ||
      !POLICY_DRAFT_COPY[locale]?.trim()) {
    throw new Error("Incomplete extra locale copy: " + locale);
  }
  return Object.freeze({
    ...Object.fromEntries(ROW_KEYS.map((key, index) => [key, row[index]])),
    lspdfrSubtitle: MODE_SUBTITLES[locale][0],
    fivemClientSubtitle: MODE_SUBTITLES[locale][1],
    linkRemoved: LINK_REMOVED[locale],
    appLanguageNotice: APP_LANGUAGE_NOTICES[locale],
    ...Object.fromEntries(INTERACTION_KEYS.map((key, index) => [key, interactions[index]])),
    ...Object.fromEntries(ACTION_KEYS.map((key, index) => [key, actions[index]])),
    previewExtension: PREVIEW_EXTENSION_COPY[locale],
    ...Object.fromEntries(LINK_ACTIVITY_KEYS.map((key, index) => [key, linkActivity[index]])),
    policyDraftStatus: POLICY_DRAFT_COPY[locale],
  });
}
