# hardlystandard.com

Plain static site + one small Cloudflare Worker. No framework.

- `src/content.py`, `src/build.py`: copy and page templates. Build: `python3 src/build.py` → `dist/client/`
- `public/`: CSS, JS demos, fonts, images
- `worker/index.js`: legacy redirects, `POST /api/inquiry` (relayed to the `hardlystandard-site` Worker), static assets
- `test/worker.test.mjs`: `node test/worker.test.mjs`

Deploy: Cloudflare Workers Builds on push to `main`. Manual: `python3 src/build.py && npx wrangler deploy`
