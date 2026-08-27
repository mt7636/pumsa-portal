import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { computeRequestDeadline } from "@/lib/funding-rules";
import { sendWeeklyDigestEmail } from "@/lib/email";

// Runs Mondays at noon (see vercel.json). Sends admins a digest of all
// draft events with upcoming "request by" deadlines, due-today items first.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = supabaseServer();

  const { data: events, error } = await supabase.from("events").select("*").eq("status", "draft");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const today = new Date().toISOString().slice(0, 10);
  const items = (events || [])
    .map((e) => {
      const { deadline, isTooLate } = computeRequestDeadline(e.event_date, Number(e.total_cost));
      return { eventName: e.event_name, deadline: deadline || "", isDueToday: deadline === today, isTooLate };
    })
    .filter((i) => !i.isTooLate);

  if (items.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, message: "No pending items" });
  }

  const { data: admins } = await supabase.from("users").select("email").eq("is_admin", true).not("email", "is", null);

  let sent = 0;
  for (const admin of admins || []) {
    if (!admin.email) continue;
    try {
      await sendWeeklyDigestEmail(admin.email, items);
      sent++;
    } catch (err) {
      console.error("Failed to send digest to", admin.email, err);
    }
  }

  return NextResponse.json({ ok: true, sent, itemCount: items.length });
}
