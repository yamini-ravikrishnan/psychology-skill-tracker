export function BloomingBrainSVG({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      {/* Left half: engraved anatomical brain hemisphere in deep forest & sand beige */}
      <path
        d="M58 24 C40 24, 26 36, 25 53 C21 60, 22 72, 29 79 C32 88, 43 93, 55 91 L58 91 Z"
        fill="#F7F6F0"
        stroke="#1F3D2E"
        strokeWidth="1.9"
      />
      <path
        d="M55 34 C44 35, 36 42, 36 51 M53 46 C42 46, 33 52, 32 61 M54 58 C43 60, 35 66, 36 74 M55 71 C46 73, 41 79, 43 85"
        stroke="#6F7F4E"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line x1="58" y1="22" x2="58" y2="95" stroke="#DCCBA3" strokeWidth="1.6" strokeDasharray="2 2" />

      {/* Right half: botanical flowers & moss/sage leaves */}
      <path
        d="M62 24 C78 24, 92 36, 94 52 C97 62, 93 76, 84 85 C77 91, 68 92, 62 91"
        stroke="#6F7F4E"
        strokeWidth="1.5"
        strokeDasharray="3 3"
        fill="rgba(178,185,172,0.22)"
      />
      <ellipse cx="75" cy="40" rx="9" ry="4.5" transform="rotate(-28 75 40)" fill="#6F7F4E" opacity="0.92" />
      <ellipse cx="83" cy="68" rx="10" ry="4.5" transform="rotate(24 83 68)" fill="#1F3D2E" opacity="0.88" />
      <ellipse cx="72" cy="82" rx="8" ry="4" transform="rotate(-15 72 82)" fill="#B2B9AC" opacity="0.95" />
      <circle cx="80" cy="52" r="9" fill="#DCCBA3" />
      <circle cx="80" cy="52" r="4" fill="#FFFFFF" stroke="#1F3D2E" strokeWidth="1" />
      <circle cx="69" cy="64" r="6.5" fill="#6F7F4E" />
      <circle cx="69" cy="64" r="2.5" fill="#F7F6F0" />
      <circle cx="67" cy="34" r="5" fill="#B2B9AC" />
      <circle cx="87" cy="42" r="4" fill="#FFFFFF" stroke="#6F7F4E" strokeWidth="1.3" />
    </svg>
  );
}

export function VintageBookStackSVG({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <rect x="16" y="64" width="64" height="12" rx="3" fill="#1F3D2E" stroke="#6F7F4E" strokeWidth="1.3" />
      <line x1="24" y1="70" x2="54" y2="70" stroke="#F7F6F0" strokeWidth="1.3" />
      <rect x="21" y="50" width="56" height="12" rx="3" fill="#6F7F4E" stroke="#1F3D2E" strokeWidth="1.3" />
      <line x1="32" y1="56" x2="66" y2="56" stroke="#F7F6F0" strokeWidth="1.3" />
      <rect x="26" y="36" width="46" height="12" rx="3" fill="#DCCBA3" stroke="#68736A" strokeWidth="1.3" />
      <line x1="34" y1="42" x2="58" y2="42" stroke="#1F3D2E" strokeWidth="1.3" />
      <path d="M40 34 Q48 22 60 22" stroke="#6F7F4E" strokeWidth="1.5" fill="none" />
      <circle cx="61" cy="22" r="5" fill="#FFFFFF" stroke="#6F7F4E" strokeWidth="1.5" />
      <circle cx="61" cy="22" r="1.8" fill="#1F3D2E" />
    </svg>
  );
}

export function LondonArchDivider({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 my-4 text-moss select-none">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-line to-sage-mist" />
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-medium text-muted">
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-moss" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 7v5l3 2" strokeLinecap="round" />
          <path d="M3 12h2M19 12h2" strokeLinecap="round" />
        </svg>
        {label && <span>{label}</span>}
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-line to-sage-mist" />
    </div>
  );
}

export function BotanicalPlantSVG({
  stage,
  accent,
}: {
  stage: 'seed' | 'sprout' | 'budding' | 'blooming';
  accent: 'rose' | 'sage' | 'gold';
}) {
  const petalColor =
    accent === 'rose' ? '#B98C78' : accent === 'sage' ? '#6F7F4E' : '#C8AE74';
  const petalSoft =
    accent === 'rose' ? '#E4CFC2' : accent === 'sage' ? '#B2B9AC' : '#DCCBA3';

  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto" fill="none" aria-hidden="true">
      <path d="M34 70 L66 70 L61 88 L39 88 Z" fill="#DCCBA3" stroke="#68736A" strokeWidth="1.4" />
      <rect x="31" y="65" width="38" height="6" rx="2" fill="#EDE1C3" stroke="#68736A" strokeWidth="1.4" />

      {stage === 'seed' && <ellipse cx="50" cy="61" rx="5" ry="3.5" fill="#6F7F4E" />}

      {stage !== 'seed' && (
        <path
          d={stage === 'sprout' ? 'M50 65 Q50 52 50 46' : 'M50 65 Q48 46 50 28'}
          stroke="#1F3D2E"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}

      {(stage === 'sprout' || stage === 'budding' || stage === 'blooming') && (
        <>
          <ellipse cx="42" cy="52" rx="7" ry="3.5" transform="rotate(-24 42 52)" fill="#6F7F4E" />
          <ellipse cx="58" cy="49" rx="7" ry="3.5" transform="rotate(24 58 49)" fill="#1F3D2E" />
        </>
      )}

      {stage === 'budding' && (
        <circle cx="50" cy="30" r="6" fill={petalSoft} stroke={petalColor} strokeWidth="1.5" />
      )}

      {stage === 'blooming' && (
        <g>
          <ellipse cx="41" cy="38" rx="6" ry="3" transform="rotate(-20 41 38)" fill="#6F7F4E" />
          <ellipse cx="59" cy="38" rx="6" ry="3" transform="rotate(20 59 38)" fill="#6F7F4E" />
          <circle cx="50" cy="21" r="7" fill={petalSoft} />
          <circle cx="42" cy="27" r="7" fill={petalColor} opacity="0.92" />
          <circle cx="58" cy="27" r="7" fill={petalColor} opacity="0.92" />
          <circle cx="50" cy="31" r="7" fill={petalSoft} />
          <circle cx="50" cy="26" r="4" fill="#FFFFFF" stroke="#1F3D2E" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
