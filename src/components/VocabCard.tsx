import { Trash2, TriangleAlert } from "lucide-react";
import { ERA_LABELS } from "@/lib/eras";
import type { SavedVocabItem } from "@/types/schema";

function Highlighted({ sentence, phrase }: { sentence: string; phrase: string }) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = sentence.split(new RegExp(`(?<![\\p{L}])(${escaped})(?![\\p{L}])`, "iu"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded-md border-b-2 border-crimson bg-tint text-ink">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function VocabCard({ item, onDelete }: { item: SavedVocabItem; onDelete: () => void }) {
  return (
    <article className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 lang="en" className="font-reading text-lg font-semibold">
            {item.targetCluster}
          </h2>
          <p className="text-lg text-crimson-deep">{item.contextualTranslation}</p>
        </div>
        <button type="button" onClick={onDelete} aria-label={`Delete ${item.targetCluster}`} className="p-1.5 text-caption hover:text-crimson">
          <Trash2 size={16} strokeWidth={1.6} />
        </button>
      </div>
      <p className="mt-1">
        <span className="rounded-full bg-cream px-2 py-0.5 text-xs text-muted">{item.grammarRole}</span>
      </p>
      {item.literalTrap && (
        <p className="mt-3 flex gap-2 rounded-xl bg-tint p-2.5 text-sm text-crimson-deep">
          <TriangleAlert size={15} strokeWidth={1.7} className="mt-0.5 shrink-0" aria-hidden />
          {item.literalTrap}
        </p>
      )}
      {item.pronounNuance && <p className="mt-3 text-sm leading-relaxed text-muted">{item.pronounNuance}</p>}
      <blockquote lang="en" className="mt-3 border-l-2 border-line pl-3 font-reading text-sm leading-7 text-muted">
        <Highlighted sentence={item.sourceSentence} phrase={item.targetCluster} />
      </blockquote>
      <p className="mt-auto pt-3 text-xs text-caption">
        {item.bookTitle} · {ERA_LABELS[item.eraPreset]}
      </p>
    </article>
  );
}
