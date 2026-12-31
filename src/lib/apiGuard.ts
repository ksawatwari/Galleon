import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

const hits = new Map<string, number[]>();
const PER_MINUTE = 30;
const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

const deny = (code: string, status: number) => Response.json({ code }, { status });

/** Only the Google accounts listed in ALLOWED_EMAILS may use the translator. */
async function checkOwner(req: Request): Promise<Response | null> {
  const allowed = (process.env.ALLOWED_EMAILS ?? "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  // fail closed on the public deployment: a missing setting must not open the quota to everyone
  if (!allowed.length || !projectId) return process.env.VERCEL_ENV ? deny("setup", 503) : null;
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return deny("signin", 401);
  try {
    const { payload } = await jwtVerify(token, googleKeys, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ["RS256"],
    });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    return payload.email_verified === true && allowed.includes(email) ? null : deny("forbidden", 403);
  } catch {
    return deny("signin", 401);
  }
}

export async function guard(req: Request): Promise<Response | null> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= PER_MINUTE) return Response.json({ code: "rate_limited", retryAfterSec: 30 }, { status: 429 });
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return checkOwner(req);
}
