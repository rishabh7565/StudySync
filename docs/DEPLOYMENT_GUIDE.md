# StudySync — Deployment Guide (Free Tier Single-Service MERN)

StudySync is configured for **single-service deployment**: Express serves both `/api/*` endpoints and the compiled React SPA (`client/dist`) from one origin. This avoids cross-domain cookie issues and fits comfortably on free tiers.

---

## Step 1: Set Up MongoDB Atlas (Free M0 Cluster)

1. Go to https://www.mongodb.com/atlas and sign in or create a free account.
2. Create a new **M0 Free** cluster (choose a nearby region such as Mumbai / Singapore).
3. Under **Database Access**, create a database user (e.g., `studysync_app`) with a strong generated password (**Read and write to any database**).
4. Under **Network Access**, add `0.0.0.0/0` so Render's dynamic IPs can connect (or restrict to Render's outbound IPs if using static egress).
5. Click **Connect → Drivers → Node.js** and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/studysync?retryWrites=true&w=majority
   ```
   *(Replace `<password>` with the URL-encoded password and specify `/studysync` as the database name.)*

## Step 2: Push Repository to GitHub

1. Create a new empty repository named `StudySync` on https://github.com/new (do **not** initialize with README or `.gitignore`).
2. Check your local Git email first (`git config --global user.email`). If it is missing `.com`, update it before pushing so commits link to your GitHub profile:
   ```bash
   git config --global user.email "your-real-email@gmail.com"
   ```
3. Add remote and push:
   ```bash
   git remote add origin https://github.com/<your-username>/StudySync.git
   git push -u origin main
   ```
4. Confirm GitHub Actions CI passes under the **Actions** tab and verify commit count (`git rev-list --count main`).

## Step 3: Deploy on Render (Free Web Service)

Option A — Using `render.yaml` Blueprint (recommended):
1. Sign in at https://render.com and connect your GitHub account.
2. Click **New → Blueprint**, select your `StudySync` repository.
3. Render reads `render.yaml` automatically. Enter the two manual env vars when prompted:
   - `MONGO_URI`: your MongoDB Atlas connection string
   - `CLIENT_URL`: your Render URL, e.g. `https://studysync.onrender.com`
4. Click **Apply**.

Option B — Manual Web Service:
- **Runtime:** Node
- **Build Command:** `npm install --include=dev && npm --prefix server install && npm --prefix client install --include=dev && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `MONGO_URI=<atlas-connection-string>`
  - `JWT_SECRET=<random 48+ char secret>`
  - `CLIENT_URL=https://<your-app>.onrender.com`
  - `COOKIE_SECURE=true`
  - `COOKIE_SAME_SITE=lax`

*(Generate a strong `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)*

## Step 4: Optional — Seed Demo Student Data

**Never seed automatically on server boot.** To populate a demo account against a chosen database (e.g. for evaluator walkthroughs):
```bash
MONGO_URI="<your-uri>" npm run seed
```
*(Demo credentials created by `server/scripts/seed.js`: `demo@studysync.app` / `DemoUser123` — change or remove after evaluation if desired.)*

## Step 5: Post-Deployment Verification Checklist

- [ ] `GET https://<your-app>.onrender.com/api/health` returns `200` with `"database": "connected"`
- [ ] Homepage `/` loads React SPA without console errors
- [ ] Registration creates a new user in MongoDB Atlas
- [ ] Refreshing `/dashboard` preserves login session via HTTP-only cookie
- [ ] Creating a subject, topic, backlog item, and generating a schedule persists after reload
- [ ] Refreshing a direct deep route like `/scheduler` or `/analytics` works (Express SPA fallback)
- [ ] Mobile viewport (`390×844`) layout has no horizontal overflow
- [ ] Update the **Live Deployment Link** at the top of `README.md` with the verified URL

## Known Free-Tier Caveat

Render free web services spin down after ~15 minutes of inactivity, so the first request after idle takes ~30–50 seconds to wake up. Subsequent requests are fast.
