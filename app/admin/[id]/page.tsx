"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { EventStatus, FUNDING_SOURCE_OPTIONS, PumsaEvent } from "@/lib/types";
import StatusPill from "@/components/StatusPill";

const ALL_STATUSES: { value: EventStatus; label: string }[] = [
  { value: "draft", label: "Not Requested" },
  { value: "requested", label: "Requested" },
  { value: "approved", label: "Approved" },
  { value: "denied", label: "Denied" },
];

export default function AdminEventDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<PumsaEvent | null>(null);
  const [funding, setFunding] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch(`/api/events/${id}`);
      const data = await res.json();
      if (res.ok) {
        setEvent(data.event);
        setFunding(data.event.funding_sources || []);
      }
    })();
  }, [id]);

  async function updateStatus(status: EventStatus) {
    const res = await fetch(`/api/events/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) setEvent(data.event);
  }

  function toggleFunding(source: string) {
    setFunding((prev) => (prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source]));
  }

  async function saveFunding() {
    setSaving(true);
    const res = await fetch(`/api/events/${id}/funding`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ funding_sources: funding }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) setEvent(data.event);
  }

  if (!event) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--muted)" }}>Loading…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 max-w-2xl mx-auto">
      <button onClick={() => router.push("/admin")} className="text-sm underline mb-4 block" style={{ color: "var(--muted)" }}>
        ← Back to dashboard
      </button>

      <div className="flex items-center gap-3 flex-wrap mb-1">
        <h1 className="font-display text-2xl" style={{ color: "var(--green-deep)" }}>
          {event.event_name}
        </h1>
        <StatusPill status={event.status} />
      </div>
      <p className="text-sm mb-6" style={{ color: "var(--muted)" }}>
        {event.event_date} · {event.start_time.slice(0, 5)}–{event.end_time.slice(0, 5)} · {event.location}
      </p>

      <div className="card p-5 mb-4 space-y-2 text-sm">
        <p><strong>Person in Charge:</strong> {event.person_in_charge}</p>
        {event.person_in_charge_email && <p><strong>Email:</strong> {event.person_in_charge_email}</p>}
        {event.agenda && <p><strong>Agenda:</strong> {event.agenda}</p>}
        <p><strong>Requested by user ID:</strong> <span className="font-mono text-xs">{event.user_id}</span></p>
      </div>

      <div className="card p-5 mb-4">
        <h2 className="font-display text-lg mb-3" style={{ color: "var(--green-deep)" }}>
          Itemized Costs
        </h2>
        <table className="w-full text-sm">
          <tbody>
            {event.line_items.map((li, i) => (
              <tr key={i} className="border-t" style={{ borderColor: "var(--line)" }}>
                <td className="py-1.5">{li.item}</td>
                <td className="py-1.5 text-right">${Number(li.cost).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="text-right font-semibold mt-2" style={{ color: "var(--green-deep)" }}>
          Total: ${Number(event.total_cost).toFixed(2)}
        </div>
        {event.request_deadline && (
          <p className="text-xs mt-2" style={{ color: "var(--gold)" }}>
            Request by: {event.request_deadline} ({event.lead_weeks}-week lead)
          </p>
        )}
      </div>

      <div className="card p-5 mb-4">
        <h2 className="font-display text-lg mb-3" style={{ color: "var(--green-deep)" }}>
          Funding Sources (Admin only)
        </h2>
        <div className="space-y-2">
          {FUNDING_SOURCE_OPTIONS.map((source) => (
            <label key={source} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={funding.includes(source)} onChange={() => toggleFunding(source)} />
              {source}
            </label>
          ))}
        </div>
        <button onClick={saveFunding} disabled={saving} className="btn btn-primary text-sm px-3 py-1.5 mt-3 disabled:opacity-50">
          {saving ? "Saving…" : "Save Funding Sources"}
        </button>
      </div>

      <div className="card p-5 mb-4">
        <h2 className="font-display text-lg mb-3" style={{ color: "var(--green-deep)" }}>
          Status
        </h2>
        <div className="flex gap-2 flex-wrap">
          {ALL_STATUSES.map((s) => (
            <button
              key={s.value}
              onClick={() => updateStatus(s.value)}
              className={`btn text-sm px-3 py-1.5 ${event.status === s.value ? "btn-primary" : "btn-secondary"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {event.photo_url && (
        <div className="card p-5">
          <h2 className="font-display text-lg mb-2" style={{ color: "var(--green-deep)" }}>
            Event Photo
          </h2>
          <a href={event.photo_url} target="_blank" rel="noreferrer" className="text-sm underline" style={{ color: "var(--green-mid)" }}>
            View in Google Drive →
          </a>
        </div>
      )}
    </main>
  );
}
