import { PumsaEvent } from "./types";

export function computeSectionClient(
  ev: PumsaEvent
): "too_late" | "needs_action" | "requested" | "approved" | "denied" | "past" {
  const now = Date.now();
  const eventEnd = new Date(`${ev.event_date}T${ev.end_time}`).getTime();
  const hasPassed = eventEnd < now;

  if (ev.status === "approved") return hasPassed ? "past" : "approved";
  if (ev.status === "denied") return hasPassed ? "past" : "denied";
  if (ev.status === "requested") return "requested";
  if (ev.status === "draft") {
    return ev.is_too_late ? "too_late" : "needs_action";
  }
  return "past";
}
