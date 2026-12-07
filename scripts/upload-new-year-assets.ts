/**
 * Upload the approved New Year guide WebPs (333-346 reused, 364-372 new) to catalog-public.
 *
 *   npx tsx --env-file=.env.local scripts/upload-new-year-assets.ts <package-root>
 *
 * The root must contain webp/<slug>-before.webp and webp/<slug>-after.webp
 * (plus webp/<slug>-before-b.webp for two-person styles).
 * Assets for this guide are already uploaded; do not run this in CI.
 */
import path from "node:path";
import {
  createCatalogUploadClient,
  uploadEditorialAsset,
} from "./lib/catalog-upload";

type Pair = { n: string; slug: string; secondSource?: boolean };

const pairs: Pair[] = [
  { n: "364", slug: "burj-khalifa-dubai-led-countdown-nye-women" },
  { n: "365", slug: "times-square-ball-drop-countdown-nye-men" },
  {
    n: "366",
    slug: "mumbai-marine-drive-fireworks-couple-nye",
    secondSource: true,
  },
  { n: "367", slug: "eiffel-tower-paris-new-year-crowd-nye-women" },
  { n: "368", slug: "london-big-ben-thames-fireworks-nye-men" },
  {
    n: "369",
    slug: "sydney-harbour-bridge-opera-house-fireworks-couple",
    secondSource: true,
  },
  { n: "335", slug: "couple-rooftop-fireworks-skyline-nye", secondSource: true },
  { n: "337", slug: "gold-foil-balloons-sparklers-women" },
  { n: "334", slug: "black-suit-countdown-clock-men" },
  {
    n: "370",
    slug: "couple-gold-confetti-spotlight-twirl-nye",
    secondSource: true,
  },
  { n: "338", slug: "sequin-saree-nye-fireworks-women" },
  { n: "371", slug: "mens-light-trails-footbridge-overcoat-nye" },
  {
    n: "346",
    slug: "couple-sparkler-city-street-midnight",
    secondSource: true,
  },
  { n: "333", slug: "midnight-blue-nye-party-glam-women" },
  { n: "339", slug: "black-kurta-gold-waistcoat-nye-men" },
  {
    n: "372",
    slug: "couple-sky-lanterns-lakeside-midnight-nye",
    secondSource: true,
  },
  { n: "345", slug: "womens-home-countdown-portrait-nye" },
  { n: "341", slug: "mens-gold-tie-nye-party-hall" },
  {
    n: "340",
    slug: "couple-eastern-festive-midnight-balcony",
    secondSource: true,
  },
];

async function main() {
  const archiveRoot = process.argv[2];
  if (!archiveRoot) {
    throw new Error("Pass the package root as the first argument");
  }

  const client = createCatalogUploadClient();

  async function upload(localPath: string, keyStem: string): Promise<void> {
    await uploadEditorialAsset({
      localPath,
      keyStem,
      mimeHint: "image/webp",
      supabase: client,
      forceWebpKey: true,
    });
  }

  for (const pair of pairs) {
    const base = path.resolve(archiveRoot, "webp");
    await upload(
      path.join(base, `${pair.slug}-before.webp`),
      `source-${pair.n}`,
    );
    if (pair.secondSource) {
      await upload(
        path.join(base, `${pair.slug}-before-b.webp`),
        `source-${pair.n}b`,
      );
    }
    await upload(path.join(base, `${pair.slug}-after.webp`), `result-${pair.n}`);
    console.log(`${pair.n} ${pair.slug} OK`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
