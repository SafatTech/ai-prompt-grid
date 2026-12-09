# IndexNow (Bing and partners)

IndexNow tells participating search engines when URLs on **aipromptgrid.com** are added, changed, or removed. It is **manual** — not part of `next build` or CI — so only real changes get submitted.

## Key file

| Item | Value |
|---|---|
| Repo path | `public/b5e340b94005434693b49047ce38a9ca.txt` |
| Live URL | https://aipromptgrid.com/b5e340b94005434693b49047ce38a9ca.txt |
| Contents | the key string only (same as the filename without `.txt`) |

Note: `/indexnow.txt` is **not** used. Ownership is proven by the `{key}.txt` file above (IndexNow option 1).

Optional overrides: `INDEXNOW_KEY`, `INDEXNOW_HOST`, or `NEXT_PUBLIC_APP_URL`.

## Submit changed URLs

After deploy, notify engines of **only** the URLs you touched:

```bash
# One or more pages (absolute or site-relative)
npm run indexnow -- --url https://aipromptgrid.com/guides/example
npm run indexnow -- --url /guides/a --url /styles/b

# List file (one URL or path per line; # comments allowed)
npm run indexnow -- --urls-file tmp/changed-urls.txt

# Preview without POSTing
npm run indexnow -- --url /guides/example --dry-run
```

Opt-in full sitemap (rare; bootstrap or major remaps only):

```bash
npm run indexnow -- --sitemap
npm run indexnow -- --sitemap --dry-run
```

Endpoint used by the script: `https://api.indexnow.org/indexnow` (POST JSON).

## Verify after deploy

1. Key file returns `200` and the key body:
   `curl -s https://aipromptgrid.com/b5e340b94005434693b49047ce38a9ca.txt`
2. Dry-run a real change: `npm run indexnow -- --url /your-path --dry-run`
3. Submit for real (production host only): same command without `--dry-run`
4. Expect HTTP `200` (accepted) or `202` (accepted, key check pending) in the script log
5. In Bing Webmaster Tools → IndexNow / URL submission, confirm activity if available

Do not submit from preview/PR branches — use production URLs after the key file is live on aipromptgrid.com.
