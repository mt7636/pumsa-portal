// ============================================================
// PUMSA Funding Rules
// Ported from the existing project's js/funding-rules.js logic:
//  - Backward-looking deadline search (finds the LAST eligible Monday
//    before the event date that gives enough lead time)
//  - 2-week lead time for requests under $750
//  - 3-week lead time for requests $750+
//  - Skips Princeton academic breaks (no PB meetings during break)
//
// >>> UPDATE ACADEMIC_BREAKS EACH SEMESTER <<<
// Use real Princeton academic calendar dates (add/drop, fall break,
// Thanksgiving, winter break, spring break, reading period, etc.)
// ============================================================

export interface DateRange {
  start: string; // 'YYYY-MM-DD'
  end: string;   // 'YYYY-MM-DD', inclusive
  label: string;
}

// EXAMPLE placeholder dates — replace with real Princeton academic calendar
// dates for the current semester before relying on this in production.
export const ACADEMIC_BREAKS: DateRange[] = [
  { start: "2026-10-17", end: "2026-10-25", label: "Fall Recess" },
  { start: "2026-11-25", end: "2026-11-29", label: "Thanksgiving Recess" },
  { start: "2026-12-23", end: "2027-01-24", label: "Winter Break / Intersession" },
  { start: "2027-03-06", end: "2027-03-14", label: "Spring Recess" },
];
const DAY_MS = 24 * 60 * 60 * 1000;

function toUTCDate(dateStr: string): Date {
  // Parse as UTC midnight to avoid timezone drift
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUTCDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function isInBreak(dateStr: string): boolean {
  const t = toUTCDate(dateStr).getTime();
  return ACADEMIC_BREAKS.some((b) => {
    const s = toUTCDate(b.start).getTime();
    const e = toUTCDate(b.end).getTime();
    return t >= s && t <= e;
  });
}

/** Returns the Monday of the same week as the given date (0=Sun..6=Sat week model, Mon start). */
function mondayOnOrBefore(date: Date): Date {
  const day = date.getUTCDay(); // 0 = Sunday
  const diffToMonday = day === 0 ? 6 : day - 1;
  return new Date(date.getTime() - diffToMonday * DAY_MS);
}

/**
 * Computes the "Request by" deadline (a Monday 11:59 PM) for a given event.
 * Logic: PB meets Thursdays; submissions are due the preceding Monday.
 * We search BACKWARD from the event date, week by week, for the latest
 * Monday that:
 *   1. Provides at least the required lead time before the event, and
 *   2. Is not itself inside an academic break (PB doesn't meet then).
 *
 * @param eventDateStr 'YYYY-MM-DD'
 * @param totalCost dollar amount requested
 * @returns { deadline: 'YYYY-MM-DD' | null, isTooLate: boolean }
 */
export function computeRequestDeadline(
  eventDateStr: string,
  totalCost: number
): { deadline: string | null; isTooLate: boolean; leadWeeks: number } {
  const leadWeeks = totalCost >= 750 ? 3 : 2;
  const eventDate = toUTCDate(eventDateStr);

  // Start at the Monday of the event's own week, then step backward
  let candidate = mondayOnOrBefore(eventDate);

  // Step back until we satisfy the lead-time requirement
  const minLeadMs = leadWeeks * 7 * DAY_MS;
  while (eventDate.getTime() - candidate.getTime() < minLeadMs) {
    candidate = new Date(candidate.getTime() - 7 * DAY_MS);
  }

  // Now walk backward further if that Monday falls in an academic break
  // (max 12 iterations as a safety valve)
  let iterations = 0;
  while (isInBreak(fromUTCDate(candidate)) && iterations < 12) {
    candidate = new Date(candidate.getTime() - 7 * DAY_MS);
    iterations++;
  }

  const deadline = fromUTCDate(candidate);
  const today = fromUTCDate(toUTCDate(new Date().toISOString().slice(0, 10)));
  const isTooLate = today > deadline;

  return { deadline, isTooLate, leadWeeks };
}

/** Human-readable status label for the admin dashboard. */
export function deriveDashboardSection(
  status: string,
  requestDeadline: string | null,
  isTooLate: boolean
):
  | "too_late"
  | "needs_action"
  | "requested"
  | "approved"
  | "denied"
  | "past" {
  if (status === "approved") return "approved";
  if (status === "denied") return "denied";
  if (status === "requested") return "requested";
  if (status === "draft" && isTooLate) return "too_late";
  if (status === "draft") return "needs_action";
  return "past";
}
