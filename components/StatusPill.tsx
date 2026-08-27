import { EventStatus } from "@/lib/types";

const LABELS: Record<string, string> = {
  draft: "Not Requested",
  needs_action: "Needs Action",
  too_late: "Too Late",
  requested: "Requested",
  approved: "Approved",
  denied: "Denied",
  past: "Past",
};

export default function StatusPill({
  status,
  section,
}: {
  status: EventStatus;
  section?: string;
}) {
  const key = section || status;
  const label = LABELS[key] || status;
  return <span className={`status-pill status-${key}`}>{label}</span>;
}
