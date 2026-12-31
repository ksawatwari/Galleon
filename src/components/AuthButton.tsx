"use client";

import { useEffect, useRef, useState } from "react";
import { LogIn, LogOut } from "lucide-react";
import { firebaseEnabled, logOut, signIn, watchUser } from "@/lib/firebase";

export function AuthButton() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const first = useRef<string | null | undefined>(undefined);

  useEffect(
    () =>
      watchUser((user) => {
        const next = user?.email ?? null;
        // reload once on a real change so every store re-reads with the new account
        if (first.current !== undefined && first.current !== next) window.location.reload();
        first.current = next;
        setEmail(next);
      }),
    [],
  );

  if (!firebaseEnabled || email === undefined) return null;
  const Icon = email ? LogOut : LogIn;
  return (
    <button
      type="button"
      title={email ?? "เข้าสู่ระบบด้วย Google"}
      onClick={() => void (email ? logOut() : signIn()).catch(() => setFailed(true))}
      className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-2 text-sm text-muted hover:bg-cream"
    >
      <Icon size={15} strokeWidth={1.6} aria-hidden />
      <span className={email ? "sr-only" : undefined}>{email ? "ออกจากระบบ" : failed ? "ลองอีกครั้ง" : "เข้าสู่ระบบ"}</span>
    </button>
  );
}
