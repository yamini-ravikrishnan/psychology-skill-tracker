import { describe, expect, it } from 'vitest';
import { calculateScholarLevel, computeGardenFlora } from '../levels';

describe('calculateScholarLevel', () => {
  it('starts at Level 1 Curious Observer with 0 milestones', () => {
    const res = calculateScholarLevel({
      completedSessions: 0,
      verifiedPracticals: 0,
      submittedPracticals: 0,
      capturedMemories: 0,
      dailyLogsCount: 0,
    });
    expect(res.level).toBe(1);
    expect(res.title).toBe('Curious Observer');
    expect(res.points).toBe(0);
  });

  it('caps daily log points to prevent click-farming inflation', () => {
    const res = calculateScholarLevel({
      completedSessions: 0,
      verifiedPracticals: 0,
      submittedPracticals: 0,
      capturedMemories: 0,
      dailyLogsCount: 200,
    });
    // Capped at 40 logs * 10 = 400 pts (Level 3)
    expect(res.points).toBe(400);
    expect(res.level).toBe(3);
  });

  it('reaches Level 6 Psychology Fellow with full verified mastery', () => {
    const res = calculateScholarLevel({
      completedSessions: 24,
      verifiedPracticals: 12,
      submittedPracticals: 12,
      capturedMemories: 12,
      dailyLogsCount: 24,
    });
    expect(res.level).toBe(6);
    expect(res.title).toBe('Psychology Fellow');
    expect(res.nextThreshold).toBeNull();
    expect(res.progressPercent).toBe(100);
  });
});

describe('computeGardenFlora', () => {
  it('keeps specimens at seed stage until real milestones are met', () => {
    const flora = computeGardenFlora({
      completedSessions: 0,
      verifiedPracticals: 0,
      submittedPracticals: 0,
      capturedMemories: 0,
      dailyLogsCount: 0,
    });
    expect(flora).toHaveLength(6);
    expect(flora.every((p) => !p.unlocked)).toBe(true);
    expect(flora.every((p) => p.bloomStage === 'seed')).toBe(true);
  });

  it('unlocks and blooms Empirical Magnolia when professor verifies practicals', () => {
    const flora = computeGardenFlora({
      completedSessions: 6,
      verifiedPracticals: 5,
      submittedPracticals: 6,
      capturedMemories: 3,
      dailyLogsCount: 12,
    });
    const magnolia = flora.find((p) => p.id === 'magnolia');
    expect(magnolia?.unlocked).toBe(true);
    expect(magnolia?.bloomStage).toBe('blooming');
  });
});
