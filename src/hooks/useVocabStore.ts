"use client";

import { useCallback, useEffect, useState } from "react";
import { storage } from "@/lib/storage";
import { hash } from "@/lib/translationCache";
import type { EraTonePreset, SavedVocabItem, TranslationResult } from "@/types/schema";

export const vocabId = (cluster: string, sentence: string) => hash(`${cluster.toLowerCase()}|${sentence}`);

export function toVocabItem(r: TranslationResult, sourceSentence: string, bookTitle: string, eraPreset: EraTonePreset): SavedVocabItem {
  return {
    id: vocabId(r.targetCluster, sourceSentence),
    targetCluster: r.targetCluster,
    contextualTranslation: r.contextualTranslation,
    grammarRole: r.grammarRole,
    literalTrap: r.literalTrap,
    pronounNuance: r.pronounNuance,
    eraNote: r.eraNote,
    modernEquivalent: r.modernEquivalent,
    sourceSentence,
    bookTitle,
    eraPreset,
    isIdiomOrPhrase: r.isIdiomOrPhrase,
    createdAt: Date.now(),
  };
}

export function useVocabStore() {
  const [items, setItems] = useState<SavedVocabItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void storage.listVocab().then((v) => {
      setItems(v);
      setLoading(false);
    });
  }, []);

  const save = useCallback(async (item: SavedVocabItem) => {
    setItems((all) => [item, ...all.filter((v) => v.id !== item.id)]);
    await storage.saveVocab(item);
  }, []);

  const remove = useCallback(async (id: string) => {
    setItems((all) => all.filter((v) => v.id !== id));
    await storage.removeVocab(id);
  }, []);

  return { items, loading, save, remove };
}
