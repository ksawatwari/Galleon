"use client";

import { Check } from "lucide-react";
import { EN_FONTS, useUserPreferences } from "@/hooks/useUserPreferences";
import type { EnglishFontKey } from "@/types/schema";

export function FontSwitcher() {
  const { prefs, update } = useUserPreferences();
  return (
    <div role="group" aria-label="ฟอนต์อังกฤษ (บันทึกเป็นค่าเริ่มต้น)" className="flex flex-wrap items-center gap-1">
      {(Object.keys(EN_FONTS) as EnglishFontKey[]).map((key) => {
        const on = prefs.defaultEnFont === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            title={on ? "ฟอนต์เริ่มต้นของคุณ" : "ตั้งเป็นฟอนต์เริ่มต้น"}
            onClick={() => update({ defaultEnFont: key })}
            style={{ fontFamily: `var(--font-en-${key})` }}
            className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition-colors ${
              on ? "border-crimson bg-tint text-crimson-deep" : "border-line bg-card text-muted hover:bg-cream"
            }`}
          >
            {on && <Check size={12} strokeWidth={2} aria-hidden />}
            {EN_FONTS[key]}
          </button>
        );
      })}
    </div>
  );
}
