import { useSyncExternalStore } from "react";

export type Lang = "taglish" | "tagalog" | "bisaya" | "ilocano" | "english";

export const LANG_KEY = "hirambayan_lang";
export const SUPPORTED_LANGS: Lang[] = ["taglish", "tagalog", "bisaya", "ilocano", "english"];

function isLang(value: unknown): value is Lang {
  return typeof value === "string" && SUPPORTED_LANGS.includes(value as Lang);
}

export function readSavedLangOrNull(): Lang | null {
  try {
    const value = (globalThis as any).localStorage?.getItem(LANG_KEY);
    if (isLang(value)) return value;
  } catch {}
  return null;
}

export function readSavedLang(fallback: Lang = "taglish"): Lang {
  return readSavedLangOrNull() ?? fallback;
}

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function saveLang(lang: Lang) {
  try {
    (globalThis as any).localStorage?.setItem(LANG_KEY, lang);
  } catch {}
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const target = (globalThis as any).window;
  if (target && typeof target.addEventListener === "function") {
    target.addEventListener("storage", listener);
  }
  return () => {
    listeners.delete(listener);
    if (target && typeof target.removeEventListener === "function") {
      target.removeEventListener("storage", listener);
    }
  };
}

export function useLang(fallback: Lang = "taglish"): Lang {
  return useSyncExternalStore(
    subscribe,
    () => readSavedLang(fallback),
    () => fallback,
  );
}
