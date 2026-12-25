const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseList(value) {
  return String(value || "")
    .split(/[,\n]/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function normalizeEmail(value) {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase();
}

export function parseAllowlistDocument(raw) {
  if (raw == null || raw === "") {
    return { emails: [], domains: [] };
  }
  if (typeof raw === "object") {
    return {
      emails: parseList(Array.isArray(raw.emails) ? raw.emails.join(",") : raw.emails),
      domains: parseList(Array.isArray(raw.domains) ? raw.domains.join(",") : raw.domains)
        .map((domain) => domain.replace(/^@/, ""))
    };
  }
  const text = String(raw).trim();
  if (text.startsWith("{")) {
    try {
      return parseAllowlistDocument(JSON.parse(text));
    } catch {
      return { emails: [], domains: [] };
    }
  }
  const emails = [];
  const domains = [];
  parseList(text).forEach((entry) => {
    if (entry.startsWith("@") || (!entry.includes("@") && entry.includes("."))) {
      domains.push(entry.replace(/^@/, ""));
    } else {
      emails.push(entry);
    }
  });
  return { emails, domains };
}

export function mergeAllowlists(...lists) {
  const emails = new Set();
  const domains = new Set();
  lists.forEach((list) => {
    (list && list.emails ? list.emails : []).forEach((email) => emails.add(email));
    (list && list.domains ? list.domains : []).forEach((domain) => domains.add(String(domain).replace(/^@/, "")));
  });
  return {
    emails: Array.from(emails),
    domains: Array.from(domains)
  };
}

export function isAllowlistConfigured(allowlist) {
  return Boolean(
    allowlist &&
    ((allowlist.emails && allowlist.emails.length) || (allowlist.domains && allowlist.domains.length))
  );
}

export function emailAllowed(email, allowlist) {
  const normalized = normalizeEmail(email);
  if (!EMAIL_RE.test(normalized) || !isAllowlistConfigured(allowlist)) return false;
  if (allowlist.emails.includes(normalized)) return true;
  const domain = normalized.slice(normalized.lastIndexOf("@") + 1);
  return allowlist.domains.includes(domain);
}
