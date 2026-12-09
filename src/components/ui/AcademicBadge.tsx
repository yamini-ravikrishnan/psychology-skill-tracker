import type {
  ActivityApprovalStatus,
  PracticalStatus,
  SessionProgressStatus,
} from '../../types/database';

const PRACTICAL_STATUS_MAP: Record<PracticalStatus, { label: string; classes: string }> = {
  not_submitted: {
    label: 'Not submitted',
    classes: 'bg-[#2D231D] text-[#D5C9B4] border-[#42342B]',
  },
  submitted: {
    label: 'Submitted',
    classes: 'bg-[#2D2518] text-[#E8CF96] border-[#C9A45C]/50',
  },
  awaiting_professor_review: {
    label: 'Awaiting professor review',
    classes: 'bg-[#362815] text-[#F0D390] border-[#C9A45C]/70',
  },
  revision_required: {
    label: 'Revision required',
    classes: 'bg-[#3F1F22] text-[#F6C8CA] border-[#D49A9A]/70',
  },
  resubmitted: {
    label: 'Resubmitted',
    classes: 'bg-[#1D352B] text-[#C8E0CE] border-[#87A88D]/70',
  },
  fully_verified: {
    label: 'Fully verified',
    classes: 'bg-[#163826] text-[#BFE6CB] border-[#87A88D]',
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
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[#163826] text-[#BFE6CB] border-[#87A88D]">
        Professor Approved Activity
      </span>
    );
  }
  if (approvalStatus === 'revision_requested') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[#3F1F22] text-[#F6C8CA] border-[#D49A9A]">
        Proposed Activity — Professor Adjustment Requested
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[#332717] text-[#EED296] border-[#C9A45C]/65">
      {isProposed ? 'Proposed Activity — Awaiting Professor Approval' : 'Awaiting Approval'}
    </span>
  );
}

export function SessionStatusBadge({ status }: { status: SessionProgressStatus }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[#163826] text-[#BFE6CB] border-[#87A88D]">
        Completed
      </span>
    );
  }
  if (status === 'in_progress') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[#332717] text-[#EED296] border-[#C9A45C]/65">
        In progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border bg-[#2D231D] text-[#D5C9B4] border-[#42342B]">
      Not started
    </span>
  );
}
