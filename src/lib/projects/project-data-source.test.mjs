import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// The test runner loads TypeScript directly, outside the Next module resolver.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/server") {
      return { shortCircuit: true, url: "data:text/javascript,export async function connection() {}" };
    }
    if (specifier === "server-only") return { shortCircuit: true, url: "data:text/javascript,export {}" };
    if (specifier.startsWith("@/")) {
      return next(new URL("../../" + specifier.slice(2) + ".ts", import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});
const { getPublishedProjectBySlugData, getPublishedProjectsData, getRelatedProjectsData } =
  await import("./project-data-source.ts");
hooks.deregister();

test("published reads page past the server cap, target slugs, and stay closed after withdrawal", async (t) => {
  process.env.SITE_DATA_SOURCE = "auto";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "fixture";

  const rows = Array.from({ length: 8 }, (_, index) => ({
    id: String(index + 1),
    slug: index === 0 ? "aletheia" : "fixture-" + index,
    title: "Fixture " + index,
    order_index: index,
    visibility: "published",
    category: index < 2 ? "ai_systems" : null,
    priority: index < 3 ? "strong" : null,
    status: "live",
  }));
  const requests = [];
  let available = true;
  t.mock.method(globalThis, "fetch", async (input, init) => {
    assert.equal(init.cache, "no-store");
    const url = new URL(input);
    assert.equal(url.host, "127.0.0.1:54321");
    assert.equal(url.pathname, "/rest/v1/projects");
    const params = url.searchParams;
    assert.equal(params.get("visibility"), "eq.published");
    assert.equal(params.get("published_at"), "not.is.null");
    requests.push(params);
    if (!available) return Response.json({ message: "fixture unavailable" }, { status: 403 });

    const result = rows.filter((row) => {
      for (const field of ["slug", "category", "priority", "id"]) {
        const filter = params.get(field);
        if (!filter) continue;
        const [operator, value] = filter.split(".");
        if (operator === "eq" && row[field] !== value) return false;
        if (operator === "neq" && row[field] === value) return false;
        if (operator === "gt" && row[field] <= value) return false;
      }
      return true;
    });
    const offset = Number(params.get("offset"));
    return Response.json(result.slice(offset, offset + Math.min(3, Number(params.get("limit")))));
  });

  assert.deepEqual((await getPublishedProjectsData()).map((p) => p.slug), rows.map((r) => r.slug));
  assert.deepEqual(requests.map((p) => p.get("id")), [null, "gt.3", "gt.6", "gt.8"]);
  requests.length = 0;
  assert.equal((await getPublishedProjectBySlugData("fixture-7")).slug, "fixture-7");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].get("slug"), "eq.fixture-7");

  const first = await getPublishedProjectBySlugData("aletheia");
  requests.length = 0;
  assert.deepEqual((await getRelatedProjectsData(first)).map((p) => p.slug), ["fixture-1", "fixture-2", "fixture-3"]);
  assert.ok(requests.every((p) => p.get("slug") === "neq.aletheia" && Number(p.get("limit")) <= 3));

  rows.shift();
  assert.equal(await getPublishedProjectBySlugData("aletheia"), undefined);
  available = false;
  assert.equal(await getPublishedProjectBySlugData("aletheia"), undefined);
  assert.deepEqual(await getPublishedProjectsData(), []);
  process.env.SITE_DATA_SOURCE = "supabase";
  await assert.rejects(getPublishedProjectsData(), /fixture unavailable/);

  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.SITE_DATA_SOURCE = "auto";
  assert.equal((await getPublishedProjectBySlugData("aletheia")).slug, "aletheia");
});
