"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { storage } from "@/lib/storage";
import type { EnglishFontKey, UserPreferences } from "@/types/schema";

export const EN_FONTS: Record<EnglishFontKey, string> = {
  inter: "Inter",
  jakarta: "Plus Jakarta Sans",
  lora: "Lora",
  newsreader: "Newsreader",
};

const DEFAULTS: UserPreferences = {
  defaultEnFont: "inter",
  readerFontSizePx: 19,
  readerLineHeight: 1.85,
  defaultEraPreset: "19th_century_russian_classic",
  hoverDelayMs: 220,
  updatedAt: 0,
};

interface Value {
  prefs: UserPreferences;
  ready: boolean;
  update: (patch: Partial<UserPreferences>) => void;
}

const Context = createContext<Value | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);
  const latest = useRef(DEFAULTS);

  useEffect(() => {
    void storage.getPreferences().then((saved) => {
      if (saved && saved.updatedAt > latest.current.updatedAt) {
        latest.current = { ...DEFAULTS, ...saved };
        setPrefs(latest.current);
      }
      setReady(true);
    });
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--font-en-reading", `var(--font-en-${prefs.defaultEnFont})`);
  }, [prefs.defaultEnFont]);

  const update = useCallback((patch: Partial<UserPreferences>) => {
    latest.current = { ...latest.current, ...patch, updatedAt: Date.now() };
    setPrefs(latest.current);
    void storage.savePreferences(latest.current);
  }, []);

  return <Context.Provider value={{ prefs, ready, update }}>{children}</Context.Provider>;
}

export function useUserPreferences(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("PreferencesProvider is missing");
  return value;
}
