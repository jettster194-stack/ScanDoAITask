import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

function buildRRule(event) {
  const { recurrence_pattern, recurrence_interval, recurrence_days_of_week,
          recurrence_day_of_month, recurrence_end_date, recurrence_count } = event;

  let freq = "", parts = [];

  switch (recurrence_pattern) {
    case "daily":         freq = "DAILY"; break;
    case "weekdays":      freq = "WEEKLY"; parts.push("BYDAY=MO,TU,WE,TH,FR"); break;
    case "weekly":        freq = "WEEKLY"; break;
    case "biweekly":      freq = "WEEKLY"; parts.push("INTERVAL=2"); break;
    case "monthly":       freq = "MONTHLY"; break;
    case "monthly_last":  freq = "MONTHLY"; parts.push("BYDAY=-1MO"); break;
    case "yearly":        freq = "YEARLY"; break;
    case "custom":
      freq = "DAILY";
      if (recurrence_interval && recurrence_interval > 1) parts.push(`INTERVAL=${recurrence_interval}`);
      break;
    default: return null;
  }

  if (!freq) return null;
  let rrule = `RRULE:FREQ=${freq}`;

  // Specific days of week for weekly
  if (recurrence_days_of_week?.length > 0 && (recurrence_pattern === "weekly" || recurrence_pattern === "biweekly")) {
    parts.push(`BYDAY=${recurrence_days_of_week.join(",")}`);
  }

  // Day of month for monthly
  if (recurrence_day_of_month && recurrence_pattern === "monthly") {
    parts.push(`BYMONTHDAY=${recurrence_day_of_month}`);
  }

  if (parts.length > 0) rrule += ";" + parts.join(";");

  // End condition (UNTIL takes priority over COUNT)
  if (recurrence_end_date) {
    rrule += `;UNTIL=${recurrence_end_date.replace(/-/g, "")}T235959Z`;
  } else if (recurrence_count) {
    rrule += `;COUNT=${recurrence_count}`;
  }

  return rrule;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googlecalendar");

    const body = await req.json();
    const { event } = body;

    const rrule = event.is_recurring ? buildRRule(event) : null;

    const startDateTime = event.time
      ? { dateTime: `${event.date}T${event.time}:00`, timeZone: "America/New_York" }
      : { date: event.date };

    const endDateTime = event.time
      ? {
          dateTime: new Date(
            new Date(`${event.date}T${event.time}:00`).getTime() +
            (event.duration_minutes || 60) * 60000
          ).toISOString().replace(".000Z", ""),
          timeZone: "America/New_York"
        }
      : { date: event.date };

    const gcalEvent = {
      summary: event.title,
      description: event.description || "",
      location: event.location || "",
      start: startDateTime,
      end: endDateTime,
      ...(rrule ? { recurrence: [rrule] } : {})
    };

    console.log("Creating Google Calendar event:", JSON.stringify(gcalEvent));

    const response = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(gcalEvent)
    });

    const result = await response.json();
    if (!response.ok) {
      console.error("Google Calendar API error:", JSON.stringify(result));
      return Response.json({ error: result.error?.message || "Failed to create event" }, { status: 400 });
    }

    await base44.entities.CalendarEvent.update(event.id, {
      google_calendar_event_id: result.id,
      calendar_source: "google"
    });

    return Response.json({ success: true, google_event_id: result.id });
  } catch (error) {
    console.error("Export to Google Calendar error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});