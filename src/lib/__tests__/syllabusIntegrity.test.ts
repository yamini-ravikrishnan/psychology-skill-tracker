import { describe, expect, it } from 'vitest';
import seedSql from '../../../supabase/migrations/004_seed_syllabus.sql?raw';

const EXPECTED_FOUNDATIONS = [
  'FOUNDATION 1: INTRODUCTION TO PSYCHOLOGY',
  'FOUNDATION 2: BIOLOGICAL BASIS OF BEHAVIOUR',
  'FOUNDATION 3: COGNITIVE PSYCHOLOGY',
  'FOUNDATION 4: HUMAN DEVELOPMENT AND PERSONALITY',
  'FOUNDATION 5: EMOTIONAL AND SOCIAL PSYCHOLOGY',
  'FOUNDATION 6: MENTAL HEALTH AND APPLIED PSYCHOLOGY',
];

const EXPECTED_WEEKS = [
  'Week 1 – Understanding Psychology',
  'Week 2 – Methods of Psychological Research',
  'Week 3 – Brain and Nervous System',
  'Week 4 – Sensation, Perception and Consciousness',
  'Week 5 – Learning and Conditioning',
  'Week 6 – Memory, Thinking and Intelligence',
  'Week 7 – Developmental Psychology',
  'Week 8 – Personality Psychology',
  'Week 9 – Motivation and Emotion',
  'Week 10 – Social Psychology',
  'Week 11 – Abnormal Psychology and Mental Health',
  'Week 12 – Introduction to Counselling and Applied Psychology',
];

const EXPECTED_SESSIONS = [
  'Session 1: What is Psychology?',
  'Session 2: Schools of Psychological Thought',
  'Session 3: How Psychologists Study Human Behaviour',
  'Session 4: Research Ethics and Scientific Thinking',
  'Session 5: The Human Brain',
  'Session 6: Nervous System and Neurotransmitters',
  'Session 7: Sensation and Perception',
  'Session 8: Attention and States of Consciousness',
  'Session 9: How Humans Learn',
  'Session 10: Other Theories of Learning',
  'Session 11: Understanding Memory',
  'Session 12: Thinking and Intelligence',
  'Session 13: Understanding Human Development',
  'Session 14: Major Developmental Theories',
  'Session 15: Understanding Personality',
  'Session 16: Personality and Individual Differences',
  'Session 17: Understanding Motivation',
  'Session 18: Understanding Emotions',
  'Session 19: Individuals in Social Situations',
  'Session 20: Understanding Social Relationships',
  'Session 21: Understanding Psychological Disorders',
  'Session 22: Mental Health and Well-being',
  'Session 23: Introduction to Counselling and Psychotherapy',
  'Session 24: Psychology in Everyday Life',
];

describe('Authoritative syllabus seed integrity', () => {
  it('preserves all 6 Foundations verbatim', () => {
    for (const f of EXPECTED_FOUNDATIONS) {
      expect(seedSql).toContain(f);
    }
  });

  it('preserves all 12 Weeks verbatim', () => {
    for (const w of EXPECTED_WEEKS) {
      expect(seedSql).toContain(w);
    }
  });

  it('preserves all 24 Sessions verbatim', () => {
    for (const s of EXPECTED_SESSIONS) {
      expect(seedSql).toContain(s);
    }
  });

  it('marks all 24 designed practical activities as proposed and awaiting professor approval', () => {
    const matches = seedSql.match(/awaiting_professor_approval/g) ?? [];
    expect(matches.length).toBe(24);
  });
});
