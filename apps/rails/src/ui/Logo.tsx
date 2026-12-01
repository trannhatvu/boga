/**
 * The Rails logo: a locomotive on a stretch of track above the name. Drawn in SVG and CSS so
 * it needs no image files and scales cleanly.
 */
export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const scale = size === 'lg' ? 1.6 : size === 'sm' ? 0.55 : 1;
  return (
    <div className="inline-flex flex-col items-center leading-none select-none" style={{ gap: 4 * scale }} aria-label="Rails">
      <svg width={120 * scale} height={48 * scale} viewBox="0 0 120 48" aria-hidden>
        {/* smoke */}
        <circle cx="30" cy="9" r="5" fill="#efe3c6" opacity="0.9" />
        <circle cx="38" cy="5" r="4" fill="#efe3c6" opacity="0.7" />
        <circle cx="45" cy="3" r="3" fill="#efe3c6" opacity="0.5" />
        {/* boiler, chimney, cab */}
        <rect x="22" y="12" width="7" height="9" rx="1.5" fill="#2b2118" />
        <rect x="14" y="19" width="56" height="17" rx="5" fill="#2f6b9a" />
        <rect x="54" y="9" width="22" height="27" rx="3" fill="#b8372c" />
        <rect x="58" y="13" width="10" height="9" rx="1.5" fill="#f0dca4" />
        <rect x="50" y="6" width="30" height="5" rx="2" fill="#5e1f18" />
        <circle cx="16" cy="27" r="4" fill="#e3c27a" />
        {/* wheels */}
        <circle cx="28" cy="38" r="7" fill="#2b2118" stroke="#c8a04b" strokeWidth="2" />
        <circle cx="46" cy="38" r="7" fill="#2b2118" stroke="#c8a04b" strokeWidth="2" />
        <circle cx="66" cy="38" r="7" fill="#2b2118" stroke="#c8a04b" strokeWidth="2" />
        {/* track */}
        <rect x="4" y="46" width="112" height="2" rx="1" fill="#8a6a2c" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={8 + i * 9.5} y="44" width="3" height="4" fill="#5a4128" />
        ))}
      </svg>
      <span
        className="font-extrabold uppercase text-amber-300"
        style={{ fontSize: 34 * scale, letterSpacing: `${0.18 * scale}em`, paddingLeft: `${0.18 * scale}em`, textShadow: '0 2px 0 #6e5220', fontFamily: 'var(--font-display)' }}
      >
        Rails
      </span>
    </div>
  );
}
