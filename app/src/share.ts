/**
 * Share links for single works. Kept free of browser globals at module level
 * so the build (vite.config.ts) can import SITE_ORIGIN too.
 */

/** Public address of the site. Previews need absolute URLs, so this is the one place it lives. */
export const SITE_ORIGIN = "https://lupoart.de/";

const PARAM = "work";

/** The link a visitor shares: a small preview page that redirects to the work. */
export function shareUrl(slug: string): string {
  return `${SITE_ORIGIN}w/${slug}.html`;
}

/** The work slug in a query string, or null when missing or empty. */
export function readWorkParam(search: string): string | null {
  return new URLSearchParams(search).get(PARAM) || null;
}

/** `href` reduced to path + query + hash, with `?work=` set to `slug` or removed when null. */
export function withWorkParam(href: string, slug: string | null): string {
  const url = new URL(href);
  if (slug) url.searchParams.set(PARAM, slug);
  else url.searchParams.delete(PARAM);
  const query = url.searchParams.toString();
  return `${url.pathname}${query ? `?${query}` : ""}${url.hash}`;
}

export type ShareOutcome = "shared" | "copied" | "manual" | "cancelled";

/**
 * Shares `url` through the native share sheet, else copies it, else reports
 * "manual" so the caller can show the link for copying by hand.
 */
export async function shareLink(
  url: string,
  title: string,
  nav: Partial<Pick<Navigator, "share" | "clipboard">> = navigator,
): Promise<ShareOutcome> {
  if (nav.share) {
    try {
      await nav.share({ title, url });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    }
  }
  if (nav.clipboard) {
    try {
      await nav.clipboard.writeText(url);
      return "copied";
    } catch {
      // Clipboard blocked (permissions, non-secure context): fall through.
    }
  }
  return "manual";
}
