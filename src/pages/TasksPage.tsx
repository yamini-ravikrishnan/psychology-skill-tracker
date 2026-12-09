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
  high: 'bg-[#3F1F22] text-[#F6C8CA] border-[#D49A9A]',
  medium: 'bg-[#332717] text-[#E8CF96] border-[#C9A45C]/60',
  low: 'bg-[#1D352B] text-[#3F533B] border-[#87A88D]',
};

const STATUS_BADGE: Record<TaskStatus, { label: string; classes: string }> = {
  pending: { label: 'Pending', classes: 'bg-[#2D231D]/80 text-[#D5C9B4] border-[#42342B]' },
  in_progress: { label: 'In progress', classes: 'bg-[#332717] text-[#E8CF96] border-[#C9A45C]/60' },
  completed: { label: 'Completed', classes: 'bg-[#163826] text-[#BFE6CB] border-[#87A88D]' },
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
        ? 'border-[#D49A9A] bg-[#3F1F22]/65'
        : sectionTone === 'completed'
          ? 'border-[#87A88D]/60 bg-[#163826]/55'
          : 'border-[#42342B] bg-[#1E1713]';

    return (
      <article
        key={task.id}
        className={`p-4 sm:p-5 rounded-2xl border ${borderTone} flex flex-col sm:flex-row sm:items-start justify-between gap-4`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            disabled={role !== 'student'}
            onClick={() => handleToggleComplete(task)}
            className="mt-0.5 text-[#87A88D] hover:text-[#F5EFE4] disabled:opacity-60 shrink-0"
            aria-label={task.status === 'completed' ? 'Mark task incomplete' : 'Mark task complete'}
          >
            {task.status === 'completed' ? (
              <CheckCircle2 className="w-5 h-5 text-[#87A88D]" />
            ) : (
              <Circle className="w-5 h-5" />
            )}
          </button>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h4
                className={`font-serif-academic text-xl font-bold text-[#F5EFE4] ${
                  task.status === 'completed' ? 'line-through opacity-75' : ''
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
              <p className="text-sm text-[#D5C9B4] whitespace-pre-wrap">{task.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#D5C9B4]">
              {task.due_date ? (
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    sectionTone === 'overdue' ? 'text-[#F6C8CA]' : 'text-[#D5C9B4]'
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
                <span className="text-[#87A88D] font-medium">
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
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#241C17] border border-[#42342B] text-xs font-medium text-[#F5EFE4] hover:bg-[#2D231D]"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => handleDelete(task.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1E1713] border border-[#D49A9A] text-xs font-medium text-[#F6C8CA] hover:bg-[#3F1F22]"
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
          <p className="text-xs uppercase tracking-[0.18em] text-[#87A88D] font-semibold flex items-center gap-1.5">
            <ListTodo className="w-4 h-4" />
            Personal Study Planning (Separate from Syllabus)
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4] mt-1">
            Custom Task Manager
          </h2>
          <p className="text-sm text-[#D5C9B4] mt-1">
            Manage personal study tasks, reading reminders, and deadlines without altering the
            authoritative 24-session syllabus.
          </p>
        </div>

        {role === 'student' && (
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#1C3329] border border-[#C9A45C]/55 text-[#F5EFE4] text-sm font-medium hover:bg-[#274437] shrink-0"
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
              ? 'bg-[#1C3329] text-[#F5EFE4] border-[#87A88D]'
              : 'bg-[#1E1713] text-[#F5EFE4] border-[#42342B]'
          }`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold opacity-80">All Tasks</p>
          <p className="font-serif-academic text-2xl font-bold mt-0.5">{data.customTasks.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setActiveBucket('overdue')}
          className={`p-3.5 rounded-2xl border text-left transition ${
            activeBucket === 'overdue'
              ? 'bg-[#5A2D2F] text-[#F5EFE4] border-[#A66565]'
              : 'bg-[#3F1F22]/75 text-[#F6C8CA] border-[#D49A9A]'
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
              ? 'bg-[#C9A45C] text-[#F5EFE4] border-[#C9A45C]'
              : 'bg-[#332717]/80 text-[#E8CF96] border-[#C9A45C]/60'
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
              ? 'bg-[#1C3329] text-[#F5EFE4] border-[#87A88D]'
              : 'bg-[#163826]/75 text-[#BFE6CB] border-[#87A88D]'
          }`}
        >
          <p className="text-xs uppercase tracking-wider font-semibold">Completed</p>
          <p className="font-serif-academic text-2xl font-bold mt-0.5">{buckets.completed.length}</p>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[#3F1F22] border border-[#D49A9A] text-[#F6C8CA] text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Create / Edit Task Form */}
      {showForm && role === 'student' && (
        <form
          onSubmit={handleSave}
          className="p-6 rounded-3xl bg-[#241C17] border border-[#42342B] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
              {editingId ? 'Edit Custom Task' : 'Create Custom Task'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg hover:bg-[#2D231D]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                Task Title
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Summarise Piaget's 4 cognitive stages"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                Deadline (Optional)
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
                Optional Syllabus Reference
              </label>
              <select
                value={form.session_id}
                onChange={(e) => setForm({ ...form, session_id: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#D5C9B4] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Notes, chapters, or preparation steps..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#1E1713] border border-[#42342B] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl bg-[#1C3329] border border-[#C9A45C]/55 text-[#F5EFE4] text-sm font-medium hover:bg-[#274437] disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : editingId ? 'Save Task Changes' : 'Create Task'}
          </button>
        </form>
      )}

      {/* Categorized Sections */}
      {data.customTasks.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#241C17]/80 border border-[#42342B] text-center space-y-2">
          <p className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            No custom tasks yet
          </p>
          <p className="text-sm text-[#D5C9B4]">
            {role === 'student'
              ? 'Create a personal study task above to track deadlines alongside your syllabus.'
              : 'The student has not created any personal custom tasks yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {(activeBucket === 'all' || activeBucket === 'overdue') && buckets.overdue.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-serif-academic text-2xl font-bold text-[#F6C8CA]">
                Overdue Tasks ({buckets.overdue.length})
              </h3>
              <div className="space-y-3">
                {buckets.overdue.map((t) => renderTaskCard(t, 'overdue'))}
              </div>
            </section>
          )}

          {(activeBucket === 'all' || activeBucket === 'upcoming') && (
            <section className="space-y-3">
              <h3 className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
                Upcoming &amp; Active Tasks ({buckets.upcoming.length})
              </h3>
              {buckets.upcoming.length === 0 ? (
                <p className="text-xs text-[#D5C9B4]">No upcoming tasks.</p>
              ) : (
                <div className="space-y-3">
                  {buckets.upcoming.map((t) => renderTaskCard(t, 'upcoming'))}
                </div>
              )}
            </section>
          )}

          {(activeBucket === 'all' || activeBucket === 'completed') && (
            <section className="space-y-3">
              <h3 className="font-serif-academic text-2xl font-bold text-[#BFE6CB]">
                Completed Tasks ({buckets.completed.length})
              </h3>
              {buckets.completed.length === 0 ? (
                <p className="text-xs text-[#D5C9B4]">No completed custom tasks yet.</p>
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
