import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase-server";

// PATCH: admin-only. Sets the full funding_sources array for an event.
// e.g. body: { funding_sources: ["Projects Board", "Alcohol Initiative"] }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const { id } = await params;
  const { funding_sources } = await req.json();

  if (!Array.isArray(funding_sources)) {
    return NextResponse.json({ error: "funding_sources must be an array" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data, error } = await supabase
    .from("events")
    .update({ funding_sources })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ event: data });
}
