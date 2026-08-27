import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const supabase = supabaseServer();
  const { data: user } = await supabase
    .from("users")
    .select("id, name, is_admin")
    .eq("id", session.userId)
    .maybeSingle();

  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({
    user: { id: user.id, name: user.name, isAdmin: user.is_admin },
  });
}
