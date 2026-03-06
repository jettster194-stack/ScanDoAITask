import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

function buildRRule(item) {
  const { recurrence_pattern, recurrence_interval, recurrence_days_of_week,
          recurrence_day_of_month, recurrence_end_date, recurrence_count } = item;

  let freq = "", parts = [];

  switch (recurrence_pattern) {
    case "daily":        freq = "DAILY"; break;
    case "weekdays":     freq = "WEEKLY"; parts.push("BYDAY=MO,TU,WE,TH,FR"); break;
    case "weekly":       freq = "WEEKLY"; break;
    case "biweekly":     freq = "WEEKLY"; parts.push("INTERVAL=2"); break;
    case "monthly":      freq = "MONTHLY"; break;
    case "monthly_last": freq = "MONTHLY"; parts.push("BYDAY=-1MO"); break;
    case "yearly":       freq = "YEARLY"; break;
    case "custom":
      freq = "DAILY";
      if (recurrence_interval > 1) parts.push(`INTERVAL=${recurrence_interval}`);
      break;
    default: return null;
  }

  if (!freq) return null;
  let rrule = `RRULE:FREQ=${freq}`;

  if (recurrence_days_of_week?.length > 0 && (recurrence_pattern === "weekly" || recurrence_pattern === "biweekly")) {
    parts.push(`BYDAY=${recurrence_days_of_week.join(",")}`);
  }
  if (recurrence_day_of_month && recurrence_pattern === "monthly") {
    parts.push(`BYMONTHDAY=${recurrence_day_of_month}`);
  }
  if (parts.length > 0) rrule += ";" + parts.join(";");
  if (recurrence_end_date) {
    rrule += `;UNTIL=${recurrence_end_date.replace(/-/g, "")}T235959Z`;
  } else if (recurrence_count) {
    rrule += `;COUNT=${recurrence_count}`;
  }
  return rrule;
}

async function pushToGoogleCalendar(accessToken, gcalEvent, calendarId = "primary") {
  const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(gcalEvent)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message || "Google Calendar API error");
  return result;
}

function urgencyEmoji(dueDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0)  return "🔴"; // overdue
  if (diffDays === 0) return "🚨"; // today
  if (diffDays <= 2)  return "🟠"; // very soon
  if (diffDays <= 7)  return "🟡"; // this week
  return "🟢"; // plenty of time
}

function urgencyLabel(dueDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0)  return `Overdue by ${Math.abs(diffDays)} day(s)`;
  if (diffDays === 0) return "Due TODAY";
  if (diffDays === 1) return "Due TOMORROW";
  if (diffDays <= 7)  return `Due in ${diffDays} days`;
  return `Due in ${diffDays} days`;
}

function recurrenceLabel(pattern) {
  const labels = {
    daily: "Repeats daily",
    weekdays: "Repeats every weekday (Mon–Fri)",
    weekly: "Repeats weekly",
    biweekly: "Repeats every 2 weeks",
    monthly: "Repeats monthly",
    monthly_last: "Repeats on last day of month",
    yearly: "Repeats yearly",
    custom: "Custom recurrence"
  };
  return labels[pattern] || "";
}

function buildGCalEvent(item, isTask = false) {
  const date = item.date || item.due_date;
  if (!date) return null;

  const timeZone = "America/Denver"; // user's local timezone

  // Use item.due_time for tasks, item.time for events.
  // If no time is set but user has reminders, default to 23:59 (end of due date).
  const rawTime = item.time || item.due_time;
  const effectiveTime = rawTime || (isTask && item.reminders?.length > 0 ? "23:59" : null);

  const startDateTime = effectiveTime
    ? { dateTime: `${date}T${effectiveTime}:00`, timeZone }
    : { date };

  const endDateTime = effectiveTime
    ? {
        dateTime: new Date(
          new Date(`${date}T${effectiveTime}:00`).getTime() +
          (item.duration_minutes || (isTask ? 30 : 60)) * 60000
        ).toISOString().slice(0, 19),
        timeZone
      }
    : { date };

  const rrule = item.is_recurring ? buildRRule(item) : null;

  // Build rich description for tasks
  let description = item.description || "";
  if (isTask) {
    const urgency = urgencyLabel(date);
    const recur = item.is_recurring ? recurrenceLabel(item.recurrence_pattern) : "One-time task";
    const priority = item.priority ? `Priority: ${item.priority.toUpperCase()}` : "";
    const category = item.category ? `Category: ${item.category}` : "";

    const lines = [
      `📋 SCANDO TASK`,
      ``,
      urgency,
      ``,
      priority,
      category,
      ``,
      `🔁 ${recur}`,
      item.recurrence_end_date ? `   Ends: ${item.recurrence_end_date}` : "",
      item.recurrence_count ? `   Occurrences: ${item.recurrence_count}` : "",
      ``,
      description ? `📝 Notes:\n${description}` : "",
      ``,
      `─────────────────`,
      `Synced from Scando`
    ].filter(line => line !== undefined && !(line === "" && !description)).join("\n").trim();

    description = lines;
  }

  // Build title with urgency indicator for tasks
  const emoji = isTask ? urgencyEmoji(date) : "";
  const recurIndicator = (isTask && item.is_recurring) ? " 🔁" : "";
  const summary = isTask
    ? `${emoji} ${item.title}${recurIndicator}`
    : item.title;

  // Reminders: always respect user-set values; fall back to smart defaults
  let reminderOverrides;
  if (item.reminders && item.reminders.length > 0) {
    reminderOverrides = item.reminders.map(mins => ({ method: "popup", minutes: Number(mins) }));
  } else if (isTask) {
    // Smart task defaults based on urgency
    const today = new Date(); today.setHours(0,0,0,0);
    const dueDate = new Date(date);
    const diffDays = Math.round((dueDate - today) / 86400000);
    if (diffDays <= 1) {
      reminderOverrides = [{ method: "popup", minutes: 60 }, { method: "popup", minutes: 10 }];
    } else if (diffDays <= 7) {
      reminderOverrides = [{ method: "popup", minutes: 1440 }, { method: "popup", minutes: 60 }];
    } else {
      reminderOverrides = [{ method: "popup", minutes: 2880 }, { method: "popup", minutes: 1440 }];
    }
  } else {
    // Events: 10 min and 1 hour before if they have a time, else 1 day before
    reminderOverrides = item.time
      ? [{ method: "popup", minutes: 60 }, { method: "popup", minutes: 10 }]
      : [{ method: "popup", minutes: 1440 }];
  }
  const reminders = { useDefault: false, overrides: reminderOverrides };

  return {
    summary,
    description,
    location: item.location || "",
    start: startDateTime,
    end: endDateTime,
    reminders,
    colorId: isTask
      ? (item.priority === "high" ? "11" : item.priority === "medium" ? "5" : "2") // red / yellow / green
      : "9", // blueberry for events
    ...(rrule ? { recurrence: [rrule] } : {})
  };
}

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const isPro = user.role === "pro" || user.role === "admin";
    if (!isPro) return Response.json({ error: "Pro required" }, { status: 403 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googlecalendar");

    const { events = [], tasks = [] } = body;

    const results = { events_synced: [], tasks_synced: [], errors: [] };

    // Sync calendar events
    for (const event of events) {
      if (event.google_calendar_event_id) continue; // already synced
      const gcalEvent = buildGCalEvent(event, false);
      if (!gcalEvent) continue;
      try {
        const created = await pushToGoogleCalendar(accessToken, gcalEvent);
        await base44.entities.CalendarEvent.update(event.id, {
          google_calendar_event_id: created.id,
          calendar_source: "google"
        });
        results.events_synced.push(event.id);
        console.log(`Synced event: ${event.title} → ${created.id}`);
      } catch (err) {
        console.error(`Failed to sync event ${event.title}:`, err.message);
        results.errors.push({ id: event.id, title: event.title, error: err.message });
      }
    }

    // Sync tasks with due dates as calendar events
    for (const task of tasks) {
      if (!task.due_date) continue; // no date = nothing to sync
      const gcalEvent = buildGCalEvent(task, true);
      if (!gcalEvent) continue;
      try {
        const calId = task.calendar_id || "primary";
        const created = await pushToGoogleCalendar(accessToken, gcalEvent, calId);
        await base44.entities.CalendarEvent.create({
          title: gcalEvent.summary,
          description: task.description || "",
          date: task.due_date,
          source_scan_id: task.source_scan_id,
          google_calendar_event_id: created.id,
          calendar_source: "google",
          is_recurring: task.is_recurring || false,
          recurrence_pattern: task.recurrence_pattern,
          recurrence_end_date: task.recurrence_end_date
        });
        results.tasks_synced.push(task.id);
        console.log(`Synced task: ${task.title} → ${created.id}`);
      } catch (err) {
        console.error(`Failed to sync task ${task.title}:`, err.message);
        results.errors.push({ id: task.id, title: task.title, error: err.message });
      }
    }

    return Response.json({ success: true, ...results });
  } catch (error) {
    console.error("Auto-sync error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});