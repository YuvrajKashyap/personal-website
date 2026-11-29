import "server-only";

import { createSupabaseServiceClient } from "@/lib/supabase/service-client";
import { hasConfirmedSignup, receiptHash, receiptLifetime } from "./confirmation";

export async function lookupConfirmation(receipt: string) {
  const db = createSupabaseServiceClient();
  if (!db) return "unavailable";
  const earliest = new Date(Date.now() - receiptLifetime * 1000).toISOString();
  const { data, error } = await db.from("mail_confirmation_events")
    .select("subscriber_id,kind")
    .eq("receipt_hash", receiptHash(receipt))
    .gte("occurred_at", earliest);
  if (error) return "unavailable";
  return hasConfirmedSignup(data) ? "confirmed" : "pending";
}
