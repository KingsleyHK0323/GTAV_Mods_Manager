// OpenAI-Codex
// Localized not-found page copy.

import { LOCALE_NAMES, SUPPORTED_LOCALES, directionFor, legalTitles, messages, resolveLocale } from "./i18n.mjs";

export const NOT_FOUND_COPY = Object.freeze({
  "zh-TW": { title: "找不到這個頁面", body: "網址可能已變更，或頁面不存在。你可以返回專案首頁或選擇顯示語言。", home: "返回首頁" },
  en: { title: "Page not found", body: "This address may have changed or the page may not exist. Return to the project home or choose a language.", home: "Go to home page" },
  "zh-CN": { title: "找不到此页面", body: "网址可能已更改，或页面不存在。你可以返回项目首页或选择显示语言。", home: "返回首页" },
  ja: { title: "ページが見つかりません", body: "URL が変更されたか、ページが存在しない可能性があります。ホームに戻るか、表示言語を選んでください。", home: "ホームへ戻る" },
  ko: { title: "페이지를 찾을 수 없습니다", body: "주소가 변경되었거나 페이지가 없을 수 있습니다. 프로젝트 홈으로 돌아가거나 표시 언어를 선택하세요.", home: "홈으로 이동" },
  es: { title: "Página no encontrada", body: "La dirección puede haber cambiado o la página no existir. Vuelve al inicio del proyecto o elige un idioma.", home: "Ir al inicio" },
  fr: { title: "Page introuvable", body: "Cette adresse a peut-être changé ou la page n’existe pas. Retournez à l’accueil du projet ou choisissez une langue.", home: "Retour à l’accueil" },
  de: { title: "Seite nicht gefunden", body: "Die Adresse wurde möglicherweise geändert oder die Seite existiert nicht. Kehre zur Projektstartseite zurück oder wähle eine Sprache.", home: "Zur Startseite" },
  it: { title: "Pagina non trovata", body: "L’indirizzo potrebbe essere cambiato oppure la pagina non esiste. Torna alla home del progetto o scegli una lingua.", home: "Vai alla home" },
  "pt-BR": { title: "Página não encontrada", body: "O endereço pode ter mudado ou a página não existe. Volte à página inicial do projeto ou escolha um idioma.", home: "Ir para o início" },
  ru: { title: "Страница не найдена", body: "Адрес мог измениться или страница отсутствует. Вернитесь на главную страницу проекта или выберите язык.", home: "На главную" },
  pl: { title: "Nie znaleziono strony", body: "Adres mógł się zmienić albo strona nie istnieje. Wróć na stronę główną projektu lub wybierz język.", home: "Strona główna" },
  nl: { title: "Pagina niet gevonden", body: "Het adres is mogelijk gewijzigd of de pagina bestaat niet. Ga terug naar de projectstartpagina of kies een taal.", home: "Naar de startpagina" },
  tr: { title: "Sayfa bulunamadı", body: "Adres değişmiş veya sayfa mevcut olmayabilir. Proje ana sayfasına dönün ya da bir dil seçin.", home: "Ana sayfaya dön" },
  id: { title: "Halaman tidak ditemukan", body: "Alamat mungkin telah berubah atau halaman tidak tersedia. Kembali ke beranda proyek atau pilih bahasa.", home: "Kembali ke beranda" },
  vi: { title: "Không tìm thấy trang", body: "Địa chỉ có thể đã thay đổi hoặc trang không tồn tại. Hãy về trang chủ dự án hoặc chọn ngôn ngữ.", home: "Về trang chủ" },
  th: { title: "ไม่พบหน้านี้", body: "ที่อยู่อาจเปลี่ยนไปหรือไม่มีหน้านี้ กลับไปหน้าแรกของโครงการหรือเลือกภาษาได้", home: "กลับหน้าแรก" },
  ar: { title: "الصفحة غير موجودة", body: "ربما تغيّر العنوان أو أن الصفحة غير موجودة. عُد إلى الصفحة الرئيسية للمشروع أو اختر لغة العرض.", home: "العودة إلى الصفحة الرئيسية" },
});

export function renderNotFound(root, locale, unsupported = false) {
  if (!root || !SUPPORTED_LOCALES.includes(locale)) throw new RangeError("Unsupported not-found locale");
  const prefix = location.pathname === "/GTAV_Mods_Manager" || location.pathname.startsWith("/GTAV_Mods_Manager/")
    ? "/GTAV_Mods_Manager/" : "/";
  const copy = NOT_FOUND_COPY[locale];
  const skipLink = document.getElementById("not-found-skip");
  if (skipLink) {
    skipLink.href = "#not-found-main";
    skipLink.textContent = messages[locale].skip;
  }
  const warning = unsupported
    ? '<p class="language-warning" role="status">' + messages[locale].unsupportedLanguage + "</p>"
    : "";
  const legalKeys = ["terms", "privacy", "cookies", "disclaimer", "accessibility", "copyright"];
  const legalPath = prefix + (locale === "en" ? "en/" : "") + "legal/?lang=" + encodeURIComponent(locale);
  const legalLinks = legalKeys.map((key) => '<a href="' + legalPath + '#legal-' + key + '">' +
    legalTitles[locale][key] + "</a>").join("");
  root.innerHTML = warning + '<main id="not-found-main" class="not-found-card" lang="' + locale + '" dir="' + directionFor(locale) + '" tabindex="-1"><p class="not-found-code">404</p><h1>' +
    copy.title + '</h1><p>' + copy.body + '</p><a class="button button-primary" href="' + prefix + '?lang=' + locale + '">' +
    copy.home + '</a><label class="language-picker"><span>' + messages[locale].languageLabel +
    '</span><select id="not-found-language" aria-label="' + messages[locale].languageLabel + '">' +
    SUPPORTED_LOCALES.map((code) => '<option value="' + code + '"' + (locale === code ? " selected" : "") + ">" + LOCALE_NAMES[code] + "</option>").join("") +
    "</select></label></main><footer class=\"not-found-footer\" lang=\"" + locale + "\" dir=\"" + directionFor(locale) + "\"><nav aria-label=\"" +
    messages[locale].navLegal + "\">" + legalLinks + "</nav><span>" + messages[locale].copyright + "</span></footer>";
  document.documentElement.lang = locale;
  document.documentElement.dir = directionFor(locale);
  document.title = copy.title + " — GTAV Mods Manager";
  root.querySelector("#not-found-language")?.addEventListener("change", (event) => {
    const url = new URL(location.href);
    url.searchParams.set("lang", event.target.value);
    history.replaceState(null, "", url.href);
    renderNotFound(root, event.target.value, false);
    root.querySelector("#not-found-language")?.focus({ preventScroll: true });
  });
}

export function localeFromCurrentUrl() {
  const resolved = resolveLocale(location.search);
  if (resolved.requested === null && /(?:^|\/)en(?:\/|$)/.test(location.pathname)) {
    return Object.freeze({ locale: "en", requested: null, unsupported: false });
  }
  return resolved;
}
