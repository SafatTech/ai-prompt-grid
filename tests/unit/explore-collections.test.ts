import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildExploreCollectionSets,
  selectNewCollection,
  styleIsNew,
  stylesForCollection,
} from "../../src/lib/catalog/explore-collections";
import {
  buildExploreHeroSlides,
  buildExplorePromoBanners,
  buildExploreSeasonGuideBanner,
  buildNewHeroContent,
  dedupeHeroPillsAndChips,
  NEW_YEAR_GUIDE_BANNER_IMAGE,
} from "../../src/lib/catalog/explore-hero";
import { getPublishedStyles } from "../../src/lib/catalog/styles";
import type { CatalogStyle } from "../../src/lib/catalog/types";

function withPub(
  style: CatalogStyle,
  publishedAt: string,
  overrides: Partial<CatalogStyle> = {},
): CatalogStyle {
  return { ...style, publishedAt, pinNewRank: null, hideFromNew: false, ...overrides };
}

describe("explore collections + hero", () => {
  it("builds Trending/New/Sari/Diwali/New Year/Winter/Birthday from the live catalog", () => {
    const styles = getPublishedStyles();
    for (const key of [
      "Trending",
      "New",
      "Sari",
      "Diwali",
      "New Year",
      "Winter",
      "Birthday",
    ] as const) {
      const list = stylesForCollection(styles, key);
      assert.ok(list.length >= 2, `${key} should have at least 2 styles`);
    }
    const sets = buildExploreCollectionSets(styles);
    assert.ok(sets.trendingIds.size >= 2);
    assert.ok(sets.newIds.size >= 2);
  });

  it("orders New by publishedAt desc and ignores older pinNewRank overrides", () => {
    const base = getPublishedStyles()[0]!;
    const styles = [
      withPub(base, "2025-01-01T00:00:00.000Z", {
        id: "old-pinned",
        title: "Old pinned Diwali",
        category: "Fantasy",
        pinNewRank: 1,
      }),
      withPub(base, "2026-11-01T00:00:00.000Z", {
        id: "mint-sequin-stripe-saree-marble-hallway",
        title: "Mint Sequin Stripe Saree",
        category: "Cinematic",
      }),
      withPub(base, "2026-10-15T00:00:00.000Z", {
        id: "mid-winter",
        title: "Winter fog look",
        category: "Cinematic",
      }),
      withPub(base, "2026-11-02T00:00:00.000Z", {
        id: "newer-saree",
        title: "Kanjivaram Silk Saree",
        category: "Cinematic",
      }),
    ];
    const newest = selectNewCollection(styles, 3);
    assert.deepEqual(
      newest.map((style) => style.id),
      ["newer-saree", "mint-sequin-stripe-saree-marble-hallway", "mid-winter"],
    );
    const sets = {
      trendingIds: new Set<string>(),
      newIds: new Set(newest.map((style) => style.id)),
    };
    assert.equal(styleIsNew(styles[0]!, sets), false);
    assert.equal(styleIsNew(styles[3]!, sets), true);
  });

  it("surfaces New Year first for New when publishedAt dates are present", () => {
    const newest = selectNewCollection(getPublishedStyles(), 24);
    assert.ok(newest.length >= 2);
    const dated = newest.filter((style) => Boolean(style.publishedAt));
    assert.ok(dated.length >= 19, "expected New Year dated pack at the front");
    const lead = dated.slice(0, 19);
    assert.ok(
      lead.every((style) =>
        /new year|nye|countdown|fireworks|burj|times square|marine drive|eiffel|big ben|sydney|sparkler|confetti|lantern|ballroom|kurta|saree|party glam|footbridge|foil balloon|rooftop|gold tie|home countdown|midnight blue|black suit|black kurta|gold foil|eastern festive|light trails|sequin/i.test(
          [style.id, style.title, style.category, style.note, style.description].join(
            "\n",
          ),
        ),
      ),
      "dated New lead should stay inside the New Year pack",
    );
    assert.equal(
      newest.some((style) => style.id.includes("collectible")),
      false,
    );
    assert.ok(Boolean(newest[0]?.publishedAt));
  });

  it("derives New hero copy from newest style themes without dash punctuation", () => {
    const newest = selectNewCollection(getPublishedStyles(), 24);
    const content = buildNewHeroContent(newest);
    assert.match(content.lede, /New Year/i);
    assert.doesNotMatch(content.lede, /Diwali|Sari/i);
    assert.equal(/[—–]/.test(content.lede), false);
    assert.equal(/[—–]/.test(content.blurb), false);
    assert.ok(content.tags.every((tag) => !tag.label.startsWith("#")));
    assert.ok(
      content.tags.filter((tag) => tag.band !== "bottom").length <= 3,
    );
    assert.ok(
      content.tags.filter((tag) => tag.band === "bottom").length <= 3,
    );
  });

  it("omits hero slides with fewer than 2 styles and keeps New tags aligned to data", () => {
    const styles = getPublishedStyles();
    const slides = buildExploreHeroSlides(styles);
    assert.ok(slides.length >= 5);
    for (const slide of slides) {
      assert.ok(slide.count >= 2);
      assert.ok(slide.styles.length >= 2);
      assert.equal(/[—–]/.test(slide.lede), false);
      assert.equal(/[—–]/.test(slide.stats), false);
      assert.match(slide.stats, /Free · Works with Gemini & ChatGPT/);
      assert.ok(
        slide.tags.filter((tag) => tag.band !== "bottom").length <= 3,
      );
      assert.ok(
        slide.tags.filter((tag) => tag.band === "bottom").length <= 3,
      );
      assert.ok(slide.tags.every((tag) => !tag.label.includes("#")));
      const pillLabels = new Set(
        slide.tags
          .filter((tag) => !tag.countish)
          .map((tag) => tag.label.toLowerCase().replace(/\bsaree\b/g, "sari")),
      );
      for (const chip of slide.quick) {
        const key = chip.label.toLowerCase().replace(/\bsaree\b/g, "sari");
        assert.equal(
          pillLabels.has(key),
          false,
          `${slide.key} repeats "${chip.label}" as pill and chip`,
        );
      }
    }
    const neu = slides.find((slide) => slide.key === "New");
    assert.ok(neu);
    assert.match(neu!.lede, /New Year/i);
    assert.ok(neu!.tags.some((tag) => /New Year/i.test(tag.label)));
    assert.ok(!/Diwali|Snowflake|Sari/i.test(neu!.lede));

    const nyeSlide = slides.find((slide) => slide.key === "New Year");
    assert.ok(nyeSlide);
    assert.ok(nyeSlide!.count >= 2);
    assert.match(nyeSlide!.lede, /New Year 2027/i);

    const banners = buildExplorePromoBanners(styles);
    const newBanner = banners.find((banner) => banner.key === "New");
    assert.ok(newBanner);
    assert.match(newBanner!.blurb, /New Year/i);
    assert.equal(/[—–]/.test(newBanner!.blurb), false);

    const seasonBanner = buildExploreSeasonGuideBanner();
    assert.equal(seasonBanner.href, "/guides/new-year-ai-photo-prompts");
    assert.match(seasonBanner.imageUrl, /result-335\.webp/);
    assert.match(NEW_YEAR_GUIDE_BANNER_IMAGE, /result-335\.webp/);
    assert.equal(/[—–]/.test(seasonBanner.title), false);
    assert.equal(/[—–]/.test(seasonBanner.blurb), false);
  });

  it("dedupes matching pill and quick-chip labels", () => {
    const result = dedupeHeroPillsAndChips(
      [
        { label: "Sari", band: "top" },
        { label: "Cinematic", band: "bottom" },
        { label: "12 styles", band: "bottom", countish: true },
      ],
      [
        { label: "Sari", key: "Sari" },
        { label: "Cinematic", key: "Cinematic" },
        { label: "Travel", key: "Travel" },
      ],
    );
    assert.deepEqual(
      result.quick.map((chip) => chip.label),
      ["Travel"],
    );
  });
});
