import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { TrackerDataset } from '../hooks/useTrackerData';
import type { PracticalStatus } from '../types/database';
import { PracticalVerificationPanel } from '../components/practicals/PracticalVerificationPanel';

export function PracticalsPage({
  data,
  onRefresh,
}: {
  data: TrackerDataset;
  onRefresh: () => Promise<void>;
}) {
  const { role } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const preselectedActivity = searchParams.get('activity');
  const [statusFilter, setStatusFilter] = useState<'all' | 'queue' | PracticalStatus>(
    role === 'professor' && !preselectedActivity ? 'queue' : 'all'
  );

  const subByActivity = useMemo(
    () => new Map(data.submissions.map((s) => [s.activity_id, s])),
    [data.submissions]
  );

  const filtered = data.activities.filter((act) => {
    if (preselectedActivity) return act.id === preselectedActivity;

    const status = subByActivity.get(act.id)?.status ?? 'not_submitted';
    if (statusFilter === 'all') return true;
    if (statusFilter === 'queue') {
      return (
        status === 'awaiting_professor_review' ||
        status === 'resubmitted' ||
        status === 'submitted'
      );
    }
    return status === statusFilter;
  });

  const handleFilterChange = (nextFilter: 'all' | 'queue' | PracticalStatus) => {
    if (preselectedActivity) {
      setSearchParams({});
    }
    setStatusFilter(nextFilter);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#C9A45C] font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Mandatory Double Verification
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-[#F5EFE4] mt-1">
            {role === 'professor' ? 'Professor Verification Queue' : 'Practical Exercises & Submissions'}
          </h2>
          <p className="text-sm text-[#D5C9B4] mt-1">
            A practical exercise is officially complete ONLY when both Stage 1 (Student
            Self-Verification) and Stage 2 (Professor Approval) are recorded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {preselectedActivity && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="px-3 py-2 rounded-xl bg-[#241C17] border border-[#42342B] text-xs font-medium text-[#87A88D] hover:bg-[#2D231D]"
            >
              Show All Practicals
            </button>
          )}
          <Filter className="w-4 h-4 text-[#D5C9B4]" />
          <select
            value={statusFilter}
            onChange={(e) => handleFilterChange(e.target.value as typeof statusFilter)}
            className="px-3.5 py-2 rounded-xl bg-[#1E1713] border border-[#42342B] text-xs font-medium text-[#F5EFE4]"
          >
            <option value="all">All Practicals ({data.activities.length})</option>
            <option value="queue">Awaiting Professor Review</option>
            <option value="not_submitted">Not submitted</option>
            <option value="revision_required">Revision required</option>
            <option value="resubmitted">Resubmitted</option>
            <option value="fully_verified">Fully verified</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#241C17]/80 border border-[#42342B] text-center space-y-2">
          <p className="font-serif-academic text-2xl font-bold text-[#F5EFE4]">
            No practicals match this filter
          </p>
          <p className="text-sm text-[#D5C9B4]">
            Switch the filter above to &ldquo;All Practicals&rdquo; to inspect every session&apos;s
            proposed practical activity.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((act) => {
            const sess = data.sessions.find((s) => s.id === act.session_id);
            return (
              <div key={act.id} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#87A88D] px-1">
                  {sess?.title}
                </p>
                <PracticalVerificationPanel activity={act} data={data} onRefresh={onRefresh} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
