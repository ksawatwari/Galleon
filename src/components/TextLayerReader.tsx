"use client";

import { Fragment, useMemo } from "react";
import type { ActiveHover } from "@/hooks/useHoverTranslate";
import type { WordToken } from "@/types/schema";

export interface WordHandlers {
  open: (index: number, anchor: HTMLElement, immediate: boolean) => void;
  leave: () => void;
}

/** Pointer, touch and keyboard wiring shared by the text and OCR readers. */
export const wordProps = (index: number, h: WordHandlers) => ({
  "data-w": index,
  onPointerEnter: (e: React.PointerEvent<HTMLElement>) => e.pointerType === "mouse" && h.open(index, e.currentTarget, false),
  onPointerLeave: (e: React.PointerEvent<HTMLElement>) => e.pointerType === "mouse" && h.leave(),
  onClick: (e: React.MouseEvent<HTMLElement>) => h.open(index, e.currentTarget, true),
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    h.open(index, e.currentTarget, true);
  },
});

interface Props extends WordHandlers {
  tokens: WordToken[];
  active: ActiveHover | null;
  hinted?: ReadonlySet<number>;
  fontSizePx: number;
  lineHeight: number;
}

export function TextLayerReader({ tokens, active, hinted, fontSizePx, lineHeight, open, leave }: Props) {
  const paragraphs = useMemo(() => {
    const out: WordToken[][] = [[]];
    for (const t of tokens) {
      if (t.text === "\n") out.push([]);
      else out[out.length - 1].push(t);
    }
    return out;
  }, [tokens]);

  const on = new Set(active?.cluster);
  const first = active?.cluster[0] ?? -1;
  const last = active?.cluster[active.cluster.length - 1] ?? -1;

  return (
    <div lang="en" className="font-reading" style={{ fontSize: fontSizePx, lineHeight }}>
      {paragraphs.map((paragraph, p) => (
        <p key={p} className="mb-[0.9em]">
          {paragraph.map((t, i) => {
            const prev = paragraph[i - 1];
            // sentences are trimmed, so restore the space between them
            const space = prev && prev.sentenceIndex !== t.sentenceIndex ? " " : "";
            const inside = t.index > first && t.index < last;
            if (!t.isWord) {
              return (
                <Fragment key={t.index}>
                  {space}
                  <span className={inside ? "w w-on" : undefined}>{t.text}</span>
                </Fragment>
              );
            }
            const state = on.has(t.index)
              ? `${active?.status === "loading" ? "w-loading" : "w-on"} ${t.index === first ? "w-first" : ""} ${t.index === last ? "w-last" : ""}`
              : hinted?.has(t.index)
                ? "w-hint"
                : "";
            return (
              <Fragment key={t.index}>
                {space}
                <span className={`w ${state}`} {...wordProps(t.index, { open, leave })}>
                  {t.text}
                </span>
              </Fragment>
            );
          })}
        </p>
      ))}
    </div>
  );
}
