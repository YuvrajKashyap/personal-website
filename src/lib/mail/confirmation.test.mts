import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import test from "node:test";

const { validKitSignature, confirmationEvents, hasConfirmedSignup, kitDestination } =
  (await import(new URL("./confirmation.ts", import.meta.url).href)) as typeof import("./confirmation");

test("Kit signature covers the raw bytes and timestamp", () => {
  const body = Buffer.from('{"events": []}');
  const t = Math.floor(Date.now() / 1000);
  const sign = (time: number) => createHmac("sha256", "fixture").update(time + ".").update(body).digest("hex");
  assert.ok(validKitSignature(body, `t=${t},v1=previous,v1=${sign(t)}`, "fixture"));
  assert.equal(validKitSignature(Buffer.from('{"events":[]}'), `t=${t},v1=${sign(t)}`, "fixture"), false);
  assert.equal(validKitSignature(body, `t=${t-601},v1=${sign(t-601)}`, "fixture"), false);
});

test("requires the matching subscriber, newsletter form and active transition", () => {
  const subscriber = { id: 99, state: "active", fields: {yk_mail_receipt: randomUUID()} };
  const event = {id: randomUUID(), created: new Date().toISOString(), data: {subscriber, form: {id: 9783767}}};
  const joined = {...event, type: "subscriber.subscribed_to_form"};
  const active = {...event, id: randomUUID(), type: "subscriber.activated"};
  const rows = confirmationEvents([active, joined], "9783767");
  assert.ok(hasConfirmedSignup(rows));
  assert.equal(hasConfirmedSignup(rows.slice(0, 1)), false);
  assert.equal(hasConfirmedSignup([{...rows[0], subscriber_id: 1}, rows[1]]), false);
  assert.equal(hasConfirmedSignup(confirmationEvents([active, joined], "123")), false);
  assert.equal(hasConfirmedSignup(confirmationEvents([joined, {...active, data:{subscriber:{...subscriber,state:"inactive"}}}], "9783767")), false);
  assert.equal(kitDestination("https://example.test/confirm"), null);
  assert.equal(kitDestination("https://app.kit.com/confirm")?.hostname, "app.kit.com");
});
