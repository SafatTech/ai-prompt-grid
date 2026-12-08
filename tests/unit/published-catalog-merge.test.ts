import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergePublishedCatalogStyles } from "../../src/lib/catalog/repository";
import { newYearStyleIds } from "../../src/lib/catalog/seed-new-year-styles";
import { republicDayStyleIds } from "../../src/lib/catalog/seed-republic-day-styles";
import { getPublishedStyles } from "../../src/lib/catalog/styles";
import type { CatalogStyle } from "../../src/lib/catalog/types";

function stubStyle(
  id: string,
  overrides: Partial<CatalogStyle> = {},
): CatalogStyle {
  const seed = getPublishedStyles()[0]!;
  return {
    ...seed,
    id,
    title: overrides.title ?? id,
    saved: overrides.saved ?? 1,
    status: overrides.status ?? "published",
    ...overrides,
  };
}

describe("mergePublishedCatalogStyles", () => {
  it("fills seed-only published styles when Supabase undercounts", () => {
    const seed = getPublishedStyles();
    const withoutSeasonBatches = seed.filter(
      (style) => !newYearStyleIds.has(style.id) && !republicDayStyleIds.has(style.id),
    );
    assert.ok(withoutSeasonBatches.length < seed.length);

    const merged = mergePublishedCatalogStyles(withoutSeasonBatches, seed);
    assert.equal(merged.length, seed.length);

    const bySlug = new Map(merged.map((style) => [style.id, style]));
    for (const id of newYearStyleIds) {
      assert.ok(bySlug.has(id), `missing New Year seed style: ${id}`);
    }
    for (const id of republicDayStyleIds) {
      assert.ok(bySlug.has(id), `missing Republic Day seed style: ${id}`);
    }
    assert.ok(bySlug.has("couple-rooftop-fireworks-skyline-nye"));
  });

  it("lets database rows win when the same slug exists in both", () => {
    const seed = [
      stubStyle("shared-slug", { title: "Seed title", saved: 10 }),
      stubStyle("seed-only", { title: "Seed only", saved: 5 }),
    ];
    const primary = [
      stubStyle("shared-slug", { title: "Database title", saved: 99 }),
      stubStyle("db-only", { title: "DB only", saved: 50 }),
    ];

    const merged = mergePublishedCatalogStyles(primary, seed);
    const bySlug = new Map(merged.map((style) => [style.id, style]));

    assert.equal(bySlug.get("shared-slug")?.title, "Database title");
    assert.equal(bySlug.get("shared-slug")?.saved, 99);
    assert.equal(bySlug.get("seed-only")?.title, "Seed only");
    assert.equal(bySlug.get("db-only")?.title, "DB only");
    assert.equal(merged.length, 3);
  });

  it("does not resurrect non-published database slugs from seed", () => {
    const seed = [
      stubStyle("draft-in-db", { title: "Still published in seed" }),
      stubStyle("seed-only-ok", { title: "Seed only" }),
    ];
    const primary = [stubStyle("live-db", { title: "Live" })];
    const blocked = ["draft-in-db", "archived-elsewhere"];

    const merged = mergePublishedCatalogStyles(primary, seed, blocked);
    const slugs = new Set(merged.map((style) => style.id));

    assert.equal(slugs.has("draft-in-db"), false);
    assert.ok(slugs.has("seed-only-ok"));
    assert.ok(slugs.has("live-db"));
  });

  it("ignores non-published seed rows and empty blocked slugs", () => {
    const seed = [
      stubStyle("ok", { status: "published" }),
      stubStyle("draft-seed", { status: "draft" }),
    ];
    const merged = mergePublishedCatalogStyles([], seed, ["", "  "]);
    assert.deepEqual(
      merged.map((style) => style.id),
      ["ok"],
    );
  });
});
