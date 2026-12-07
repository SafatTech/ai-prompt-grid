import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  newYearStyleIds,
  seedNewYearStyles,
} from "../../src/lib/catalog/seed-new-year-styles";
import {
  mergeInputPhotos,
  usesMergeStack,
} from "../../src/lib/catalog/merge-inputs";
import { assemblePrompt, defaultsForStyle } from "../../src/lib/catalog/prompts";
import {
  backgroundSchema,
  moodSchema,
  ratioSchema,
} from "../../src/lib/catalog/schemas";
import { STYLE_SEO_OVERRIDES } from "../../src/lib/catalog/style-meta";

const batch = seedNewYearStyles.filter((style) =>
  newYearStyleIds.has(style.id),
);
const token = /\{\{[a-zA-Z]+\}\}/;

const EXPECTED_IDS = [
  "burj-khalifa-dubai-led-countdown-nye-women",
  "times-square-ball-drop-countdown-nye-men",
  "mumbai-marine-drive-fireworks-couple-nye",
  "eiffel-tower-paris-new-year-crowd-nye-women",
  "london-big-ben-thames-fireworks-nye-men",
  "sydney-harbour-bridge-opera-house-fireworks-couple",
  "couple-rooftop-fireworks-skyline-nye",
  "gold-foil-balloons-sparklers-women",
  "black-suit-countdown-clock-men",
  "couple-gold-confetti-spotlight-twirl-nye",
  "sequin-saree-nye-fireworks-women",
  "mens-light-trails-footbridge-overcoat-nye",
  "couple-sparkler-city-street-midnight",
  "midnight-blue-nye-party-glam-women",
  "black-kurta-gold-waistcoat-nye-men",
  "couple-sky-lanterns-lakeside-midnight-nye",
  "womens-home-countdown-portrait-nye",
  "mens-gold-tie-nye-party-hall",
  "couple-eastern-festive-midnight-balcony",
] as const;

const TWO_PERSON_IDS = new Set([
  "mumbai-marine-drive-fireworks-couple-nye",
  "sydney-harbour-bridge-opera-house-fireworks-couple",
  "couple-rooftop-fireworks-skyline-nye",
  "couple-gold-confetti-spotlight-twirl-nye",
  "couple-sparkler-city-street-midnight",
  "couple-sky-lanterns-lakeside-midnight-nye",
  "couple-eastern-festive-midnight-balcony",
]);

const EXPECTED_NUMBERS = [
  "364",
  "365",
  "366",
  "367",
  "368",
  "369",
  "335",
  "337",
  "334",
  "370",
  "338",
  "371",
  "346",
  "333",
  "339",
  "372",
  "345",
  "341",
  "340",
];

describe("New Year guide catalog batch", () => {
  it("publishes all 19 styles in guide order with reused and new IDs", () => {
    assert.equal(batch.length, 19);
    assert.deepEqual(
      batch.map((style) => style.source.match(/source-(\d+)\.webp$/)?.[1]),
      EXPECTED_NUMBERS,
    );
    assert.ok(batch.every((style) => style.status === "published"));
    assert.deepEqual(
      batch.map((style) => style.id),
      [...EXPECTED_IDS],
    );
    assert.equal(batch.filter((style) => TWO_PERSON_IDS.has(style.id)).length, 7);
    assert.equal(
      batch.filter((style) => !TWO_PERSON_IDS.has(style.id)).length,
      12,
    );
  });

  it("wires one-photo and two-photo inputs, including source-b pairs", () => {
    for (const style of batch) {
      const two = TWO_PERSON_IDS.has(style.id);
      assert.equal(style.requirement, two ? "Two photos" : "One photo", style.id);
      assert.equal(style.promptVariant.inputImageCount, two ? 2 : 1, style.id);
      assert.ok(style.examplePairs[0]?.source.includes(`source-`), style.id);
      assert.ok(style.examplePairs[0]?.result.includes(`result-`), style.id);
      if (two) {
        assert.equal(style.examplePairs.length, 2, style.id);
        assert.ok(
          style.examplePairs[1]?.source.includes("source-") &&
            style.examplePairs[1]?.source.includes("b.webp"),
          style.id,
        );
        assert.equal(mergeInputPhotos(style).length, 2, style.id);
        assert.equal(usesMergeStack(style), true, style.id);
      } else {
        assert.equal(style.examplePairs.length, 1, style.id);
        assert.equal(usesMergeStack(style), false, style.id);
      }
      assert.ok(style.publishedAt, style.id);
    }
  });

  it("registers every default and resolves every template token", () => {
    for (const style of batch) {
      const defaults = defaultsForStyle(style);
      assert.equal(moodSchema.safeParse(defaults.mood).success, true, style.id);
      assert.equal(
        backgroundSchema.safeParse(defaults.background).success,
        true,
        style.id,
      );
      assert.equal(ratioSchema.safeParse(defaults.ratio).success, true, style.id);
      assert.deepEqual(
        new Set(style.promptVariant.template.match(/\{\{[a-zA-Z]+\}\}/g)),
        new Set([
          "{{subject}}",
          "{{preserve}}",
          "{{mood}}",
          "{{background}}",
          "{{ratio}}",
        ]),
        style.id,
      );
      const result = assemblePrompt(style, defaults);
      assert.equal(result.ok, true, style.id);
      if (result.ok) assert.equal(token.test(result.prompt), false, style.id);
      assert.ok(
        style.promptVariant.limitations.some((item) =>
          /AI-generated/i.test(item),
        ),
        style.id,
      );
      assert.ok(style.title.length > 0, style.id);
      assert.ok((style.description || "").length > 40, style.id);
      assert.ok(style.examplePairs[0]?.altSource, style.id);
      assert.ok(style.examplePairs[0]?.altResult, style.id);
      assert.equal(style.changes.length, 4, style.id);
      assert.doesNotMatch(style.title, /[\u2013\u2014]/);
      assert.doesNotMatch(style.description || "", /[\u2013\u2014]/);
      assert.doesNotMatch(style.title, /Gemini|ChatGPT/i);
      assert.doesNotMatch(style.id, /gemini|chatgpt/i);
      assert.doesNotMatch(style.title, /tricolou?r|India Gate/i);
      assert.doesNotMatch(style.description || "", /tricolou?r|India Gate/i);
    }
  });

  it("keeps L4 card and uniqueness copy free of the word sparkle", () => {
    const style = batch.find(
      (item) => item.id === "eiffel-tower-paris-new-year-crowd-nye-women",
    );
    assert.ok(style);
    const override = STYLE_SEO_OVERRIDES[style.id];
    assert.ok(override);
    const copy = [
      style.title,
      style.description || "",
      style.note || "",
      override.title || "",
      override.h1 || "",
      override.description || "",
      override.intro || "",
      ...(override.tips || []),
      ...(override.faqs || []).flatMap((faq) => [faq.question, faq.answer]),
      override.addonLine || "",
    ].join("\n");
    assert.doesNotMatch(copy, /sparkle/i);
  });

  it("ships unique SEO overrides with guide links for every New Year style", () => {
    for (const style of batch) {
      const override = STYLE_SEO_OVERRIDES[style.id];
      assert.ok(override, style.id);
      assert.ok((override.title ?? "").length > 0, style.id);
      assert.ok((override.title ?? "").length <= 60, style.id);
      assert.ok((override.h1 ?? "").length > 0, style.id);
      assert.ok((override.description ?? "").length > 40, style.id);
      assert.ok(
        override.guideLinks?.some(
          (link) => link.href === "/guides/new-year-ai-photo-prompts",
        ),
        style.id,
      );
      assert.equal(
        override.guideLinks?.some(
          (link) => link.href === "/guides/how-to-keep-face-same-in-gemini-ai",
        ),
        false,
        style.id,
      );
      assert.ok((override.relatedStyleIds?.length ?? 0) >= 2, style.id);
      assert.ok(override.intro?.trim(), style.id);
      assert.ok(override.tips && override.tips.length >= 3, style.id);
      assert.ok(override.faqs && override.faqs.length >= 3, style.id);
      assert.ok(override.addonLine?.trim(), style.id);
      assert.ok(
        override.faqs?.some((faq) => /face/i.test(faq.question)),
        style.id,
      );
      assert.doesNotMatch(override.title || "", /[\u2013\u2014]/);
      assert.doesNotMatch(override.description || "", /[\u2013\u2014]/);
      assert.doesNotMatch(override.intro || "", /[\u2013\u2014]/);
    }
  });
});

describe("New Year guide content", () => {
  const guide = fs.readFileSync(
    path.join(process.cwd(), "content/guides/new-year-ai-photo-prompts.mdx"),
    "utf8",
  );

  it("links every style and keeps Analyst SEO H2s, meta, FAQ, and keywords", () => {
    for (const style of batch) {
      assert.match(guide, new RegExp(`/styles/${style.id}(?:\\)|\\b)`), style.id);
    }
    assert.match(
      guide,
      /title: "New Year 2027 AI Photo Prompts: Fireworks, Party & Couples"/,
    );
    assert.match(
      guide,
      /description: "Copy-paste New Year 2027 AI photo editing prompts for Burj Khalifa, Times Square and other famous places, plus party looks that keep your face."/,
    );
    assert.match(guide, /h1: "New Year AI Photo Prompts"/);
    assert.match(guide, /slug: "new-year-ai-photo-prompts"/);
    assert.match(guide, /primaryKeyword: "new year ai photo prompt"/);
    assert.match(guide, /promptsTested: false/);
    assert.match(guide, /# New Year AI Photo Prompts/);
    assert.match(
      guide,
      /## Famous places: New Year countdown photos around the world/,
    );
    assert.match(guide, /## Copy-paste New Year AI photo prompts/);
    assert.match(
      guide,
      /## Happy New Year photo editing prompts: how to write one/,
    );
    assert.match(
      guide,
      /## New Year's Eve party, countdown and fireworks looks/,
    );
    assert.match(guide, /## New Year prompts for women and for men/);
    assert.match(guide, /## New Year prompts for couples/);
    assert.match(
      guide,
      /## Modest festive looks for a South Asian New Year night/,
    );
    assert.match(guide, /## Fix common problems/);
    assert.match(guide, /## More guides to try/);
    assert.match(guide, /## FAQ/);
    assert.match(
      guide,
      /### Can I make a New Year AI photo at famous places like the Burj Khalifa or Times Square\?/,
    );
    assert.match(guide, /### What is a good AI prompt for New Year photos\?/);
    assert.match(
      guide,
      /### How do I make a New Year 2027 photo with AI\?/,
    );
    assert.match(
      guide,
      /### Should I put 2027 in the prompt or leave the year off\?/,
    );
    assert.match(
      guide,
      /### How do I keep my face the same in a New Year AI photo\?/,
    );
    assert.match(
      guide,
      /### How do I keep the landmark looking real in a New Year AI photo\?/,
    );
    assert.match(
      guide,
      /### Can I make a New Year's Eve couple photo from two separate photos\?/,
    );
    assert.match(
      guide,
      /### What are modest New Year photo ideas for women and men\?/,
    );
    assert.match(
      guide,
      /### Can I make a New Year photo with a friend or my partner\?/,
    );
    assert.match(guide, /AI-generated adults, not real people/);
    assert.match(guide, /\/guides\/winter-ai-photo-prompts/);
    assert.match(guide, /\/guides\/christmas-ai-photo-prompts/);
    assert.match(guide, /\/guides\/luxury-lifestyle-ai-photo-prompts/);
    assert.match(guide, /\/guides\/saree-ai-photo-prompts/);
    assert.match(guide, /\/guides\/how-to-merge-two-photos-in-gemini/);
    assert.match(guide, /\/guides\/republic-day-ai-photo-prompts/);
    assert.doesNotMatch(guide, /\/guides\/how-to-keep-face-same-in-gemini-ai/);
    assert.match(guide, /author: "Safat Tech"/);
    assert.doesNotMatch(guide, /[\u2013\u2014]/);
    assert.doesNotMatch(guide, /title: ".*[Gg]emini/);
    assert.doesNotMatch(guide, /title: ".*[Cc]hatGPT/);
    assert.doesNotMatch(guide, /India Gate New Year style exists/i);
    const frontmatter = guide.slice(0, guide.indexOf("\n---", 4));
    assert.match(
      frontmatter,
      /ogImage:\s*\n\s*url: "[^"]*\/result-335\.webp"/,
    );
    assert.match(
      frontmatter,
      /heroImage:\s*\n\s*url: "[^"]*\/result-335\.webp"/,
    );
    assert.match(
      frontmatter,
      /alt: "Couple Rooftop Fireworks Skyline AI Photo Prompt/,
    );
  });

  it("shows both source photos for every two-person guide entry", () => {
    const twoPersonIds = [366, 369, 335, 370, 346, 372, 340] as const;
    for (const id of twoPersonIds) {
      assert.match(
        guide,
        new RegExp(`source-${id}\\.webp`),
        `source-${id}.webp`,
      );
      assert.match(
        guide,
        new RegExp(`source-${id}b\\.webp`),
        `source-${id}b.webp`,
      );
      assert.match(
        guide,
        new RegExp(`result-${id}\\.webp`),
        `result-${id}.webp`,
      );
      assert.match(
        guide,
        new RegExp(
          `source-${id}\\.webp[^\\n]*\\n!\\[[^\\]]*\\]\\([^\\n]*source-${id}b\\.webp[^\\n]*\\n!\\[[^\\]]*\\]\\([^\\n]*result-${id}\\.webp`,
        ),
        `contiguous pair for ${id}`,
      );
    }
  });
});
