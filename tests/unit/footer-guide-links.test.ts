import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { STYLE_SEO_OVERRIDE_ENTRIES } from "../../src/lib/catalog/style-seo-overrides-data";
import { styleSeoOverride } from "../../src/lib/catalog/style-meta";
import {
  isPublishedGuideHref,
  publishedFooterFestivalLinks,
  publishedFooterGuideLinks,
  publishedGuideLinks,
} from "../../src/lib/guides/footer-links";
import { publishedGuideSlugs } from "../../src/lib/guides/published-slugs.generated";

describe("footer and published guide links", () => {
  it("only emits published guide slugs in the footer Guides column", () => {
    const published = new Set(publishedGuideSlugs);
    const links = publishedFooterGuideLinks();
    assert.ok(links.length >= 1);
    for (const link of links) {
      assert.ok(published.has(link.slug), `draft or unknown footer guide: ${link.slug}`);
    }
    assert.equal(
      links.some((link) => link.slug === "how-to-keep-face-same-in-gemini-ai"),
      false,
      "draft face-lock guide must not appear in the footer",
    );
  });

  it("only emits published guide hrefs in the footer Festivals column", () => {
    for (const link of publishedFooterFestivalLinks()) {
      if (link.href.startsWith("/guides/")) {
        assert.equal(isPublishedGuideHref(link.href), true, link.href);
      }
    }
  });

  it("does not hardcode the draft face-lock guide in site-footer.tsx", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "src/components/site-footer.tsx"),
      "utf8",
    );
    assert.doesNotMatch(source, /how-to-keep-face-same-in-gemini-ai/);
  });

  it("filters draft and unknown guide hrefs from related guide lists", () => {
    const filtered = publishedGuideLinks([
      {
        href: "/guides/republic-day-ai-photo-prompts",
        label: "Republic Day",
      },
      {
        href: "/guides/how-to-keep-face-same-in-gemini-ai",
        label: "Face lock (draft)",
      },
      {
        href: "/guides/does-not-exist-guide",
        label: "Missing",
      },
      {
        href: "/explore?q=Eid",
        label: "Eid explore",
      },
    ]);
    assert.deepEqual(
      filtered.map((link) => link.href),
      ["/guides/republic-day-ai-photo-prompts", "/explore?q=Eid"],
    );
  });

  it("fails if any style SEO guideLinks entry points at a non-published guide", () => {
    const bad: string[] = [];
    for (const [styleId, override] of Object.entries(STYLE_SEO_OVERRIDE_ENTRIES)) {
      for (const link of override.guideLinks ?? []) {
        if (!isPublishedGuideHref(link.href)) {
          bad.push(`${styleId} -> ${link.href}`);
        }
      }
    }
    assert.deepEqual(bad, [], bad.join("\n"));
  });

  it("styleSeoOverride never returns unpublished related guide links", () => {
    const draftHref = "/guides/how-to-keep-face-same-in-gemini-ai";
    assert.equal(isPublishedGuideHref(draftHref), false);

    // Defense in depth: even if raw override data still named a draft, resolve
    // through styleSeoOverride so the style page never renders that href.
    for (const styleId of Object.keys(STYLE_SEO_OVERRIDE_ENTRIES)) {
      const resolved = styleSeoOverride(styleId);
      for (const link of resolved?.guideLinks ?? []) {
        assert.equal(
          isPublishedGuideHref(link.href),
          true,
          `${styleId} unresolved draft/missing guide: ${link.href}`,
        );
        assert.notEqual(link.href, draftHref);
      }
    }
  });
});
