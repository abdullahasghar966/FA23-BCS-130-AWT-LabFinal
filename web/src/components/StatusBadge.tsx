import type { LoanStatus } from "@/lib/types";

export const STATUS_LABELS: Record<LoanStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  checked_out: "Checked out",
  returned: "Returned",
  rejected: "Rejected",
};

const colors: Record<LoanStatus, string> = {
  pending: "bg-warn-soft text-warn",
  approved: "bg-brand-soft text-brand",
  checked_out: "bg-brand text-white",
  returned: "bg-ok-soft text-ok",
  rejected: "bg-bad-soft text-bad",
};

export function StatusBadge({ status }: { status: LoanStatus }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${colors[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
