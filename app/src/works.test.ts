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
