# Dedicated Cloudflare Tunnel for Agent Bond

Two options: **quick** (random URL each run) or **named** (permanent URL on your domain).

## Option A — Quick tunnel (good for testing)

Terminal 1:
```bash
npm run dev
```

Terminal 2:
```bash
npm run tunnel
```

You'll get a URL like `https://random-words.trycloudflare.com` — **changes every time** you restart the tunnel. Share it with your family for that session.

The URL is saved to `cloudflared/tunnel-url.txt`.

## Option B — Dedicated permanent URL (recommended for family use)

Requires a **free Cloudflare account** and a **domain on Cloudflare** (e.g. `yourfamily.com`).

### 1. Log in to Cloudflare

```bash
cloudflared tunnel login
```

Opens a browser — pick the domain you want to use.

### 2. Create the tunnel

```bash
cloudflared tunnel create agentbond
```

Note the **tunnel UUID** printed. A credentials file is created at `~/.cloudflared/<UUID>.json`.

### 3. Copy credentials into this project

```bash
cp ~/.cloudflared/<UUID>.json cloudflared/
cp cloudflared/config.example.yml cloudflared/config.yml
```

Edit `cloudflared/config.yml`:
- Replace `YOUR_TUNNEL_UUID` with your tunnel UUID (both places)
- Set `hostname` to your subdomain, e.g. `agentbond.yourfamily.com`

### 4. Create DNS record

```bash
cloudflared tunnel route dns agentbond agentbond.yourfamily.com
```

### 5. Allow the hostname in Next.js dev

Add your hostname to `next.config.ts`:

```ts
allowedDevOrigins: [
  "*.trycloudflare.com",
  "agentbond.yourfamily.com",
],
```

Restart `npm run dev`.

### 6. Run

```bash
npm run dev          # terminal 1
npm run tunnel       # terminal 2 — uses cloudflared/config.yml automatically
```

Everyone uses **`https://agentbond.yourfamily.com`** forever (as long as your laptop/server is running).

## Production tip

For a always-on family chat, run the built app instead of dev mode:

```bash
npm run build
npm run start
npm run tunnel
```

No HMR WebSocket issues, more stable on phones.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Mom can't see your messages | Same join code + same tunnel URL (not localhost) |
| HMR / Unauthorized errors | Use `npm run build && npm run start` |
| Tunnel URL changed | You used quick tunnel — set up Option B for permanent URL |
