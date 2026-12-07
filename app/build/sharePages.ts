/// <reference types="node" />
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Plugin, ResolvedConfig } from "vite";
import { WORK_DATA, assertUniqueSlugs, slugOf } from "../src/works";
import { stubHtml } from "./stubHtml";

/** Longest edge of a preview thumbnail, in pixels. */
const THUMB_EDGE = 600;

/**
 * Build-only: writes w/<slug>.html (preview page with Open Graph tags that
 * redirects into the app) and w/<slug>.jpg (small thumbnail) for every work.
 */
export function sharePages(): Plugin {
  let config: ResolvedConfig;
  return {
    name: "lupo-share-pages",
    apply: "build",
    configResolved(resolved) {
      config = resolved;
    },
    async closeBundle() {
      // Checked here, not in buildStart: Vite still runs closeBundle after a
      // buildStart error and reports the later error, hiding this message.
      assertUniqueSlugs(WORK_DATA);
      const outDir = path.resolve(config.root, config.build.outDir, "w");
      const imagesDir = path.resolve(config.publicDir, "images");
      await mkdir(outDir, { recursive: true });
      await Promise.all(
        WORK_DATA.map(async ({ file, title }) => {
          const slug = slugOf(file);
          const info = await sharp(path.join(imagesDir, file))
            .rotate()
            .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "inside", withoutEnlargement: true })
            .jpeg({ quality: 72, mozjpeg: true })
            .toFile(path.join(outDir, `${slug}.jpg`));
          await writeFile(
            path.join(outDir, `${slug}.html`),
            stubHtml({ slug, title, width: info.width, height: info.height }),
          );
        }),
      );
      config.logger.info(`share pages: ${WORK_DATA.length} written to ${path.relative(config.root, outDir)}`);
    },
  };
}
