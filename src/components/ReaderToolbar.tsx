"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, House, Minus, Plus, Type, X } from "lucide-react";
import { FontSwitcher } from "./FontSwitcher";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { ERA_LABELS } from "@/lib/eras";
import { readUsage, USAGE_EVENT } from "@/lib/usage";
import type { EraTonePreset } from "@/types/schema";

interface Props {
  title: string;
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
  onClose: () => void;
  era: EraTonePreset;
  customNote: string;
  onEra: (era: EraTonePreset, note: string) => void;
}

const icon = "grid size-9 place-items-center rounded-full border border-line bg-card text-muted hover:bg-cream disabled:opacity-40";

export function ReaderToolbar(p: Props) {
  const { prefs, update } = useUserPreferences();
  const [settings, setSettings] = useState(false);
  const [calls, setCalls] = useState(0);
  const [note, setNote] = useState(p.customNote);

  useEffect(() => {
    const sync = () => setCalls(readUsage());
    sync();
    window.addEventListener(USAGE_EVENT, sync);
    return () => window.removeEventListener(USAGE_EVENT, sync);
  }, []);

  const size = (d: number) => update({ readerFontSizePx: Math.min(30, Math.max(15, prefs.readerFontSizePx + d)) });

  return (
    <div className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-3 py-2">
        <Link href="/" className={icon} aria-label="หน้าแรก">
          <House size={16} strokeWidth={1.6} />
        </Link>
        <button type="button" onClick={p.onClose} className={icon} aria-label="ปิดหนังสือ">
          <X size={16} strokeWidth={1.6} />
        </button>
        <h1 lang="en" className="min-w-0 flex-1 truncate font-reading text-sm font-medium">
          {p.title}
        </h1>
        <div className="flex items-center gap-1.5">
          <button type="button" className={icon} disabled={p.page <= 1} onClick={() => p.onPage(p.page - 1)} aria-label="หน้าก่อน">
            <ChevronLeft size={16} strokeWidth={1.6} />
          </button>
          <span className="text-xs tabular-nums text-muted">
            หน้า {p.page} / {p.totalPages}
          </span>
          <button type="button" className={icon} disabled={p.page >= p.totalPages} onClick={() => p.onPage(p.page + 1)} aria-label="หน้าถัดไป">
            <ChevronRight size={16} strokeWidth={1.6} />
          </button>
          <button type="button" className={icon} aria-expanded={settings} onClick={() => setSettings(!settings)} aria-label="ตั้งค่าการอ่าน">
            <Type size={16} strokeWidth={1.6} />
          </button>
        </div>
      </div>
      {settings && (
        <div className="pop mx-auto max-w-4xl space-y-3 px-3 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="ยุคและน้ำเสียง"
              value={p.era}
              onChange={(e) => p.onEra(e.target.value as EraTonePreset, note)}
              className="rounded-full border border-line bg-card px-3 py-2 text-sm"
            >
              {Object.entries(ERA_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button type="button" className={icon} onClick={() => size(-1)} aria-label="ลดขนาดตัวอักษร">
              <Minus size={15} />
            </button>
            <span className="w-8 text-center text-sm tabular-nums">{prefs.readerFontSizePx}</span>
            <button type="button" className={icon} onClick={() => size(1)} aria-label="เพิ่มขนาดตัวอักษร">
              <Plus size={15} />
            </button>
            <span className="ml-auto text-xs text-caption">วันนี้ใช้ AI {calls} คำขอ</span>
          </div>
          {p.era === "custom" && (
            <input
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => p.onEra("custom", note)}
              placeholder="เช่น นิยายสืบสวนอเมริกันยุค 1940 (กด Tab หรือคลิกที่อื่นเพื่อใช้)"
              className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm"
            />
          )}
          <FontSwitcher />
          <p className="text-xs text-caption">ฟอนต์ที่เลือกจะบันทึกเป็นค่าเริ่มต้นของคุณ</p>
        </div>
      )}
    </div>
  );
}
