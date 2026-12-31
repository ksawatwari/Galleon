import { BookMarked, FileText, Feather } from "lucide-react";
import { InteractiveDemoCard } from "@/components/InteractiveDemoCard";
import { LandingHero } from "@/components/LandingHero";

const FEATURES = [
  { icon: FileText, title: "PDF และหน้าสแกน", body: "ดึงข้อความจาก PDF หรืออ่านรูปถ่ายด้วย OCR แล้ววางจุดชี้ตรงคำบนภาพจริง" },
  { icon: Feather, title: "แปลตามบริบทและยุค", body: "จับสำนวนทั้งวลี เตือนคำที่แปลตรงตัวแล้วผิด และเลือกสรรพนามไทยให้เข้ากับตัวละคร" },
  { icon: BookMarked, title: "คลังศัพท์จากเล่มของคุณ", body: "เก็บคำพร้อมประโยคต้นฉบับ ค้นและกรองตามหนังสือหรือยุคสมัยได้" },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
      <LandingHero />
      <InteractiveDemoCard />
      <section className="mt-14 grid gap-4 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <article key={title} className="rounded-2xl border border-line bg-card p-5">
            <Icon size={22} strokeWidth={1.5} className="text-crimson" aria-hidden />
            <h2 className="mt-3 font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-7 text-muted">{body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
