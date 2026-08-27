import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { createSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  const { code } = await req.json();

  if (!code || typeof code !== "string") {
    return NextResponse.json({ error: "Code is required" }, { status: 400 });
  }

  const supabase = supabaseServer();
  const { data: user, error } = await supabase
    .from("users")
    .select("id, code, name, is_admin")
    .eq("code", code.trim())
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
  if (!user) {
    return NextResponse.json({ error: "Invalid code" }, { status: 401 });
  }

  await createSession({
    userId: user.id,
    code: user.code,
    isAdmin: user.is_admin,
  });

  return NextResponse.json({
    user: { id: user.id, name: user.name, isAdmin: user.is_admin },
  });
}
