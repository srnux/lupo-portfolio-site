/**
 * Plain gallery data, free of Vite-only globals so the build (vite.config.ts)
 * can read it too.
 */

export type WorkData = {
  /** Image filename in public/images. Its name without the extension is the work's slug. */
  file: string;
  title: string;
  /** Landscape work: spans two grid columns instead of one portrait frame. */
  wide?: boolean;
  /** "contain" letterboxes the image inside its frame instead of cropping it. */
  fit?: "cover" | "contain";
  /** Frame background behind a letterboxed ("contain") image. */
  bg?: string;
};

/**
 * Every work in the gallery, in display order.
 * - Move a line up or down to change its position on the site.
 * - A new image goes into public/images and needs a line here to appear.
 * - Renaming an image file changes its share link (/w/<slug>.html); links
 *   already shared for the old name stop working.
 */
export const WORK_DATA: WorkData[] = [
  { file: "bound-by-flesh-26-re.jpg", title: "Bound by Flesh" },
  { file: "david.jpg", title: "David" },
  { file: "good-hunting.jpg", title: "Good Hunting" },
  { file: "grandmother-tree.jpg", title: "Grandmother Tree" },
  { file: "the-fiery-ritual.jpg", title: "The Fiery Ritual", wide: true },
  { file: "death-claims-nike.jpg", title: "Death claims Nike" },
  { file: "hades.jpg", title: "Hades" },
  { file: "wanderer.jpg", title: "Wanderer", wide: true },
  { file: "cavalier-portrait.jpeg", title: "Cavalier" },
  { file: "poseidons-storm.jpg", title: "Poseidon's Storm" },
  { file: "marina-fights-on.jpg", title: "Marina fights on" },
  { file: "another-land.jpg", title: "Another Land" },
  { file: "crimson.jpg", title: "Crimson" },
  { file: "rider-of-the-night-re.jpg", title: "Rider of the Night" },
  { file: "first-trumpet-single-layer.jpg", title: "The First Trumpet" },
  { file: "dragonslayer.jpg", title: "Dragonslayer" },
  { file: "sorrowful.jpg", title: "Sorrowful" },
  { file: "banished-illustration.jpg", title: "Banished" },
  { file: "banished-illustration-cover.jpg", title: "Banished – Cover" },
  { file: "page-1.jpg", title: "Bonfire" },
  { file: "princess-of-autumn.jpg", title: "Princess of Autumn" },
  { file: "the-cleansing.jpg", title: "The Cleansing" },
  { file: "the-climb.jpg", title: "The Climb" },
  { file: "soulstree-concept.jpg", title: "Soulstree" },
  { file: "king-of-pisces.jpg", title: "King of Pisces" },
];

/** Share-link slug for an image file: its name without the extension. */
export function slugOf(file: string): string {
  const dot = file.lastIndexOf(".");
  return dot > 0 ? file.slice(0, dot) : file;
}

/** Throws if two works would share one slug (e.g. x.jpg and x.png). */
export function assertUniqueSlugs(list: WorkData[]): void {
  const seen = new Map<string, string>();
  for (const { file } of list) {
    const slug = slugOf(file);
    const other = seen.get(slug);
    if (other) throw new Error(`Gallery images ${other} and ${file} share the slug "${slug}"; rename one.`);
    seen.set(slug, file);
  }
}
