# ColdReach

Next.js app: verify leads (Hunter), send Cold, Warm and Hot emails (Gmail) on a gradual ramp, classify replies (NVIDIA), create Meet links (Calendar), and track everything in Google Sheets.

## Setup
1. `npm install`, then `cp .env.example .env.local` and fill it in.
2. **Google Cloud**: create a project, enable the Gmail, Calendar and Sheets APIs, then create an OAuth client (Web). Add `https://developers.google.com/oauthplayground` as a redirect URI. In the OAuth Playground, use your own credentials, authorize `gmail.modify`, `calendar.events`, `spreadsheets`, and copy the **refresh token** into `GOOGLE_REFRESH_TOKEN`.
3. **Sheet**: create a spreadsheet, put its ID in `SHEET_ID`, with these tabs and header rows (row 1):
   - `Leads`: `name, business, email, niche, stage, verification, verifiedAt, threadId, lastSentAt, coldSentAt` (columns A to J, in this order; the code writes to those letters, and `stage` must start as `New`)
   - `Templates`: `type, subject, body` with rows `cold`, `warm`, `hot`, `meeting`. Variables: `{{name}}`, `{{business}}`, `{{meeting_link}}`.
   - `Settings`: `key, value` with rows `start 5`, `step 5`, `cap 75`, `waitWarm 3`, `waitHot 3`, `gmailMax 40`, `sendRisky false`, `paused false`, `rampStart <ISO date>`
   - `Activity`: any header. `SyncLog`: any header.
4. **Keys**: NVIDIA (build.nvidia.com), Hunter (hunter.io/api-keys), Apollo (Settings > API), Apify (Settings > Integrations).
5. Run `npm run dev`. Change the ramp, cap or wait times by editing the `Settings` tab; set `paused` to `true` to pause.

## Cron
`vercel.json` calls `/api/cron` every 2 hours. It must send `Authorization: Bearer $CRON_SECRET` (Vercel does this automatically when `CRON_SECRET` is set). Each run: checks replies, sends due follow-ups, then new cold emails up to min(ramp, credits left, Gmail limit).

## GLP clinic/pharmacy sync
`GLP Portal --POST /api/webhooks/glp (x-webhook-secret)--> this app --> KPI Portal + GoHighLevel (contact upsert)`. Each call is retried 4 times with backoff, logged to `SyncLog`, and a failure posts to `ALERT_WEBHOOK_URL` and returns 502 so the source retries. Set the GLP Portal's "new record" and "updated record" triggers to call this URL, and add a nightly scheduled call as a catch-up sync.

## Deploy
Push to GitHub, import into Vercel, add the env vars, deploy.
