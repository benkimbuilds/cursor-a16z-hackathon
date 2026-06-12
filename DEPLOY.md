# Deploy Agent Bond to Railway

## Prerequisites

- GitHub repo: https://github.com/benkimbuilds/cursor-a16z-hackathon
- [Railway account](https://railway.app)
- (Optional) `CURSOR_API_KEY` if you run the engagement agent elsewhere

## 1. Push code to GitHub

Already connected as `origin`. After local changes:

```bash
git add -A
git commit -m "your message"
git push origin main
```

## 2. Create Railway project

1. Go to [railway.app/new](https://railway.app/new)
2. **Deploy from GitHub repo** → select `benkimbuilds/cursor-a16z-hackathon`
3. Railway auto-detects Next.js and runs `npm run build` + `npm run start`

## 3. Add persistent storage (required)

SQLite and photo uploads need a volume or data is lost on every deploy.

1. In your Railway service → **Volumes** → **Add Volume**
2. Mount path: `/app/data`
3. **Variables** → add:

   | Variable | Value |
   |----------|-------|
   | `AGENTBOND_DATA_DIR` | `/app/data` |

4. Redeploy after attaching the volume

## 4. Environment variables

| Variable | Required | Notes |
|----------|----------|-------|
| `AGENTBOND_DATA_DIR` | Yes (production) | `/app/data` when using a volume |
| `CURSOR_API_KEY` | No | Only for `npm run agent` (run locally or as a separate cron job) |
| `PORT` | Auto | Set by Railway — Next.js picks it up automatically |

## 5. Public URL

1. Service → **Settings** → **Networking** → **Generate Domain**
2. You get something like `cursor-a16z-hackathon-production.up.railway.app`
3. Share that URL with family — **everyone uses the same link**

Optional: add a custom domain under **Custom Domain**.

## 6. Smoke test

From two devices:

1. Open the Railway URL
2. Create a group on device A → copy join code from Settings → Group
3. Join on device B with the same code
4. Send messages both ways — should sync within ~1–2 seconds
5. Upload a photo check-in
6. Redeploy once — messages and photos should still be there (volume working)

## 7. Engagement agent (optional)

The web app and the Cursor engagement agent are separate processes.

Run locally against production data only if you sync the DB — **easier to run locally**:

```bash
# Local, same repo
npm run agent
npm run agent -- --group=1
```

Or add a second Railway service / cron elsewhere with `CURSOR_API_KEY` — not required for family chat.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Build fails on native modules | App uses Node 22 built-in `node:sqlite` — no `better-sqlite3` compile needed |
| Data resets after deploy | Volume not mounted or `AGENTBOND_DATA_DIR` not set |
| Photos 404 | Volume missing; uploads live in `$AGENTBOND_DATA_DIR/uploads` |
| Messages don't sync between devices | Different groups — compare join codes in Settings |
| App won't start | Check deploy logs; verify `npm run build` passes locally |

## Local production test (before Railway)

```bash
npm ci
npm run build
AGENTBOND_DATA_DIR=./data npm run start
```

Open http://localhost:3000
