import type { NextRequest } from "next/server";

import { privateAuthRedirect } from "@/lib/supabase/redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  // Next normalizes numeric loopback hosts in nextUrl. The browser retains
  // the actual request authority in its Origin header and cookie scope.
  const host = request.headers.get("host");
  const origin = request.nextUrl.protocol + "//" + host;
  const headers = { "Cache-Control": "private, no-store" };
  if (!host || request.headers.get("origin") !== origin) {
    return new Response("Invalid request origin.", { status: 403, headers });
  }

  const redirectUrl = new URL("/admin/login", origin);
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    redirectUrl.searchParams.set("status", "setup_required");
    return privateAuthRedirect(redirectUrl);
  }

  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    return new Response("Sign out failed. Please try again.", { status: 502, headers });
  }

  redirectUrl.searchParams.set("status", "signed_out");
  return privateAuthRedirect(redirectUrl);
}
