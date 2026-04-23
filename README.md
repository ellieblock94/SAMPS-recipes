# 🧰 SAMPS Goose Recipes

Reusable [Goose](https://github.com/aaif-goose/goose) automations for the **Sales & Account Management Product Specialists (SAMPS)** team.

---

## 📋 Available Recipes

| Recipe | Description | Link |
|--------|-------------|------|
| **External Meeting Monitor** | Scans your Google Calendar for the next 14 days and alerts you via Slack DM when any single day has 3+ hours of external meetings | [🔗 Run Recipe](#-external-meeting-monitor) |

---

## 🔔 External Meeting Monitor

### What it does
- Scans your **Google Calendar** over a rolling **14-day window**
- Identifies **external meetings** (any meeting with attendees outside `@squareup.com`, `@block.xyz`, or `@cash.app`)
- Sends you a **Slack DM alert** if any single day has **≥ 3 hours** of external meeting time
- Smart filtering: skips declined meetings, all-day events, solo calendar blocks, and conference rooms

### Setup (one-time, ~2 minutes)

#### Prerequisites
- [Goose Desktop](https://github.com/aaif-goose/goose) installed
- Connected to **Google Calendar** and **Slack** via [go/agent-tools](https://go.sqprod.co/agent-tools)

#### Step 1: Run the recipe

**Option A — Recipe link (recommended):**

Copy and paste this into Goose Desktop or CLI:
```
https://github.com/ellieblock94/SAMPS-recipes/blob/main/recipes/external-meeting-monitor.yaml
```

**Option B — CLI:**
```bash
goose recipe run https://github.com/ellieblock94/SAMPS-recipes/blob/main/recipes/external-meeting-monitor.yaml
```

#### Step 2: Enter your parameters

When prompted, provide:

| Parameter | Description | Example |
|-----------|-------------|---------|
| `slack_username` | Your Slack username | `ereinhardt` |
| `timezone` | Your [IANA timezone](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) | `America/New_York` |

<details>
<summary>🌍 Common timezones</summary>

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

</details>

#### Step 3: Schedule it (recommended)

For ongoing monitoring, schedule the recipe to run **3 times daily**:

**In Goose Desktop:**
1. Open the sidebar → **Scheduler** → **Create Schedule**
2. Set the **Source** to the recipe link above
3. Create three schedules:

| Schedule | Cron Expression | When |
|----------|----------------|------|
| Morning check | `0 8 * * *` | 8:00 AM daily |
| Midday check | `0 12 * * *` | 12:00 PM daily |
| End of day check | `0 17 * * *` | 5:00 PM daily |

> ⏰ **Note:** Cron times are in **your local machine's timezone**. If your laptop is set to ET, `0 8 * * *` = 8:00 AM ET.

**Via CLI:**
```bash
goose schedule add --schedule-id ext-meetings-morning --cron "0 8 * * *" --recipe-source https://github.com/ellieblock94/SAMPS-recipes/blob/main/recipes/external-meeting-monitor.yaml

goose schedule add --schedule-id ext-meetings-midday --cron "0 12 * * *" --recipe-source https://github.com/ellieblock94/SAMPS-recipes/blob/main/recipes/external-meeting-monitor.yaml

goose schedule add --schedule-id ext-meetings-eod --cron "0 17 * * *" --recipe-source https://github.com/ellieblock94/SAMPS-recipes/blob/main/recipes/external-meeting-monitor.yaml
```

### What the alert looks like

When triggered, you'll get a Slack DM like this:

> 🔔 **External Meeting Alert**
>
> You have 3+ hours of external meetings on the following day(s) in the next 14 days:
>
> **📅 Thursday, April 24** — 3h 30m of external meetings
> • Vendor Sync (60m) — with jane@acme.com
> • Partner Review (90m) — with bob@partner.co, alice@partner.co
> • Client Check-in (60m) — with sam@client.org
>
> 💡 *Consider whether any of these can be shortened, combined, or moved to protect your focus time.*

If no day exceeds the threshold, **no message is sent** — no noise!

---

## 🤝 Contributing

Have an idea for a new recipe? Open a PR or reach out in the team Slack channel. Some ideas:
- Weekly meeting load summary
- Focus time protector
- Stale case reminder
- Oncall handoff automation

---

## 📁 Repo Structure

```
SAMPS-recipes/
├── README.md
└── recipes/
    └── external-meeting-monitor.yaml
```
