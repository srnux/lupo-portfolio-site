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
  it("redirects visitors with script only, so preview crawlers stay on the tags", () => {
    expect(html).toContain('location.replace("../?work=poseidons-storm")');
    expect(html).not.toContain("http-equiv");
  });
  it("links to the work for visitors without JavaScript", () => {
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
