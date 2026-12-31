import type { Metadata, Viewport } from "next";
import { Anuphan, Inter, Lora, Newsreader, Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { PreferencesProvider } from "@/hooks/useUserPreferences";
import "./globals.css";

// Anuphan is the Thai face used for translations; Fraunces is for the wordmark and headings.
const anuphan = Anuphan({ subsets: ["thai", "latin"], variable: "--font-anuphan", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-fraunces", display: "swap" });

const inter = Inter({ subsets: ["latin"], variable: "--font-en-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-en-jakarta", display: "swap", preload: false });
const lora = Lora({ subsets: ["latin"], variable: "--font-en-lora", display: "swap", preload: false });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-en-newsreader", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Galleon: read any English, understand it in Thai",
  description: "Hover any word in a PDF or photo to get a context-aware Thai translation.",
};

export const viewport: Viewport = { themeColor: "#FAF6F0" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const fonts = [anuphan, fraunces, inter, jakarta, lora, newsreader].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={fonts}>
      <body className="min-h-dvh font-sans">
        <PreferencesProvider>
          <Navbar />
          {children}
        </PreferencesProvider>
      </body>
    </html>
  );
}
