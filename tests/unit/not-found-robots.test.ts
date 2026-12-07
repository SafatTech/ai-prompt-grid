import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function readSrc(rel: string) {
  return readFileSync(join(root, rel), "utf8");
}

describe("404 robots meta (noindex only)", () => {
  it("clears inherited layout robots from not-found metadata", () => {
    const notFound = readSrc("src/app/not-found.tsx");
    assert.ok(notFound.includes("robots: null"));
    // Must not emit its own robots directive — Next already injects noindex on 404.
    assert.equal(/robots:\s*\{\s*index:\s*false/.test(notFound), false);

    const layout = readSrc("src/app/layout.tsx");
    assert.ok(layout.includes("index: true"));
    assert.ok(layout.includes("follow: true"));
  });
});
