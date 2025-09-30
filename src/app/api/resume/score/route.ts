import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { evaluateResume } from "@/lib/scoring/cv-score";
import type { ResumeFormData } from "@/types/resume";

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

  let payload: { data?: ResumeFormData; jobDescription?: string; jobKeywords?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ message: "Payload tidak valid." }, { status: 400 });
  }

  if (!payload?.data) {
    return NextResponse.json({ message: "Data CV tidak ditemukan." }, { status: 400 });
  }

  const report = evaluateResume(payload.data, {
    jobDescription: payload.jobDescription,
    jobKeywords: payload.jobKeywords,
  });

  return NextResponse.json(report);
}
