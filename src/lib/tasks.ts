import type { CustomTask } from '../types/database';

export interface CategorizedTasks {
  overdue: CustomTask[];
  upcoming: CustomTask[];
  completed: CustomTask[];
}

/**
 * Classifies custom tasks into overdue, upcoming (pending/in_progress not past due),
 * and completed buckets relative to a YYYY-MM-DD date string.
 */
export function categorizeTasks(
  tasks: CustomTask[],
  todayIso = new Date().toISOString().slice(0, 10)
): CategorizedTasks {
  const overdue: CustomTask[] = [];
  const upcoming: CustomTask[] = [];
  const completed: CustomTask[] = [];

  for (const task of tasks) {
    if (task.status === 'completed') {
      completed.push(task);
    } else if (task.due_date && task.due_date < todayIso) {
      overdue.push(task);
    } else {
      upcoming.push(task);
    }
  }

  return { overdue, upcoming, completed };
}

export function isTaskOverdue(
  task: Pick<CustomTask, 'status' | 'due_date'>,
  todayIso = new Date().toISOString().slice(0, 10)
): boolean {
  return task.status !== 'completed' && Boolean(task.due_date && task.due_date < todayIso);
}
