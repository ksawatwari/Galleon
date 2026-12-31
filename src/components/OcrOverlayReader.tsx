"use client";

import { wordProps, type WordHandlers } from "./TextLayerReader";
import type { ActiveHover } from "@/hooks/useHoverTranslate";
import type { OcrWordToken } from "@/types/schema";

interface Props extends WordHandlers {
  imageDataUrl: string;
  tokens: OcrWordToken[];
  active: ActiveHover | null;
}

export function OcrOverlayReader({ imageDataUrl, tokens, active, open, leave }: Props) {
  const on = new Set(active?.cluster);
  return (
    <div className="relative mx-auto w-full overflow-hidden rounded-xl border border-line bg-card shadow-card">
      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL, nothing to optimise */}
      <img src={imageDataUrl} alt="หน้าหนังสือที่อัปโหลด" className="block w-full select-none" draggable={false} />
      {tokens.map((t) =>
        t.isWord ? (
          <span
            key={t.index}
            aria-label={t.text}
            {...wordProps(t.index, { open, leave })}
            className={`absolute cursor-pointer rounded-md border-b-2 transition-colors duration-150 ${
              on.has(t.index) ? "border-crimson bg-crimson/15" : "border-transparent"
            } ${on.has(t.index) && active?.status === "loading" ? "animate-pulse" : ""}`}
            style={{ left: `${t.bbox.xPct}%`, top: `${t.bbox.yPct}%`, width: `${t.bbox.wPct}%`, height: `${t.bbox.hPct}%` }}
          />
        ) : null,
      )}
    </div>
  );
}
