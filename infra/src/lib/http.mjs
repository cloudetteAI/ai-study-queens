export function json(statusCode, body, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders
    },
    body: JSON.stringify(body)
  };
}

export function parseBody(event) {
  if (!event || event.body == null || event.body === "") return {};
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return null;
  }
}

export function getSub(event) {
  const claims = event?.requestContext?.authorizer?.jwt?.claims;
  const sub = claims && typeof claims.sub === "string" ? claims.sub.trim() : "";
  return sub || null;
}

export function getMethod(event) {
  return (event?.requestContext?.http?.method || event?.httpMethod || "GET").toUpperCase();
}

export function getPath(event) {
  return event?.rawPath || event?.requestContext?.http?.path || event?.path || "/";
}
