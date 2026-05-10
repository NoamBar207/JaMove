/** Tab4U chord pages use `/tabs/songs/{numericId}_{slug}.html`. */
export function tab4uNumericSongId(sourceUrl: string): string | null {
  try {
    const pathname = new URL(sourceUrl).pathname;
    const m = pathname.match(/\/tabs\/songs\/(\d+)_/i);
    return m?.[1] ?? null;
  } catch {
    return null;
  }
}

export function jamoveoImportedIdFromTab4uUrl(sourceUrl: string): string | null {
  const n = tab4uNumericSongId(sourceUrl);
  return n !== null ? `tab4u:${n}` : null;
}

export function canonicalTab4uHttpsUrl(raw: string): string {
  const u = raw.trim().startsWith("http") ? raw.trim() : `https://www.tab4u.com/${raw.trim().replace(/^\/+/, "")}`;
  const parsed = new URL(u);
  if (!parsed.hostname.toLowerCase().endsWith("tab4u.com")) {
    throw new Error(`Expected a tab4u.com URL, got host ${parsed.hostname}`);
  }
  parsed.protocol = "https:";
  return parsed.href;
}
