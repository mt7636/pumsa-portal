import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { sendPhotoReminderEmail } from "@/lib/email";

// Runs daily (see vercel.json). Sends a reminder to the "person in charge"
// email for every APPROVED event happening today, prompting a photo upload.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = supabaseServer();
  const today = new Date().toISOString().slice(0, 10);

  const { data: events, error } = await supabase
    .from("events")
    .select("*")
    .eq("event_date", today)
    .eq("status", "approved")
    .not("person_in_charge_email", "is", null);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  for (const event of events || []) {
    try {
      await sendPhotoReminderEmail(event.person_in_charge_email, event.event_name, event.event_date);
      sent++;
    } catch (err) {
      console.error(`Failed to send reminder for event ${event.id}:`, err);
    }
  }

  return NextResponse.json({ ok: true, sent, checked: events?.length || 0 });
}
