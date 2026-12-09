import { describe, expect, it } from 'vitest';
import { categorizeTasks, isTaskOverdue } from '../tasks';
import type { CustomTask } from '../../types/database';

const makeTask = (overrides: Partial<CustomTask>): CustomTask => ({
  id: 'task-1',
  student_id: 'student-1',
  session_id: null,
  title: 'Review Session 5 Brain Lobes',
  description: '',
  priority: 'medium',
  status: 'pending',
  due_date: null,
  completed_at: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  ...overrides,
});

describe('custom task categorization', () => {
  it('separates overdue, upcoming, and completed tasks relative to today', () => {
    const tasks: CustomTask[] = [
      makeTask({ id: '1', status: 'pending', due_date: '2026-12-08' }),
      makeTask({ id: '2', status: 'in_progress', due_date: '2026-12-09' }),
      makeTask({ id: '3', status: 'pending', due_date: '2026-12-15' }),
      makeTask({ id: '4', status: 'pending', due_date: null }),
      makeTask({ id: '5', status: 'completed', due_date: '2026-12-01' }),
    ];

    const result = categorizeTasks(tasks, '2026-12-09');
    expect(result.overdue.map((t) => t.id)).toEqual(['1']);
    expect(result.upcoming.map((t) => t.id)).toEqual(['2', '3', '4']);
    expect(result.completed.map((t) => t.id)).toEqual(['5']);
  });

  it('never flags completed tasks as overdue', () => {
    expect(isTaskOverdue({ status: 'completed', due_date: '2026-12-01' }, '2026-12-09')).toBe(false);
    expect(isTaskOverdue({ status: 'pending', due_date: '2026-12-01' }, '2026-12-09')).toBe(true);
    expect(isTaskOverdue({ status: 'pending', due_date: '2026-12-09' }, '2026-12-09')).toBe(false);
  });
});
