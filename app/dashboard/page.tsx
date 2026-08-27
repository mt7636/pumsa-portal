"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PumsaEvent, SessionUser } from "@/lib/types";
import StatusPill from "@/components/StatusPill";

export default function DashboardPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [events, setEvents] = useState<PumsaEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [nowMs] = useState<number>(() => Date.now());
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/");
        return;
      }
      if (meData.user.isAdmin) {
        router.push("/admin");
        return;
      }
      setUser(meData.user);

      const evRes = await fetch("/api/events");
      const evData = await evRes.json();
      setEvents(evData.events || []);
      setLoading(false);
    })();
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  async function handlePhotoUpload(eventId: string, file: File) {
    setUploadingId(eventId);
    const formData = new FormData();
    formData.append("photo", file);
    const res = await fetch(`/api/events/${eventId}/photo`, { method: "POST", body: formData });
    const data = await res.json();
    setUploadingId(null);
    if (res.ok) {
      setEvents((prev) => prev.map((e) => (e.id === eventId ? data.event : e)));
    } else {
      alert(data.error || "Upload failed");
    }
  }

  function hasEventPassed(ev: PumsaEvent) {
    const end = new Date(`${ev.event_date}T${ev.end_time}`);
    return end.getTime() < nowMs;
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--muted)" }}>Loading…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl" style={{ color: "var(--green-deep)" }}>
            Welcome, {user?.name}
          </h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Your event funding requests
          </p>
        </div>
        <button onClick={handleLogout} className="text-sm underline" style={{ color: "var(--muted)" }}>
          Sign out
        </button>
      </div>

      <Link href="/dashboard/new" className="btn btn-primary inline-block px-4 py-2.5 mb-6">
        + New Event Request
      </Link>

      {events.length === 0 ? (
        <div className="card p-8 text-center" style={{ color: "var(--muted)" }}>
          No events yet. Submit your first funding request above.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((ev) => {
            const canEdit = ev.status === "draft";
            const passed = hasEventPassed(ev);
            return (
              <div key={ev.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold">{ev.event_name}</h3>
                      <StatusPill
                        status={ev.status}
                        section={ev.status === "draft" && ev.is_too_late ? "too_late" : undefined}
                      />
                    </div>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                      {ev.event_date} · {ev.location}
                    </p>
                    <p className="text-sm" style={{ color: "var(--muted)" }}>
                      Total: ${Number(ev.total_cost).toFixed(2)}
                    </p>
                    {ev.status === "draft" && ev.request_deadline && (
                      <p className="text-xs mt-1" style={{ color: "var(--gold)" }}>
                        Request by: {ev.request_deadline}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    {canEdit && (
                      <Link href={`/dashboard/${ev.id}/edit`} className="text-sm btn btn-secondary px-3 py-1.5">
                        Edit
                      </Link>
                    )}
                    {!canEdit && !ev.photo_url && (
                      <span className="text-xs" style={{ color: "var(--muted)" }}>
                        Locked (requested)
                      </span>
                    )}
                  </div>
                </div>

                {passed && ev.status !== "draft" && !ev.photo_url && (
                  <div className="mt-3 pt-3 border-t" style={{ borderColor: "var(--line)" }}>
                    <label className="btn btn-secondary text-sm px-3 py-1.5 inline-block cursor-pointer">
                      {uploadingId === ev.id ? "Uploading…" : "📸 Upload Event Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingId === ev.id}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handlePhotoUpload(ev.id, file);
                        }}
                      />
                    </label>
                  </div>
                )}
                {ev.photo_url && (
                  <p className="text-xs mt-2" style={{ color: "var(--green-mid)" }}>
                    ✓ Photo uploaded
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
