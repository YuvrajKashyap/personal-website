import { readMailBody } from "@/lib/mail/body";
import { mailPageContent } from "@/features/mail/mail-content";
import { confirmationEvents, validKitSignature } from "@/lib/mail/confirmation";
import { createSupabaseServiceClient } from "@/lib/supabase/service-client";

export async function POST(request: Request) {
  const secret = process.env.KIT_WEBHOOK_SECRET;
  const signature = request.headers.get("x-kit-signature");
  if (!secret) return new Response(null, { status: 503 });
  if (!signature || !request.body) return new Response(null, { status: 401 });

  const result = await readMailBody(request, 2 * 1024 * 1024);
  if (!result.ok) return new Response(null, { status: result.status });
  const { body } = result;
  if (!validKitSignature(body, signature, secret)) return new Response(null, { status: 401 });
  let envelope;
  try { envelope = JSON.parse(body.toString("utf8")); } catch { return new Response(null, { status: 400 }); }
  if (!Array.isArray(envelope?.events)) return new Response(null, { status: 400 });
  const rows = confirmationEvents(envelope.events, mailPageContent.formId);
  if (rows.length) {
    const db = createSupabaseServiceClient();
    if (!db) return new Response(null, { status: 503 });
    const { error } = await db.from("mail_confirmation_events").upsert(rows, { onConflict: "event_id", ignoreDuplicates: true });
    if (error) return new Response(null, { status: 503 });
  }
  return new Response(null, { status: 204 });
}
