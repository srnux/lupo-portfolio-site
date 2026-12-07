import { SITE_ORIGIN, shareUrl } from "../src/share";

export type StubInput = {
  slug: string;
  title: string;
  /** Thumbnail size in pixels, as written by sharp. */
  width: number;
  height: number;
};

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * Preview page for one work: Open Graph tags for chat-app link cards (which
 * don't run JavaScript), then an instant redirect into the app at that work.
 */
export function stubHtml({ slug, title, width, height }: StubInput): string {
  const name = esc(`${title} · Lupo`);
  const target = esc(`../?work=${encodeURIComponent(slug)}`);
  const meta = (attr: "name" | "property", key: string, value: string) =>
    `    <meta ${attr}="${key}" content="${esc(value)}" />`;
  return [
    "<!doctype html>",
    '<html lang="en">',
    "  <head>",
    '    <meta charset="utf-8" />',
    `    <title>${name}</title>`,
    meta("property", "og:title", `${title} · Lupo`),
    meta("property", "og:description", "Illustration & Concept Art by Lupo"),
    meta("property", "og:type", "website"),
    meta("property", "og:url", shareUrl(slug)),
    meta("property", "og:image", `${SITE_ORIGIN}w/${slug}.jpg`),
    meta("property", "og:image:width", String(width)),
    meta("property", "og:image:height", String(height)),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "copyright", "© Lupo. All rights reserved."),
    meta("name", "tdm-reservation", "1"),
    meta("name", "robots", "noai, noimageai"),
    `    <meta http-equiv="refresh" content="0; url=${target}" />`,
    "  </head>",
    "  <body>",
    `    <a href="${target}">${esc(title)}</a>`,
    "  </body>",
    "</html>",
    "",
  ].join("\n");
}
