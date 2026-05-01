import { strings, type Lang, type StringKey } from "./strings";

export { format } from "./strings";

function detectLang(): Lang {
  if (typeof window !== "undefined") {
    const stored = window.localStorage.getItem("compilla:lang");
    if (stored === "pt" || stored === "en") return stored;
  }
  const nav = (typeof navigator !== "undefined" && navigator.language) || "en";
  return nav.toLowerCase().startsWith("pt") ? "pt" : "en";
}

export const lang: Lang = detectLang();

export function t(key: StringKey): string {
  return strings[lang][key] ?? strings.pt[key] ?? key;
}

export function setLang(next: Lang): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("compilla:lang", next);
  window.location.reload();
}

export type { Lang, StringKey };
