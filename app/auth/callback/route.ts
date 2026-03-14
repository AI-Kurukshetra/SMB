import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Auth callback: Supabase redirects here after email confirmation (or OAuth).
 * Exchanges code for session, then redirects to login page so user can sign in.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/auth/login?confirmed=1";
  const redirectUrl = request.nextUrl.clone();

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      redirectUrl.pathname = "/auth/login";
      redirectUrl.search = "";
      redirectUrl.searchParams.set("error", error.message);
      return NextResponse.redirect(redirectUrl);
    }

    if (next.startsWith("/")) {
      const nextUrl = new URL(next, request.nextUrl.origin);
      redirectUrl.pathname = nextUrl.pathname;
      redirectUrl.search = nextUrl.search;
    } else {
      redirectUrl.pathname = "/dashboard";
      redirectUrl.search = "";
    }

    return NextResponse.redirect(redirectUrl);
  }

  redirectUrl.pathname = "/auth/login";
  redirectUrl.search = "";
  return NextResponse.redirect(redirectUrl);
}
