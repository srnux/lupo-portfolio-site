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
