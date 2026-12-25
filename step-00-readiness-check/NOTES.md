# Step 00: Readiness Check – NOTES

## Tool versions

| Tool | Version | Required | Status |
| --- | --- | --- | --- |
| node | v24.22.3 | 24.22.1 or later | ✅ |
| npm | 11.19.1 | any recent | ✅ |
| git | 2.52.0 (windows.1) | any recent | ✅ |
| npx cf | 1.4.0 | any recent | ✅ |


## Seven checks

| Check | Passed? | What I read / Notes |
| --- | --- | --- |
| 1. Git and GitHub | ✅ Yes | Fork at msme1514/learn-mcp, cloned locally, origin points to my fork |
| 2. The terminal | ✅ Yes | node 24.22.3, npm 11.19.1, git 2.52.0, cf 1.4.0 — all present and versions pass |
| 3. Reading TypeScript | ✅ Yes | (1) `{ok:false, "sku and a positive whole quantity are required"}` — 2.5 fails `.int()`; (2) `await` pauses until the Promise resolves; (3) `{ok:false, "Stock service answered 404"}` because `res.ok` is false for non-2xx |
| 4. HTTP, JSON and APIs | ✅ Yes | `curl.exe -i` on the repo URL: status `200 OK`, `content-type: application/json; charset=utf-8`, `"default_branch": "main"`, 404 for a missing repo |
| 5. SQL basics | ✅ Yes | One row: `Karachi Foods \| 500`. WHERE removes order 12 (total 50 ≤ 100), Lahore Traders has no remaining orders. Karachi Foods' two orders (300 + 200) sum to 500. |
| 6. Keeping secrets safe | ✅ Yes | `.gitignore` lines 12–14 keep `.dev.vars` out; locally `NEON_URL` lives in `.dev.vars`; in production set with `cf workers secrets update NEON_URL`; if a real key is pushed to a public fork: **rotate the key first**, then remove from history |
| 7. Working with Claude in a Claude project | ⏳ Pending | Claude project to be set up with local learn-mcp folder, fork added, and "never commit or push" in instructions; bootcamp skills to be uploaded |

## Reflection

- **What I learned:** The bootcamp works from a local folder added to a Claude project — Claude edits files there and I commit myself in GitHub Desktop. Secrets always live in `.dev.vars` locally and in Cloudflare worker secrets in production, never in code or commits.
- **What was hard:** Node.js was on 24.11.1 (below the required 24.22.1) — upgraded to 24.22.3 via winget before continuing.
- **What I will learn next on my own:** How `createMcpHandler` works and what Streamable HTTP transport means for a stateless Cloudflare Worker, to be ready for Step 01.
