"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LineItem, PumsaEvent } from "@/lib/types";

export default function EventForm({ existing }: { existing?: PumsaEvent }) {
  const router = useRouter();
  const [eventName, setEventName] = useState(existing?.event_name || "");
  const [eventDate, setEventDate] = useState(existing?.event_date || "");
  const [startTime, setStartTime] = useState(existing?.start_time?.slice(0, 5) || "");
  const [endTime, setEndTime] = useState(existing?.end_time?.slice(0, 5) || "");
  const [location, setLocation] = useState(existing?.location || "");
  const [personInCharge, setPersonInCharge] = useState(existing?.person_in_charge || "");
  const [picEmail, setPicEmail] = useState(existing?.person_in_charge_email || "");
  const [agenda, setAgenda] = useState(existing?.agenda || "");
  const [lineItems, setLineItems] = useState<LineItem[]>(
    existing?.line_items?.length ? existing.line_items : [{ item: "", cost: 0 }]
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const total = lineItems.reduce((sum, li) => sum + (Number(li.cost) || 0), 0);

  function updateLineItem(idx: number, field: keyof LineItem, value: string) {
    setLineItems((prev) =>
      prev.map((li, i) =>
        i === idx ? { ...li, [field]: field === "cost" ? Number(value) : value } : li
      )
    );
  }

  function addLineItem() {
    setLineItems((prev) => [...prev, { item: "", cost: 0 }]);
  }

  function removeLineItem(idx: number) {
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!eventName || !eventDate || !startTime || !endTime || !location || !personInCharge) {
      setError("Please fill out all required fields.");
      return;
    }
    const cleanItems = lineItems.filter((li) => li.item.trim() !== "");

    setSaving(true);
    const payload = {
      event_name: eventName,
      event_date: eventDate,
      start_time: startTime,
      end_time: endTime,
      location,
      person_in_charge: personInCharge,
      person_in_charge_email: picEmail || null,
      agenda,
      line_items: cleanItems,
    };

    const url = existing ? `/api/events/${existing.id}` : "/api/events";
    const method = existing ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || "Failed to save event.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  const inputClass =
    "w-full px-3 py-2 rounded-lg border outline-none focus:ring-2 text-sm";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="card p-5 space-y-4">
        <h2 className="font-display text-lg" style={{ color: "var(--green-deep)" }}>
          Basic Info
        </h2>
        <div>
          <label className="block text-sm font-semibold mb-1">Event Name *</label>
          <input className={inputClass} style={{ borderColor: "var(--line)" }} value={eventName} onChange={(e) => setEventName(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-semibold mb-1">Date *</label>
            <input type="date" className={inputClass} style={{ borderColor: "var(--line)" }} value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Start Time *</label>
            <input type="time" className={inputClass} style={{ borderColor: "var(--line)" }} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">End Time *</label>
            <input type="time" className={inputClass} style={{ borderColor: "var(--line)" }} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Location *</label>
          <input className={inputClass} style={{ borderColor: "var(--line)" }} value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-semibold mb-1">Person in Charge *</label>
            <input className={inputClass} style={{ borderColor: "var(--line)" }} value={personInCharge} onChange={(e) => setPersonInCharge(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Their Email (for photo reminder)</label>
            <input type="email" className={inputClass} style={{ borderColor: "var(--line)" }} value={picEmail} onChange={(e) => setPicEmail(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Short Agenda</label>
          <textarea className={inputClass} style={{ borderColor: "var(--line)" }} rows={3} value={agenda} onChange={(e) => setAgenda(e.target.value)} />
        </div>
      </div>

      <div className="card p-5 space-y-3">
        <h2 className="font-display text-lg" style={{ color: "var(--green-deep)" }}>
          Itemized Costs
        </h2>
        {lineItems.map((li, idx) => (
          <div key={idx} className="flex gap-2 items-center">
            <input
              className={inputClass}
              style={{ borderColor: "var(--line)" }}
              placeholder="e.g. 50 sliders"
              value={li.item}
              onChange={(e) => updateLineItem(idx, "item", e.target.value)}
            />
            <input
              type="number"
              min={0}
              step="0.01"
              className={inputClass + " w-32"}
              style={{ borderColor: "var(--line)" }}
              placeholder="Cost"
              value={li.cost || ""}
              onChange={(e) => updateLineItem(idx, "cost", e.target.value)}
            />
            <button
              type="button"
              onClick={() => removeLineItem(idx)}
              className="text-sm px-2 py-1"
              style={{ color: "var(--red)" }}
            >
              Remove
            </button>
          </div>
        ))}
        <button type="button" onClick={addLineItem} className="btn btn-secondary text-sm px-3 py-1.5">
          + Add item
        </button>
        <div className="pt-2 text-right font-semibold" style={{ color: "var(--green-deep)" }}>
          Total: ${total.toFixed(2)}
        </div>
      </div>

      {error && (
        <p className="text-sm" style={{ color: "var(--red)" }}>
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn btn-primary px-5 py-2.5 disabled:opacity-50">
          {saving ? "Saving…" : existing ? "Save Changes" : "Submit Request"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn btn-secondary px-5 py-2.5">
          Cancel
        </button>
      </div>
    </form>
  );
}
