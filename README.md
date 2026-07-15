# Rural Bus Tracker — Full Setup Guide (No Terminal Needed)

> **Note:** An earlier version of this guide used Glitch for hosting. Glitch shut down its
> entire hosting platform in July 2025 and no longer exists. This guide uses **Render**
> instead, which is currently free, supports WebSockets, and deploys straight from GitHub —
> no terminal needed.

This project has two parts:
- **backend/** → deployed to **Render** (server + database connection)
- **frontend/** → deployed to **Vercel** (the website passengers/drivers open)

Total cost: **₹0 / $0**. Everything below is done from a phone browser.

**New in this version:**
- The passenger tracking page now shows a live vertical route track (similar to train-tracking apps) with the bus's real-time position animated between stops, alongside the map.
- Routes can now be deleted from the driver's "Create New Route" page (blocked if a bus currently has an active trip on that route).
- If a driver closes the browser, taps back, or logs in again without tapping "End Trip," the dashboard now automatically detects the still-active trip and resumes broadcasting - no more getting stuck unable to start a new trip with no way to reach the old one.

**Fixed in this version:** an earlier build had a bug where Start Trip, End Trip, and Create Route would fail with `"routeId is required."` even when a route was correctly selected. Root cause: the frontend's request helper silently dropped the `Content-Type: application/json` header on any authenticated request, so the backend never parsed the request body. This has been fixed and verified against a live server round-trip. If you're upgrading from an older copy of this project, replace `frontend/src/services/api.js` with the version in this package.

Test login for drivers: **phone `9000000001`, `9000000002`, or `9000000003`, password `test1234`** (created in Step 4).

**One real tradeoff of the free tier:** Render's free web services go to sleep after 15 minutes with no traffic, and take 30–60 seconds to wake back up on the next request. For a testing/demo project this is fine — just open your backend URL yourself a minute before you demo it, to wake it up.

---

## STEP 1: Put the code on GitHub

1. Go to [github.com](https://github.com) → log in (or create a free account).
2. Tap **+** (top right) → **New repository**.
3. Name it `bus-tracker` → Public or Private, doesn't matter → **Create repository**.
4. On the repo page, tap **Add file → Upload files**.
5. Upload the **entire contents** of the `bus-tracker` folder you downloaded from this chat (both the `backend` and `frontend` folders, plus this README).
6. Commit directly to the `main` branch.

You now have one repo with `backend/` and `frontend/` folders inside it.

---

## STEP 2: Create a free MongoDB Atlas database

1. Go to [mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register) → sign up free.
2. When asked to create a cluster, choose **M0 Free**.
3. Choose any cloud provider/region close to India (e.g. Mumbai — AWS ap-south-1).
4. Cluster name: leave default (`Cluster0`) → **Create**.
5. **Create a database user**:
   - Username: `bususer` (or anything)
   - Password: tap **Autogenerate** and **copy it somewhere safe**. Prefer letters/numbers only (avoid `@`, `#`, `/` — they cause connection string problems).
6. **Network Access** (left sidebar) → **Add IP Address** → **Allow Access From Anywhere** (`0.0.0.0/0`).
   - Required because Render's servers don't have a fixed IP. Fine for a testing project.
7. Go to **Database → Connect → Drivers**. Copy the connection string. It looks like:
   ```
   mongodb+srv://bususer:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
8. Replace `<password>` with your real password, and add `bustracker` as the database name right after `.net/`, like this:
   ```
   mongodb+srv://bususer:YOURPASSWORD@cluster0.xxxxx.mongodb.net/bustracker?retryWrites=true&w=majority
   ```
   **Save this full string — you need it in Step 3.**

---

## STEP 3: Deploy the backend on Render

1. Go to [render.com](https://render.com) → sign up/log in with GitHub.
2. Tap **New → Web Service**.
3. Connect your `bus-tracker` GitHub repo.
4. Fill in these settings:
   - **Name:** `bus-tracker-backend` (or anything)
   - **Root Directory:** `backend` ← important, this points Render at the right folder
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Scroll to **Environment Variables** and add these one by one:
   | Key | Value |
   |---|---|
   | `MONGO_URI` | your full connection string from Step 2 |
   | `JWT_SECRET` | any long random sentence you make up |
   | `SEED_SECRET` | any word you make up, e.g. `myseedword2026` (you'll use this once in Step 4) |
   | `FRONTEND_URL` | `*` (you'll update this in Step 6) |
6. Tap **Create Web Service**. Render will build and deploy — this takes 2–5 minutes the first time.
7. Watch the **Logs** tab. You want to see:
   ```
   MongoDB connected successfully.
   Bus Tracker backend listening on port 3000
   ```
   If you see an error instead, check Troubleshooting below.
8. Your backend's public URL is shown at the top of the Render dashboard, e.g.:
   ```
   https://bus-tracker-backend.onrender.com
   ```
   **Copy this URL — you need it in Step 5.**
9. Test it: open `https://bus-tracker-backend.onrender.com/api/health` in your phone browser. You should see:
   ```json
   {"status":"ok","dbState":1}
   ```
   `dbState:1` means MongoDB is connected. If it's `0` or `2`, wait 10 seconds and refresh.

---

## STEP 4: Seed test data (routes + driver accounts) — no terminal needed

This project has a built-in seed trigger you use by visiting a URL — no shell access required on any hosting platform.

1. In your phone browser, go to:
   ```
   https://bus-tracker-backend.onrender.com/api/seed?secret=YOUR_SEED_SECRET
   ```
   Replace `YOUR_SEED_SECRET` with whatever you set for `SEED_SECRET` in Step 3.
2. You should see a response like:
   ```json
   {
     "status": "ok",
     "message": "Database seeded successfully.",
     "routes": ["R1", "R2", "R3"],
     "driverPhones": ["9000000001", "9000000002", "9000000003"],
     "driverPassword": "test1234"
   }
   ```

This creates 3 test routes (Bhubaneswar–Cuttack, Puri–Konark, Balasore–Bhadrak) and 3 test driver logins (phones `9000000001`–`9000000003`, password `test1234` for all).

**To use your real routes later:** you no longer need to edit code for this. Log in as a driver, tap **➕ Create New Route** on the dashboard, name the route, then either stand at each stop and tap **Use My Current Location**, or type in coordinates manually (get them by long-pressing a spot in Google Maps). Add stops in order from start to end, then tap **Save Route**. It's saved straight to the database and immediately available to both drivers and passengers — no GitHub, no redeploy, no `seedData.js` editing needed. (Editing `seedData.js` still works too, if you ever want to bulk-reset all test data at once.)

**Security note:** anyone who knows your `SEED_SECRET` can wipe and reset your test data by visiting that URL. Fine for a testing project, but don't share the URL publicly.

---

## STEP 5: Deploy the frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → sign up/log in with GitHub.
2. Tap **Add New → Project**.
3. Import your `bus-tracker` GitHub repo.
4. **IMPORTANT**: Under "Root Directory", tap **Edit** and select `frontend`.
5. Under **Environment Variables**, add:
   - Name: `VITE_BACKEND_URL`
   - Value: `https://bus-tracker-backend.onrender.com` (your Render URL from Step 3, **no trailing slash**)
6. Tap **Deploy**. Wait ~1–2 minutes.
7. You'll get a URL like `https://bus-tracker-xyz.vercel.app`. **Copy this.**

---

## STEP 6: Connect backend and frontend (CORS)

1. Go back to your Render dashboard → your backend service → **Environment**.
2. Edit `FRONTEND_URL` from `*` to your real Vercel URL:
   ```
   FRONTEND_URL=https://bus-tracker-xyz.vercel.app
   ```
3. Save. Render will automatically redeploy (watch Logs to confirm it restarts without errors).

---

## STEP 7: Test it end-to-end

**On one device/tab (pretend to be the driver):**
1. Open your Vercel URL → tap **Driver Login**.
2. Phone: `9000000001`, Password: `test1234` → Login.
3. Select a route → **Start Trip**.
4. Allow location permission when your browser asks.
5. You should see a green pulsing dot: "Broadcasting live location."

**On another device/tab (pretend to be a passenger):**
1. Open your Vercel URL → tap **Passenger — Track a Bus**.
2. Select the same route.
3. You should see "Bus BUS-01" listed as **Live** → tap it.
4. You should see a map with the bus marker moving every ~30 seconds, plus next stop + ETA.

**Test the offline scenario:**
1. On the driver tab, close the browser tab (or turn off WiFi/data).
2. Within a few seconds, the passenger screen should show:
   > ⚠ Network Error — this bus has lost connection.

If all of that works, your system is functioning correctly.

---

## Troubleshooting

**Vercel says "Found invalid or discontinued Node.js Version"**
- This project now specifies Node 24.x (current LTS) in both `backend/package.json` and `frontend/package.json`. If you downloaded the project before this fix, re-download the zip from the chat, re-upload `backend/package.json` and `frontend/package.json` to GitHub, then redeploy on both Render and Vercel.

**Render logs show "MongoDB connection error"**
- Double check `MONGO_URI` — password must be the real one, and special characters (like `@` or `#`) must be URL-encoded (e.g. `@` → `%40`). Easiest fix: regenerate a password in Atlas with only letters and numbers.
- Confirm Network Access in Atlas has `0.0.0.0/0` allowed.

**`/api/seed` returns "Wrong secret"**
- The `secret=` value in your URL must exactly match `SEED_SECRET` in Render (case-sensitive, no extra spaces).

**`/api/seed` returns "Seeding failed"**
- Almost always means MongoDB isn't connected yet. Check `/api/health` first — if `dbState` isn't `1`, fix the MongoDB connection before trying to seed.

**Driver login says "Invalid phone number or password"**
- Confirm Step 4 completed successfully.
- Phone numbers must match exactly: `9000000001`, `9000000002`, `9000000003`.

**Passenger map is blank / doesn't move**
- If CORS is blocking requests, `FRONTEND_URL` in Render doesn't match your Vercel URL exactly (must include `https://`, no trailing slash, no typos).
- Confirm the driver tab has location permission granted and the tab is still open.

**Backend feels slow / first request times out**
- Render's free tier sleeps after 15 minutes of no traffic, then takes 30–60 seconds to wake up on the next request. Open `/api/health` yourself about a minute before you need to demo, to wake it up in advance.

**"CORS error" in browser console**
- Means `FRONTEND_URL` in Render doesn't exactly match your Vercel domain. Copy-paste it exactly, save, wait for the redeploy.

---

## What this build does NOT include (by design, since this is a free testing build)

- SMS OTP login (uses simple phone+password instead — no SMS costs)
- Admin panel for creating routes/drivers (edit `seedData.js` directly instead)
- Real road-based ETA (uses straight-line distance — fine for fixed rural routes)
- Historical trip playback (GPS logs auto-delete after 2 days to stay within MongoDB's free 512MB limit)

If your test goes well and you want to move past 20-30 buses, that's a Phase 2 conversation — and re-verify current hosting options when you get there, since free tiers change (as Glitch's shutdown shows).
