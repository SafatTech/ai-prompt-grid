import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  INDEXNOW_KEY_FILE,
  extractSitemapUrls,
  normalizeUrlList,
  parseArgs,
} from "../../scripts/indexnow-submit";

describe("IndexNow submit helpers", () => {
  it("hosts the key file under public/ with matching contents", () => {
    const filePath = path.join(process.cwd(), "public", INDEXNOW_KEY_FILE);
    assert.equal(fs.existsSync(filePath), true);
    const key = fs.readFileSync(filePath, "utf8").trim();
    assert.equal(key, INDEXNOW_KEY_FILE.replace(/\.txt$/i, ""));
    assert.ok(key.length >= 8 && key.length <= 128);
  });

  it("extracts unique absolute URLs from sitemap XML", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <urlset>
        <url><loc>https://aipromptgrid.com/guides/birthday-ai-photo-prompts</loc></url>
        <url><loc>https://aipromptgrid.com/guides/how-to-merge-two-photos-in-gemini</loc></url>
        <url><loc>https://aipromptgrid.com/guides/birthday-ai-photo-prompts</loc></url>
        <url><loc>/relative-ignored</loc></url>
      </urlset>`;
    assert.deepEqual(extractSitemapUrls(xml), [
      "https://aipromptgrid.com/guides/birthday-ai-photo-prompts",
      "https://aipromptgrid.com/guides/how-to-merge-two-photos-in-gemini",
    ]);
  });

  it("parses change-only CLI flags without implying a sitemap ping", () => {
    assert.deepEqual(parseArgs(["--url", "/guides/a", "--dry-run"]), {
      dryRun: true,
      urls: ["/guides/a"],
      urlsFile: undefined,
      sitemap: undefined,
    });
    assert.deepEqual(parseArgs(["--sitemap"]), {
      dryRun: false,
      urls: [],
      urlsFile: undefined,
      sitemap: "",
    });
    assert.deepEqual(
      parseArgs(["--urls-file", "tmp/urls.txt", "--sitemap", "https://aipromptgrid.com/sitemap.xml"]),
      {
        dryRun: false,
        urls: [],
        urlsFile: "tmp/urls.txt",
        sitemap: "https://aipromptgrid.com/sitemap.xml",
      },
    );
  });

  it("normalizes relative paths and rejects foreign hosts", () => {
    assert.deepEqual(
      normalizeUrlList(
        [
          "/guides/birthday-ai-photo-prompts",
          "https://aipromptgrid.com/styles/example/",
          "# comment",
          "",
        ],
        "https://aipromptgrid.com",
      ),
      [
        "https://aipromptgrid.com/guides/birthday-ai-photo-prompts",
        "https://aipromptgrid.com/styles/example",
      ],
    );
    assert.throws(
      () =>
        normalizeUrlList(
          ["https://evil.example/x"],
          "https://aipromptgrid.com",
        ),
      /host must be aipromptgrid.com/,
    );
  });
});
