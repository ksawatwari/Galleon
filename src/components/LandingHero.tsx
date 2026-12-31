import Link from "next/link";

export function LandingHero() {
  return (
    <section className="mx-auto max-w-3xl px-1 py-14 text-center sm:py-20">
      <h1 className="font-display text-balance text-4xl font-semibold leading-[1.12] tracking-tight sm:text-6xl">
        Read any English.
        <br />
        <span className="italic text-crimson">Understand it in Thai.</span>
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-muted sm:text-lg">
        Open a PDF or a photo of a page, then hover any word. Galleon translates idioms, tone and context, from emails and news to
        manuals, research and fiction.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/reader"
          className="rounded-full bg-crimson px-7 py-3.5 font-medium text-card shadow-cta transition hover:-translate-y-0.5 hover:bg-crimson-hover"
        >
          Upload &amp; start reading
        </Link>
        <Link
          href="/vocab"
          className="rounded-full border border-crimson bg-card px-7 py-3.5 font-medium text-crimson transition hover:-translate-y-0.5 hover:bg-tint"
        >
          My vocabulary
        </Link>
      </div>
    </section>
  );
}
