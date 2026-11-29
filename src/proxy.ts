import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { getProjectBySlug } from "@/lib/projects/projects";
import { usesLocalProjectData } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";

function cleanEnvValue(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function getSupabaseProxyConfig() {
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey = cleanEnvValue(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const anonKey = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const key = publishableKey ?? anonKey;

  if (!url || !key) {
    return null;
  }

  return { url, key };
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/projects/")) {
    if (!usesLocalProjectData()) return NextResponse.next();

    let slug: string;
    try {
      slug = decodeURIComponent(request.nextUrl.pathname.split("/")[2]);
    } catch {
      return new NextResponse("Invalid project URL", { status: 400 });
    }
    // Set the HTTP status before rendering the normal project boundary.
    // A thrown App Router 404 can otherwise ship only a hydration shell.
    const missing = getProjectBySlug(slug)?.visibility !== "published";
    return NextResponse.next({ status: missing ? 404 : 200 });
  }

  const config = getSupabaseProxyConfig();

  if (!config) {
    return NextResponse.next({
      request,
    });
  }

  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(config.url, config.key, {
    auth: {
      flowType: "pkce",
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({
          request,
        });

        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  await supabase.auth.getClaims();

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/projects/:slug"],
};
