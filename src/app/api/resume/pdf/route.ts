import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createResumeDocument } from "@/lib/pdf/cv-document";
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

  let body: { data?: ResumeFormData };
  try {
    body = await request.json();
  } catch (error) {
    console.error("Failed to parse resume payload", error);
    return NextResponse.json({ message: "Payload tidak valid." }, { status: 400 });
  }

  if (!body?.data) {
    return NextResponse.json({ message: "Data CV tidak ditemukan." }, { status: 400 });
  }

  const pdfBuffer = await renderToBuffer(createResumeDocument(body.data));
  const response = new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=cv.pdf",
      "Cache-Control": "no-store",
    },
  });

  return response;
}
