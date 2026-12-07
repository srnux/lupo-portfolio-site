# Gallery share links — design

## Intent

Visitors can share a single gallery work as a link. Pasted into a chat app (WhatsApp, iMessage, Discord, Slack…), the link shows a preview card with a small thumbnail and the work's title. Opening it lands on that exact work in the lightbox.

## Goals

- A share button in the lightbox for the work being viewed.
- Each work has a stable link that opens the lightbox on that work.
- The link preview shows that work's own small thumbnail and title.

## Non-goals

- Sharing or downloading the image file itself.
- Links that keep the language (EN/DE) or scroll position.
- Share buttons on the grid tiles (only in the lightbox).

## Anti-goals

- Anything that hands out the full-resolution image. This would undercut the site's copyright stance (right-click block, `noai`, legal text).
- Previews that all look the same, or links that open the wrong work.

## Constraints

- Static hosting on GitHub Pages, with no server. The query string doesn't change which file is served.
- Link-preview crawlers don't run JavaScript. They only read the static HTML `og:` tags.
- `og:image` and `og:url` must be absolute URLs.
- The Vite `base: "./"` relative setup stays as it is.
- `robots.txt` already lets preview bots in (they fall under `User-agent: *`). It needs no change.

## Approaches considered

1. **React only (`?work=…`)**: links open the right work, but every preview shows the same generic site card. Rejected because it doesn't give each work its own thumbnail.
2. **React plus generated preview stubs**: **chosen.** React handles opening the work and navigation. The build writes one tiny static HTML file per work, holding only that work's preview tags and a redirect into the app.
3. **A full copy of the app for each work (`/work/<slug>/`)**: cleaner URLs, but it needs absolute asset paths and ties the build to one host. Rejected because it adds moving parts for a cosmetic gain.

## Decided design

**Slug.** Each work's slug is its image filename without the extension (`sorrowful.jpg` → `sorrowful`). It's derived from the filename, so there's nothing extra to maintain in `content.ts`.

**React side**
- On load, `App` reads `?work=<slug>`. If the slug matches a work, it opens the lightbox at that work. An unknown slug is ignored, so the page opens normally.
- While the lightbox is open, the URL reflects the current work: `?work=<slug>`, updated with `history.replaceState` as the visitor pages through with ← / →. Closing the lightbox removes the parameter.
- The lightbox gets a share button in the caption. It calls `navigator.share({ title, url })` where that's available (phones), and otherwise copies the URL to the clipboard and briefly shows "Link copied". If neither is available (non-secure contexts such as `http://192.168.x.x` on a phone), it shows the link in a small pre-selected text field so the button always does something. Labels come in EN and DE, in `COPY`.
- The shared URL is the work's stub URL (below), not `?work=`, so the preview card shows the thumbnail.

**Build side (Vite plugin, build only)**
- For each work, it generates a thumbnail of about 600px on the long edge, compressed JPEG, into `dist/w/<slug>.jpg`, using `sharp` (a new devDependency).
- For each work, it writes `dist/w/<slug>.html` containing:
  - `og:title` (work title, "· Lupo"), `og:description` (site tagline), `og:type=website`, `og:url`, and `og:image` with absolute URLs plus width and height, `twitter:card=summary_large_image`
  - the existing copyright, `tdm-reservation` and `robots noai, noimageai` meta tags
  - an instant redirect to `../?work=<slug>` (`<meta http-equiv="refresh">`, with a plain link as a fallback)
- The site's absolute origin, `https://lupoart.de/` (the custom domain set in the GitHub Pages settings), lives in one constant. The `srnux.github.io/lupo-portfolio-site/` address redirects there, so previews and shared links always use lupoart.de.
- Shared links look like `https://lupoart.de/w/sorrowful.html`.

## Left to the builder

- How the plugin reads the work list. `content.ts` uses `import.meta.env.BASE_URL`, which isn't available in the Vite config. You could split the plain data (filename, title) into its own module, or load it through Vite.
- Where the share button sits in the caption and how it looks, consistent with the existing lightbox styling.
- How long the "Link copied" confirmation shows.
- Update the README's "Live site" line to https://lupoart.de/ (it still names the github.io address).

## Testing on localhost

1. `pnpm dev`: `http://localhost:5181/?work=sorrowful` opens the lightbox on Sorrowful; ← / → update `?work=`; closing removes it; `?work=nonsense` loads normally.
2. `pnpm build && pnpm preview`: `http://localhost:5181/w/sorrowful.html` redirects to the app with Sorrowful open; `app/dist/w/` holds one `.html` and one small `.jpg` per work; view-source shows `og:` tags pointing at `https://lupoart.de/…`.
3. Share button: share sheet or clipboard on `localhost`; the link-field fallback on a phone over the LAN.
4. The real preview card can only be checked after deploy (opengraph.xyz or sending the link to yourself), since chat apps can't reach localhost.
