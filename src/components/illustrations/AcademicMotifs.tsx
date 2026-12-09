export function BloomingBrainSVG({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      {/* Left half: engraved anatomical brain hemisphere in warm ivory & antique gold */}
      <path
        d="M58 24 C40 24, 26 36, 25 53 C21 60, 22 72, 29 79 C32 88, 43 93, 55 91 L58 91 Z"
        fill="#241C17"
        stroke="#C9A45C"
        strokeWidth="1.8"
      />
      <path
        d="M55 34 C44 35, 36 42, 36 51 M53 46 C42 46, 33 52, 32 61 M54 58 C43 60, 35 66, 36 74 M55 71 C46 73, 41 79, 43 85"
        stroke="#E7DEC9"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <line x1="58" y1="22" x2="58" y2="95" stroke="#C9A45C" strokeWidth="1.4" strokeDasharray="2 2" />

      {/* Right half: botanical flowers & sage leaves */}
      <path
        d="M62 24 C78 24, 92 36, 94 52 C97 62, 93 76, 84 85 C77 91, 68 92, 62 91"
        stroke="#87A88D"
        strokeWidth="1.5"
        strokeDasharray="3 3"
        fill="rgba(135,168,141,0.12)"
      />
      <ellipse cx="75" cy="40" rx="9" ry="4.5" transform="rotate(-28 75 40)" fill="#6C8E73" opacity="0.9" />
      <ellipse cx="83" cy="68" rx="10" ry="4.5" transform="rotate(24 83 68)" fill="#517158" opacity="0.9" />
      <ellipse cx="72" cy="82" rx="8" ry="4" transform="rotate(-15 72 82)" fill="#87A88D" opacity="0.85" />
      <circle cx="80" cy="52" r="9" fill="#D49A9A" opacity="0.92" />
      <circle cx="80" cy="52" r="4" fill="#F5EFE4" />
      <circle cx="69" cy="64" r="6.5" fill="#C9A45C" opacity="0.92" />
      <circle cx="69" cy="64" r="2.5" fill="#1E1713" />
      <circle cx="67" cy="34" r="5" fill="#E3B5B5" />
      <circle cx="87" cy="42" r="4" fill="#2D231D" stroke="#C9A45C" strokeWidth="1.1" />
    </svg>
  );
}

export function VintageBookStackSVG({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <rect x="16" y="64" width="64" height="12" rx="3" fill="#1C3329" stroke="#C9A45C" strokeWidth="1.3" />
      <line x1="24" y1="70" x2="54" y2="70" stroke="#F5EFE4" strokeWidth="1.3" />
      <rect x="21" y="50" width="56" height="12" rx="3" fill="#4D2B2B" stroke="#D49A9A" strokeWidth="1.3" />
      <line x1="32" y1="56" x2="66" y2="56" stroke="#F5EFE4" strokeWidth="1.3" />
      <rect x="26" y="36" width="46" height="12" rx="3" fill="#2D231D" stroke="#C9A45C" strokeWidth="1.3" />
      <line x1="34" y1="42" x2="58" y2="42" stroke="#C9A45C" strokeWidth="1.3" />
      <path d="M40 34 Q48 22 60 22" stroke="#87A88D" strokeWidth="1.5" fill="none" />
      <circle cx="61" cy="22" r="5" fill="#241C17" stroke="#D49A9A" strokeWidth="1.5" />
      <circle cx="61" cy="22" r="1.8" fill="#C9A45C" />
    </svg>
  );
}

export function LondonArchDivider({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 my-4 text-[#C9A45C] select-none">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#42342B] to-[#C9A45C]/50" />
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-medium text-[#D5C9B4]">
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#C9A45C]" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 7v5l3 2" strokeLinecap="round" />
          <path d="M3 12h2M19 12h2" strokeLinecap="round" />
        </svg>
        {label && <span>{label}</span>}
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#42342B] to-[#C9A45C]/50" />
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
    accent === 'rose' ? '#D49A9A' : accent === 'sage' ? '#87A88D' : '#C9A45C';
  const petalSoft =
    accent === 'rose' ? '#E9C4C4' : accent === 'sage' ? '#B9D0BD' : '#E8CF96';

  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto" fill="none" aria-hidden="true">
      <path d="M34 70 L66 70 L61 88 L39 88 Z" fill="#3B2D24" stroke="#C9A45C" strokeWidth="1.4" />
      <rect x="31" y="65" width="38" height="6" rx="2" fill="#4B392E" stroke="#C9A45C" strokeWidth="1.4" />

      {stage === 'seed' && <ellipse cx="50" cy="61" rx="5" ry="3.5" fill="#C9A45C" />}

      {stage !== 'seed' && (
        <path
          d={stage === 'sprout' ? 'M50 65 Q50 52 50 46' : 'M50 65 Q48 46 50 28'}
          stroke="#87A88D"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}

      {(stage === 'sprout' || stage === 'budding' || stage === 'blooming') && (
        <>
          <ellipse cx="42" cy="52" rx="7" ry="3.5" transform="rotate(-24 42 52)" fill="#87A88D" />
          <ellipse cx="58" cy="49" rx="7" ry="3.5" transform="rotate(24 58 49)" fill="#6B8E71" />
        </>
      )}

      {stage === 'budding' && (
        <circle cx="50" cy="30" r="6" fill={petalSoft} stroke={petalColor} strokeWidth="1.5" />
      )}

      {stage === 'blooming' && (
        <g>
          <ellipse cx="41" cy="38" rx="6" ry="3" transform="rotate(-20 41 38)" fill="#87A88D" />
          <ellipse cx="59" cy="38" rx="6" ry="3" transform="rotate(20 59 38)" fill="#87A88D" />
          <circle cx="50" cy="21" r="7" fill={petalSoft} />
          <circle cx="42" cy="27" r="7" fill={petalColor} opacity="0.92" />
          <circle cx="58" cy="27" r="7" fill={petalColor} opacity="0.92" />
          <circle cx="50" cy="31" r="7" fill={petalSoft} />
          <circle cx="50" cy="26" r="4" fill="#1E1713" stroke="#C9A45C" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
