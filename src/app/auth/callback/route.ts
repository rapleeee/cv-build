import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const redirectPath = requestUrl.searchParams.get("redirect") ?? "/builder";

  if (!supabase || !code) {
    const fallback = new URL("/", requestUrl.origin);
    return NextResponse.redirect(fallback);
  }

  await supabase.auth.exchangeCodeForSession(code);

  const target = redirectPath.startsWith("/")
    ? new URL(redirectPath, requestUrl.origin)
    : new URL("/builder", requestUrl.origin);

  return NextResponse.redirect(target);
}
