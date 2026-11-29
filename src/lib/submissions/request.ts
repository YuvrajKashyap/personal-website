// Enough for every supported field at its limit, including JSON Unicode escapes.
export const submissionBodyByteLimit = 32 * 1024;

type SubmissionBody =
  | { ok: true; payload: unknown }
  | { ok: false; reason: "too_large" | "invalid_json" };

export function hasJsonMediaType(headers: Headers) {
  return headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() === "application/json";
}

export async function readSubmissionBody(request: Request): Promise<SubmissionBody> {
  const reader = request.body?.getReader();
  if (!reader) return { ok: false, reason: "invalid_json" };

  let bytes = 0;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > submissionBodyByteLimit) {
        void reader.cancel().catch(() => {});
        return { ok: false, reason: "too_large" };
      }
      text += decoder.decode(value, { stream: true });
    }
    return { ok: true, payload: JSON.parse(text + decoder.decode()) };
  } catch {
    void reader.cancel().catch(() => {});
    return { ok: false, reason: "invalid_json" };
  } finally {
    reader.releaseLock();
  }
}

export function submissionSourcePath(value: string) {
  const base = "https://yuvrajkashyap.com";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  try {
    const url = new URL(value, base);
    return url.origin === base && !url.pathname.startsWith("//") ? url.pathname : "/";
  } catch {
    return "/";
  }
}

export function submissionReferrer(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.origin + url.pathname;
    }
  } catch {
    // An invalid referrer carries no useful routing information.
  }
  return null;
}
