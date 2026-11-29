import { NextResponse } from "next/server";

export function privateAuthRedirect(destination: URL) {
  return NextResponse.redirect(destination, {
    status: 303,
    headers: { "Cache-Control": "private, no-store" },
  });
}
