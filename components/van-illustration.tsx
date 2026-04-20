// Side-profile illustration of the Mercedes eSprinter (high-roof long-wheelbase)
// Uses currentColor so it adapts to both light and dark mode automatically.

interface Props {
  className?: string;
}

export function VanIllustration({ className }: Props) {
  return (
    <svg
      viewBox="0 0 300 105"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse cx="150" cy="103" rx="128" ry="4" fill="currentColor" opacity="0.06" />

      {/* ── Body ───────────────────────────────────────────────────────────── */}
      {/* High-roof cargo section */}
      <rect x="12" y="10" width="208" height="72" rx="5" fill="currentColor" opacity="0.10" />
      <rect x="12" y="10" width="208" height="72" rx="5" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.20" />

      {/* Cab section (front, right side) — slightly lower roof */}
      <path
        d="M220 26 L220 82 L284 82 L284 38 Q282 24 268 22 L234 22 Q220 22 220 26 Z"
        fill="currentColor" opacity="0.10"
        stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.20"
      />

      {/* ── Glazing ────────────────────────────────────────────────────────── */}
      {/* Windshield */}
      <path
        d="M226 28 L226 76 L278 76 L278 40 Q276 27 263 26 L236 26 Q226 26 226 28 Z"
        fill="currentColor" opacity="0.18"
      />

      {/* Cargo side windows */}
      <rect x="22"  y="17" width="30" height="22" rx="3" fill="currentColor" opacity="0.16" />
      <rect x="60"  y="17" width="30" height="22" rx="3" fill="currentColor" opacity="0.16" />
      <rect x="98"  y="17" width="30" height="22" rx="3" fill="currentColor" opacity="0.16" />

      {/* ── Body seams ─────────────────────────────────────────────────────── */}
      {/* Sliding door channel */}
      <line x1="150" y1="10" x2="150" y2="82" stroke="currentColor" strokeWidth="1" strokeOpacity="0.14" />
      {/* Rear loading doors */}
      <line x1="220" y1="10" x2="220" y2="82" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.18" />
      {/* Centre door split */}
      <line x1="186" y1="36" x2="186" y2="82" stroke="currentColor" strokeWidth="1" strokeOpacity="0.12" strokeDasharray="2 3" />

      {/* ── Lights ─────────────────────────────────────────────────────────── */}
      {/* Tail light (rear left) */}
      <rect x="10"  y="32" width="4" height="18" rx="2" fill="currentColor" opacity="0.35" />
      {/* Headlight (front right) */}
      <rect x="282" y="32" width="4" height="16" rx="2" fill="currentColor" opacity="0.35" />
      {/* DRL stripe at front */}
      <rect x="284" y="50" width="3" height="5"  rx="1.5" fill="currentColor" opacity="0.25" />

      {/* ── Door handles ───────────────────────────────────────────────────── */}
      <rect x="144" y="52" width="9" height="3" rx="1.5" fill="currentColor" opacity="0.30" />
      <rect x="211" y="52" width="9" height="3" rx="1.5" fill="currentColor" opacity="0.30" />

      {/* ── Bumpers ────────────────────────────────────────────────────────── */}
      <rect x="9"   y="77" width="6"  height="9" rx="2" fill="currentColor" opacity="0.20" />
      <rect x="283" y="76" width="5"  height="9" rx="2" fill="currentColor" opacity="0.20" />

      {/* eSprinter charging port (front lower-left of cab) */}
      <rect x="274" y="62" width="6" height="8" rx="1.5" fill="currentColor" opacity="0.25" />

      {/* ── Mercedes three-pointed star ────────────────────────────────────── */}
      <circle cx="281" cy="70" r="5.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.40" />
      {/* Top arm */}
      <line x1="281" y1="64.5" x2="281" y2="70" stroke="currentColor" strokeWidth="1" strokeOpacity="0.40" />
      {/* Bottom-left arm */}
      <line x1="281" y1="70" x2="276.2" y2="72.8" stroke="currentColor" strokeWidth="1" strokeOpacity="0.40" />
      {/* Bottom-right arm */}
      <line x1="281" y1="70" x2="285.8" y2="72.8" stroke="currentColor" strokeWidth="1" strokeOpacity="0.40" />

      {/* ── Wheels ─────────────────────────────────────────────────────────── */}
      {/* Rear wheel arch */}
      <path d="M35 82 Q58 68 81 82" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.25" fill="none" />
      {/* Front wheel arch */}
      <path d="M224 82 Q247 68 270 82" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.25" fill="none" />

      {/* Rear wheel */}
      <circle cx="58"  cy="92" r="16" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.22" />
      <circle cx="58"  cy="92" r="8"  fill="currentColor" opacity="0.16" />
      <circle cx="58"  cy="92" r="3"  fill="currentColor" opacity="0.25" />

      {/* Front wheel */}
      <circle cx="247" cy="92" r="16" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.22" />
      <circle cx="247" cy="92" r="8"  fill="currentColor" opacity="0.16" />
      <circle cx="247" cy="92" r="3"  fill="currentColor" opacity="0.25" />

      {/* Roof rail (eSprinter has roof rails) */}
      <rect x="14" y="8" width="204" height="3" rx="1.5" fill="currentColor" opacity="0.09" />
    </svg>
  );
}
