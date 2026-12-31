/** Pre-translated excerpt (Constance Garnett's 1912 translation, public domain): hover costs 0 ms and 0 quota. */
import { findCluster, tokenize } from "./tokenizer";
import type { GlossHit } from "@/hooks/usePageGloss";
import type { TranslationResult } from "@/types/schema";

export const DEMO_TITLE = "The Brothers Karamazov";

export const DEMO_PARAGRAPHS = [
  "Alexey Fyodorovitch Karamazov was the third son of Fyodor Pavlovitch Karamazov, a landowner well known in our district in his own day, and still remembered among us owing to his gloomy and tragic death, which happened thirteen years ago, and which I shall describe in its proper place.",
  "“Above all, don’t lie to yourself. The man who lies to himself and listens to his own lie comes to such a pass that he cannot distinguish the truth within him, or around him, and so loses all respect for himself and for others.”",
];

/** A longer passage for the full reader, so people can try hovering anything. */
export const SAMPLE_PARAGRAPHS = [
  DEMO_PARAGRAPHS[0],
  "For the present I will only say that this “landowner”—for so we used to call him, although he hardly spent a day of his life on his own estate—was a strange type, yet one pretty frequently to be met with, a type abject and vicious and at the same time senseless.",
  DEMO_PARAGRAPHS[1],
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
  entry(0, "landowner", "เจ้าที่ดิน", "นาม", "บอกฐานะของฟีโอดอร์ ผู้เป็นพ่อ", false, {
    eraNote: "ในรัสเซียศตวรรษที่ 19 เจ้าที่ดินคือชนชั้นผู้ดีชนบทที่มีที่ดินและเคยมีทาสติดที่ดิน",
  }),
  entry(0, "well known", "เป็นที่รู้จักกันดี", "คุณศัพท์ประสม", "ขยาย landowner", true),
  entry(0, "in his own day", "ในสมัยที่เขายังมีชีวิตอยู่", "สำนวน (Idiom)", "บอกช่วงเวลาที่ผู้คนรู้จักเขา", true, {
    literalTrap: "ถ้าแปลตรงตัวว่า 'ในวันของเขาเอง' จะผิดความหมาย",
    modernEquivalent: "in his time",
  }),
  entry(0, "owing to", "อันเนื่องมาจาก", "บุพบทวลี", "บอกเหตุที่คนยังจดจำเขา", true, {
    literalTrap: "owing ในที่นี้ไม่เกี่ยวกับการติดหนี้",
    modernEquivalent: "because of",
  }),
  entry(0, "gloomy", "อันมืดมน", "คุณศัพท์", "บรรยายลักษณะการตาย", false),
  entry(0, "I", "ข้าพเจ้า", "สรรพนาม", "ผู้เล่าเรื่องเอ่ยถึงตนเอง", false, {
    pronounNuance: "ผู้เล่าเป็นชาวเมืองที่พูดกับผู้อ่านอย่างเป็นทางการ จึงใช้ 'ข้าพเจ้า' เหมาะกว่า 'ฉัน'",
  }),
  entry(0, "shall describe", "จักได้เล่าถึง", "กริยา", "บอกว่าจะเล่าในภายหลัง", true, {
    eraNote: "shall กับประธาน I เป็นแบบแผนของภาษาเขียนยุคเก่า",
    modernEquivalent: "I will describe",
  }),
  entry(0, "in its proper place", "เมื่อถึงตอนอันควร", "สำนวน", "หมายถึงตำแหน่งที่เหมาะสมในเรื่องเล่า", true, {
    literalTrap: "place ไม่ได้หมายถึงสถานที่ แต่หมายถึงลำดับในเรื่อง",
    modernEquivalent: "when we get to it",
  }),
  entry(1, "Above all", "เหนือสิ่งอื่นใด", "สำนวน (Idiom)", "เน้นว่าคำสอนข้อนี้สำคัญที่สุด", true, {
    literalTrap: "above ไม่ได้แปลว่า 'ข้างบน' ในประโยคนี้",
    modernEquivalent: "most importantly",
  }),
  entry(1, "lie to yourself", "หลอกตัวท่านเอง", "กริยาวลี", "คำเตือนโดยตรงต่อผู้ฟัง", true, {
    pronounNuance: "ผู้พูดคือนักบวชอาวุโสกล่าวกับผู้ใหญ่ที่มาขอคำสอน จึงใช้ 'ท่าน' อย่างสุภาพและเมตตา",
    literalTrap: "lie ที่นี่คือ 'โกหก' ไม่ใช่ 'นอน'",
  }),
  entry(2, "comes to such a pass", "ตกต่ำถึงขั้นที่", "สำนวน (Idiom)", "บอกผลร้ายของการหลอกตัวเอง", true, {
    literalTrap: "pass ไม่ได้แปลว่า 'ผ่าน' แต่คือสภาวะอันเลวร้าย",
    eraNote: "สำนวนเก่า ปัจจุบันพบน้อย",
    modernEquivalent: "gets to the point where",
  }),
  entry(2, "cannot distinguish", "ไม่อาจแยกแยะ", "กริยา", "สิ่งที่เขาสูญเสียไป", true),
  entry(2, "respect", "ความเคารพ", "นาม", "สิ่งที่หมดไปทั้งต่อตนเองและผู้อื่น", false),
];

export const demoHits: ReadonlyMap<number, GlossHit> = (() => {
  const map = new Map<number, GlossHit>();
  for (const e of ENTRIES) {
    const cluster = findCluster(demoText.tokens, e.s, e.result.targetCluster);
    for (const id of cluster) map.set(id, { result: e.result, cluster });
  }
  return map;
})();

export const DEMO_ENTRY_COUNT = ENTRIES.length;
