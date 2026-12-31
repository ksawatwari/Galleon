/** Original sail-and-hull mark with the Galleon wordmark. */
export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-7 text-crimson" fill="currentColor" aria-hidden>
        <path d="M15 3c6 4 9 9 9 16h-9V3Z" />
        <path d="M13 8c-4 3-6 7-6 11h6V8Z" opacity="0.55" />
        <path d="M4 22h24c-2 4-5 6-9 6h-6c-4 0-7-2-9-6Z" />
      </svg>
      <span className="font-display text-[1.7rem] font-bold italic leading-none tracking-tight text-ink">Galleon</span>
    </span>
  );
}
