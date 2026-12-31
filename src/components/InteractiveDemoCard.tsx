"use client";

import { FontSwitcher } from "./FontSwitcher";
import { TextLayerReader } from "./TextLayerReader";
import { WordTooltip } from "./WordTooltip";
import { useHoverTranslate } from "@/hooks/useHoverTranslate";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { toVocabItem, useVocabStore, vocabId } from "@/hooks/useVocabStore";
import { DEMO_TITLE, demoHits, demoText } from "@/lib/demoData";

const hinted: ReadonlySet<number> = new Set(demoHits.keys());
const lookup = (i: number) => demoHits.get(i);

export function InteractiveDemoCard() {
  const { prefs } = useUserPreferences();
  const { items, save } = useVocabStore();
  const hover = useHoverTranslate({
    ...demoText,
    eraPreset: "19th_century_russian_classic",
    bookTitle: DEMO_TITLE,
    delayMs: prefs.hoverDelayMs,
    lookup,
    offlineOnly: true,
  });
  const a = hover.active;
  const saved = Boolean(a?.result && items.some((v) => v.id === vocabId(a.result!.targetCluster, a.sentence)));

  return (
    <section aria-label="ทดลองชี้แปล" className="rounded-3xl border border-line bg-cream p-2 sm:p-3">
      <div className="rounded-2xl border border-line bg-card p-5 shadow-card sm:p-10">
        <div className="mb-6 flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p lang="en" className="font-reading text-base font-medium">
              {DEMO_TITLE}
            </p>
            <p className="text-xs text-caption">ลองชี้หรือแตะคำที่มีเส้นประสีแดง</p>
          </div>
          <FontSwitcher />
        </div>
        <TextLayerReader
          tokens={demoText.tokens}
          active={a}
          hinted={hinted}
          fontSizePx={18}
          lineHeight={2}
          open={hover.open}
          leave={hover.leave}
        />
      </div>
      <WordTooltip
        active={a}
        saved={saved}
        onSave={() => a?.result && void save(toVocabItem(a.result, a.sentence, DEMO_TITLE, "19th_century_russian_classic"))}
        onClose={hover.close}
        onEnter={hover.keepOpen}
        onLeave={hover.leave}
      />
    </section>
  );
}
