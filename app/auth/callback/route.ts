import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/supabase";

// Exchanges the one-time code from a Supabase email link (recovery/invite) for a
// session, then forwards to `next` (same-origin only).
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const nextParam = request.nextUrl.searchParams.get("next") || "/reset";
  const next = nextParam.startsWith("/") ? nextParam : "/reset";
  if (code) {
    const db = await database();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/login?status=error", request.url));
  }
  return NextResponse.redirect(new URL(next, request.url));
}
