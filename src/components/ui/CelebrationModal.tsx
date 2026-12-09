import { Award, Sparkles, X } from 'lucide-react';
import type { Achievement } from '../../types/database';

export function CelebrationModal({
  achievement,
  onAcknowledge,
}: {
  achievement: Achievement | null;
  onAcknowledge: (achievementId: string) => Promise<void>;
}) {
  if (!achievement) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-[#1E1713] border-2 border-[#C9A45C]/80 rounded-3xl shadow-2xl max-w-md w-full p-7 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {[12, 28, 46, 65, 84].map((left, idx) => (
            <span
              key={left}
              style={{ left: `${left}%`, animationDelay: `${idx * 0.25}s` }}
              className="animate-petal absolute top-0 w-3 h-3 rounded-full bg-[#D49A9A]/60"
            />
          ))}
          {[20, 55, 76].map((left, idx) => (
            <span
              key={`sage-${left}`}
              style={{ left: `${left}%`, animationDelay: `${idx * 0.35 + 0.1}s` }}
              className="animate-petal absolute top-0 w-2.5 h-4 rounded-full bg-[#87A88D]/55"
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => onAcknowledge(achievement.id)}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-[#2D231D] text-[#D5C9B4]"
          aria-label="Close celebration"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#14241D] border border-[#C9A45C] flex items-center justify-center mb-4">
          <Award className="w-8 h-8 text-[#C9A45C]" />
        </div>

        <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#D49A9A] font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          Surprise Celebration
        </p>
        <h3 className="font-serif-academic text-3xl font-bold text-[#F5EFE4] mb-2">
          {achievement.title}
        </h3>
        <p className="text-sm text-[#D5C9B4] leading-relaxed mb-6">
          {achievement.description}
        </p>

        <button
          type="button"
          onClick={() => onAcknowledge(achievement.id)}
          className="w-full min-h-[44px] py-2.5 px-5 rounded-xl bg-[#1C3329] border border-[#C9A45C]/65 text-[#F5EFE4] font-medium text-sm hover:bg-[#274437] transition"
        >
          Keep Growing in My Museum
        </button>
      </div>
    </div>
  );
}
