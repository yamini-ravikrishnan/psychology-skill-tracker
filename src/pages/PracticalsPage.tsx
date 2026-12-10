import { useEffect, useMemo, useState } from 'react';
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
  const statusParam = searchParams.get('status') as 'all' | 'queue' | PracticalStatus | null;
  const [statusFilter, setStatusFilter] = useState<'all' | 'queue' | PracticalStatus>(() => {
    if (statusParam) return statusParam;
    return role === 'professor' && !preselectedActivity ? 'queue' : 'all';
  });

  useEffect(() => {
    if (statusParam) {
      setStatusFilter(statusParam);
    }
  }, [statusParam]);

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
    if (preselectedActivity || statusParam) {
      setSearchParams({});
    }
    setStatusFilter(nextFilter);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-moss font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Mandatory Double Verification
          </p>
          <h2 className="font-serif-academic text-3xl sm:text-4xl font-bold text-forest mt-1">
            {role === 'professor' ? 'Professor Verification Queue' : 'Practical Exercises & Submissions'}
          </h2>
          <p className="text-sm text-muted mt-1">
            A practical exercise is officially complete ONLY when both Stage 1 (Student
            Self-Verification) and Stage 2 (Professor Approval) are recorded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {preselectedActivity && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="btn-outline-sage px-3 py-2 rounded-xl text-xs font-medium"
            >
              Show All Practicals
            </button>
          )}
          <Filter className="w-4 h-4 text-muted" />
          <select
            value={statusFilter}
            onChange={(e) => handleFilterChange(e.target.value as typeof statusFilter)}
            className="academic-input px-3.5 py-2 rounded-xl text-xs font-medium"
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
        <div className="academic-card p-8 rounded-2xl text-center space-y-2">
          <p className="font-serif-academic text-2xl font-bold text-forest">
            No practicals match this filter
          </p>
          <p className="text-sm text-muted">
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
                <p className="text-xs font-semibold uppercase tracking-wider text-forest px-1">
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
