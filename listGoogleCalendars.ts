import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googlecalendar");

    const res = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=writer", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("Calendar list error:", err);
      return Response.json({ error: "Failed to fetch calendars", detail: err }, { status: 500 });
    }

    const data = await res.json();
    const calendars = (data.items || []).map(cal => ({
      id: cal.id,
      summary: cal.summary,
      backgroundColor: cal.backgroundColor,
      primary: cal.primary || false,
    }));

    return Response.json({ calendars });
  } catch (e) {
    console.error("listGoogleCalendars error:", e.message);
    return Response.json({ error: e.message }, { status: 500 });
  }
});