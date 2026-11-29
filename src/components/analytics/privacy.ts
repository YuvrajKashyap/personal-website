export function isPrivatePath(path: string) {
  return /^\/(?:admin|api)(?:\/|$)/i.test(path);
}

export function publicAnalyticsUrl(value: string, origin: string) {
  try {
    const url = new URL(value, origin);
    if (!["http:", "https:"].includes(url.protocol)) return undefined;
    if (url.origin === origin && isPrivatePath(url.pathname)) return undefined;
    return url.origin + url.pathname;
  } catch {
    return undefined;
  }
}

export function sanitizeAnalyticsProperties(properties: Record<string, unknown>, origin: string) {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (/utm_|(?:^|_)(?:gclid|fbclid|msclkid|dclid|query|hash)(?:_|$)/i.test(key)) continue;
    if (typeof value === "string" && /(?:url|referrer)$/.test(key)) {
      const url = publicAnalyticsUrl(value, origin);
      if (url) safe[key] = url;
    } else if ((key === "$set" || key === "$set_once") && value && typeof value === "object") {
      safe[key] = sanitizeAnalyticsProperties(Object.fromEntries(Object.entries(value)), origin);
    } else {
      safe[key] = value;
    }
  }
  return safe;
}
