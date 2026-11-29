import assert from "node:assert/strict";
import test from "node:test";
const { isPrivatePath, publicAnalyticsUrl, sanitizeAnalyticsProperties } =
  (await import(new URL("./privacy.ts", import.meta.url).href)) as typeof import("./privacy");

test("private routes and URLs stay out of telemetry", () => {
  const origin = "https://example.org";
  assert.equal(isPrivatePath("/admin"), true);
  assert.equal(isPrivatePath("/api/submissions"), true);
  assert.equal(isPrivatePath("/administration"), false);
  assert.equal(publicAnalyticsUrl("/admin/login?next=private", origin), undefined);
  assert.deepEqual(sanitizeAnalyticsProperties({
    $current_url: "/mail?email=private#secret",
    $referrer: "/admin/login",
    $utm_campaign: "private",
    $set_once: { $initial_current_url: "https://user:pass@example.org/?x=1" },
    project_slug: "abc"
  }, origin), { $current_url: origin + "/mail", $set_once: { $initial_current_url: origin + "/" }, project_slug: "abc" });
});
