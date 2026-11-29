export async function readMailBody(request: Request, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400 } as const;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return { ok: false, status: 413 } as const;
      }
      chunks.push(value);
    }
    return { ok: true, body: Buffer.concat(chunks) } as const;
  } catch {
    return { ok: false, status: 400 } as const;
  } finally {
    reader.releaseLock();
  }
}
