import { test, expect } from "@playwright/test";

function robotsMetaTags(html: string): string[] {
  return [...html.matchAll(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi)].map(
    (match) => match[0],
  );
}

test.describe("404 robots meta", () => {
  test("unknown path has exactly one noindex robots meta", async ({
    request,
  }) => {
    const res = await request.get(
      "/this-page-definitely-does-not-exist-robots-test",
    );
    expect(res.status()).toBe(404);
    const html = await res.text();
    const robots = robotsMetaTags(html);

    expect(robots, `robots tags: ${robots.join(" | ")}`).toHaveLength(1);
    expect(robots[0].toLowerCase()).toContain("noindex");
    expect(html.toLowerCase()).not.toMatch(
      /name=["']robots["'][^>]*content=["'][^"']*\bindex,\s*follow/,
    );
    expect(html.toLowerCase()).not.toMatch(
      /name=["']googlebot["'][^>]*content=["'][^"']*\bindex/,
    );
  });

  test("missing guide slug has exactly one noindex robots meta", async ({
    request,
  }) => {
    // Use a slug that is absent from content/ (not a draft). Draft guides are
    // readable under `next dev`, so they return 200 in Playwright CI.
    const res = await request.get(
      "/guides/definitely-not-a-real-guide-slug-robots-test",
    );
    expect(res.status()).toBe(404);
    const html = await res.text();
    const robots = robotsMetaTags(html);

    expect(robots, `robots tags: ${robots.join(" | ")}`).toHaveLength(1);
    expect(robots[0].toLowerCase()).toContain("noindex");
    expect(html.toLowerCase()).not.toMatch(
      /name=["']robots["'][^>]*content=["'][^"']*\bindex,\s*follow/,
    );
  });
});

