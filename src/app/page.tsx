import { BookMarked, FileText, Feather } from "lucide-react";
import { InteractiveDemoCard } from "@/components/InteractiveDemoCard";
import { LandingHero } from "@/components/LandingHero";

const FEATURES = [
  { icon: FileText, title: "PDFs and photos", body: "Extract text from PDFs, or read scans and photos with OCR and hover right on the image." },
  { icon: Feather, title: "Context-aware", body: "Whole phrases are translated together, with warnings where a literal reading would mislead." },
  { icon: BookMarked, title: "Your vocabulary", body: "Save words with their original sentence, then search, filter or export them." },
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
            <h2 className="mt-3 font-display text-xl font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-7 text-muted">{body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
