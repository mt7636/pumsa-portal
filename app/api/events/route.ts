import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase-server";
import { computeRequestDeadline } from "@/lib/funding-rules";

// GET: list events. Admins see all events; users see only their own.
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = supabaseServer();
  let query = supabase.from("events").select("*").order("event_date", { ascending: true });

  if (!session.isAdmin) {
    query = query.eq("user_id", session.userId);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Attach computed deadline info to each event
  const enriched = (data || []).map((e) => {
    const { deadline, isTooLate, leadWeeks } = computeRequestDeadline(
      e.event_date,
      Number(e.total_cost)
    );
    return { ...e, request_deadline: deadline, is_too_late: isTooLate, lead_weeks: leadWeeks };
  });

  return NextResponse.json({ events: enriched });
}

// POST: create a new event request (always starts as 'draft')
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const {
    event_name,
    event_date,
    start_time,
    end_time,
    location,
    person_in_charge,
    person_in_charge_email,
    agenda,
    line_items,
  } = body;

  if (!event_name || !event_date || !start_time || !end_time || !location || !person_in_charge) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data, error } = await supabase
    .from("events")
    .insert({
      user_id: session.userId,
      event_name,
      event_date,
      start_time,
      end_time,
      location,
      person_in_charge,
      person_in_charge_email: person_in_charge_email || null,
      agenda: agenda || null,
      line_items: line_items || [],
      status: "draft",
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ event: data }, { status: 201 });
}
