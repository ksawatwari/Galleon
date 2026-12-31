"use client";

import { useEffect, useRef, useState } from "react";
import { LogIn, LogOut } from "lucide-react";
import { firebaseEnabled, logOut, signIn, watchUser } from "@/lib/firebase";

/** Turns a Firebase error code into the thing the site owner has to fix. */
function explain(code: string): string {
  const host = window.location.hostname;
  if (code === "auth/unauthorized-domain") return `Add ${host} in Firebase > Authentication > Settings > Authorized domains`;
  if (code === "auth/popup-blocked") return "Your browser blocked the pop-up. Allow it in the address bar and try again.";
  if (code === "auth/operation-not-allowed" || code === "auth/configuration-not-found")
    return "Enable Google in Firebase > Authentication > Sign-in method (same project as your Vercel values).";
  if (code.startsWith("auth/api-key") || code === "auth/invalid-api-key")
    return "NEXT_PUBLIC_FIREBASE_API_KEY in Vercel is wrong. Fix it, then redeploy.";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request")
    return "The sign-in window closed. Try again; if it closes by itself, check AUTH_DOMAIN in Vercel.";
  return "Check the Firebase values in Vercel, then redeploy.";
}

export function AuthButton() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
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
  const toggle = () => {
    setError(null);
    void (email ? logOut() : signIn()).catch((err: unknown) => {
      console.error(err);
      setError((err as { code?: string }).code ?? "unknown");
    });
  };

  return (
    <div className="relative">
      <button
        type="button"
        title={email ?? "Sign in with Google"}
        onClick={toggle}
        className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-2 text-sm text-muted hover:bg-cream"
      >
        <Icon size={15} strokeWidth={1.6} aria-hidden />
        <span className={email ? "sr-only" : undefined}>{email ? "Sign out" : "Sign in"}</span>
      </button>
      {error && (
        <div role="alert" className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-line bg-card p-3 text-sm shadow-float">
          <p className="text-crimson-deep">{explain(error)}</p>
          <p className="mt-1 break-all text-xs text-caption">{error}</p>
          <button type="button" onClick={() => setError(null)} className="mt-2 text-xs text-muted underline">
            Close
          </button>
        </div>
      )}
    </div>
  );
}
