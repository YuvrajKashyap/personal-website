import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error Node runs this source directly.
import { hasJsonMediaType, readSubmissionBody, submissionBodyByteLimit, submissionReferrer, submissionSourcePath } from "./request.ts";

const endpoint = "https://example.test/api/submissions";

test("JSON media type allows charset and requires an exact match", () => {
  assert.ok(hasJsonMediaType(new Headers({ "content-type": "Application/JSON; charset=UTF-8" })));
  assert.equal(hasJsonMediaType(new Headers({ "content-type": "application/jsonlines" })), false);
});

test("reads JSON up to and including the byte limit", async () => {
  const value = "x".repeat(submissionBodyByteLimit - 2);
  const request = new Request(endpoint, { method: "POST", body: JSON.stringify(value) });
  assert.deepEqual(await readSubmissionBody(request), { ok: true, payload: value });
});

test("counts actual bytes for multibyte input without a declared length", async () => {
  const value = "é".repeat(submissionBodyByteLimit / 2);
  const request = new Request(endpoint, { method: "POST", body: JSON.stringify(value) });
  assert.deepEqual(await readSubmissionBody(request), { ok: false, reason: "too_large" });
});

test("handles invalid JSON and empty bodies", async () => {
  for (const body of [undefined, ""]) {
    const request = new Request(endpoint, { method: "POST", body });
    assert.deepEqual(await readSubmissionBody(request), { ok: false, reason: "invalid_json" });
  }
});

test("retains only routing metadata", () => {
  assert.equal(submissionSourcePath("/projects/../mail?ref=sample#form"), "/mail");
  assert.equal(submissionSourcePath("//example.test/elsewhere"), "/");
  assert.equal(submissionReferrer("https://user:password@example.test/a?query=value#fragment"), "https://example.test/a");
  assert.equal(submissionReferrer("about:blank"), null);
});
