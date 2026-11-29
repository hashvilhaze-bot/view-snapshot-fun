export function safeAddress(value: string, media = false) {
  if (!value || value.includes("\\") || Array.from(value).some((char) => char.charCodeAt(0) <= 32))
    return false;
  if (/^\/(?!\/)/.test(value)) return true;
  if (!media && /^(#[\w-]+|mailto:[^<>\s]+|tel:\+?[\d()-]+)$/.test(value)) return true;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}
