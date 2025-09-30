import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { message: "Konfigurasi Supabase belum lengkap." },
      { status: 500 },
    );
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return NextResponse.json({ message: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  let body: { type?: string; metadata?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Payload tidak valid." }, { status: 400 });
  }

  if (!body?.type) {
    return NextResponse.json({ message: "Tipe event wajib diisi." }, { status: 400 });
  }

  const { error } = await supabase.from("resume_events").insert({
    user_id: userData.user.id,
    type: body.type,
    metadata: body.metadata ?? null,
  });

  if (error) {
    console.error("Failed to store analytics event", error);
    return NextResponse.json({ message: "Gagal mencatat event." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
