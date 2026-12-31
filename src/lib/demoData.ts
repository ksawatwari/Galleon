/** Pre-translated sample: hovering it costs 0 ms and 0 quota. */
import { findCluster, tokenize } from "./tokenizer";
import type { GlossHit } from "@/hooks/usePageGloss";
import type { TranslationResult } from "@/types/schema";

export const DEMO_TITLE = "Galleon sample";

export const DEMO_PARAGRAPHS = [
  "Thanks for the heads-up. We are running behind schedule, so let’s touch base on Friday.",
  "The central bank is expected to hold rates steady, although economists are by no means certain.",
  "To get started, plug in the device and wait until the light stops blinking.",
];

/** A longer passage for the full reader, so people can try hovering anything. */
export const SAMPLE_PARAGRAPHS = [
  ...DEMO_PARAGRAPHS,
  "Researchers found that a short walk can take the edge off a stressful day. The effect was modest, but it held up across every age group.",
  "“I was taken aback,” she said. “I had taken it for granted that the old shop would always be there.”",
];

export const demoText = tokenize(DEMO_PARAGRAPHS);

type Extra = Partial<Pick<TranslationResult, "literalTrap" | "pronounNuance" | "eraNote" | "modernEquivalent">>;

function entry(s: number, w: string, th: string, role: string, breakdown: string, phrase: boolean, extra: Extra = {}) {
  return {
    s,
    result: {
      targetCluster: w,
      contextualTranslation: th,
      grammarRole: role,
      contextBreakdown: breakdown,
      isIdiomOrPhrase: phrase,
      cannotTranslateAlone: phrase,
      literalTrap: null,
      pronounNuance: null,
      eraNote: null,
      modernEquivalent: null,
      ...extra,
    } satisfies TranslationResult,
  };
}

const ENTRIES = [
  entry(0, "heads-up", "การแจ้งเตือนล่วงหน้า", "สำนวน", "ขอบคุณที่บอกให้รู้ก่อน", true, {
    literalTrap: "ไม่ได้แปลว่า 'เงยหัวขึ้น'",
  }),
  entry(1, "We", "พวกเรา", "สรรพนาม", "ผู้เขียนหมายถึงทีมงาน", false, {
    pronounNuance: "เป็นอีเมลงาน ใช้ 'พวกเรา' หรือ 'ทีมเรา' ได้",
  }),
  entry(1, "running behind schedule", "ล่าช้ากว่ากำหนด", "กริยาวลี", "บอกสถานะของงาน", true, {
    literalTrap: "running ที่นี่ไม่เกี่ยวกับการวิ่ง",
  }),
  entry(1, "touch base", "คุยอัปเดตกันสั้น ๆ", "สำนวน", "นัดคุยความคืบหน้า", true, {
    literalTrap: "ไม่ได้แปลว่า 'แตะฐาน'",
  }),
  entry(2, "central bank", "ธนาคารกลาง", "นาม", "หน่วยงานที่กำหนดดอกเบี้ย", true),
  entry(2, "hold rates steady", "คงอัตราดอกเบี้ย", "กริยาวลี", "ภาษาข่าวเศรษฐกิจ", true, {
    literalTrap: "rates ในบริบทนี้คืออัตราดอกเบี้ย",
  }),
  entry(2, "by no means", "ไม่...แต่อย่างใด", "สำนวน", "ปฏิเสธอย่างหนักแน่น", true, {
    literalTrap: "means ที่นี่ไม่ใช่ 'วิธีการ'",
    modernEquivalent: "not at all",
  }),
  entry(3, "To get started", "ในการเริ่มใช้งาน", "วลี", "ขึ้นต้นคำแนะนำในคู่มือ", true),
  entry(3, "plug in", "เสียบปลั๊ก", "กริยาวลี", "ขั้นตอนแรก", true),
  entry(3, "blinking", "กะพริบ", "กริยา", "อาการของไฟสถานะ", false),
];

export const demoHits: ReadonlyMap<number, GlossHit> = (() => {
  const map = new Map<number, GlossHit>();
  for (const e of ENTRIES) {
    const cluster = findCluster(demoText.tokens, e.s, e.result.targetCluster);
    for (const id of cluster) map.set(id, { result: e.result, cluster });
  }
  return map;
})();
