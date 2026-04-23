/**
 * ============================================================
 * 🔔 External Meeting Monitor — Google Apps Script
 * ============================================================
 * 
 * Scans your Google Calendar for the next 14 days and sends
 * a Slack DM when any single day has 3+ hours of external meetings.
 * 
 * SETUP:
 * 1. Open https://script.google.com and create a new project
 * 2. Paste this entire file into the editor
 * 3. Update the CONFIG section below with your settings
 * 4. Run "setup()" once to create the 3x daily triggers
 * 5. Authorize when prompted — that's it!
 * 
 * Team: Sales & Account Management Product Specialists (SAMPS)
 * ============================================================
 */

// ===================== CONFIG — UPDATE THESE =====================

const CONFIG = {
  // Your Slack incoming webhook URL (see README for how to get this)
  SLACK_WEBHOOK_URL: "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",

  // Your IANA timezone (e.g., "America/New_York", "America/Los_Angeles")
  TIMEZONE: "America/New_York",

  // Threshold in minutes (180 = 3 hours)
  THRESHOLD_MINUTES: 180,

  // Number of days to look ahead
  LOOKAHEAD_DAYS: 14,

  // Internal email domains — meetings with ONLY these domains are internal
  INTERNAL_DOMAINS: [
    "squareup.com",
    "block.xyz",
    "cash.app",
    "resource.calendar.google.com",
    "group.calendar.google.com"
  ],

  // Times to run daily (24h format in YOUR timezone)
  // Default: 8:00 AM, 12:00 PM, 5:00 PM
  RUN_HOURS: [8, 12, 17]
};

// ===================== MAIN FUNCTION =====================

/**
 * Main function — scans calendar and sends alert if threshold is met.
 * This runs on each scheduled trigger.
 */
function checkExternalMeetings() {
  const now = new Date();
  const endDate = new Date(now.getTime() + CONFIG.LOOKAHEAD_DAYS * 24 * 60 * 60 * 1000);

  // Fetch all calendar events in the window
  const calendar = CalendarApp.getDefaultCalendar();
  const events = calendar.getEvents(now, endDate);

  // Analyze events and group external meeting minutes by day
  const dailyExternalMeetings = {};

  for (const event of events) {
    // Skip all-day events
    if (event.isAllDayEvent()) continue;

    // Skip events the user has declined
    if (event.getMyStatus() === CalendarApp.GuestStatus.NO) continue;

    // Get guest list
    const guests = event.getGuestList(true); // include self

    // Skip solo events (no other attendees)
    if (guests.length <= 1) continue;

    // Check if any attendee is external
    const externalGuests = [];
    let hasExternal = false;

    for (const guest of guests) {
      const email = guest.getEmail().toLowerCase();
      const domain = email.split("@")[1];

      if (domain && !CONFIG.INTERNAL_DOMAINS.includes(domain)) {
        hasExternal = true;
        externalGuests.push(guest.getName() || email);
      }
    }

    if (!hasExternal) continue;

    // Calculate duration in minutes
    const startTime = event.getStartTime();
    const endTime = event.getEndTime();
    const durationMinutes = (endTime.getTime() - startTime.getTime()) / (1000 * 60);

    // Group by date in user's timezone
    const dateKey = Utilities.formatDate(startTime, CONFIG.TIMEZONE, "yyyy-MM-dd");
    const displayDate = Utilities.formatDate(startTime, CONFIG.TIMEZONE, "EEEE, MMMM d");

    if (!dailyExternalMeetings[dateKey]) {
      dailyExternalMeetings[dateKey] = {
        displayDate: displayDate,
        totalMinutes: 0,
        meetings: []
      };
    }

    dailyExternalMeetings[dateKey].totalMinutes += durationMinutes;
    dailyExternalMeetings[dateKey].meetings.push({
      title: event.getTitle() || "(No title)",
      duration: durationMinutes,
      externalGuests: externalGuests
    });
  }

  // Find days that exceed the threshold
  const alertDays = [];
  for (const dateKey of Object.keys(dailyExternalMeetings).sort()) {
    const day = dailyExternalMeetings[dateKey];
    if (day.totalMinutes >= CONFIG.THRESHOLD_MINUTES) {
      alertDays.push(day);
    }
  }

  // Send alert if any days exceed threshold
  if (alertDays.length > 0) {
    const message = buildAlertMessage(alertDays);
    sendSlackMessage(message);
    Logger.log("Alert sent for " + alertDays.length + " day(s).");
  } else {
    Logger.log("No days exceed the " + CONFIG.THRESHOLD_MINUTES + "-minute threshold. No alert sent.");
  }
}

// ===================== MESSAGE BUILDER =====================

/**
 * Builds the Slack alert message.
 */
function buildAlertMessage(alertDays) {
  let message = "🔔 *External Meeting Alert*\n\n";
  message += "You have 3+ hours of external meetings on the following day(s) in the next " + CONFIG.LOOKAHEAD_DAYS + " days:\n\n";

  for (const day of alertDays) {
    const hours = Math.floor(day.totalMinutes / 60);
    const minutes = Math.round(day.totalMinutes % 60);
    const timeStr = minutes > 0 ? hours + "h " + minutes + "m" : hours + "h";

    message += "*📅 " + day.displayDate + "* — " + timeStr + " of external meetings\n";

    for (const meeting of day.meetings) {
      const durationStr = meeting.duration >= 60
        ? Math.floor(meeting.duration / 60) + "h" + (meeting.duration % 60 > 0 ? " " + Math.round(meeting.duration % 60) + "m" : "")
        : Math.round(meeting.duration) + "m";
      message += "• " + meeting.title + " (" + durationStr + ") — with " + meeting.externalGuests.join(", ") + "\n";
    }
    message += "\n";
  }

  message += "💡 _Consider whether you need to add a few blocks to your calendar to avoid over-booking._";

  return message;
}

// ===================== SLACK INTEGRATION =====================

/**
 * Sends a message to Slack via incoming webhook.
 */
function sendSlackMessage(message) {
  const payload = {
    text: message,
    unfurl_links: false,
    unfurl_media: false
  };

  const options = {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(CONFIG.SLACK_WEBHOOK_URL, options);
  const responseCode = response.getResponseCode();

  if (responseCode !== 200) {
    Logger.log("Slack webhook failed with status " + responseCode + ": " + response.getContentText());
    throw new Error("Slack webhook failed: " + response.getContentText());
  }
}

// ===================== SETUP & MANAGEMENT =====================

/**
 * Run this ONCE to create the 3x daily triggers.
 * It will remove any existing triggers for this project first.
 */
function setup() {
  // Remove any existing triggers from this project
  const existingTriggers = ScriptApp.getProjectTriggers();
  for (const trigger of existingTriggers) {
    ScriptApp.deleteTrigger(trigger);
  }
  Logger.log("Cleared " + existingTriggers.length + " existing trigger(s).");

  // Create a trigger for each configured hour
  for (const hour of CONFIG.RUN_HOURS) {
    ScriptApp.newTrigger("checkExternalMeetings")
      .timeBased()
      .atHour(hour)
      .everyDays(1)
      .inTimezone(CONFIG.TIMEZONE)
      .create();

    Logger.log("Created daily trigger at " + hour + ":00 " + CONFIG.TIMEZONE);
  }

  Logger.log("✅ Setup complete! " + CONFIG.RUN_HOURS.length + " triggers created.");
  Logger.log("Triggers will run daily at: " + CONFIG.RUN_HOURS.map(h => h + ":00").join(", ") + " " + CONFIG.TIMEZONE);
}

/**
 * Run this to test the monitor immediately without waiting for a trigger.
 * Check the Logs (View → Logs) to see results.
 */
function testRun() {
  Logger.log("=== TEST RUN STARTED ===");
  Logger.log("Timezone: " + CONFIG.TIMEZONE);
  Logger.log("Threshold: " + CONFIG.THRESHOLD_MINUTES + " minutes (" + (CONFIG.THRESHOLD_MINUTES / 60) + " hours)");
  Logger.log("Lookahead: " + CONFIG.LOOKAHEAD_DAYS + " days");
  Logger.log("Internal domains: " + CONFIG.INTERNAL_DOMAINS.join(", "));
  Logger.log("========================\n");

  checkExternalMeetings();

  Logger.log("\n=== TEST RUN COMPLETE ===");
}

/**
 * Run this to remove all triggers and stop the monitor.
 */
function uninstall() {
  const triggers = ScriptApp.getProjectTriggers();
  for (const trigger of triggers) {
    ScriptApp.deleteTrigger(trigger);
  }
  Logger.log("✅ Uninstalled. Removed " + triggers.length + " trigger(s). The monitor is now stopped.");
}

/**
 * Utility: List all active triggers for this project.
 */
function listTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  if (triggers.length === 0) {
    Logger.log("No active triggers. Run setup() to create them.");
    return;
  }
  Logger.log("Active triggers (" + triggers.length + "):");
  for (const trigger of triggers) {
    Logger.log("  - " + trigger.getHandlerFunction() + " | " + trigger.getEventType());
  }
}
