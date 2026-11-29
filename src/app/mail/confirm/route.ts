import { readMailBody } from "@/lib/mail/body";
import { NextRequest, NextResponse } from "next/server";
import { kitDestination, receiptCookie, receiptLifetime, validReceipt } from "@/lib/mail/confirmation";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

// Keep the recipient-specific Kit URL out of request logs and analytics.
// This isolated document sets the receipt in the browser opening the email.
export function GET() {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Confirm your email</title>
<form action="/mail/confirm" method="post"><input type="hidden" name="receipt"><input type="hidden" name="next"></form>
<a href="/mail">Return to Yuv Got Mail</a>
<script>
const values = new URLSearchParams(location.hash.slice(1));
history.replaceState(null, "", location.pathname);
const form = document.forms[0];
if (values.get("next")) {
  form.elements.receipt.value = values.get("receipt") || "";
  form.elements.next.value = values.get("next");
  form.submit();
} else location.replace("/mail");
</script></html>`, { headers: { ...headers, "Referrer-Policy": "same-origin", "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; form-action 'self' https://app.kit.com https://app.convertkit.com https://yuv-got-mail.kit.com; frame-ancestors 'none'; base-uri 'none'" } });
}

export async function POST(request: NextRequest) {
  // Next may normalize the URL hostname (including loopback addresses).
  // Host is the authority to which the browser actually submitted the form.
  const authority = request.headers.get("host");
  if (!authority || request.headers.get("origin") !== request.nextUrl.protocol + "//" + authority) {
    return new Response(null, { status: 403, headers });
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
    return new Response(null, { status: 415, headers });
  }
  const result = await readMailBody(request, 16 * 1024);
  if (!result.ok) return new Response(null, { status: result.status, headers });
  const form = new URLSearchParams(result.body.toString("utf8"));
  const destination = kitDestination(form.get("next") ?? "");
  const receipt = form.get("receipt");
  const response = NextResponse.redirect(destination ?? new URL("/mail", request.url), { status: 303, headers });
  response.cookies.set(receiptCookie, destination && validReceipt(receipt) ? receipt : "", {
    path: "/mail", httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:",
    maxAge: destination && validReceipt(receipt) ? receiptLifetime : 0,
  });
  return response;
}
