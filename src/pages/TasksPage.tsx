import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  ListTodo,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { categorizeTasks } from '../lib/tasks';
import type { TrackerDataset } from '../hooks/useTrackerData';
import type { CustomTask, TaskPriority, TaskStatus } from '../types/database';

interface TaskFormState {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  session_id: string;
}

const emptyTaskForm = (): TaskFormState => ({
  title: '',
  description: '',
  priority: 'medium',
  status: 'pending',
  due_date: '',
  session_id: '',
});

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  high: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]',
  medium: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]',
  low: 'bg-sage-soft text-forest border-sage-mist',
};

const STATUS_BADGE: Record<TaskStatus, { label: string; classes: string }> = {
  pending: { label: 'Pending', classes: 'bg-ivory-muted text-muted border-line' },
  in_progress: {
    label: 'In progress',
    classes: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]',
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]',
  },
};

export function TasksPage({
  data,
  onRefresh,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { user, role } = useAuth();
  const [form, setForm] = useState<TaskFormState>(emptyTaskForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeBucket, setActiveBucket] = useState<'all' | 'overdue' | 'upcoming' | 'completed'>('all');

  const todayIso = new Date().toISOString().slice(0, 10);
  const buckets = useMemo(() => categorizeTasks(data.customTasks, todayIso), [data.customTasks, todayIso]);

  const startNew = () => {
    setEditingId(null);
    setForm(emptyTaskForm());
    setShowForm(true);
    setErrorMsg(null);
  };

  const startEdit = (task: CustomTask) => {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      due_date: task.due_date ?? '',
      session_id: task.session_id ?? '',
    });
    setShowForm(true);
    setErrorMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || role !== 'student') return;
    if (form.title.trim().length < 2) {
      setErrorMsg('Please enter a task title (minimum 2 characters).');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const payload = {
        student_id: user.id,
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        status: form.status,
        due_date: form.due_date || null,
        session_id: form.session_id || null,
        completed_at: form.status === 'completed' ? new Date().toISOString() : null,
      };

      if (editingId) {
        const { error } = await supabase
          .from('custom_tasks')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('custom_tasks').insert(payload);
        if (error) throw error;
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyTaskForm());
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save custom task.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task: CustomTask) => {
    if (!supabase || role !== 'student') return;
    setErrorMsg(null);
    const nextStatus: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    const { error } = await supabase
      .from('custom_tasks')
      .update({
        status: nextStatus,
        completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      })
      .eq('id', task.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await onRefresh();
  };

  const handleDelete = async (taskId: string) => {
    if (!supabase || role !== 'student') return;
    setErrorMsg(null);
    const { error } = await supabase.from('custom_tasks').delete().eq('id', taskId);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    if (editingId === taskId) {
      setShowForm(false);
      setEditingId(null);
    }
    await onRefresh();
  };

  const renderTaskCard = (task: CustomTask, sectionTone: 'overdue' | 'upcoming' | 'completed') => {
    const linkedSession = data.sessions.find((s) => s.id === task.session_id);
    const borderTone =
      sectionTone === 'overdue'
        ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]/55'
        : sectionTone === 'completed'
          ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)]/55'
          : 'border-line bg-card';

    return (
      <article
        key={task.id}
        className={`p-4 sm:p-5 rounded-2xl border shadow-2xs ${borderTone} flex flex-col sm:flex-row sm:items-start justify-between gap-4`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            disabled={role !== 'student'}
            onClick={() => handleToggleComplete(task)}
            className="mt-0.5 text-moss hover:text-forest disabled:opacity-60 shrink-0"
            aria-label={task.status === 'completed' ? 'Mark task incomplete' : 'Mark task complete'}
          >
            {task.status === 'completed' ? (
              <CheckCircle2 className="w-5 h-5 text-forest" />
            ) : (
              <Circle className="w-5 h-5" />
            )}
          </button>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h4
                className={`font-serif-academic text-xl font-bold text-ink ${
                  task.status === 'completed' ? 'line-through opacity-70' : ''
                }`}
              >
                {task.title}
              </h4>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium border capitalize ${PRIORITY_BADGE[task.priority]}`}
              >
                {task.priority} priority
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_BADGE[task.status].classes}`}
              >
                {STATUS_BADGE[task.status].label}
              </span>
            </div>

            {task.description && (
              <p className="text-sm text-muted whitespace-pre-wrap">{task.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              {task.due_date ? (
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    sectionTone === 'overdue' ? 'text-[var(--status-danger-text)]' : 'text-muted'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Due: {task.due_date}
                  {sectionTone === 'overdue' ? ' (Overdue)' : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  No deadline set
                </span>
              )}
              {linkedSession && (
                <span className="text-forest font-medium">
                  Reference: {linkedSession.title}
                </span>
              )}
            </div>
          </div>
        </div>

        {role === 'student' && (
          <div className="flex items-center gap-2 self-end sm:self-start shrink-0">
            <button
              type="button"
              onClick={() => startEdit(task)}
              className="btn-outline-sage inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => handleDelete(task.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-card border border-[var(--status-danger-border)] text-xs font-medium text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-moss font-semibold flex items-center gap-1.5">
            <ListTodo className="w-4 h-4" />
            Personal Study Planning (Separate from Syllabus)
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest mt-1">
            Custom Task Manager
          </h2>
          <p className="text-sm text-muted mt-1">
            Manage personal study tasks, reading reminders, and deadlines without altering the
            authoritative 24-session syllabus.
          </p>
        </div>

        {role === 'student' && (
          <button
            type="button"
            onClick={startNew}
            className="btn-moss inline-flex items-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl text-sm font-semibold shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Custom Task
          </button>
        )}
      </div>

      {/* Summary Counts & Bucket Filters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveBucket('all')}
          className={`p-3.5 rounded-2xl border text-left transition ${
            activeBucket === 'all'
              ? 'bg-forest text-white border-forest shadow-xs'
              : 'bg-card text-ink border-line hover:bg-sage-soft'
          }`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold opacity-85">All Tasks</p>
          <p className="font-serif-academic text-2xl font-bold mt-0.5">{data.customTasks.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setActiveBucket('overdue')}
          className={`p-3.5 rounded-2xl border text-left transition ${
            activeBucket === 'overdue'
              ? 'bg-[#8A2C2C] text-white border-[#8A2C2C] shadow-xs'
              : 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]'
          }`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold">Overdue</p>
          <p className="font-serif-academic text-2xl font-bold mt-0.5">{buckets.overdue.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setActiveBucket('upcoming')}
          className={`p-3.5 rounded-2xl border text-left transition ${
            activeBucket === 'upcoming'
              ? 'bg-moss text-white border-moss shadow-xs'
              : 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]'
          }`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold">Upcoming</p>
          <p className="font-serif-academic text-2xl font-bold mt-0.5">{buckets.upcoming.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setActiveBucket('completed')}
          className={`p-3.5 rounded-2xl border text-left transition ${
            activeBucket === 'completed'
              ? 'bg-forest text-white border-forest shadow-xs'
              : 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]'
          }`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold">Completed</p>
          <p className="font-serif-academic text-2xl font-bold mt-0.5">{buckets.completed.length}</p>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-[var(--status-danger-text)] text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Create / Edit Task Form */}
      {showForm && role === 'student' && (
        <form
          onSubmit={handleSave}
          className="academic-card p-6 rounded-3xl space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-2xl font-bold text-forest">
              {editingId ? 'Edit Custom Task' : 'Create Custom Task'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg hover:bg-sage-soft text-muted"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Task Title
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Summarise Piaget's 4 cognitive stages"
                className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Deadline (Optional)
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="academic-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                className="academic-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
                Optional Syllabus Reference
              </label>
              <select
                value={form.session_id}
                onChange={(e) => setForm({ ...form, session_id: e.target.value })}
                className="academic-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                <option value="">Independent Personal Task</option>
                {data.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Notes, chapters, or preparation steps..."
              className="academic-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-moss inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : editingId ? 'Save Task Changes' : 'Create Task'}
          </button>
        </form>
      )}

      {/* Categorized Sections */}
      {data.customTasks.length === 0 ? (
        <div className="academic-card p-8 rounded-2xl text-center space-y-2">
          <p className="font-serif-academic text-2xl font-bold text-forest">
            No custom tasks yet
          </p>
          <p className="text-sm text-muted">
            {role === 'student'
              ? 'Create a personal study task above to track deadlines alongside your syllabus.'
              : 'The student has not created any personal custom tasks yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {(activeBucket === 'all' || activeBucket === 'overdue') && buckets.overdue.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-serif-academic text-2xl font-bold text-[var(--status-danger-text)]">
                Overdue Tasks ({buckets.overdue.length})
              </h3>
              <div className="space-y-3">
                {buckets.overdue.map((t) => renderTaskCard(t, 'overdue'))}
              </div>
            </section>
          )}

          {(activeBucket === 'all' || activeBucket === 'upcoming') && (
            <section className="space-y-3">
              <h3 className="font-serif-academic text-2xl font-bold text-forest">
                Upcoming &amp; Active Tasks ({buckets.upcoming.length})
              </h3>
              {buckets.upcoming.length === 0 ? (
                <p className="text-xs text-muted">No upcoming tasks.</p>
              ) : (
                <div className="space-y-3">
                  {buckets.upcoming.map((t) => renderTaskCard(t, 'upcoming'))}
                </div>
              )}
            </section>
          )}

          {(activeBucket === 'all' || activeBucket === 'completed') && (
            <section className="space-y-3">
              <h3 className="font-serif-academic text-2xl font-bold text-forest">
                Completed Tasks ({buckets.completed.length})
              </h3>
              {buckets.completed.length === 0 ? (
                <p className="text-xs text-muted">No completed custom tasks yet.</p>
              ) : (
                <div className="space-y-3">
                  {buckets.completed.map((t) => renderTaskCard(t, 'completed'))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
