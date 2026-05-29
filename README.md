# 🥔 Chip Arena

Head-to-head chip voting with a live, **shared** Elo ladder. Built with Vite + React, with all ratings stored in Supabase. Voting runs through a server-side atomic function so simultaneous votes can't overwrite each other.

---

## What you need

- [Node.js](https://nodejs.org) 18+ installed
- A free [Supabase](https://supabase.com) account
- A free [Vercel](https://vercel.com), [Netlify](https://netlify.com), or [Cloudflare Pages](https://pages.cloudflare.com) account for hosting

---

## 1. Set up the database (Supabase)

1. Create a new project at supabase.com (pick a strong database password and a region near your users).
2. In the dashboard, open **SQL Editor → New query**.
3. Open `supabase/schema.sql` from this project, copy the whole thing, paste it in, and click **Run**. This creates the `chips` table, seeds all 116 chips, adds the atomic `apply_vote` function, and locks down direct writes.
4. *(Optional, for the live-updating ladder)* Go to **Database → Replication** (or **Realtime**) and enable Realtime for the `public.chips` table. If you skip this, everything still works — the ladder just won't update in real time while you watch.

## 2. Get your API keys

In the dashboard: **Project Settings → API**. You need two values:

- **Project URL** (looks like `https://abcd1234.supabase.co`)
- **anon public** key (the long one labeled `anon` / `public` — safe to ship in a browser)

> Never put the `service_role` key in this project — that one is a secret and bypasses all security.

## 3. Run it locally

```bash
npm install
cp .env.example .env      # then edit .env with your two values
npm run dev
```

Open the URL it prints (usually http://localhost:5173). Vote a few times, then check the **Ladder** tab — refresh the page and your votes should persist, which confirms it's talking to Supabase.

## 4. Deploy

Push this folder to a GitHub repo, then connect it to your host. Settings for all three are the same:

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables:** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with your two values

### Vercel
New Project → import the repo → add the two env vars → Deploy.

### Netlify
Add new site → import the repo → build command `npm run build`, publish directory `dist` → add the two env vars → Deploy.

### Cloudflare Pages
Create application → Pages → connect repo → framework preset **Vite** → add the two env vars → Save and Deploy.

Every push to your main branch redeploys automatically.

---

## Common tasks

**Add, remove, or recolor a chip**
Edit the `CHIPS` array at the top of `src/ChipArena.jsx`. If you add a chip, also add its `id` to the seed list in `supabase/schema.sql` and re-run that `insert` block (it won't touch existing rows). Any chip missing from the DB just starts at 1500 locally until it's seeded.

**Reset the whole ladder**
In the Supabase SQL Editor:
```sql
update public.chips set rating = 1500, wins = 0, losses = 0;
```

**Change the Elo K-factor** (how big each rating swing is)
Update `k` in the `apply_vote` function in `supabase/schema.sql` (re-run it), and `K` in `src/ChipArena.jsx` so the optimistic preview matches.

---

## How the ratings work

Each chip starts at **1500**. After a vote, both chips' ratings adjust using standard Elo (K = 32): beating a higher-rated chip earns more points than beating a weaker one, so upsets move the needle more. The math runs inside the database `apply_vote` function, which locks both chip rows in a fixed order before updating — that's what makes concurrent votes safe.

## A note on abuse

This is an open, anonymous voting app, so a determined person can vote many times. That's fine for a fun project. If it gets popular and you want to curb stuffing, options include adding a Supabase Edge Function with rate limiting, requiring anonymous sign-in, or putting Cloudflare Turnstile in front of votes. None of that is needed to launch.
