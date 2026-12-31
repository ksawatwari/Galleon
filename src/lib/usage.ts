/** Counts API calls made from this browser. Gemini resets daily quota at midnight Pacific. */
const KEY = "literary_usage_v1";
export const USAGE_EVENT = "literary-usage";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

export function readUsage(): number {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as { day?: string; count?: number };
    return v.day === today() ? (v.count ?? 0) : 0;
  } catch {
    return 0;
  }
}

export function bumpUsage(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ day: today(), count: readUsage() + 1 }));
    window.dispatchEvent(new Event(USAGE_EVENT));
  } catch {
    /* counter is informational only */
  }
}
