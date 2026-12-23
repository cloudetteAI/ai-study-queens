export const PII_KEYS = [
  "email",
  "emailAddress",
  "email_address",
  "name",
  "given_name",
  "family_name",
  "givenName",
  "familyName",
  "legalName",
  "legal_name",
  "fullName",
  "full_name",
  "phone",
  "phoneNumber",
  "phone_number",
  "picture",
  "photo",
  "address"
];

export function collectKeys(value, found = []) {
  if (!value || typeof value !== "object") return found;
  if (Array.isArray(value)) {
    value.forEach((item) => collectKeys(item, found));
    return found;
  }
  Object.keys(value).forEach((key) => {
    found.push(key);
    collectKeys(value[key], found);
  });
  return found;
}

export function findPiiKeys(value) {
  const keys = collectKeys(value).map((key) => key.toLowerCase());
  return PII_KEYS.filter((pii) => keys.includes(pii.toLowerCase()));
}

export function stripPii(value) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(stripPii);
  const out = {};
  Object.keys(value).forEach((key) => {
    if (PII_KEYS.some((pii) => pii.toLowerCase() === key.toLowerCase())) return;
    out[key] = stripPii(value[key]);
  });
  return out;
}
