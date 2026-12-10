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
    <div className="fixed inset-0 z-50 bg-[#1F3D2E]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-card border-2 border-sand rounded-3xl shadow-2xl max-w-md w-full p-7 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {[12, 28, 46, 65, 84].map((left, idx) => (
            <span
              key={left}
              style={{ left: `${left}%`, animationDelay: `${idx * 0.25}s` }}
              className="animate-petal absolute top-0 w-3 h-3 rounded-full bg-sand/75"
            />
          ))}
          {[20, 55, 76].map((left, idx) => (
            <span
              key={`sage-${left}`}
              style={{ left: `${left}%`, animationDelay: `${idx * 0.35 + 0.1}s` }}
              className="animate-petal absolute top-0 w-2.5 h-4 rounded-full bg-moss/55"
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => onAcknowledge(achievement.id)}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-sage-soft text-muted"
          aria-label="Close celebration"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-16 h-16 rounded-2xl bg-sage-soft border border-sand flex items-center justify-center mb-4">
          <Award className="w-8 h-8 text-forest" />
        </div>

        <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-moss font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          Surprise Celebration
        </p>
        <h3 className="font-serif-academic text-3xl font-bold text-forest mb-2">
          {achievement.title}
        </h3>
        <p className="text-sm text-muted leading-relaxed mb-6">
          {achievement.description}
        </p>

        <button
          type="button"
          onClick={() => onAcknowledge(achievement.id)}
          className="btn-moss w-full min-h-[44px] py-2.5 px-5 rounded-xl font-semibold text-sm transition"
        >
          Keep Growing in My Museum
        </button>
      </div>
    </div>
  );
}
