"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bookmark, BookmarkCheck, Sparkles, TriangleAlert, X } from "lucide-react";
import type { ActiveHover } from "@/hooks/useHoverTranslate";

interface Props {
  active: ActiveHover | null;
  saved: boolean;
  onSave: () => void;
  onDeep?: () => void;
  onClose: () => void;
  onEnter: () => void;
  onLeave: () => void;
}

const WIDTH = 340;
const GAP = 10;

export function WordTooltip({ active, saved, onSave, onDeep, onClose, onEnter, onLeave }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; maxHeight: number } | null>(null);

  useLayoutEffect(() => {
    if (!active) return;
    const place = () => {
      const card = ref.current;
      if (!card) return;
      const a = active.anchor.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const width = Math.min(WIDTH, vw - 16);
      const below = vh - a.bottom - GAP - 8;
      const above = a.top - GAP - 8;
      const height = card.scrollHeight;
      const flip = height > below && above > below;
      const maxHeight = Math.max(120, flip ? above : below);
      setPos({
        left: Math.min(Math.max(8, a.left + a.width / 2 - width / 2), vw - width - 8),
        top: flip ? a.top - GAP - Math.min(height, maxHeight) : a.bottom + GAP,
        maxHeight,
      });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const down = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !t.closest("[data-w]")) onClose();
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down);
    };
  }, [active, onClose]);

  if (!active) return null;
  const r = active.result;
  const notes: [string, string | null | undefined][] = [
    ["Pronoun and tone", r?.pronounNuance],
    ["Usage note", r?.eraNote],
    ["Plain modern English", r?.modernEquivalent],
  ];

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      onPointerEnter={onEnter}
      onPointerLeave={(e) => e.pointerType === "mouse" && onLeave()}
      style={{ ...pos, visibility: pos ? "visible" : "hidden", width: `min(${WIDTH}px, calc(100vw - 16px))` }}
      className="pop fixed z-50 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card p-4 text-ink shadow-float"
    >
      {active.status === "loading" && (
        <div aria-label="Translating" className="space-y-2.5">
          <div className="h-3 w-24 animate-pulse rounded bg-cream" />
          <div className="h-5 w-40 animate-pulse rounded bg-tint" />
          <div className="h-3 w-full animate-pulse rounded bg-cream" />
        </div>
      )}
      {active.status === "error" && <p className="text-sm text-muted">{active.message}</p>}
      {active.status === "done" && r && (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-reading text-sm text-muted">{r.targetCluster}</p>
              <p lang="th" className="mt-0.5 text-xl font-semibold leading-snug text-crimson-deep">{r.contextualTranslation}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-m-1 p-1 text-caption hover:text-ink">
              <X size={16} strokeWidth={1.6} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {r.grammarRole && <span className="rounded-full bg-cream px-2 py-0.5 text-muted">{r.grammarRole}</span>}
            {r.cannotTranslateAlone && <span className="rounded-full bg-tint px-2 py-0.5 text-crimson-deep">Translate as a phrase</span>}
          </div>
          {r.literalTrap && (
            <p className="mt-3 flex gap-2 rounded-xl bg-tint p-2.5 text-sm leading-relaxed text-crimson-deep">
              <TriangleAlert size={16} strokeWidth={1.7} className="mt-0.5 shrink-0" aria-label="Literal translation warning" />
              {r.literalTrap}
            </p>
          )}
          {r.contextBreakdown && <p className="mt-3 text-sm leading-relaxed">{r.contextBreakdown}</p>}
          <dl className="mt-2 space-y-2">
            {notes.map(([label, value]) =>
              value ? (
                <div key={label}>
                  <dt className="text-xs text-caption">{label}</dt>
                  <dd className="text-sm leading-relaxed text-muted">{value}</dd>
                </div>
              ) : null,
            )}
          </dl>
          {active.message && <p className="mt-2 text-xs text-crimson">{active.message}</p>}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={onSave}
              disabled={saved}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-crimson px-3 py-2 text-sm font-medium text-card transition-colors hover:bg-crimson-hover disabled:bg-cream disabled:text-muted"
            >
              {saved ? <BookmarkCheck size={16} strokeWidth={1.7} /> : <Bookmark size={16} strokeWidth={1.7} />}
              {saved ? "Saved" : "Save word"}
            </button>
            {onDeep && (
              <button
                type="button"
                onClick={onDeep}
                disabled={active.deepLoading}
                className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm text-muted hover:bg-cream disabled:animate-pulse"
              >
                <Sparkles size={15} strokeWidth={1.6} />
                Deep analysis
              </button>
            )}
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}
