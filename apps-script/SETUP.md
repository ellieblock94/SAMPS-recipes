# 🔔 External Meeting Monitor — Google Apps Script Setup

**Time to set up: ~5 minutes** | **Runs 24/7 in the cloud** | **No apps to keep open**

---

## How it works

A small script runs in your Google account 3 times per day (8am, 12pm, 5pm in your timezone). It scans your Google Calendar for the next 14 days, identifies external meetings, and sends you a Slack DM if any single day has 3+ hours of external meeting time.

**External meeting** = any meeting with at least one attendee outside of `@squareup.com`, `@block.xyz`, or `@cash.app`.

---

## Step 1: Create a Slack Webhook (one-time, ~2 min)

You need a Slack webhook URL so the script can send you DMs.

1. Go to [**https://api.slack.com/apps**](https://api.slack.com/apps)
2. Click **"Create New App"** → **"From scratch"**
3. Name it `External Meeting Monitor` and select the **Block** workspace → **Create App**
4. In the left sidebar, click **"Incoming Webhooks"**
5. Toggle **"Activate Incoming Webhooks"** to **On**
6. Click **"Add New Webhook to Workspace"** at the bottom
7. In the channel selector, search for **your own name** (this sends to your Slackbot/DM) → **Allow**
8. Copy the **Webhook URL** — it will start with `https://hooks.slack.com/services/...`

> 💡 **Tip:** If you'd rather receive alerts in a team channel instead of a DM, select that channel in step 7 instead.

---

## Step 2: Create the Google Apps Script (~2 min)

1. Go to [**https://script.google.com**](https://script.google.com)
2. Click **"New project"**
3. Name the project `External Meeting Monitor` (click "Untitled project" at the top)
4. **Delete** the default code in the editor
5. **Copy the entire contents** of [`ExternalMeetingMonitor.gs`](./ExternalMeetingMonitor.gs) and **paste** it into the editor

---

## Step 3: Configure your settings (~1 min)

At the top of the script, update the `CONFIG` section:

```javascript
const CONFIG = {
  // 👇 Paste your Slack webhook URL from Step 1
  SLACK_WEBHOOK_URL: "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",

  // 👇 Your timezone
  TIMEZONE: "America/New_York",

  // These defaults are fine for most people:
  THRESHOLD_MINUTES: 180,    // 3 hours
  LOOKAHEAD_DAYS: 14,        // 2 weeks
  RUN_HOURS: [8, 12, 17]     // 8am, 12pm, 5pm
};
```

### Common Timezones

| Location | Timezone |
|----------|----------|
| US Eastern | `America/New_York` |
| US Central | `America/Chicago` |
| US Mountain | `America/Denver` |
| US Pacific | `America/Los_Angeles` |
| UK | `Europe/London` |
| Central Europe | `Europe/Berlin` |
| India | `Asia/Kolkata` |
| Japan | `Asia/Tokyo` |
| Australia Eastern | `Australia/Sydney` |

---

## Step 4: Run setup (~30 sec)

1. In the toolbar dropdown (next to the ▶️ button), select **`setup`**
2. Click **▶️ Run**
3. Google will ask you to **authorize** the script:
   - Click "Review permissions"
   - Select your Google account
   - Click "Advanced" → "Go to External Meeting Monitor (unsafe)" *(this is normal for personal scripts)*
   - Click "Allow"
4. Check **View → Logs** — you should see:
   ```
   ✅ Setup complete! 3 triggers created.
   Triggers will run daily at: 8:00, 12:00, 17:00 America/New_York
   ```

---

## Step 5: Test it! (optional but recommended)

1. Select **`testRun`** from the dropdown
2. Click **▶️ Run**
3. Check **View → Logs** to see what it found
4. If you have 3+ hours of external meetings on any day, you'll get a Slack DM!

---

## You're done! 🎉

The script will now run automatically 3 times per day. You don't need to keep any app open — it runs entirely in Google's cloud.

---

## Managing the Monitor

### Stop the monitor
Select `uninstall` from the dropdown and click ▶️ Run.

### Check if it's running
Select `listTriggers` from the dropdown and click ▶️ Run. Check the logs.

### Change the schedule
Update `RUN_HOURS` in the CONFIG, then run `setup` again (it clears old triggers first).

### Change the threshold
Update `THRESHOLD_MINUTES` in the CONFIG. No need to re-run setup — it takes effect on the next run.

---

## What the alert looks like

> 🔔 **External Meeting Alert**
>
> You have 3+ hours of external meetings on the following day(s) in the next 14 days:
>
> **📅 Thursday, April 24** — 3h 30m of external meetings
> • Vendor Sync (60m) — with jane@acme.com
> • Partner Review (90m) — with bob@partner.co, alice@partner.co
> • Client Check-in (60m) — with sam@client.org
>
> 💡 *Consider whether you need to add a few blocks to your calendar to avoid over-booking.*

If no day exceeds the threshold — **no message is sent**. Zero noise.

---

## Troubleshooting

| Issue | Fix |
|---|---|
| "Authorization required" | Run `setup` again and re-authorize |
| No Slack message received | Check that your webhook URL is correct in CONFIG. Run `testRun` and check logs. |
| Wrong timezone on dates | Update `TIMEZONE` in CONFIG |
| Want to change alert times | Update `RUN_HOURS` and run `setup` again |
| Script stopped working | Go to script.google.com, open the project, run `listTriggers` to check. If empty, run `setup`. |
| "exceeded maximum execution time" | Unlikely with 14 days of events, but if it happens, reduce `LOOKAHEAD_DAYS` |
