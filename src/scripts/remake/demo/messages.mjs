// OpenAI-Codex
// Interface copy for the memory-only GTAV Mods Manager demonstration.

import { getExtraMessages } from "./messages-extra.mjs";

export const SUPPORTED_LOCALES = Object.freeze([
  "zh-TW", "en", "zh-CN", "ja", "ko", "es", "fr", "de", "it",
  "pt-BR", "ru", "pl", "nl", "tr", "id", "vi", "th", "ar",
]);

export const LOCALE_NAMES = Object.freeze({
  "zh-TW": "繁體中文", en: "English", "zh-CN": "简体中文", ja: "日本語",
  ko: "한국어", es: "Español", fr: "Français", de: "Deutsch", it: "Italiano",
  "pt-BR": "Português (Brasil)", ru: "Русский", pl: "Polski", nl: "Nederlands",
  tr: "Türkçe", id: "Bahasa Indonesia", vi: "Tiếng Việt", th: "ไทย", ar: "العربية",
});

export const TEXT_KEYS = Object.freeze({
  chrome: ["brand", "demoBadge", "demoNote", "menu", "search", "comingSoon", "memoryOnly"],
  nav: ["legacy", "enhanced", "fivem", "spMods", "lspdfr", "client", "server", "converter", "profiles", "translation", "activity", "links", "tools", "settings"],
  workspace: ["title", "subtitle", "installed", "active", "disabled", "review", "install", "all", "history", "installedMods", "mod", "status", "date", "root", "source", "actions", "details", "uninstalled", "empty", "noResults"],
  detail: ["enable", "disablePending", "uninstall", "close", "notes", "save", "statusUpdated"],
  wizard: ["installTitle", "package", "wizardIntro", "continue", "conflictTitle", "conflictBody", "files", "scanner", "acknowledge", "simulate", "cancel", "done", "noDisk", "undo", "sampleAdded", "undoDone"],
  profiles: ["profileTitle", "profileInfo", "activeProfile", "activate", "newProfile", "create", "profileActivated"],
  translation: ["translationTitle", "translationInfo", "sourceText", "targetLanguage", "preview", "output", "translationReady"],
  converter: ["converterTitle", "converterInfo", "converterSource", "destination", "buildPreview", "previewTree", "serverUnavailable"],
  tools: ["toolsTitle", "toolsInfo", "sampleEditor", "measureText", "characters", "hashText", "computeHash", "fileUnavailable"],
  links: ["linksTitle", "linksInfo", "name", "url", "addLink", "remove", "linkAdded"],
  activity: ["activityTitle", "activityInfo", "event", "time", "result", "diagnostic"],
  settings: ["settingsTitle", "theme", "light", "dark", "system", "language", "backup", "developmentPending"],
});

const COPY_ROWS = Object.freeze({
  "zh-TW": [
    ["GTAV Mods Manager", "範例資料", "僅限本機預覽；不讀取或修改任何檔案。", "開啟導覽", "搜尋已安裝模組…", "即將推出", "所有變更僅存在記憶體，重新載入後即重設。"],
    ["Legacy", "Enhanced", "FiveM", "單機模組", "LSPDFR", "用戶端", "伺服器", "轉換器", "設定檔", "DLL 翻譯", "活動紀錄", "已存連結", "工具", "設定"],
    ["單機模組 · Legacy", "管理 Legacy 單機模組。清單僅包含範例資料。", "已安裝", "啟用中", "已停用", "需要檢查", "安裝模組", "全部", "紀錄", "已安裝模組", "模組", "狀態", "安裝日期", "安裝位置", "來源", "操作", "詳細資料", "已解除安裝", "此頁目前沒有範例模組。", "找不到符合項目的模組。"],
    ["啟用", "停用功能仍在開發中。", "解除安裝", "關閉", "備註", "儲存範例備註", "範例狀態已更新。"],
    ["安裝模組", "範例套件", "選取內建範例套件。這不會開啟檔案選擇器，也不會讀取你的檔案。", "檢視安裝預覽", "偵測到檔案衝突", "此範例有一個目標檔案由其他模組使用。實際 App 會先檢查衝突；此頁不會覆寫檔案。", "預計寫入的檔案", "掃描狀態（範例）", "我了解這只是記憶體內示範，不會寫入檔案。", "模擬安裝", "取消", "範例已加入", "沒有檔案寫入，也沒有讀取遊戲或使用者檔案。", "復原範例", "範例模組已加入本次預覽。", "已復原最後一項範例變更。"],
    ["設定檔", "範例模組組合。切換只會改變此預覽中的模組狀態。", "目前設定檔", "套用範例", "新設定檔名稱", "建立範例", "已切換範例設定檔。"],
    ["DLL 翻譯", "以範例句子預覽介面翻譯；不讀取 DLL，也不使用 AI。", "範例原文", "目標語言", "預覽翻譯", "翻譯結果", "已產生本機範例翻譯。"],
    ["FiveM 轉換器", "預覽範例車輛內容包的資源結構；不讀取封裝或建立檔案。", "來源內容包", "輸出資料夾", "產生預覽", "範例資源結構", "FiveM Server 目前不支援，無法操作。"],
    ["工具", "這些工具只處理下方的範例文字，不會開啟本機檔案。", "範例文字編輯器", "計算文字摘要", "字元數", "要計算雜湊的範例文字", "計算 SHA-256", "瀏覽器示範不會讀取本機檔案。"],
    ["已存連結", "連結只保存在本次預覽記憶體中，不會開啟或連線。", "名稱", "網址", "新增範例連結", "移除", "範例連結已新增。"],
    ["活動紀錄", "僅顯示本次預覽中的範例操作。", "事件", "時間", "結果", "診斷記錄在此瀏覽器示範中停用。"],
    ["設定", "主題", "淺色", "深色", "跟隨系統", "語言", "自動備份", "待開發；此示範不會備份任何檔案。"],
  ],
  en: [
    ["GTAV Mods Manager", "Sample data", "Local preview only. No files are read or changed.", "Open navigation", "Search installed mods…", "Coming soon", "All changes live in memory and reset when this page reloads."],
    ["Legacy", "Enhanced", "FiveM", "SP Mods", "LSPDFR", "Client", "Server", "Converter", "Profiles", "DLL Translation", "Activity Log", "Saved Links", "Tools", "Settings"],
    ["SP Mods · Legacy", "Manage Legacy single-player mods. This list contains sample data only.", "Installed", "Active", "Disabled", "Needs review", "Install Mod", "All", "History", "Installed mods", "Mod", "Status", "Installed", "Install root", "Source", "Actions", "Details", "Uninstalled", "No sample mods in this view.", "No matching mods."],
    ["Enable", "Disabling mods is under development.", "Uninstall", "Close", "Notes", "Save sample notes", "Sample status updated."],
    ["Install Mod", "Sample package", "Choose a built-in sample package. This does not open a file picker or read your files.", "Review install preview", "File conflict found", "This sample has a target file used by another mod. The real app reviews conflicts first; this page never overwrites files.", "Files to write", "Scan status (sample)", "I understand this is an in-memory example and writes no files.", "Simulate install", "Cancel", "Sample added", "No files were written and no game or user files were read.", "Undo sample", "The sample mod was added to this preview.", "The last sample change was undone."],
    ["Profiles", "Sample mod sets. Switching changes statuses in this preview only.", "Active profile", "Use sample", "New profile name", "Create sample", "Sample profile switched."],
    ["DLL Translation", "Preview a translated interface string. No DLL is read and no AI is used.", "Sample source", "Target language", "Preview translation", "Translation", "Local sample translation ready."],
    ["FiveM Converter", "Preview a sample vehicle pack resource layout. No archive is read and no files are created.", "Source pack", "Output folder", "Build preview", "Sample resource tree", "FiveM Server is unsupported and unavailable."],
    ["Tools", "These tools work on the sample text below and never open local files.", "Sample text editor", "Measure text", "Characters", "Sample text for hashing", "Compute SHA-256", "This browser demo does not read local files."],
    ["Saved Links", "Links stay in preview memory. They are never opened or contacted.", "Name", "URL", "Add sample link", "Remove", "Sample link added."],
    ["Activity Log", "Shows sample actions from this preview session only.", "Event", "Time", "Result", "Diagnostic logs are disabled in this browser demo."],
    ["Settings", "Theme", "Light", "Dark", "System", "Language", "Automatic backups", "In development; this demo does not back up files."],
  ],
  "zh-CN": [
    ["GTAV Mods Manager", "示例数据", "仅限本地预览；不会读取或修改任何文件。", "打开导航", "搜索已安装模组…", "即将推出", "所有更改仅保存在内存中，重新加载页面后会重置。"],
    ["Legacy", "Enhanced", "FiveM", "单机模组", "LSPDFR", "客户端", "服务器", "转换器", "配置档", "DLL 翻译", "活动记录", "已存链接", "工具", "设置"],
    ["单机模组 · Legacy", "管理 Legacy 单机模组。列表仅包含示例数据。", "已安装", "已启用", "已停用", "需要检查", "安装模组", "全部", "记录", "已安装模组", "模组", "状态", "安装日期", "安装位置", "来源", "操作", "详情", "已卸载", "此页没有示例模组。", "没有匹配的模组。"],
    ["启用", "停用功能仍在开发中。", "卸载", "关闭", "备注", "保存示例备注", "示例状态已更新。"],
    ["安装模组", "示例安装包", "选择内置示例安装包。不会打开文件选择器，也不会读取你的文件。", "查看安装预览", "发现文件冲突", "此示例有一个目标文件正由其他模组使用。实际 App 会先检查冲突；此页面不会覆盖文件。", "计划写入的文件", "扫描状态（示例）", "我了解这只是内存中的演示，不会写入文件。", "模拟安装", "取消", "示例已添加", "没有写入文件，也没有读取游戏或用户文件。", "撤销示例", "示例模组已加入本次预览。", "已撤销最后一项示例更改。"],
    ["配置档", "示例模组组合。切换只会更改此预览中的模组状态。", "当前配置档", "应用示例", "新配置档名称", "创建示例", "示例配置档已切换。"],
    ["DLL 翻译", "预览界面语句翻译；不会读取 DLL，也不会使用 AI。", "示例原文", "目标语言", "预览翻译", "翻译结果", "本地示例翻译已生成。"],
    ["FiveM 转换器", "预览示例车辆内容包的资源结构；不会读取封装或创建文件。", "源内容包", "输出文件夹", "生成预览", "示例资源结构", "FiveM Server 暂不支持，无法操作。"],
    ["工具", "这些工具仅处理下方的示例文本，不会打开本地文件。", "示例文本编辑器", "统计文本", "字符数", "用于计算哈希的示例文本", "计算 SHA-256", "浏览器演示不会读取本地文件。"],
    ["已存链接", "链接仅保存在本次预览内存中，不会打开或连接。", "名称", "网址", "添加示例链接", "移除", "示例链接已添加。"],
    ["活动记录", "仅显示本次预览中的示例操作。", "事件", "时间", "结果", "此浏览器演示已停用诊断日志。"],
    ["设置", "主题", "浅色", "深色", "跟随系统", "语言", "自动备份", "开发中；此演示不会备份文件。"],
  ],
  ja: [
    ["GTAV Mods Manager", "サンプルデータ", "ローカルプレビューのみ。ファイルの読み取りや変更は行いません。", "ナビゲーションを開く", "インストール済みの MOD を検索…", "近日公開", "変更はメモリ内だけに保持され、再読み込みでリセットされます。"],
    ["Legacy", "Enhanced", "FiveM", "SP Mods", "LSPDFR", "クライアント", "サーバー", "コンバーター", "プロファイル", "DLL 翻訳", "アクティビティ", "保存済みリンク", "ツール", "設定"],
    ["SP Mods · Legacy", "Legacy のシングルプレイヤー MOD を管理します。サンプルデータのみを表示します。", "インストール済み", "有効", "無効", "要確認", "MOD をインストール", "すべて", "履歴", "インストール済み MOD", "MOD", "状態", "インストール日", "インストール先", "ソース", "操作", "詳細", "アンインストール済み", "この画面にサンプル MOD はありません。", "一致する MOD はありません。"],
    ["有効にする", "無効化機能は開発中です。", "アンインストール", "閉じる", "メモ", "サンプルメモを保存", "サンプルの状態を更新しました。"],
    ["MOD をインストール", "サンプルパッケージ", "組み込みのサンプルを選択します。ファイル選択やファイル読み取りは行いません。", "インストールプレビューを見る", "ファイルの競合を検出", "このサンプルには別の MOD が使用中の対象ファイルがあります。実際のアプリは先に競合を確認します。ここでは上書きしません。", "書き込み予定のファイル", "スキャン状態（サンプル）", "メモリ内の例であり、ファイルを書き込まないことを理解しました。", "インストールをシミュレート", "キャンセル", "サンプルを追加しました", "ファイルへの書き込みも、ゲームやユーザーファイルの読み取りもありません。", "サンプルを元に戻す", "サンプル MOD をこのプレビューに追加しました。", "最後のサンプル変更を元に戻しました。"],
    ["プロファイル", "サンプル MOD セットです。切り替えで変わるのはプレビュー内の状態だけです。", "現在のプロファイル", "サンプルを適用", "新しいプロファイル名", "サンプルを作成", "サンプルプロファイルを切り替えました。"],
    ["DLL 翻訳", "UI のサンプル文を翻訳表示します。DLL の読み取りや AI の使用はありません。", "サンプル原文", "翻訳先の言語", "翻訳をプレビュー", "翻訳結果", "ローカルのサンプル翻訳を用意しました。"],
    ["FiveM コンバーター", "車両パックのリソース構成をプレビューします。アーカイブの読み取りやファイル作成はありません。", "元のパック", "出力フォルダー", "プレビューを作成", "サンプルのリソース構成", "FiveM Server は未対応のため利用できません。"],
    ["ツール", "以下のサンプルテキストだけを処理します。ローカルファイルは開きません。", "サンプルテキストエディター", "テキストを計測", "文字数", "ハッシュ計算用サンプルテキスト", "SHA-256 を計算", "ブラウザー版デモはローカルファイルを読み取りません。"],
    ["保存済みリンク", "リンクはこのプレビューのメモリ内に保存します。開いたり接続したりしません。", "名前", "URL", "サンプルリンクを追加", "削除", "サンプルリンクを追加しました。"],
    ["アクティビティ", "このプレビューセッションのサンプル操作のみを表示します。", "イベント", "時刻", "結果", "診断ログはこのブラウザーデモでは無効です。"],
    ["設定", "テーマ", "ライト", "ダーク", "システム", "言語", "自動バックアップ", "開発中です。このデモはファイルをバックアップしません。"],
  ],
  ko: [
    ["GTAV Mods Manager", "샘플 데이터", "로컬 미리보기만 제공합니다. 파일을 읽거나 변경하지 않습니다.", "탐색 열기", "설치된 모드 검색…", "곧 제공 예정", "변경 사항은 메모리에만 남으며 새로 고침하면 초기화됩니다."],
    ["Legacy", "Enhanced", "FiveM", "SP 모드", "LSPDFR", "클라이언트", "서버", "변환기", "프로필", "DLL 번역", "활동 로그", "저장된 링크", "도구", "설정"],
    ["SP 모드 · Legacy", "Legacy 싱글 플레이 모드를 관리합니다. 목록은 샘플 데이터만 포함합니다.", "설치됨", "활성", "비활성", "검토 필요", "모드 설치", "전체", "기록", "설치된 모드", "모드", "상태", "설치 날짜", "설치 위치", "출처", "작업", "세부 정보", "제거됨", "이 화면에 샘플 모드가 없습니다.", "일치하는 모드가 없습니다."],
    ["활성화", "비활성화 기능은 개발 중입니다.", "제거", "닫기", "메모", "샘플 메모 저장", "샘플 상태를 업데이트했습니다."],
    ["모드 설치", "샘플 패키지", "내장 샘플 패키지를 선택합니다. 파일 선택 창을 열거나 파일을 읽지 않습니다.", "설치 미리보기", "파일 충돌 발견", "이 샘플의 대상 파일 하나를 다른 모드가 사용 중입니다. 실제 앱은 먼저 충돌을 확인하며 이 페이지에서는 덮어쓰지 않습니다.", "기록할 파일", "검사 상태(샘플)", "메모리 내 예시이며 파일을 쓰지 않는다는 점을 확인했습니다.", "설치 시뮬레이션", "취소", "샘플 추가됨", "파일을 쓰지 않았고 게임이나 사용자 파일을 읽지 않았습니다.", "샘플 실행 취소", "샘플 모드를 이 미리보기에 추가했습니다.", "마지막 샘플 변경을 되돌렸습니다."],
    ["프로필", "샘플 모드 구성입니다. 전환하면 이 미리보기의 상태만 변경됩니다.", "활성 프로필", "샘플 적용", "새 프로필 이름", "샘플 만들기", "샘플 프로필로 전환했습니다."],
    ["DLL 번역", "UI 샘플 문구를 미리 봅니다. DLL을 읽거나 AI를 사용하지 않습니다.", "샘플 원문", "대상 언어", "번역 미리보기", "번역 결과", "로컬 샘플 번역을 준비했습니다."],
    ["FiveM 변환기", "샘플 차량 팩의 리소스 구성을 미리 봅니다. 압축 파일을 읽거나 파일을 만들지 않습니다.", "원본 팩", "출력 폴더", "미리보기 생성", "샘플 리소스 트리", "FiveM Server는 지원되지 않아 사용할 수 없습니다."],
    ["도구", "아래 샘플 텍스트만 처리하며 로컬 파일은 열지 않습니다.", "샘플 텍스트 편집기", "텍스트 측정", "문자 수", "해시 계산용 샘플 텍스트", "SHA-256 계산", "브라우저 데모는 로컬 파일을 읽지 않습니다."],
    ["저장된 링크", "링크는 이번 미리보기 메모리에만 저장되며 열거나 연결하지 않습니다.", "이름", "URL", "샘플 링크 추가", "삭제", "샘플 링크를 추가했습니다."],
    ["활동 로그", "이번 미리보기 세션의 샘플 작업만 표시합니다.", "이벤트", "시간", "결과", "이 브라우저 데모에서는 진단 로그가 비활성화되어 있습니다."],
    ["설정", "테마", "라이트", "다크", "시스템", "언어", "자동 백업", "개발 중입니다. 이 데모는 파일을 백업하지 않습니다."],
  ],
  es: [
    ["GTAV Mods Manager", "Datos de ejemplo", "Vista local. No se leen ni modifican archivos.", "Abrir navegación", "Buscar mods instalados…", "Próximamente", "Los cambios solo viven en memoria y se reinician al recargar."],
    ["Legacy", "Enhanced", "FiveM", "Mods SP", "LSPDFR", "Cliente", "Servidor", "Convertidor", "Perfiles", "Traducción DLL", "Actividad", "Enlaces guardados", "Herramientas", "Ajustes"],
    ["Mods SP · Legacy", "Gestiona mods de un jugador en Legacy. La lista solo contiene datos de ejemplo.", "Instalados", "Activos", "Desactivados", "Revisar", "Instalar mod", "Todos", "Historial", "Mods instalados", "Mod", "Estado", "Instalado", "Ruta de instalación", "Origen", "Acciones", "Detalles", "Desinstalado", "No hay mods de ejemplo en esta vista.", "No hay mods coincidentes."],
    ["Activar", "La desactivación está en desarrollo.", "Desinstalar", "Cerrar", "Notas", "Guardar notas de ejemplo", "Estado de ejemplo actualizado."],
    ["Instalar mod", "Paquete de ejemplo", "Elige un paquete integrado de ejemplo. No se abre un selector ni se leen archivos.", "Revisar vista previa", "Conflicto de archivos", "Este ejemplo tiene un destino usado por otro mod. La app real revisa conflictos primero; aquí no se sobrescriben archivos.", "Archivos por escribir", "Estado del análisis (ejemplo)", "Entiendo que es una demostración en memoria y no escribe archivos.", "Simular instalación", "Cancelar", "Ejemplo añadido", "No se escribieron archivos ni se leyeron archivos del juego o del usuario.", "Deshacer ejemplo", "El mod de ejemplo se añadió a esta vista.", "Se deshizo el último cambio de ejemplo."],
    ["Perfiles", "Conjuntos de mods de ejemplo. Cambiar solo altera estados en esta vista.", "Perfil activo", "Usar ejemplo", "Nombre del perfil", "Crear ejemplo", "Perfil de ejemplo activado."],
    ["Traducción DLL", "Previsualiza una frase traducida de la interfaz. No se lee ningún DLL ni se usa IA.", "Texto de ejemplo", "Idioma de destino", "Previsualizar traducción", "Traducción", "Traducción local de ejemplo lista."],
    ["Convertidor FiveM", "Previsualiza la estructura de un paquete de vehículos. No se lee ningún archivo ni se crean archivos.", "Paquete de origen", "Carpeta de salida", "Crear vista previa", "Árbol de recursos de ejemplo", "FiveM Server no está disponible porque no es compatible."],
    ["Herramientas", "Estas herramientas usan el texto de ejemplo y nunca abren archivos locales.", "Editor de texto de ejemplo", "Medir texto", "Caracteres", "Texto de ejemplo para el hash", "Calcular SHA-256", "Esta demostración no lee archivos locales."],
    ["Enlaces guardados", "Los enlaces solo quedan en memoria y nunca se abren ni contactan.", "Nombre", "URL", "Añadir enlace de ejemplo", "Quitar", "Enlace de ejemplo añadido."],
    ["Registro de actividad", "Muestra las acciones de ejemplo de esta sesión.", "Evento", "Hora", "Resultado", "Los registros de diagnóstico están desactivados en esta demostración."],
    ["Ajustes", "Tema", "Claro", "Oscuro", "Sistema", "Idioma", "Copias automáticas", "En desarrollo; esta demostración no hace copias de archivos."],
  ],
  fr: [
    ["GTAV Mods Manager", "Données d’exemple", "Aperçu local uniquement. Aucun fichier n’est lu ni modifié.", "Ouvrir la navigation", "Rechercher des mods installés…", "Bientôt disponible", "Les changements restent en mémoire et sont réinitialisés au rechargement."],
    ["Legacy", "Enhanced", "FiveM", "Mods SP", "LSPDFR", "Client", "Serveur", "Convertisseur", "Profils", "Traduction DLL", "Activité", "Liens enregistrés", "Outils", "Paramètres"],
    ["Mods SP · Legacy", "Gérez les mods solo Legacy. Cette liste contient uniquement des données d’exemple.", "Installés", "Actifs", "Désactivés", "À vérifier", "Installer un mod", "Tout", "Historique", "Mods installés", "Mod", "État", "Installation", "Dossier d’installation", "Source", "Actions", "Détails", "Désinstallé", "Aucun mod d’exemple dans cette vue.", "Aucun mod correspondant."],
    ["Activer", "La désactivation est en cours de développement.", "Désinstaller", "Fermer", "Notes", "Enregistrer les notes d’exemple", "État d’exemple mis à jour."],
    ["Installer un mod", "Paquet d’exemple", "Choisissez un paquet intégré. Aucun sélecteur ne s’ouvre et aucun fichier n’est lu.", "Voir l’aperçu d’installation", "Conflit de fichiers détecté", "Cette simulation cible un fichier utilisé par un autre mod. L’application réelle vérifie les conflits ; aucun fichier n’est remplacé ici.", "Fichiers à écrire", "État de l’analyse (exemple)", "Je comprends qu’il s’agit d’un exemple en mémoire sans écriture de fichier.", "Simuler l’installation", "Annuler", "Exemple ajouté", "Aucun fichier n’a été écrit et aucun fichier du jeu ou utilisateur n’a été lu.", "Annuler l’exemple", "Le mod d’exemple a été ajouté à cet aperçu.", "La dernière modification d’exemple a été annulée."],
    ["Profils", "Ensembles de mods fictifs. Le changement modifie uniquement cet aperçu.", "Profil actif", "Utiliser l’exemple", "Nom du nouveau profil", "Créer un exemple", "Profil d’exemple activé."],
    ["Traduction DLL", "Prévisualisez une phrase d’interface traduite. Aucun DLL n’est lu et aucune IA n’est utilisée.", "Texte source d’exemple", "Langue cible", "Prévisualiser la traduction", "Traduction", "Traduction locale d’exemple prête."],
    ["Convertisseur FiveM", "Prévisualisez la structure d’un paquet de véhicules. Aucune archive n’est lue et aucun fichier n’est créé.", "Paquet source", "Dossier de sortie", "Créer l’aperçu", "Arborescence d’exemple", "FiveM Server n’est pas pris en charge et reste indisponible."],
    ["Outils", "Les outils traitent uniquement le texte d’exemple ci-dessous et n’ouvrent aucun fichier local.", "Éditeur de texte d’exemple", "Mesurer le texte", "Caractères", "Texte d’exemple à hacher", "Calculer SHA-256", "Cette démonstration ne lit aucun fichier local."],
    ["Liens enregistrés", "Les liens restent en mémoire et ne sont jamais ouverts ni contactés.", "Nom", "URL", "Ajouter un lien d’exemple", "Retirer", "Lien d’exemple ajouté."],
    ["Journal d’activité", "Affiche uniquement les actions d’exemple de cette session.", "Événement", "Heure", "Résultat", "Les journaux de diagnostic sont désactivés dans cette démonstration."],
    ["Paramètres", "Thème", "Clair", "Sombre", "Système", "Langue", "Sauvegardes automatiques", "En développement ; cette démonstration ne sauvegarde aucun fichier."],
  ],
  de: [
    ["GTAV Mods Manager", "Beispieldaten", "Nur lokale Vorschau. Es werden keine Dateien gelesen oder geändert.", "Navigation öffnen", "Installierte Mods suchen…", "Demnächst", "Änderungen bleiben im Arbeitsspeicher und werden beim Neuladen zurückgesetzt."],
    ["Legacy", "Enhanced", "FiveM", "SP-Mods", "LSPDFR", "Client", "Server", "Konverter", "Profile", "DLL-Übersetzung", "Aktivitätsprotokoll", "Gespeicherte Links", "Tools", "Einstellungen"],
    ["SP-Mods · Legacy", "Verwalte Legacy-Singleplayer-Mods. Diese Liste enthält nur Beispieldaten.", "Installiert", "Aktiv", "Deaktiviert", "Prüfen", "Mod installieren", "Alle", "Verlauf", "Installierte Mods", "Mod", "Status", "Installiert", "Installationsordner", "Quelle", "Aktionen", "Details", "Deinstalliert", "Keine Beispiel-Mods in dieser Ansicht.", "Keine passenden Mods."],
    ["Aktivieren", "Das Deaktivieren ist in Entwicklung.", "Deinstallieren", "Schließen", "Notizen", "Beispielnotizen speichern", "Beispielstatus aktualisiert."],
    ["Mod installieren", "Beispielpaket", "Wähle ein integriertes Beispielpaket. Es wird kein Dateiauswahldialog geöffnet und keine Datei gelesen.", "Installationsvorschau prüfen", "Dateikonflikt gefunden", "Dieses Beispiel hat ein Ziel, das von einer anderen Mod verwendet wird. Die echte App prüft Konflikte zuerst; hier werden keine Dateien überschrieben.", "Zu schreibende Dateien", "Scanstatus (Beispiel)", "Ich verstehe, dass dies nur ein Speicherbeispiel ohne Dateischreibvorgang ist.", "Installation simulieren", "Abbrechen", "Beispiel hinzugefügt", "Es wurden keine Dateien geschrieben und keine Spiel- oder Benutzerdaten gelesen.", "Beispiel rückgängig", "Die Beispiel-Mod wurde dieser Vorschau hinzugefügt.", "Die letzte Beispieländerung wurde rückgängig gemacht."],
    ["Profile", "Beispiel-Mod-Sets. Der Wechsel ändert nur Status in dieser Vorschau.", "Aktives Profil", "Beispiel verwenden", "Neuer Profilname", "Beispiel erstellen", "Beispielprofil gewechselt."],
    ["DLL-Übersetzung", "Vorschau eines übersetzten UI-Texts. Es wird keine DLL gelesen und keine KI verwendet.", "Beispieltext", "Zielsprache", "Übersetzung ansehen", "Übersetzung", "Lokale Beispielübersetzung bereit."],
    ["FiveM-Konverter", "Vorschau der Ressourcenstruktur eines Fahrzeugpakets. Kein Archiv wird gelesen und keine Datei erstellt.", "Quellpaket", "Ausgabeordner", "Vorschau erstellen", "Beispiel-Ressourcenbaum", "FiveM Server wird nicht unterstützt und ist nicht verfügbar."],
    ["Tools", "Diese Tools verarbeiten nur den Beispieltext und öffnen keine lokalen Dateien.", "Beispiel-Texteditor", "Text messen", "Zeichen", "Beispieltext für Hash", "SHA-256 berechnen", "Diese Browserdemo liest keine lokalen Dateien."],
    ["Gespeicherte Links", "Links bleiben im Vorschau-Speicher und werden nie geöffnet oder kontaktiert.", "Name", "URL", "Beispiellink hinzufügen", "Entfernen", "Beispiellink hinzugefügt."],
    ["Aktivitätsprotokoll", "Zeigt nur Beispielaktionen aus dieser Vorschau-Sitzung.", "Ereignis", "Zeit", "Ergebnis", "Diagnoseprotokolle sind in dieser Browserdemo deaktiviert."],
    ["Einstellungen", "Design", "Hell", "Dunkel", "System", "Sprache", "Automatische Sicherungen", "In Entwicklung; diese Demo sichert keine Dateien."],
  ],
  it: [
    ["GTAV Mods Manager", "Dati di esempio", "Solo anteprima locale. Nessun file viene letto o modificato.", "Apri navigazione", "Cerca mod installate…", "Prossimamente", "Le modifiche restano in memoria e si azzerano al ricaricamento."],
    ["Legacy", "Enhanced", "FiveM", "Mod SP", "LSPDFR", "Client", "Server", "Convertitore", "Profili", "Traduzione DLL", "Attività", "Link salvati", "Strumenti", "Impostazioni"],
    ["Mod SP · Legacy", "Gestisci le mod per giocatore singolo Legacy. L’elenco contiene solo dati di esempio.", "Installate", "Attive", "Disattivate", "Da verificare", "Installa mod", "Tutte", "Cronologia", "Mod installate", "Mod", "Stato", "Installata", "Percorso d’installazione", "Origine", "Azioni", "Dettagli", "Disinstallata", "Nessuna mod di esempio in questa vista.", "Nessuna mod corrispondente."],
    ["Attiva", "La disattivazione è in sviluppo.", "Disinstalla", "Chiudi", "Note", "Salva note di esempio", "Stato di esempio aggiornato."],
    ["Installa mod", "Pacchetto di esempio", "Scegli un pacchetto di esempio integrato. Non si apre un selettore e non si leggono file.", "Rivedi anteprima d’installazione", "Conflitto tra file rilevato", "Questo esempio include un file usato da un’altra mod. L’app reale controlla i conflitti; qui non viene sovrascritto nulla.", "File da scrivere", "Stato scansione (esempio)", "Ho capito che è un esempio in memoria e non scrive file.", "Simula installazione", "Annulla", "Esempio aggiunto", "Nessun file è stato scritto e nessun file del gioco o dell’utente è stato letto.", "Annulla esempio", "La mod di esempio è stata aggiunta a questa anteprima.", "L’ultima modifica di esempio è stata annullata."],
    ["Profili", "Set di mod di esempio. Il cambio modifica solo gli stati in questa anteprima.", "Profilo attivo", "Usa esempio", "Nome del nuovo profilo", "Crea esempio", "Profilo di esempio attivato."],
    ["Traduzione DLL", "Anteprima di una frase tradotta dell’interfaccia. Nessuna DLL letta, nessuna IA usata.", "Testo sorgente di esempio", "Lingua di destinazione", "Anteprima traduzione", "Traduzione", "Traduzione locale di esempio pronta."],
    ["Convertitore FiveM", "Anteprima della struttura di un pacchetto veicoli. Nessun archivio letto o file creato.", "Pacchetto sorgente", "Cartella di destinazione", "Crea anteprima", "Struttura risorse di esempio", "FiveM Server non è supportato e non è disponibile."],
    ["Strumenti", "Gli strumenti elaborano il testo di esempio qui sotto e non aprono file locali.", "Editor di testo di esempio", "Misura testo", "Caratteri", "Testo di esempio per hash", "Calcola SHA-256", "Questa demo nel browser non legge file locali."],
    ["Link salvati", "I link restano nella memoria dell’anteprima e non vengono aperti né contattati.", "Nome", "URL", "Aggiungi link di esempio", "Rimuovi", "Link di esempio aggiunto."],
    ["Registro attività", "Mostra solo le azioni di esempio di questa sessione.", "Evento", "Ora", "Risultato", "I log diagnostici sono disattivati in questa demo."],
    ["Impostazioni", "Tema", "Chiaro", "Scuro", "Sistema", "Lingua", "Backup automatici", "In sviluppo; questa demo non esegue backup di file."],
  ],
  "pt-BR": [
    ["GTAV Mods Manager", "Dados de exemplo", "Prévia local. Nenhum arquivo é lido ou alterado.", "Abrir navegação", "Buscar mods instalados…", "Em breve", "As alterações ficam na memória e são redefinidas ao recarregar."],
    ["Legacy", "Enhanced", "FiveM", "Mods SP", "LSPDFR", "Cliente", "Servidor", "Conversor", "Perfis", "Tradução de DLL", "Atividade", "Links salvos", "Ferramentas", "Configurações"],
    ["Mods SP · Legacy", "Gerencie mods de um jogador no Legacy. A lista contém somente dados de exemplo.", "Instalados", "Ativos", "Desativados", "Revisar", "Instalar mod", "Todos", "Histórico", "Mods instalados", "Mod", "Status", "Instalado", "Pasta de instalação", "Origem", "Ações", "Detalhes", "Desinstalado", "Não há mods de exemplo nesta tela.", "Nenhum mod correspondente."],
    ["Ativar", "A desativação está em desenvolvimento.", "Desinstalar", "Fechar", "Anotações", "Salvar anotações de exemplo", "Status de exemplo atualizado."],
    ["Instalar mod", "Pacote de exemplo", "Escolha um pacote de exemplo integrado. Não abre seletor nem lê arquivos.", "Revisar prévia da instalação", "Conflito de arquivo encontrado", "Este exemplo tem um destino usado por outro mod. O app real verifica conflitos primeiro; esta página não sobrescreve arquivos.", "Arquivos a gravar", "Estado da verificação (exemplo)", "Entendo que é uma demonstração em memória e não grava arquivos.", "Simular instalação", "Cancelar", "Exemplo adicionado", "Nenhum arquivo foi gravado e nenhum arquivo do jogo ou usuário foi lido.", "Desfazer exemplo", "O mod de exemplo foi adicionado a esta prévia.", "A última alteração de exemplo foi desfeita."],
    ["Perfis", "Conjuntos de mods de exemplo. A troca altera apenas os status desta prévia.", "Perfil ativo", "Usar exemplo", "Nome do novo perfil", "Criar exemplo", "Perfil de exemplo ativado."],
    ["Tradução de DLL", "Visualize uma frase da interface traduzida. Nenhuma DLL é lida e nenhuma IA é usada.", "Texto de exemplo", "Idioma de destino", "Pré-visualizar tradução", "Tradução", "Tradução local de exemplo pronta."],
    ["Conversor FiveM", "Prévia da estrutura de recursos de um pacote de veículos. Nenhum arquivo é lido ou criado.", "Pacote de origem", "Pasta de saída", "Gerar prévia", "Árvore de recursos de exemplo", "FiveM Server não é compatível e está indisponível."],
    ["Ferramentas", "As ferramentas processam o texto de exemplo abaixo e nunca abrem arquivos locais.", "Editor de texto de exemplo", "Medir texto", "Caracteres", "Texto de exemplo para hash", "Calcular SHA-256", "Esta demonstração não lê arquivos locais."],
    ["Links salvos", "Os links ficam na memória da prévia e nunca são abertos ou acessados.", "Nome", "URL", "Adicionar link de exemplo", "Remover", "Link de exemplo adicionado."],
    ["Registro de atividade", "Mostra somente as ações de exemplo desta sessão.", "Evento", "Horário", "Resultado", "Os registros de diagnóstico estão desativados nesta demonstração."],
    ["Configurações", "Tema", "Claro", "Escuro", "Sistema", "Idioma", "Backups automáticos", "Em desenvolvimento; esta demonstração não faz backup de arquivos."],
  ],
  ru: [
    ["GTAV Mods Manager", "Пример данных", "Только локальный просмотр. Файлы не читаются и не изменяются.", "Открыть навигацию", "Поиск установленных модов…", "Скоро", "Изменения хранятся только в памяти и сбрасываются при перезагрузке."],
    ["Legacy", "Enhanced", "FiveM", "SP-моды", "LSPDFR", "Клиент", "Сервер", "Конвертер", "Профили", "Перевод DLL", "Журнал действий", "Сохранённые ссылки", "Инструменты", "Настройки"],
    ["SP-моды · Legacy", "Управление модами Legacy для одиночной игры. В списке только примеры.", "Установлено", "Активно", "Отключено", "Проверить", "Установить мод", "Все", "История", "Установленные моды", "Мод", "Статус", "Установлен", "Папка установки", "Источник", "Действия", "Подробнее", "Удалён", "В этом представлении нет примеров модов.", "Совпадений нет."],
    ["Включить", "Отключение модов находится в разработке.", "Удалить", "Закрыть", "Заметки", "Сохранить пример заметки", "Статус примера обновлён."],
    ["Установить мод", "Пример пакета", "Выберите встроенный пакет-пример. Окно выбора и чтение файлов не используются.", "Проверить предварительный просмотр", "Обнаружен конфликт файлов", "В этом примере есть целевой файл, используемый другим модом. Настоящее приложение сначала проверяет конфликты; здесь файлы не перезаписываются.", "Файлы для записи", "Результат проверки (пример)", "Я понимаю, что это пример в памяти без записи файлов.", "Смоделировать установку", "Отмена", "Пример добавлен", "Файлы не записаны; файлы игры и пользователя не читались.", "Отменить пример", "Пример мода добавлен в этот просмотр.", "Последнее изменение примера отменено."],
    ["Профили", "Наборы модов-примеров. Переключение меняет статусы только в этом просмотре.", "Активный профиль", "Применить пример", "Имя нового профиля", "Создать пример", "Профиль-пример переключён."],
    ["Перевод DLL", "Предпросмотр перевода фразы интерфейса. DLL не читается, ИИ не используется.", "Исходный пример", "Целевой язык", "Предпросмотр перевода", "Перевод", "Локальный пример перевода готов."],
    ["Конвертер FiveM", "Предпросмотр структуры ресурсов примера пакета машин. Архив не читается, файлы не создаются.", "Исходный пакет", "Папка результата", "Создать предпросмотр", "Структура ресурсов-пример", "FiveM Server не поддерживается и недоступен."],
    ["Инструменты", "Инструменты работают только с примером текста ниже и не открывают локальные файлы.", "Редактор примера текста", "Измерить текст", "Символы", "Текст для примера хеша", "Вычислить SHA-256", "Эта демонстрация не читает локальные файлы."],
    ["Сохранённые ссылки", "Ссылки остаются в памяти просмотра и не открываются.", "Имя", "URL", "Добавить пример ссылки", "Удалить", "Пример ссылки добавлен."],
    ["Журнал действий", "Показаны только примеры действий за этот сеанс.", "Событие", "Время", "Результат", "Диагностические журналы отключены в демонстрации."],
    ["Настройки", "Тема", "Светлая", "Тёмная", "Системная", "Язык", "Автоматические резервные копии", "В разработке; демонстрация не создаёт копии файлов."],
  ],
  pl: [
    ["GTAV Mods Manager", "Dane przykładowe", "Tylko lokalny podgląd. Pliki nie są odczytywane ani zmieniane.", "Otwórz nawigację", "Szukaj zainstalowanych modów…", "Wkrótce", "Zmiany są przechowywane tylko w pamięci i resetują się po odświeżeniu."],
    ["Legacy", "Enhanced", "FiveM", "Mody SP", "LSPDFR", "Klient", "Serwer", "Konwerter", "Profile", "Tłumaczenie DLL", "Dziennik aktywności", "Zapisane linki", "Narzędzia", "Ustawienia"],
    ["Mody SP · Legacy", "Zarządzaj modami Legacy dla jednego gracza. Lista zawiera wyłącznie dane przykładowe.", "Zainstalowane", "Aktywne", "Wyłączone", "Do sprawdzenia", "Zainstaluj mod", "Wszystkie", "Historia", "Zainstalowane mody", "Mod", "Stan", "Data instalacji", "Folder instalacji", "Źródło", "Akcje", "Szczegóły", "Odinstalowany", "Brak przykładowych modów w tym widoku.", "Brak pasujących modów."],
    ["Włącz", "Wyłączanie modów jest w trakcie prac.", "Odinstaluj", "Zamknij", "Notatki", "Zapisz przykładowe notatki", "Zaktualizowano stan przykładu."],
    ["Zainstaluj mod", "Pakiet przykładowy", "Wybierz wbudowany pakiet przykładowy. Nie otwiera selektora i nie czyta plików.", "Sprawdź podgląd instalacji", "Wykryto konflikt plików", "Ten przykład zawiera cel używany przez inny mod. Prawdziwa aplikacja sprawdza konflikty; tutaj nic nie jest nadpisywane.", "Pliki do zapisania", "Wynik skanowania (przykład)", "Rozumiem, że to przykład w pamięci i nie zapisuje plików.", "Symuluj instalację", "Anuluj", "Dodano przykład", "Nie zapisano plików ani nie odczytano plików gry lub użytkownika.", "Cofnij przykład", "Przykładowy mod dodano do tego podglądu.", "Cofnięto ostatnią zmianę przykładu."],
    ["Profile", "Przykładowe zestawy modów. Przełączenie zmienia tylko stany w tym podglądzie.", "Aktywny profil", "Użyj przykładu", "Nazwa nowego profilu", "Utwórz przykład", "Przełączono profil przykładowy."],
    ["Tłumaczenie DLL", "Podgląd tłumaczenia tekstu interfejsu. DLL nie jest odczytywana i AI nie jest używane.", "Tekst źródłowy", "Język docelowy", "Podgląd tłumaczenia", "Tłumaczenie", "Lokalne tłumaczenie przykładowe jest gotowe."],
    ["Konwerter FiveM", "Podgląd struktury zasobów przykładowego pakietu pojazdów. Archiwum nie jest czytane ani zapisywane.", "Pakiet źródłowy", "Folder wyjściowy", "Utwórz podgląd", "Przykładowe drzewo zasobów", "FiveM Server nie jest obsługiwany i jest niedostępny."],
    ["Narzędzia", "Narzędzia przetwarzają tylko przykładowy tekst poniżej i nie otwierają plików.", "Edytor przykładowego tekstu", "Policz tekst", "Znaki", "Przykładowy tekst do hasha", "Oblicz SHA-256", "Ta wersja demonstracyjna nie czyta plików lokalnych."],
    ["Zapisane linki", "Linki pozostają w pamięci podglądu i nie są otwierane ani odwiedzane.", "Nazwa", "URL", "Dodaj przykładowy link", "Usuń", "Dodano przykładowy link."],
    ["Dziennik aktywności", "Pokazuje tylko przykładowe działania z tej sesji.", "Zdarzenie", "Czas", "Wynik", "Dzienniki diagnostyczne są wyłączone w tej wersji demonstracyjnej."],
    ["Ustawienia", "Motyw", "Jasny", "Ciemny", "Systemowy", "Język", "Automatyczne kopie", "W trakcie prac; ta wersja nie tworzy kopii plików."],
  ],
  nl: [
    ["GTAV Mods Manager", "Voorbeeldgegevens", "Alleen lokale preview. Er worden geen bestanden gelezen of gewijzigd.", "Navigatie openen", "Geïnstalleerde mods zoeken…", "Binnenkort", "Wijzigingen blijven alleen in het geheugen en worden na herladen gewist."],
    ["Legacy", "Enhanced", "FiveM", "SP-mods", "LSPDFR", "Client", "Server", "Converter", "Profielen", "DLL-vertaling", "Activiteitenlog", "Opgeslagen links", "Tools", "Instellingen"],
    ["SP-mods · Legacy", "Beheer Legacy-mods voor één speler. Deze lijst bevat alleen voorbeeldgegevens.", "Geïnstalleerd", "Actief", "Uitgeschakeld", "Controleren", "Mod installeren", "Alles", "Geschiedenis", "Geïnstalleerde mods", "Mod", "Status", "Geïnstalleerd", "Installatiemap", "Bron", "Acties", "Details", "Verwijderd", "Geen voorbeeldmods in deze weergave.", "Geen overeenkomende mods."],
    ["Inschakelen", "Uitschakelen is in ontwikkeling.", "Verwijderen", "Sluiten", "Notities", "Voorbeeldnotities opslaan", "Voorbeeldstatus bijgewerkt."],
    ["Mod installeren", "Voorbeeldpakket", "Kies een ingebouwd voorbeeldpakket. Er wordt geen bestandskiezer geopend en niets gelezen.", "Installatiepreview bekijken", "Bestandsconflict gevonden", "Dit voorbeeld bevat een doelbestand dat door een andere mod wordt gebruikt. De echte app controleert conflicten; hier worden geen bestanden overschreven.", "Bestanden om te schrijven", "Scanstatus (voorbeeld)", "Ik begrijp dat dit alleen een geheugendemonstratie is en geen bestanden schrijft.", "Installatie simuleren", "Annuleren", "Voorbeeld toegevoegd", "Er zijn geen bestanden geschreven en geen game- of gebruikersbestanden gelezen.", "Voorbeeld ongedaan maken", "De voorbeeldmod is aan deze preview toegevoegd.", "De laatste voorbeeldwijziging is ongedaan gemaakt."],
    ["Profielen", "Voorbeeldsets met mods. Wisselen verandert alleen statussen in deze preview.", "Actief profiel", "Voorbeeld gebruiken", "Nieuwe profielnaam", "Voorbeeld maken", "Voorbeeldprofiel gewisseld."],
    ["DLL-vertaling", "Bekijk een vertaalde UI-zin. Er wordt geen DLL gelezen en geen AI gebruikt.", "Voorbeeldtekst", "Doeltaal", "Vertaling bekijken", "Vertaling", "Lokale voorbeeldvertaling is klaar."],
    ["FiveM-converter", "Bekijk de voorbeeldstructuur van een voertuigpakket. Er wordt geen archief gelezen of bestand gemaakt.", "Bronpakket", "Uitvoermap", "Preview maken", "Voorbeeldstructuur", "FiveM Server wordt niet ondersteund en is niet beschikbaar."],
    ["Tools", "Deze tools gebruiken alleen de voorbeeldtekst hieronder en openen geen lokale bestanden.", "Voorbeeldteksteditor", "Tekst meten", "Tekens", "Voorbeeldtekst voor hash", "SHA-256 berekenen", "Deze browserdemo leest geen lokale bestanden."],
    ["Opgeslagen links", "Links blijven in het previewgeheugen en worden nooit geopend of bezocht.", "Naam", "URL", "Voorbeeldlink toevoegen", "Verwijderen", "Voorbeeldlink toegevoegd."],
    ["Activiteitenlog", "Toont alleen voorbeeldacties uit deze previewsessie.", "Gebeurtenis", "Tijd", "Resultaat", "Diagnostische logs zijn uitgeschakeld in deze browserdemo."],
    ["Instellingen", "Thema", "Licht", "Donker", "Systeem", "Taal", "Automatische back-ups", "In ontwikkeling; deze demo maakt geen bestandsback-ups."],
  ],
  tr: [
    ["GTAV Mods Manager", "Örnek veriler", "Yalnızca yerel önizleme. Dosyalar okunmaz veya değiştirilmez.", "Gezinmeyi aç", "Yüklü modlarda ara…", "Yakında", "Değişiklikler yalnızca bellekte tutulur ve sayfa yenilenince sıfırlanır."],
    ["Legacy", "Enhanced", "FiveM", "SP Modları", "LSPDFR", "İstemci", "Sunucu", "Dönüştürücü", "Profiller", "DLL Çevirisi", "Etkinlik Kaydı", "Kaydedilen Bağlantılar", "Araçlar", "Ayarlar"],
    ["SP Modları · Legacy", "Legacy tek oyunculu modlarını yönetin. Liste yalnızca örnek veriler içerir.", "Yüklü", "Etkin", "Devre dışı", "İncelenmeli", "Mod yükle", "Tümü", "Geçmiş", "Yüklü modlar", "Mod", "Durum", "Yükleme tarihi", "Yükleme konumu", "Kaynak", "İşlemler", "Ayrıntılar", "Kaldırıldı", "Bu görünümde örnek mod yok.", "Eşleşen mod yok."],
    ["Etkinleştir", "Devre dışı bırakma geliştirme aşamasında.", "Kaldır", "Kapat", "Notlar", "Örnek notları kaydet", "Örnek durumu güncellendi."],
    ["Mod yükle", "Örnek paket", "Yerleşik bir örnek paket seçin. Dosya seçici açılmaz ve dosyalar okunmaz.", "Yükleme önizlemesini incele", "Dosya çakışması bulundu", "Bu örnekte başka bir modun kullandığı bir hedef dosya var. Gerçek uygulama önce çakışmaları inceler; burada dosyaların üzerine yazılmaz.", "Yazılacak dosyalar", "Tarama durumu (örnek)", "Bunun bellekte çalışan ve dosya yazmayan bir örnek olduğunu anlıyorum.", "Yüklemeyi simüle et", "İptal", "Örnek eklendi", "Dosya yazılmadı; oyun veya kullanıcı dosyası okunmadı.", "Örneği geri al", "Örnek mod bu önizlemeye eklendi.", "Son örnek değişikliği geri alındı."],
    ["Profiller", "Örnek mod kümeleri. Geçiş yalnızca bu önizlemedeki durumları değiştirir.", "Etkin profil", "Örneği kullan", "Yeni profil adı", "Örnek oluştur", "Örnek profil değiştirildi."],
    ["DLL Çevirisi", "Çevrilmiş bir arayüz ifadesini önizleyin. DLL okunmaz ve yapay zekâ kullanılmaz.", "Örnek kaynak metin", "Hedef dil", "Çeviriyi önizle", "Çeviri", "Yerel örnek çeviri hazır."],
    ["FiveM Dönüştürücü", "Örnek araç paketinin kaynak yapısını önizleyin. Arşiv okunmaz ve dosya oluşturulmaz.", "Kaynak paket", "Çıktı klasörü", "Önizleme oluştur", "Örnek kaynak ağacı", "FiveM Server desteklenmediği için kullanılamaz."],
    ["Araçlar", "Bu araçlar yalnızca aşağıdaki örnek metni işler; yerel dosyaları açmaz.", "Örnek metin düzenleyici", "Metni ölç", "Karakter", "Örnek hash metni", "SHA-256 hesapla", "Bu tarayıcı demosu yerel dosyaları okumaz."],
    ["Kaydedilen Bağlantılar", "Bağlantılar önizleme belleğinde kalır; açılmaz veya ziyaret edilmez.", "Ad", "URL", "Örnek bağlantı ekle", "Kaldır", "Örnek bağlantı eklendi."],
    ["Etkinlik Kaydı", "Yalnızca bu önizleme oturumundaki örnek işlemleri gösterir.", "Olay", "Zaman", "Sonuç", "Tanılama günlükleri bu tarayıcı demosunda devre dışıdır."],
    ["Ayarlar", "Tema", "Açık", "Koyu", "Sistem", "Dil", "Otomatik yedekleme", "Geliştirme aşamasında; bu demo dosyaları yedeklemez."],
  ],
  id: [
    ["GTAV Mods Manager", "Data contoh", "Pratinjau lokal saja. Tidak ada file yang dibaca atau diubah.", "Buka navigasi", "Cari mod terpasang…", "Segera hadir", "Perubahan hanya tersimpan di memori dan direset saat halaman dimuat ulang."],
    ["Legacy", "Enhanced", "FiveM", "Mod SP", "LSPDFR", "Klien", "Server", "Konverter", "Profil", "Terjemahan DLL", "Log Aktivitas", "Tautan Tersimpan", "Alat", "Pengaturan"],
    ["Mod SP · Legacy", "Kelola mod pemain tunggal Legacy. Daftar ini hanya berisi data contoh.", "Terpasang", "Aktif", "Nonaktif", "Perlu ditinjau", "Pasang Mod", "Semua", "Riwayat", "Mod terpasang", "Mod", "Status", "Tanggal dipasang", "Lokasi pemasangan", "Sumber", "Tindakan", "Detail", "Dihapus", "Tidak ada mod contoh di tampilan ini.", "Tidak ada mod yang cocok."],
    ["Aktifkan", "Fitur menonaktifkan masih dalam pengembangan.", "Hapus", "Tutup", "Catatan", "Simpan catatan contoh", "Status contoh diperbarui."],
    ["Pasang Mod", "Paket contoh", "Pilih paket contoh bawaan. Pemilih file tidak dibuka dan file tidak dibaca.", "Tinjau pratinjau pemasangan", "Konflik file ditemukan", "Contoh ini memiliki target file yang digunakan mod lain. App sebenarnya memeriksa konflik dahulu; halaman ini tidak menimpa file.", "File yang akan ditulis", "Status pemindaian (contoh)", "Saya paham bahwa ini contoh dalam memori dan tidak menulis file.", "Simulasikan pemasangan", "Batal", "Contoh ditambahkan", "Tidak ada file ditulis dan tidak ada file game atau pengguna yang dibaca.", "Urungkan contoh", "Mod contoh ditambahkan ke pratinjau ini.", "Perubahan contoh terakhir telah diurungkan."],
    ["Profil", "Kumpulan mod contoh. Beralih hanya mengubah status dalam pratinjau ini.", "Profil aktif", "Gunakan contoh", "Nama profil baru", "Buat contoh", "Profil contoh diganti."],
    ["Terjemahan DLL", "Pratinjau kalimat antarmuka yang diterjemahkan. DLL tidak dibaca dan AI tidak digunakan.", "Teks sumber contoh", "Bahasa target", "Pratinjau terjemahan", "Terjemahan", "Terjemahan contoh lokal siap."],
    ["Konverter FiveM", "Pratinjau tata letak resource paket kendaraan contoh. Arsip tidak dibaca dan file tidak dibuat.", "Paket sumber", "Folder keluaran", "Buat pratinjau", "Pohon resource contoh", "FiveM Server tidak didukung dan tidak tersedia."],
    ["Alat", "Alat ini hanya memproses teks contoh di bawah dan tidak membuka file lokal.", "Editor teks contoh", "Ukur teks", "Karakter", "Teks contoh untuk hash", "Hitung SHA-256", "Demo browser ini tidak membaca file lokal."],
    ["Tautan Tersimpan", "Tautan hanya berada di memori pratinjau dan tidak pernah dibuka atau dihubungi.", "Nama", "URL", "Tambah tautan contoh", "Hapus", "Tautan contoh ditambahkan."],
    ["Log Aktivitas", "Hanya menampilkan tindakan contoh dari sesi pratinjau ini.", "Peristiwa", "Waktu", "Hasil", "Log diagnostik dinonaktifkan dalam demo browser ini."],
    ["Pengaturan", "Tema", "Terang", "Gelap", "Sistem", "Bahasa", "Pencadangan otomatis", "Dalam pengembangan; demo ini tidak mencadangkan file."],
  ],
  vi: [
    ["GTAV Mods Manager", "Dữ liệu mẫu", "Chỉ xem trước cục bộ. Không đọc hoặc thay đổi tệp.", "Mở điều hướng", "Tìm mod đã cài…", "Sắp ra mắt", "Thay đổi chỉ lưu trong bộ nhớ và sẽ đặt lại khi tải lại trang."],
    ["Legacy", "Enhanced", "FiveM", "Mod SP", "LSPDFR", "Máy khách", "Máy chủ", "Trình chuyển đổi", "Hồ sơ", "Dịch DLL", "Nhật ký hoạt động", "Liên kết đã lưu", "Công cụ", "Cài đặt"],
    ["Mod SP · Legacy", "Quản lý mod chơi đơn Legacy. Danh sách chỉ chứa dữ liệu mẫu.", "Đã cài", "Đang bật", "Đã tắt", "Cần xem lại", "Cài mod", "Tất cả", "Lịch sử", "Mod đã cài", "Mod", "Trạng thái", "Ngày cài", "Thư mục cài", "Nguồn", "Thao tác", "Chi tiết", "Đã gỡ", "Không có mod mẫu trong mục này.", "Không tìm thấy mod phù hợp."],
    ["Bật", "Tính năng tắt mod đang được phát triển.", "Gỡ cài đặt", "Đóng", "Ghi chú", "Lưu ghi chú mẫu", "Đã cập nhật trạng thái mẫu."],
    ["Cài mod", "Gói mẫu", "Chọn gói mẫu có sẵn. Không mở hộp chọn và không đọc tệp.", "Xem trước cài đặt", "Phát hiện xung đột tệp", "Mẫu này có tệp đích đang được mod khác sử dụng. App thật sẽ kiểm tra xung đột trước; trang này không ghi đè tệp.", "Tệp sẽ ghi", "Trạng thái quét (mẫu)", "Tôi hiểu đây là ví dụ trong bộ nhớ và không ghi tệp.", "Mô phỏng cài đặt", "Hủy", "Đã thêm mẫu", "Không ghi tệp và không đọc tệp trò chơi hay người dùng.", "Hoàn tác mẫu", "Đã thêm mod mẫu vào bản xem trước này.", "Đã hoàn tác thay đổi mẫu gần nhất."],
    ["Hồ sơ", "Bộ mod mẫu. Chuyển đổi chỉ thay đổi trạng thái trong bản xem trước.", "Hồ sơ đang dùng", "Dùng mẫu", "Tên hồ sơ mới", "Tạo mẫu", "Đã chuyển hồ sơ mẫu."],
    ["Dịch DLL", "Xem trước câu giao diện đã dịch. Không đọc DLL và không dùng AI.", "Văn bản nguồn mẫu", "Ngôn ngữ đích", "Xem trước bản dịch", "Bản dịch", "Đã có bản dịch mẫu cục bộ."],
    ["Trình chuyển đổi FiveM", "Xem cấu trúc tài nguyên của gói xe mẫu. Không đọc gói nén và không tạo tệp.", "Gói nguồn", "Thư mục đầu ra", "Tạo bản xem trước", "Cấu trúc tài nguyên mẫu", "FiveM Server chưa được hỗ trợ và không khả dụng."],
    ["Công cụ", "Các công cụ chỉ xử lý văn bản mẫu bên dưới và không mở tệp cục bộ.", "Trình sửa văn bản mẫu", "Đo văn bản", "Ký tự", "Văn bản mẫu để tính băm", "Tính SHA-256", "Bản demo trình duyệt không đọc tệp cục bộ."],
    ["Liên kết đã lưu", "Liên kết chỉ ở trong bộ nhớ xem trước, không được mở hoặc truy cập.", "Tên", "URL", "Thêm liên kết mẫu", "Xóa", "Đã thêm liên kết mẫu."],
    ["Nhật ký hoạt động", "Chỉ hiển thị thao tác mẫu trong phiên xem trước này.", "Sự kiện", "Thời gian", "Kết quả", "Nhật ký chẩn đoán bị tắt trong bản demo này."],
    ["Cài đặt", "Giao diện", "Sáng", "Tối", "Hệ thống", "Ngôn ngữ", "Tự động sao lưu", "Đang phát triển; bản demo này không sao lưu tệp."],
  ],
  th: [
    ["GTAV Mods Manager", "ข้อมูลตัวอย่าง", "ดูตัวอย่างในเครื่องเท่านั้น ไม่มีการอ่านหรือแก้ไขไฟล์", "เปิดการนำทาง", "ค้นหาม็อดที่ติดตั้ง…", "เร็ว ๆ นี้", "การเปลี่ยนแปลงอยู่ในหน่วยความจำและจะรีเซ็ตเมื่อโหลดหน้าใหม่"],
    ["Legacy", "Enhanced", "FiveM", "ม็อด SP", "LSPDFR", "ไคลเอนต์", "เซิร์ฟเวอร์", "ตัวแปลง", "โปรไฟล์", "แปล DLL", "บันทึกกิจกรรม", "ลิงก์ที่บันทึกไว้", "เครื่องมือ", "การตั้งค่า"],
    ["ม็อด SP · Legacy", "จัดการม็อดผู้เล่นเดี่ยว Legacy รายการนี้มีเฉพาะข้อมูลตัวอย่าง", "ติดตั้งแล้ว", "เปิดใช้งาน", "ปิดใช้งาน", "ต้องตรวจสอบ", "ติดตั้งม็อด", "ทั้งหมด", "ประวัติ", "ม็อดที่ติดตั้ง", "ม็อด", "สถานะ", "วันที่ติดตั้ง", "ตำแหน่งติดตั้ง", "แหล่งที่มา", "การทำงาน", "รายละเอียด", "ถอนการติดตั้งแล้ว", "ไม่มีม็อดตัวอย่างในมุมมองนี้", "ไม่พบม็อดที่ตรงกัน"],
    ["เปิดใช้งาน", "การปิดใช้งานม็อดอยู่ระหว่างพัฒนา", "ถอนการติดตั้ง", "ปิด", "บันทึกย่อ", "บันทึกบันทึกย่อตัวอย่าง", "อัปเดตสถานะตัวอย่างแล้ว"],
    ["ติดตั้งม็อด", "แพ็กเกจตัวอย่าง", "เลือกแพ็กเกจตัวอย่างที่มีให้ ไม่มีการเปิดหน้าต่างเลือกไฟล์หรืออ่านไฟล์", "ตรวจสอบตัวอย่างการติดตั้ง", "พบไฟล์ขัดแย้ง", "ตัวอย่างนี้มีไฟล์เป้าหมายที่ม็อดอื่นใช้อยู่ แอปจริงจะตรวจสอบก่อน หน้านี้จะไม่เขียนทับไฟล์", "ไฟล์ที่จะเขียน", "สถานะการสแกน (ตัวอย่าง)", "เข้าใจว่านี่เป็นตัวอย่างในหน่วยความจำและไม่มีการเขียนไฟล์", "จำลองการติดตั้ง", "ยกเลิก", "เพิ่มตัวอย่างแล้ว", "ไม่มีการเขียนไฟล์หรืออ่านไฟล์เกมและผู้ใช้", "เลิกทำตัวอย่าง", "เพิ่มม็อดตัวอย่างในการดูตัวอย่างนี้แล้ว", "เลิกทำการเปลี่ยนแปลงตัวอย่างล่าสุดแล้ว"],
    ["โปรไฟล์", "ชุดม็อดตัวอย่าง การสลับเปลี่ยนเฉพาะสถานะในหน้าตัวอย่างนี้", "โปรไฟล์ที่ใช้งาน", "ใช้ตัวอย่าง", "ชื่อโปรไฟล์ใหม่", "สร้างตัวอย่าง", "สลับโปรไฟล์ตัวอย่างแล้ว"],
    ["แปล DLL", "ดูตัวอย่างประโยค UI ที่แปลแล้ว ไม่มีการอ่าน DLL หรือใช้ AI", "ข้อความต้นฉบับตัวอย่าง", "ภาษาเป้าหมาย", "ดูตัวอย่างคำแปล", "คำแปล", "เตรียมคำแปลตัวอย่างในเครื่องแล้ว"],
    ["ตัวแปลง FiveM", "ดูโครงสร้างทรัพยากรของแพ็กเกจรถตัวอย่าง ไม่มีการอ่านไฟล์บีบอัดหรือสร้างไฟล์", "แพ็กเกจต้นทาง", "โฟลเดอร์ปลายทาง", "สร้างตัวอย่าง", "โครงสร้างทรัพยากรตัวอย่าง", "FiveM Server ยังไม่รองรับและใช้งานไม่ได้"],
    ["เครื่องมือ", "เครื่องมือเหล่านี้ใช้กับข้อความตัวอย่างด้านล่างและไม่เปิดไฟล์ในเครื่อง", "ตัวแก้ไขข้อความตัวอย่าง", "วัดข้อความ", "อักขระ", "ข้อความตัวอย่างสำหรับแฮช", "คำนวณ SHA-256", "เดโมในเบราว์เซอร์นี้ไม่อ่านไฟล์ในเครื่อง"],
    ["ลิงก์ที่บันทึกไว้", "ลิงก์อยู่ในหน่วยความจำของหน้าตัวอย่างและจะไม่เปิดหรือเชื่อมต่อ", "ชื่อ", "URL", "เพิ่มลิงก์ตัวอย่าง", "นำออก", "เพิ่มลิงก์ตัวอย่างแล้ว"],
    ["บันทึกกิจกรรม", "แสดงเฉพาะการทำงานตัวอย่างในเซสชันนี้", "เหตุการณ์", "เวลา", "ผลลัพธ์", "ปิดบันทึกการวินิจฉัยในเดโมนี้"],
    ["การตั้งค่า", "ธีม", "สว่าง", "มืด", "ระบบ", "ภาษา", "สำรองข้อมูลอัตโนมัติ", "อยู่ระหว่างพัฒนา เดโมนี้ไม่สำรองไฟล์"],
  ],
  ar: [
    ["GTAV Mods Manager", "بيانات تجريبية", "معاينة محلية فقط. لا تتم قراءة الملفات أو تعديلها.", "فتح التنقل", "البحث عن الإضافات المثبتة…", "قريبًا", "تُحفظ التغييرات في الذاكرة فقط وتُعاد عند إعادة تحميل الصفحة."],
    ["Legacy", "Enhanced", "FiveM", "إضافات SP", "LSPDFR", "العميل", "الخادم", "المحوّل", "الملفات الشخصية", "ترجمة DLL", "سجل النشاط", "الروابط المحفوظة", "الأدوات", "الإعدادات"],
    ["إضافات SP · Legacy", "إدارة إضافات اللعب الفردي في Legacy. تحتوي القائمة على بيانات تجريبية فقط.", "مثبت", "نشط", "معطل", "بحاجة إلى مراجعة", "تثبيت إضافة", "الكل", "السجل", "الإضافات المثبتة", "الإضافة", "الحالة", "تاريخ التثبيت", "مجلد التثبيت", "المصدر", "الإجراءات", "التفاصيل", "تمت الإزالة", "لا توجد إضافات تجريبية في هذا العرض.", "لا توجد إضافات مطابقة."],
    ["تمكين", "تعطيل الإضافات قيد التطوير.", "إلغاء التثبيت", "إغلاق", "ملاحظات", "حفظ ملاحظات تجريبية", "تم تحديث الحالة التجريبية."],
    ["تثبيت إضافة", "حزمة تجريبية", "اختر حزمة تجريبية مدمجة. لن يُفتح منتقي ملفات ولن تتم قراءة ملفاتك.", "مراجعة معاينة التثبيت", "تم العثور على تعارض ملفات", "يحتوي هذا المثال على ملف هدف تستخدمه إضافة أخرى. يفحص التطبيق الحقيقي التعارضات أولًا؛ ولن تستبدل هذه الصفحة أي ملفات.", "الملفات المطلوب كتابتها", "حالة الفحص (مثال)", "أفهم أن هذا مثال في الذاكرة ولا يكتب أي ملفات.", "محاكاة التثبيت", "إلغاء", "تمت إضافة المثال", "لم تتم كتابة ملفات ولم تتم قراءة ملفات اللعبة أو المستخدم.", "تراجع عن المثال", "أُضيفت الإضافة التجريبية إلى هذه المعاينة.", "تم التراجع عن آخر تغيير تجريبي."],
    ["الملفات الشخصية", "مجموعات إضافات تجريبية. يغيّر التبديل الحالات في هذه المعاينة فقط.", "الملف الشخصي النشط", "استخدام المثال", "اسم ملف شخصي جديد", "إنشاء مثال", "تم تبديل الملف الشخصي التجريبي."],
    ["ترجمة DLL", "معاينة ترجمة عبارة واجهة. لا تتم قراءة DLL ولا استخدام الذكاء الاصطناعي.", "نص مصدر تجريبي", "اللغة الهدف", "معاينة الترجمة", "الترجمة", "الترجمة التجريبية المحلية جاهزة."],
    ["محوّل FiveM", "معاينة بنية موارد لحزمة مركبات تجريبية. لا تتم قراءة أرشيف أو إنشاء ملفات.", "الحزمة المصدر", "مجلد الإخراج", "إنشاء معاينة", "شجرة موارد تجريبية", "FiveM Server غير مدعوم وغير متاح."],
    ["الأدوات", "تتعامل هذه الأدوات مع النص التجريبي أدناه فقط ولا تفتح ملفات محلية.", "محرر نص تجريبي", "قياس النص", "عدد الأحرف", "نص تجريبي لحساب التجزئة", "حساب SHA-256", "لا تقرأ هذه النسخة التجريبية ملفات الجهاز."],
    ["الروابط المحفوظة", "تبقى الروابط في ذاكرة المعاينة ولا تُفتح أو يُتصل بها.", "الاسم", "الرابط", "إضافة رابط تجريبي", "إزالة", "تمت إضافة الرابط التجريبي."],
    ["سجل النشاط", "يعرض إجراءات تجريبية من جلسة المعاينة هذه فقط.", "الحدث", "الوقت", "النتيجة", "سجلات التشخيص معطلة في هذه النسخة التجريبية."],
    ["الإعدادات", "المظهر", "فاتح", "داكن", "النظام", "اللغة", "نسخ احتياطي تلقائي", "قيد التطوير؛ لا تنشئ هذه المعاينة نسخًا من الملفات."],
  ],
});

export function resolveLocale(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new RangeError("Unsupported demo locale: " + locale);
  return locale;
}

export function getDirection(locale) {
  return resolveLocale(locale) === "ar" ? "rtl" : "ltr";
}

export function getMessages(locale) {
  const selected = resolveLocale(locale);
  const groups = COPY_ROWS[selected];
  const output = {};
  for (const [groupName, keys] of Object.entries(TEXT_KEYS)) {
    const row = groups[Object.keys(TEXT_KEYS).indexOf(groupName)];
    if (!Array.isArray(row) || row.length !== keys.length) {
      throw new Error("Incomplete locale copy: " + selected + "/" + groupName);
    }
    keys.forEach((key, index) => {
      if (Object.prototype.hasOwnProperty.call(output, key)) {
        throw new Error("Duplicate locale message key: " + key);
      }
      output[key] = row[index];
    });
  }
  for (const [key, value] of Object.entries(getExtraMessages(selected))) {
    if (Object.prototype.hasOwnProperty.call(output, key)) {
      throw new Error("Duplicate locale message key: " + key);
    }
    output[key] = value;
  }
  return Object.freeze(output);
}

export function localeIsComplete(locale) {
  try {
    const copy = getMessages(locale);
    return Object.values(copy).every((value) => typeof value === "string" && value.length > 0);
  } catch {
    return false;
  }
}

export const SAMPLE_TRANSLATIONS = Object.freeze({
  "zh-TW": "備份已完成。", en: "Backup completed.", "zh-CN": "备份已完成。",
  ja: "バックアップが完了しました。", ko: "백업이 완료되었습니다.",
  es: "Copia de seguridad completada.", fr: "Sauvegarde terminée.",
  de: "Sicherung abgeschlossen.", it: "Backup completato.",
  "pt-BR": "Backup concluído.", ru: "Резервное копирование завершено.",
  pl: "Utworzono kopię zapasową.", nl: "Back-up voltooid.", tr: "Yedekleme tamamlandı.",
  id: "Pencadangan selesai.", vi: "Đã sao lưu xong.", th: "สำรองข้อมูลเสร็จแล้ว",
  ar: "اكتمل النسخ الاحتياطي.",
});
