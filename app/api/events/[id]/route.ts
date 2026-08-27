import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase-server";

async function getEventForUser(id: string, session: { userId: string; isAdmin: boolean }) {
  const supabase = supabaseServer();
  const { data: event, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (error || !event) return null;
  if (!session.isAdmin && event.user_id !== session.userId) return null;
  return event;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const event = await getEventForUser(id, session);
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ event });
}

// PATCH: edit event details. Only allowed by the owning user while status === 'draft'.
// Admins can always edit (e.g. to fix a typo before/after requesting).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const supabase = supabaseServer();
  const existing = await getEventForUser(id, session);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Edit lock: non-admin users may only edit while still in draft
  if (!session.isAdmin && existing.status !== "draft") {
    return NextResponse.json(
      { error: "This event has already been requested and can no longer be edited." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const allowedFields = [
    "event_name",
    "event_date",
    "start_time",
    "end_time",
    "location",
    "person_in_charge",
    "person_in_charge_email",
    "agenda",
    "line_items",
  ];
  const updates: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in body) updates[key] = body[key];
  }

  const { data, error } = await supabase
    .from("events")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ event: data });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const supabase = supabaseServer();
  const existing = await getEventForUser(id, session);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!session.isAdmin && existing.status !== "draft") {
    return NextResponse.json({ error: "Cannot delete a requested event." }, { status: 403 });
  }

  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
