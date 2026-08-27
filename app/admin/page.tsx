"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EventStatus, PumsaEvent, SessionUser } from "@/lib/types";
import StatusPill from "@/components/StatusPill";
import { computeSectionClient } from "@/lib/client-rules";

type Section = "too_late" | "needs_action" | "requested" | "approved" | "denied" | "past";

const SECTION_ORDER: { key: Section; title: string; blurb: string }[] = [
  { key: "too_late", title: "Too Late to Request", blurb: "Missed the PB deadline — flag or handle manually." },
  { key: "needs_action", title: "Needs to Be Requested", blurb: "Review and submit these to Projects Board." },
  { key: "requested", title: "Requested", blurb: "Submitted to PB, awaiting a decision." },
  { key: "approved", title: "Approved", blurb: "Funding secured." },
  { key: "denied", title: "Denied", blurb: "Rejected by PB." },
  { key: "past", title: "Past Events", blurb: "Archived — already happened." },
];

const NEXT_STATUS: Partial<Record<Section, { label: string; status: EventStatus }[]>> = {
  needs_action: [{ label: "Mark Requested", status: "requested" }],
  requested: [
    { label: "Approve", status: "approved" },
    { label: "Deny", status: "denied" },
  ],
};

export default function AdminDashboard() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [events, setEvents] = useState<PumsaEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/");
        return;
      }
      if (!meData.user.isAdmin) {
        router.push("/dashboard");
        return;
      }
      setUser(meData.user);
      await loadEvents();
      setLoading(false);
    })();
  }, [router]);

  async function loadEvents() {
    const res = await fetch("/api/events");
    const data = await res.json();
    setEvents(data.events || []);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  async function updateStatus(eventId: string, status: EventStatus) {
    const res = await fetch(`/api/events/${eventId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadEvents();
    } else {
      const data = await res.json();
      alert(data.error || "Failed to update status");
    }
  }

  const grouped = useMemo(() => {
    const g: Record<Section, PumsaEvent[]> = {
      too_late: [],
      needs_action: [],
      requested: [],
      approved: [],
      denied: [],
      past: [],
    };
    for (const ev of events) {
      const section = computeSectionClient(ev);
      g[section].push(ev);
    }
    return g;
  }, [events]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--muted)" }}>Loading…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl" style={{ color: "var(--green-deep)" }}>
            Admin Dashboard
          </h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Signed in as {user?.name}
          </p>
        </div>
        <button onClick={handleLogout} className="text-sm underline" style={{ color: "var(--muted)" }}>
          Sign out
        </button>
      </div>

      <div className="space-y-8">
        {SECTION_ORDER.map(({ key, title, blurb }) => {
          const items = grouped[key];
          const isCollapsed = collapsed[key];
          return (
            <section key={key}>
              <button
                onClick={() => setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }))}
                className="w-full flex items-center justify-between mb-2"
              >
                <div className="text-left">
                  <h2 className="font-display text-lg" style={{ color: "var(--green-deep)" }}>
                    {title} <span className="text-sm font-sans font-normal" style={{ color: "var(--muted)" }}>({items.length})</span>
                  </h2>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{blurb}</p>
                </div>
                <span style={{ color: "var(--muted)" }}>{isCollapsed ? "▸" : "▾"}</span>
              </button>

              {!isCollapsed && (
                items.length === 0 ? (
                  <p className="text-sm px-1" style={{ color: "var(--muted)" }}>
                    Nothing here.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {items.map((ev) => (
                      <div key={ev.id} className="card p-4">
                        <div className="flex items-start justify-between gap-3">
                          <Link href={`/admin/${ev.id}`} className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h3 className="font-semibold">{ev.event_name}</h3>
                              <StatusPill status={ev.status} section={key} />
                            </div>
                            <p className="text-sm" style={{ color: "var(--muted)" }}>
                              {ev.event_date} · {ev.location} · ${Number(ev.total_cost).toFixed(2)}
                            </p>
                            {key === "needs_action" && ev.request_deadline && (
                              <p className="text-xs mt-1" style={{ color: "var(--gold)" }}>
                                Request by: {ev.request_deadline}
                              </p>
                            )}
                          </Link>
                          <div className="flex gap-2 flex-shrink-0">
                            {(NEXT_STATUS[key] || []).map((action) => (
                              <button
                                key={action.status}
                                onClick={() => updateStatus(ev.id, action.status)}
                                className="btn btn-secondary text-xs px-2.5 py-1.5"
                              >
                                {action.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
