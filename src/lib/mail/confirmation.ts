import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { MailConfirmationEvent } from "../supabase/database.types";

export const receiptCookie = "yk-mail-receipt";
export const receiptLifetime = 7 * 24 * 60 * 60;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validReceipt(value: unknown): value is string {
  return typeof value === "string" && uuid.test(value);
}

export function receiptHash(receipt: string) {
  return createHash("sha256").update(receipt).digest("hex");
}

export function validKitSignature(body: Buffer, header: string, secret: string) {
  const parts = header.split(",").map(part => part.trim());
  const timestamp = parts.find(part => part.startsWith("t="))?.slice(2);
  if (!secret || !timestamp || !/^\d{10}$/.test(timestamp) ||
      Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(timestamp + ".").update(body).digest();
  return parts.some(part => /^v1=[a-f\d]{64}$/i.test(part) &&
    timingSafeEqual(expected, Buffer.from(part.slice(3), "hex")));
}

type KitEvent = {
  id?: string;
  type?: string;
  created?: string;
  data?: {
    form?: { id?: number };
    subscriber?: { id?: number; state?: string; fields?: { yk_mail_receipt?: string } };
  };
};

export function confirmationEvents(events: KitEvent[], formId: string): MailConfirmationEvent[] {
  const result: MailConfirmationEvent[] = [];
  for (const event of events) {
    const subscriber = event?.data?.subscriber;
    const receipt = subscriber?.fields?.yk_mail_receipt;
    if (!validReceipt(receipt) || !subscriber?.id || !event.id || !event.created) continue;
    const occurred = Date.parse(event.created);
    if (!Number.isFinite(occurred) || occurred < Date.now() - receiptLifetime * 1000) continue;
    const activated = event.type === "subscriber.activated" && subscriber.state === "active";
    const joined = event.type === "subscriber.subscribed_to_form" && String(event.data?.form?.id) === formId;
    if (activated || joined) result.push({
      event_id: event.id, subscriber_id: subscriber.id, receipt_hash: receiptHash(receipt),
      kind: activated ? "activated" : "joined", occurred_at: new Date(occurred).toISOString(),
    });
  }
  return result;
}

export function hasConfirmedSignup(events: Pick<MailConfirmationEvent, "subscriber_id" | "kind">[]) {
  const joined = new Set(events.filter(event => event.kind === "joined").map(event => event.subscriber_id));
  return events.some(event => event.kind === "activated" && joined.has(event.subscriber_id));
}

export function kitDestination(raw: string) {
  try {
    const url = new URL(raw);
    const hosts = ["app.kit.com", "app.convertkit.com", "yuv-got-mail.kit.com"];
    if (url.protocol === "https:" && hosts.includes(url.host) && !url.username && !url.password) return url;
  } catch { /* An incomplete email template can leave a non-URL here. */ }
  return null;
}
