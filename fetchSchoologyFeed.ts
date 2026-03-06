import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { feedUrl } = await req.json();
    if (!feedUrl) return Response.json({ error: "feedUrl is required" }, { status: 400 });

    // Convert webcal:// to https://
    const httpUrl = feedUrl.replace(/^webcal:\/\//i, "https://");

    const res = await fetch(httpUrl);
    if (!res.ok) throw new Error(`Failed to fetch feed: ${res.status}`);

    const icsText = await res.text();

    // Parse iCal events
    const assignments = [];
    const lines = icsText.split(/\r?\n/);

    let current = null;
    let inEvent = false;

    for (let i = 0; i < lines.length; i++) {
      // Handle line folding (lines starting with space/tab are continuations)
      let line = lines[i];
      while (i + 1 < lines.length && /^[ \t]/.test(lines[i + 1])) {
        i++;
        line += lines[i].slice(1);
      }

      if (line === "BEGIN:VEVENT") {
        inEvent = true;
        current = {};
      } else if (line === "END:VEVENT" && current) {
        inEvent = false;
        if (current.title && current.due_date) {
          assignments.push(current);
        }
        current = null;
      } else if (inEvent && current) {
        const colonIdx = line.indexOf(":");
        if (colonIdx === -1) continue;
        const key = line.slice(0, colonIdx).split(";")[0].toUpperCase();
        const val = line.slice(colonIdx + 1).trim();

        if (key === "SUMMARY") {
          current.title = val.replace(/\\n/g, " ").replace(/\\,/g, ",").trim();
        } else if (key === "DESCRIPTION") {
          current.description = val.replace(/\\n/g, "\n").replace(/\\,/g, ",").trim();
        } else if (key === "DTSTART" || key === "DUE") {
          // Handle DATE (YYYYMMDD) or DATETIME (YYYYMMDDTHHmmssZ)
          const raw = val.replace("Z", "");
          if (raw.length === 8) {
            current.due_date = `${raw.slice(0,4)}-${raw.slice(4,6)}-${raw.slice(6,8)}`;
          } else if (raw.length >= 15) {
            current.due_date = `${raw.slice(0,4)}-${raw.slice(4,6)}-${raw.slice(6,8)}`;
            current.due_time = `${raw.slice(9,11)}:${raw.slice(11,13)}`;
          }
        } else if (key === "URL") {
          current.url = val;
        } else if (key === "LOCATION") {
          current.category = val.replace(/\\,/g, ",").trim();
        }
      }
    }

    // Sort by due date
    assignments.sort((a, b) => (a.due_date || "").localeCompare(b.due_date || ""));

    console.log(`Parsed ${assignments.length} assignments from Schoology feed`);
    return Response.json({ assignments });
  } catch (error) {
    console.error("Schoology feed error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});