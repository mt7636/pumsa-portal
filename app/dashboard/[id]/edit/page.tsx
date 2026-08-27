"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import EventForm from "@/components/EventForm";
import { PumsaEvent } from "@/lib/types";

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<PumsaEvent | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const res = await fetch(`/api/events/${id}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Not found");
        return;
      }
      if (data.event.status !== "draft") {
        router.push("/dashboard");
        return;
      }
      setEvent(data.event);
    })();
  }, [id, router]);

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--red)" }}>{error}</p>
      </main>
    );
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
      <h1 className="font-display text-2xl mb-6" style={{ color: "var(--green-deep)" }}>
        Edit Event Request
      </h1>
      <EventForm existing={event} />
    </main>
  );
}
