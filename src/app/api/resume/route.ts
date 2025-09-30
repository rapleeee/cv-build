import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ResumeFormData } from "@/types/resume";
import type { CVScoreReport } from "@/lib/scoring/cv-score";

export async function GET() {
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

  const { data, error } = await supabase
    .from("resumes")
    .select("id, data, score, updated_at")
    .eq("user_id", userData.user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Failed to load resume", error);
    if (error.code === "42703" || error.code === "PGRST204" || error.code === "PGRST205") {
      return NextResponse.json(
        {
          message:
            "Struktur tabel Supabase belum diperbarui. Jalankan migration terbaru untuk menambahkan kolom 'score' dan tabel pendukung.",
        },
        { status: 500 },
      );
    }
    return NextResponse.json({ message: "Gagal memuat data CV." }, { status: 500 });
  }

  return NextResponse.json(data ?? null);
}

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

  let body: { data?: ResumeFormData; score?: CVScoreReport | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Payload tidak valid." }, { status: 400 });
  }

  if (!body?.data) {
    return NextResponse.json({ message: "Data CV wajib diisi." }, { status: 400 });
  }

  const payload = {
    user_id: userData.user.id,
    data: body.data,
    score: body.score ?? null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("resumes")
    .upsert(payload, { onConflict: "user_id" })
    .select("id, updated_at")
    .single();

  if (error) {
    console.error("Failed to save resume", error);
    if (error.code === "PGRST204" || error.code === "42703") {
      return NextResponse.json(
        {
          message:
            "Kolom 'score' belum tersedia pada tabel 'resumes'. Jalankan migration terbaru sebelum menyimpan CV.",
        },
        { status: 500 },
      );
    }
    return NextResponse.json({ message: "Gagal menyimpan CV." }, { status: 500 });
  }

  return NextResponse.json(data);
}
