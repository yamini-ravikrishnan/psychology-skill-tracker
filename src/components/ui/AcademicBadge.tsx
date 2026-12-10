import type {
  ActivityApprovalStatus,
  PracticalStatus,
  SessionProgressStatus,
} from '../../types/database';

const PRACTICAL_STATUS_MAP: Record<PracticalStatus, { label: string; classes: string }> = {
  not_submitted: {
    label: 'Not submitted',
    classes: 'bg-ivory-muted text-muted border-line',
  },
  submitted: {
    label: 'Submitted',
    classes: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]',
  },
  awaiting_professor_review: {
    label: 'Awaiting professor review',
    classes: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]',
  },
  revision_required: {
    label: 'Revision required',
    classes: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]',
  },
  resubmitted: {
    label: 'Resubmitted',
    classes: 'bg-sage-soft text-forest border-sage-mist',
  },
  fully_verified: {
    label: 'Fully verified',
    classes: 'bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]',
  },
};

export function PracticalStatusBadge({ status }: { status: PracticalStatus }) {
  const cfg = PRACTICAL_STATUS_MAP[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}

export function ActivityProposalBadge({
  isProposed,
  approvalStatus,
}: {
  isProposed: boolean;
  approvalStatus: ActivityApprovalStatus;
}) {
  if (approvalStatus === 'approved_by_professor') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]">
        Professor Approved Activity
      </span>
    );
  }
  if (approvalStatus === 'revision_requested') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]">
        Proposed Activity — Professor Adjustment Requested
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]">
      {isProposed ? 'Proposed Activity — Awaiting Professor Approval' : 'Awaiting Approval'}
    </span>
  );
}

export function SessionStatusBadge({ status }: { status: SessionProgressStatus }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]">
        Completed
      </span>
    );
  }
  if (status === 'in_progress') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]">
        In progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-ivory-muted text-muted border-line">
      Not started
    </span>
  );
}
