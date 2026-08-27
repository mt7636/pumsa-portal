import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase-server";
import { uploadEventPhoto } from "@/lib/google-drive";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const supabase = supabaseServer();
  const { data: event } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!session.isAdmin && event.user_id !== session.userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const formData = await req.formData();
  const file = formData.get("photo") as File | null;
  if (!file) return NextResponse.json({ error: "No photo provided" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const { webViewLink } = await uploadEventPhoto({
      buffer,
      mimeType: file.type || "image/jpeg",
      eventName: event.event_name,
      eventDate: event.event_date,
      originalFilename: file.name,
    });

    const { data: updated, error } = await supabase
      .from("events")
      .update({ photo_url: webViewLink, photo_uploaded_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error("Drive upload failed:", err);
    return NextResponse.json({ error: "Photo upload to Drive failed" }, { status: 500 });
  }
}
