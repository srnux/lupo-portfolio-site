# Gallery Share Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each gallery work gets a shareable link that opens it in the lightbox and shows its own small thumbnail in chat-app previews.

**Architecture:** React reads and writes `?work=<slug>` to open the lightbox on a work. A share button in the lightbox shares `https://lupoart.de/w/<slug>.html`. A build-only Vite plugin writes one static stub per work (Open Graph tags plus a redirect to `../?work=<slug>`) and a ~600px thumbnail next to it.

**Tech Stack:** React 19, Vite 8, TypeScript, pnpm 11; new devDependencies `vitest` (tests) and `sharp` (thumbnails).

**Spec:** `docs/superpowers/specs/2026-12-07-gallery-share-links-design.md`

## Global Constraints

- All commands run in `app/`. Branch: `feature/gallery-share-links`.
- Slug = image filename without extension (`sorrowful.jpg` → `sorrowful`).
- Site origin constant: `https://lupoart.de/`, defined once.
- Shared URL: `https://lupoart.de/w/<slug>.html`. Thumbnail: `https://lupoart.de/w/<slug>.jpg`, ≤ 600px on the long edge, JPEG.
- Stubs carry the existing `copyright`, `tdm-reservation` (`1`) and `robots` (`noai, noimageai`) meta tags.
- Vite `base: "./"` stays unchanged. `robots.txt` stays unchanged.
- Never share or expose the full-resolution image URL.
- All new UI copy exists in both `COPY.en` and `COPY.de`.

## Review Focus

1. Titles with `'`, `&`, `"` or `–` (e.g. "Poseidon's Storm", "Banished – Cover") must be HTML-escaped in stubs and must not break the tags. Test in Task 3.
2. Two images whose filenames differ only by extension produce the same slug. The build must fail with a message naming both. Test in Task 1.
3. Cancelling the native share sheet (`AbortError`) must do nothing: no clipboard copy, no fallback field. Test in Task 2.
4. Writing `?work=` must keep any other query parameters and the hash intact, and removing it must not leave a dangling `?`. Test in Task 2.
5. An unknown or empty `?work=` must load the page normally with no lightbox. Test in Task 2.

---

### Task 1: Plain work data and slugs

Move the work list into a module without `import.meta.env`, so the Vite config can import it. Add vitest.

**Files:**
- Create: `app/src/works.ts`
- Modify: `app/src/content.ts` (the `Work` type, `img`, `WORKS`)
- Modify: `app/package.json` (script `"test": "vitest run"`; devDependencies `vitest`, `sharp`)
- Modify: `app/tsconfig.json` (`include` gains `"build"`)
- Test: `app/src/works.test.ts`

**Interfaces:**
- Produces, in `src/works.ts`:
  - `type WorkData = { file: string; title: string; wide?: boolean; fit?: "cover" | "contain"; bg?: string }`
  - `const WORK_DATA: WorkData[]`: the current list in the current order, with `file` holding the bare filename
  - `function slugOf(file: string): string`: strips the last extension
  - `function assertUniqueSlugs(list: WorkData[]): void`: throws `Error` whose message contains both clashing filenames
- Produces, in `src/content.ts`: `Work` gains `slug: string`; `WORKS = WORK_DATA.map(w => ({ ...w, src: img(w.file), slug: slugOf(w.file) }))` (drop `file` or keep it, the implementer's call)

- [ ] **Step 1: Install dependencies**

Run: `pnpm add -D vitest sharp`. If pnpm 11 blocks sharp's install script, add `sharp` to the allowed builds in `pnpm-workspace.yaml` as pnpm instructs, then rerun. If `minimumReleaseAge` blocks a version, pin the newest allowed version instead of adding exclusions.
Expected: both appear in `devDependencies`; `pnpm exec vitest --version` prints a version.

- [ ] **Step 2: Write failing tests in `src/works.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { WORK_DATA, assertUniqueSlugs, slugOf } from "./works";

describe("slugOf", () => {
  it("strips the extension", () => {
    expect(slugOf("sorrowful.jpg")).toBe("sorrowful");
    expect(slugOf("cavalier-portrait.jpeg")).toBe("cavalier-portrait");
    expect(slugOf("a.b.png")).toBe("a.b");
  });
});

describe("assertUniqueSlugs", () => {
  it("accepts the real gallery", () => {
    expect(() => assertUniqueSlugs(WORK_DATA)).not.toThrow();
  });
  it("names both files when two slugs clash", () => {
    expect(() =>
      assertUniqueSlugs([{ file: "x.jpg", title: "A" }, { file: "x.png", title: "B" }]),
    ).toThrow(/x\.jpg.*x\.png|x\.png.*x\.jpg/);
  });
});
```

- [ ] **Step 3: Run `pnpm test`**: Expected FAIL (module `./works` not found).

- [ ] **Step 4: Implement `src/works.ts`, then switch `content.ts` to build `WORKS` from `WORK_DATA`.** Keep the "how to add a work" comment and move it to `WORK_DATA`, adjusted.

- [ ] **Step 5: Verify**: `pnpm test` PASS; `pnpm build` succeeds; `pnpm dev`, and the gallery looks unchanged.

- [ ] **Step 6: Commit**: `git commit -m "Move work list into a plain data module with slugs"` (plus attribution trailer).

---

### Task 2: Open a work from the URL, and the share button

**Files:**
- Create: `app/src/share.ts`
- Create: `app/src/components/ShareButton.tsx`
- Modify: `app/src/App.tsx` (lightbox state ↔ URL)
- Modify: `app/src/components/Lightbox.tsx` (render `ShareButton` in the `figcaption`)
- Modify: `app/src/content.ts` (`COPY`: `share`, `linkCopied`, `copyLink`)
- Modify: `app/src/styles.css` (share button and fallback field, matching `.lightbox__credit` / `.lightbox__count` styling)
- Test: `app/src/share.test.ts`

**Interfaces:**
- Consumes: `Work.slug` (Task 1).
- Produces, in `src/share.ts`:
  - `const SITE_ORIGIN = "https://lupoart.de/"`
  - `function shareUrl(slug: string): string` → `${SITE_ORIGIN}w/${slug}.html`
  - `function readWorkParam(search: string): string | null`: the `work` value, or `null` when missing or empty
  - `function withWorkParam(href: string, slug: string | null): string`: returns `pathname + search + hash` with `work` set or removed, other params and the hash preserved, and no trailing `?` when the query ends up empty
  - `type ShareOutcome = "shared" | "copied" | "manual" | "cancelled"`
  - `function shareLink(url: string, title: string, nav?: Pick<Navigator, "share" | "clipboard">): Promise<ShareOutcome>`: uses `nav.share` if present (an `AbortError` → `"cancelled"`, any other error → falls through), else `nav.clipboard.writeText` (`"copied"`), else `"manual"`. Defaults to `navigator`.
- `COPY` additions: en `share: "Share"`, `linkCopied: "Link copied"`, `copyLink: "Copy this link"`; de `share: "Teilen"`, `linkCopied: "Link kopiert"`, `copyLink: "Diesen Link kopieren"`.

- [ ] **Step 1: Write failing tests in `src/share.test.ts`**

```ts
import { describe, expect, it, vi } from "vitest";
import { readWorkParam, shareLink, shareUrl, withWorkParam } from "./share";

describe("shareUrl", () => {
  it("points at the stub on lupoart.de", () => {
    expect(shareUrl("sorrowful")).toBe("https://lupoart.de/w/sorrowful.html");
  });
});

describe("readWorkParam", () => {
  it("reads the slug", () => expect(readWorkParam("?work=sorrowful")).toBe("sorrowful"));
  it("is null when missing or empty", () => {
    expect(readWorkParam("")).toBeNull();
    expect(readWorkParam("?work=")).toBeNull();
    expect(readWorkParam("?lang=de")).toBeNull();
  });
});

describe("withWorkParam", () => {
  it("sets the slug and keeps other params and the hash", () => {
    expect(withWorkParam("https://lupoart.de/?a=1#x", "hades")).toBe("/?a=1&work=hades#x");
  });
  it("replaces an existing slug", () => {
    expect(withWorkParam("https://lupoart.de/?work=david", "hades")).toBe("/?work=hades");
  });
  it("removes it without leaving a dangling ?", () => {
    expect(withWorkParam("https://lupoart.de/?work=hades", null)).toBe("/");
    expect(withWorkParam("https://lupoart.de/?a=1&work=hades#x", null)).toBe("/?a=1#x");
  });
});

describe("shareLink", () => {
  const url = "https://lupoart.de/w/hades.html";
  it("uses the share sheet when available", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareLink(url, "Hades", { share } as never)).toBe("shared");
    expect(share).toHaveBeenCalledWith({ title: "Hades", url });
  });
  it("does nothing more when the visitor cancels the share sheet", async () => {
    const writeText = vi.fn();
    const share = vi.fn().mockRejectedValue(new DOMException("x", "AbortError"));
    expect(await shareLink(url, "Hades", { share, clipboard: { writeText } } as never)).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });
  it("copies when there is no share sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await shareLink(url, "Hades", { clipboard: { writeText } } as never)).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(url);
  });
  it("falls back to manual when neither works", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    expect(await shareLink(url, "Hades", { clipboard: { writeText } } as never)).toBe("manual");
    expect(await shareLink(url, "Hades", {} as never)).toBe("manual");
  });
});
```

- [ ] **Step 2: Run `pnpm test`**: Expected FAIL (module `./share` not found).

- [ ] **Step 3: Implement `src/share.ts`.** Use `URL` / `URLSearchParams`.

- [ ] **Step 4: Run `pnpm test`**: Expected PASS.

- [ ] **Step 5: Wire up `App.tsx`**
- Initial state: if `readWorkParam(location.search)` matches a `WORKS[i].slug`, start with `{ works: WORKS, index: i }`; otherwise `null`. Use a lazy `useState` initializer so the lightbox is open on the first render.
- An effect on `lightbox` calls `history.replaceState(null, "", withWorkParam(location.href, lightbox ? lightbox.works[lightbox.index].slug : null))`.

- [ ] **Step 6: Build `ShareButton.tsx` and add it to the `Lightbox` figcaption**
- Props: `{ url: string; title: string; label: string; copiedLabel: string; copyLabel: string }`. Lightbox gets the three labels as new props from `App` (`t.share`, `t.linkCopied`, `t.copyLink`) and passes `url={shareUrl(work.slug)}`.
- On click: `stopPropagation`, then `await shareLink(...)`. `"copied"` → the button text shows `copiedLabel` for 2 s. `"manual"` → a read-only `<input>` with the URL and `aria-label={copyLabel}`, auto-selected on focus, shown under the caption until the work changes or the lightbox closes. `"shared"` / `"cancelled"` → nothing.
- Clicks on the button and the input must not close the lightbox, and arrow keys typed in the input must not page.

- [ ] **Step 7: Verify manually (`pnpm dev`)**
- `http://localhost:5181/?work=sorrowful` opens on Sorrowful; ← / → change `?work=`; Esc → URL becomes `/`.
- `?work=nonsense` and `?work=` load normally with no lightbox.
- Share on desktop Chrome/Edge: a share sheet or "Link copied". The shared URL is `https://lupoart.de/w/<slug>.html`.
- `pnpm dev --host`, opened from a phone over the LAN: the button shows the link field.
- Switch to DE: the labels read "Teilen" / "Link kopiert".
- `pnpm build` passes (type check included).

- [ ] **Step 8: Commit**: `git commit -m "Open gallery works from ?work= and add a share button"`.

---

### Task 3: Build-time preview stubs and thumbnails

**Files:**
- Create: `app/build/stubHtml.ts`: pure function, no Node or sharp imports
- Create: `app/build/sharePages.ts`: Vite plugin
- Modify: `app/vite.config.ts` (add `sharePages()` to `plugins`)
- Modify: `README.md` (Live site → `https://lupoart.de/`; one line on share links under "Gallery")
- Test: `app/build/stubHtml.test.ts`

**Interfaces:**
- Consumes: `WORK_DATA`, `slugOf`, `assertUniqueSlugs` (Task 1); `SITE_ORIGIN` (Task 2, `src/share.ts`, which must stay free of browser-only code at module top level).
- Produces:
  - `function stubHtml(w: { slug: string; title: string; width: number; height: number }): string`
  - `function sharePages(): Plugin`: `apply: "build"`; in `closeBundle` it calls `assertUniqueSlugs(WORK_DATA)`, then for each work reads `public/images/<file>` and writes `<outDir>/w/<slug>.jpg` with `sharp(...).resize({ width: 600, height: 600, fit: "inside" }).jpeg({ quality: 72, mozjpeg: true })`, takes the output width/height from sharp's `info`, and writes `<outDir>/w/<slug>.html`.

Stub content (`stubHtml`), every interpolated value HTML-escaped:
- `<!doctype html>`, `lang="en"`, `<meta charset="utf-8">`, `<title>{title} · Lupo</title>`
- `og:title` = `{title} · Lupo`; `og:description` = `Illustration & Concept Art by Lupo`; `og:type` = `website`; `og:url` = `https://lupoart.de/w/{slug}.html`; `og:image` = `https://lupoart.de/w/{slug}.jpg`; `og:image:width` / `og:image:height`; `twitter:card` = `summary_large_image`
- `copyright` = `© Lupo. All rights reserved.`; `tdm-reservation` = `1`; `robots` = `noai, noimageai`
- `<meta http-equiv="refresh" content="0; url=../?work={slug}">` and a body link `<a href="../?work={slug}">{title}</a>`

- [ ] **Step 1: Write failing tests in `build/stubHtml.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { stubHtml } from "./stubHtml";

const html = stubHtml({ slug: "poseidons-storm", title: "Poseidon's Storm & <Sea>", width: 600, height: 450 });

describe("stubHtml", () => {
  it("has absolute preview tags for the work", () => {
    expect(html).toContain('property="og:url" content="https://lupoart.de/w/poseidons-storm.html"');
    expect(html).toContain('property="og:image" content="https://lupoart.de/w/poseidons-storm.jpg"');
    expect(html).toContain('property="og:image:width" content="600"');
    expect(html).toContain('property="og:image:height" content="450"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });
  it("escapes the title", () => {
    expect(html).toContain("Poseidon&#39;s Storm &amp; &lt;Sea&gt; · Lupo");
    expect(html).not.toContain("<Sea>");
  });
  it("redirects into the app at the work", () => {
    expect(html).toContain('http-equiv="refresh" content="0; url=../?work=poseidons-storm"');
    expect(html).toContain('href="../?work=poseidons-storm"');
  });
  it("keeps the rights tags", () => {
    expect(html).toContain('name="tdm-reservation" content="1"');
    expect(html).toContain('name="robots" content="noai, noimageai"');
  });
  it("never references the full-size image", () => {
    expect(html).not.toContain("/images/");
  });
});
```

- [ ] **Step 2: Run `pnpm test`**: Expected FAIL (module not found).

- [ ] **Step 3: Implement `build/stubHtml.ts`**, then `pnpm test` → PASS.

- [ ] **Step 4: Implement `build/sharePages.ts` and register it in `vite.config.ts`.** Resolve paths from Vite's resolved config (`root`, `build.outDir`), not `process.cwd()`.

- [ ] **Step 5: Verify (`pnpm build && pnpm preview`)**
- `ls dist/w` lists 21 `.html` and 21 `.jpg` files (one pair per work); no `.jpg` is over 600px on its long edge or over ~120 KB.
- `http://localhost:5181/w/sorrowful.html` lands on the app with Sorrowful open, and the URL shows `?work=sorrowful`.
- View-source of `dist/w/poseidons-storm.html` shows the escaped title.
- Temporarily rename an image's extension to clash (e.g. add `{ file: "david.png", … }`): `pnpm build` fails naming both files. Revert.

- [ ] **Step 6: Commit**: `git commit -m "Generate preview pages and thumbnails for share links"`.

---

## After merge (manual, by Luka)

Paste `https://lupoart.de/w/sorrowful.html` into opengraph.xyz and send it to yourself on WhatsApp. Expect a card with the Sorrowful thumbnail and the title "Sorrowful · Lupo".
