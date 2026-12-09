export interface MilestoneInputs {
  completedSessions: number;
  verifiedPracticals: number;
  submittedPracticals: number;
  capturedMemories: number;
  dailyLogsCount: number;
}

export interface ScholarLevel {
  level: number;
  title: string;
  subtitle: string;
  points: number;
  nextThreshold: number | null;
  progressPercent: number;
}

export interface GardenPlant {
  id: string;
  name: string;
  botanicalName: string;
  unlockRequirement: string;
  unlocked: boolean;
  bloomStage: 'seed' | 'sprout' | 'budding' | 'blooming';
  accent: 'rose' | 'sage' | 'gold';
}

const LEVELS = [
  { level: 1, title: 'Curious Observer', subtitle: 'Beginning the foundations of psychological inquiry', minPoints: 0 },
  { level: 2, title: 'Field Chronicler', subtitle: 'Cultivating daily observation and empirical reflection', minPoints: 120 },
  { level: 3, title: 'Research Apprentice', subtitle: 'Completing sessions and submitting Stage 1 practicals', minPoints: 300 },
  { level: 4, title: 'Verified Practitioner', subtitle: 'Earning Stage 2 professor verification on applied work', minPoints: 550 },
  { level: 5, title: 'Integrative Scholar', subtitle: 'Connecting mind, brain, development, and society', minPoints: 850 },
  { level: 6, title: 'Psychology Fellow', subtitle: 'Mastery across the 6 Foundations and 24 Sessions', minPoints: 1200 },
] as const;

/**
 * Computes scholar level strictly from genuine academic progress:
 * - Professor-verified practicals carry the highest weight (60 pts)
 * - Completed syllabus sessions (25 pts)
 * - Captured weekly memories (30 pts)
 * - Daily learning logs (10 pts, capped against spam at 400 pts)
 */
export function calculateScholarLevel(inputs: MilestoneInputs): ScholarLevel {
  const logPoints = Math.min(inputs.dailyLogsCount, 40) * 10;
  const points =
    inputs.verifiedPracticals * 60 +
    inputs.completedSessions * 25 +
    inputs.capturedMemories * 30 +
    inputs.submittedPracticals * 10 +
    logPoints;

  let currentIndex = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].minPoints) currentIndex = i;
  }

  const current = LEVELS[currentIndex];
  const next = LEVELS[currentIndex + 1] ?? null;

  const progressPercent = next
    ? Math.min(
        100,
        Math.round(((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100)
      )
    : 100;

  return {
    level: current.level,
    title: current.title,
    subtitle: current.subtitle,
    points,
    nextThreshold: next ? next.minPoints : null,
    progressPercent,
  };
}

export function computeGardenFlora(inputs: MilestoneInputs): GardenPlant[] {
  return [
    {
      id: 'english-rose',
      name: 'Wundt Heritage Rose',
      botanicalName: 'Rosa gallica',
      unlockRequirement: 'Begin with 1 daily log or 1 completed session',
      unlocked: inputs.dailyLogsCount >= 1 || inputs.completedSessions >= 1,
      bloomStage:
        inputs.completedSessions >= 4 ? 'blooming' : inputs.completedSessions >= 2 ? 'budding' : inputs.dailyLogsCount >= 1 ? 'sprout' : 'seed',
      accent: 'rose',
    },
    {
      id: 'sage-herb',
      name: 'Cognitive Sage',
      botanicalName: 'Salvia officinalis',
      unlockRequirement: 'Complete 4 syllabus sessions',
      unlocked: inputs.completedSessions >= 4,
      bloomStage:
        inputs.completedSessions >= 10 ? 'blooming' : inputs.completedSessions >= 6 ? 'budding' : inputs.completedSessions >= 4 ? 'sprout' : 'seed',
      accent: 'sage',
    },
    {
      id: 'magnolia',
      name: 'Empirical Magnolia',
      botanicalName: 'Magnolia soulangeana',
      unlockRequirement: 'Earn 1 Stage 2 Professor-Verified Practical',
      unlocked: inputs.verifiedPracticals >= 1,
      bloomStage:
        inputs.verifiedPracticals >= 5 ? 'blooming' : inputs.verifiedPracticals >= 3 ? 'budding' : inputs.verifiedPracticals >= 1 ? 'sprout' : 'seed',
      accent: 'rose',
    },
    {
      id: 'lavender',
      name: 'Mindful Lavender',
      botanicalName: 'Lavandula angustifolia',
      unlockRequirement: 'Capture 3 Weekly Memory pages',
      unlocked: inputs.capturedMemories >= 3,
      bloomStage:
        inputs.capturedMemories >= 8 ? 'blooming' : inputs.capturedMemories >= 5 ? 'budding' : inputs.capturedMemories >= 3 ? 'sprout' : 'seed',
      accent: 'sage',
    },
    {
      id: 'marigold',
      name: 'Antique Gold Marigold',
      botanicalName: 'Calendula officinalis',
      unlockRequirement: 'Write 12 Daily Learning Logs',
      unlocked: inputs.dailyLogsCount >= 12,
      bloomStage:
        inputs.dailyLogsCount >= 24 ? 'blooming' : inputs.dailyLogsCount >= 18 ? 'budding' : inputs.dailyLogsCount >= 12 ? 'sprout' : 'seed',
      accent: 'gold',
    },
    {
      id: 'lotus-crown',
      name: 'Integrative Crown Blossom',
      botanicalName: 'Nelumbo akademia',
      unlockRequirement: 'Complete 18+ sessions and 6+ verified practicals',
      unlocked: inputs.completedSessions >= 18 && inputs.verifiedPracticals >= 6,
      bloomStage:
        inputs.completedSessions >= 24 && inputs.verifiedPracticals >= 12
          ? 'blooming'
          : inputs.completedSessions >= 18 && inputs.verifiedPracticals >= 6
            ? 'budding'
            : 'seed',
      accent: 'gold',
    },
  ];
}
