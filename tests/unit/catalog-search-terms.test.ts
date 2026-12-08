import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createEmptyFilters,
  filterStyles,
  haystackContainsSearchTerm,
} from "../../src/lib/catalog/filters";
import { getPublishedStyles } from "../../src/lib/catalog/styles";

describe("haystackContainsSearchTerm", () => {
  it("matches whole tokens and rejects substrings inside longer words", () => {
    assert.equal(haystackContainsSearchTerm("new year fireworks", "year"), true);
    assert.equal(haystackContainsSearchTerm("90s yearbook crew", "year"), false);
    assert.equal(haystackContainsSearchTerm("90s-yearbook-crew", "year"), false);
    assert.equal(haystackContainsSearchTerm("90s-yearbook-crew", "yearbook"), true);
    assert.equal(haystackContainsSearchTerm("new outfit or theme", "new"), true);
  });
});

describe("Explore search whole-token matching", () => {
  const styles = getPublishedStyles().filter((style) => style.showOnHome !== false);
  const empty = createEmptyFilters();

  it("excludes yearbook styles from a New Year search", () => {
    const hits = filterStyles(styles, empty, "New Year", "Trending");
    const ids = hits.map((style) => style.id);

    assert.equal(hits.length, 15);
    assert.equal(ids.includes("90s-yearbook-crew"), false);
    assert.equal(ids.includes("1986-school-yearbook"), false);
    assert.ok(ids.includes("couple-rooftop-fireworks-skyline-nye"));
    assert.ok(ids.includes("times-square-ball-drop-countdown-nye-men"));
    assert.ok(ids.includes("eiffel-tower-paris-new-year-crowd-nye-women"));
  });

  it("still finds yearbook styles for a yearbook search", () => {
    const hits = filterStyles(styles, empty, "yearbook", "Trending");
    const ids = new Set(hits.map((style) => style.id));

    assert.ok(hits.length >= 2);
    assert.ok(ids.has("90s-yearbook-crew"));
    assert.ok(ids.has("1986-school-yearbook"));
  });

  it("keeps common chip queries working (Shaadi, Ghibli, 80s retro)", () => {
    for (const q of ["Shaadi", "Ghibli", "80s retro"] as const) {
      const hits = filterStyles(styles, empty, q, "Trending");
      assert.ok(hits.length >= 1, `${q} → ${hits.length}`);
    }
  });
});
