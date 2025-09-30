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
    .from("resume_versions")
    .select("id, data, score, created_at")
    .eq("user_id", userData.user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("Failed to load versions", error);
    if (error.code === "PGRST205") {
      return NextResponse.json(
        {
          message:
            "Tabel 'resume_versions' belum dibuat. Jalankan migration terbaru sebelum menggunakan fitur versi.",
        },
        { status: 500 },
      );
    }
    return NextResponse.json({ message: "Gagal memuat versi CV." }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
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

  let body: { data?: ResumeFormData; score?: CVScoreReport | null; label?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Payload tidak valid." }, { status: 400 });
  }

  if (!body?.data) {
    return NextResponse.json({ message: "Data CV wajib diisi." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("resume_versions")
    .insert({
      user_id: userData.user.id,
      data: body.data,
      score: body.score ?? null,
      label: body.label ?? null,
    })
    .select("id, created_at")
    .single();

  if (error) {
    console.error("Failed to create version", error);
    if (error.code === "PGRST205") {
      return NextResponse.json(
        {
          message:
            "Tabel 'resume_versions' belum tersedia. Jalankan migration terbaru sebelum menyimpan versi.",
        },
        { status: 500 },
      );
    }
    return NextResponse.json({ message: "Gagal menyimpan versi CV." }, { status: 500 });
  }

  return NextResponse.json(data);
}
