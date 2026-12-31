import type { Metadata, Viewport } from "next";
import { Anuphan, Inter, Lora, Newsreader, Plus_Jakarta_Sans, Sriracha } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { PreferencesProvider } from "@/hooks/useUserPreferences";
import "./globals.css";

// The only two Thai fonts in the app.
const anuphan = Anuphan({ subsets: ["thai", "latin"], variable: "--font-anuphan", display: "swap" });
// To swap in your own handwriting: use next/font/local with the same `variable`.
const sriracha = Sriracha({ subsets: ["thai", "latin"], weight: "400", variable: "--font-sriracha", display: "swap" });

const inter = Inter({ subsets: ["latin"], variable: "--font-en-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-en-jakarta", display: "swap", preload: false });
const lora = Lora({ subsets: ["latin"], variable: "--font-en-lora", display: "swap", preload: false });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-en-newsreader", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "อ่านลึก — อ่านวรรณกรรมอังกฤษ แปลไทยเมื่อชี้",
  description: "อ่าน PDF และรูปหน้าหนังสือ ชี้คำไหนก็แปลไทยตามบริบทและยุคสมัย",
};

export const viewport: Viewport = { themeColor: "#FAF6F0" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const fonts = [anuphan, sriracha, inter, jakarta, lora, newsreader].map((f) => f.variable).join(" ");
  return (
    <html lang="th" className={fonts}>
      <body className="min-h-dvh font-sans">
        <PreferencesProvider>
          <Navbar />
          {children}
        </PreferencesProvider>
      </body>
    </html>
  );
}
