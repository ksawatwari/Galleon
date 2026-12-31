"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Library } from "lucide-react";
import { AuthButton } from "./AuthButton";

const LINKS = [
  { href: "/reader", label: "ห้องอ่าน", icon: BookOpen },
  { href: "/vocab", label: "คลังศัพท์", icon: Library },
];

export function Navbar() {
  const path = usePathname();
  return (
    <header className="border-b border-line bg-paper">
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="font-hand text-2xl text-ink">
          อ่านลึก<span className="text-crimson">.</span>
        </Link>
        <div className="flex gap-1">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm text-muted transition-colors sm:px-3 hover:bg-cream aria-[current=page]:bg-tint aria-[current=page]:text-crimson-deep"
            >
              <Icon size={16} strokeWidth={1.6} aria-hidden />
              {label}
            </Link>
          ))}
          <AuthButton />
        </div>
      </nav>
    </header>
  );
}
