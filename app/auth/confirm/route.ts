import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function buildLoginRedirect(request: NextRequest, error?: string) {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/auth/login";
  loginUrl.search = "";

  if (error) {
    loginUrl.searchParams.set("error", error);
  } else {
    loginUrl.searchParams.set("confirmed", "1");
  }

  return loginUrl;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const successRedirect = request.nextUrl.clone();

  successRedirect.pathname = "/auth/login";
  successRedirect.search = "";

  if (next?.startsWith("/")) {
    const nextUrl = new URL(next, request.nextUrl.origin);
    successRedirect.pathname = nextUrl.pathname;
    successRedirect.search = nextUrl.search;
  } else {
    successRedirect.searchParams.set("confirmed", "1");
  }

  const supabase = createClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (error) {
      return NextResponse.redirect(
        buildLoginRedirect(request, "The verification link is invalid or has expired.")
      );
    }

    await supabase.auth.signOut();
    return NextResponse.redirect(successRedirect);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        buildLoginRedirect(request, "The verification link is invalid or has expired.")
      );
    }

    await supabase.auth.signOut();
    return NextResponse.redirect(successRedirect);
  }

  return NextResponse.redirect(
    buildLoginRedirect(request, "The verification link is invalid or has expired.")
  );
}
