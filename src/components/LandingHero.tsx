import Link from "next/link";

export function LandingHero() {
  return (
    <section className="mx-auto max-w-2xl px-1 py-14 text-center sm:py-20">
      <h1 className="font-hand text-4xl leading-[1.5] sm:text-6xl sm:leading-[1.45]">
        อ่านวรรณกรรมอังกฤษ
        <br />
        <span className="text-crimson">ให้ลึกถึงความหมาย</span>
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-base leading-8 text-muted sm:text-lg">
        เปิด PDF หรือรูปถ่ายหน้าหนังสือ แล้วชี้คำไหนก็ได้ รับคำแปลไทยที่เข้าใจทั้งสำนวน บริบท น้ำเสียงตัวละคร และยุคสมัยของเรื่อง
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/reader"
          className="rounded-full bg-crimson px-7 py-3.5 font-medium text-card shadow-cta transition hover:-translate-y-0.5 hover:bg-crimson-hover"
        >
          เริ่มอ่าน &amp; อัปโหลดไฟล์
        </Link>
        <Link
          href="/vocab"
          className="rounded-full border border-crimson bg-card px-7 py-3.5 font-medium text-crimson transition hover:-translate-y-0.5 hover:bg-tint"
        >
          คลังคำศัพท์ของฉัน
        </Link>
      </div>
    </section>
  );
}
