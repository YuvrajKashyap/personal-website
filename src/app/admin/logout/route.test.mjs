import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { NextRequest } from "next/server.js";

// Exercise the route without credentials or an external Auth service.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "@/lib/supabase/server") {
      return { shortCircuit: true, url: "data:text/javascript,export const createSupabaseServerClient = async () => null" };
    }
    if (specifier === "@/lib/supabase/redirect") {
      return next(new URL("../../../lib/supabase/redirect.ts", import.meta.url).href, context);
    }
    return next(specifier === "next/server" ? "next/server.js" : specifier, context);
  },
});
const { POST } = await import("./route.ts");
hooks.deregister();

for (const origin of ["http://127.0.0.1:4198", "http://localhost:4198", "https://example.test"]) {
  test(`logout preserves the browser origin at ${origin}`, async () => {
    const host = new URL(origin).host;
    const request = new NextRequest(origin + "/admin/logout", { method: "POST", headers: { origin, host } });
    const response = await POST(request);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), origin + "/admin/login?status=setup_required");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  });
}

test("logout requires a matching scheme, host and port", async () => {
  for (const origin of ["http://other.test:4198", "https://localhost:4198", "http://localhost:4199", "null", null]) {
    const request = new NextRequest("http://localhost:4198/admin/logout", {
      method: "POST",
      headers: { host: "localhost:4198", ...(origin && { origin }) },
    });
    assert.equal((await POST(request)).status, 403);
  }
});
