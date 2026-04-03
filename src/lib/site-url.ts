/**
 * Canonieke site-origin voor metadata, sitemap en robots.
 * Zet NEXT_PUBLIC_SITE_URL in productie (https://jouw-domein.nl).
 */
export function getSiteOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      return new URL(raw).origin;
    } catch {
      /* ongeldige URL */
    }
  }
  return "http://localhost:3000";
}

export function getMetadataBaseUrl(): URL {
  return new URL(getSiteOrigin());
}
