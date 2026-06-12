# Agent Bond 🤝

Daily check-ins that feel like a group chat — with an AI agent that watches engagement and iterates on prompts.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
```

## Share with family (Cloudflare Tunnel)

**Quick (new URL each session):**
```bash
npm run dev      # terminal 1
npm run tunnel   # terminal 2 → saves URL to cloudflared/tunnel-url.txt
```

**Dedicated permanent URL** (domain on Cloudflare): see [cloudflared/SETUP.md](cloudflared/SETUP.md).

Everyone must use the **tunnel URL** (not `localhost`) and join with the **same group code**.

## Getting started

1. **Create a group** — name your family/team and set up your profile (name + avatar).
2. **Share the join code** — a 6-character code appears in Settings → Group. Others use it to join.
3. **Join a group** — enter the code on the welcome screen and create your profile.

Each person picks their own profile. On a shared device, use Settings → Group to switch profiles or add someone new.

## Engagement agent

```bash
npm run agent                  # analyze all groups
npm run agent -- --group=1     # one group
```

Requires `CURSOR_API_KEY` in `.env` (see Cursor Dashboard → API Keys).

## Deploy to Railway

See [DEPLOY.md](DEPLOY.md) for full production setup (volume, env vars, smoke test).

## Stack

Next.js · SQLite · `@cursor/sdk`
