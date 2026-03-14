import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = createClient();
  await supabase.auth.signOut();
  const origin =
    request.headers.get("origin") ??
    request.headers.get("referer")?.split("/").slice(0, 3).join("/") ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000";
  const base = origin.startsWith("http") ? origin : `https://${origin}`;
  return NextResponse.redirect(`${base}/`, 302);
}
