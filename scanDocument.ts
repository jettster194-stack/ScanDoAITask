import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

const VALID_PATTERNS = ["daily", "weekdays", "weekly", "biweekly", "monthly", "monthly_last", "yearly", "custom"];

function normalizeRecurrencePattern(pattern) {
  if (!pattern) return "weekly";
  const p = pattern.toLowerCase().trim();
  if (VALID_PATTERNS.includes(p)) return p;
  if (p.includes("weekday") || p.includes("mon-fri") || p.includes("mon–fri")) return "weekdays";
  if (p.includes("bi") || p.includes("every 2 week") || p.includes("fortnightly")) return "biweekly";
  if (p.includes("daily") || p.includes("every day")) return "daily";
  if (p.includes("month")) return "monthly";
  if (p.includes("year") || p.includes("annual")) return "yearly";
  if (p.includes("week")) return "weekly";
  return "weekly";
}

function cleanItem(item) {
  const cleaned = { ...item };
  if (cleaned.is_recurring && cleaned.recurrence_pattern) {
    cleaned.recurrence_pattern = normalizeRecurrencePattern(cleaned.recurrence_pattern);
  } else if (!cleaned.is_recurring) {
    // Clear recurrence fields if not recurring
    delete cleaned.recurrence_pattern;
    delete cleaned.recurrence_end_date;
    delete cleaned.recurrence_days_of_week;
    delete cleaned.recurrence_day_of_month;
    delete cleaned.recurrence_interval;
    delete cleaned.recurrence_count;
  }
  return cleaned;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { file_url, scan_id } = await req.json();
    if (!file_url) return Response.json({ error: "file_url is required" }, { status: 400 });

    const today = new Date().toISOString().split("T")[0];

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Analyze this document/image and extract structured data. Today's date is ${today}.

Extract:
1. A brief summary (2-3 sentences)
2. All actionable tasks/to-dos
3. All calendar events or scheduled meetings

For EACH TASK:
- title: concise action
- description: extra details
- due_date: YYYY-MM-DD if mentioned
- priority: low/medium/high (infer from urgency cues)
- category: e.g. study, work, personal, health
- is_recurring: true if this repeats (e.g. "every Monday", "weekly standup", "daily check-in")
- recurrence_pattern: one of [daily, weekdays, weekly, biweekly, monthly, yearly, custom] — only if is_recurring
- recurrence_days_of_week: array of day codes [MO,TU,WE,TH,FR,SA,SU] if specific days mentioned
- recurrence_day_of_month: number 1-31 if monthly on a specific date
- recurrence_interval: number for custom (e.g. every 3 days = interval 3, pattern "custom")
- recurrence_end_date: YYYY-MM-DD if an end is mentioned
- recurrence_count: number of occurrences if mentioned (e.g. "for 4 weeks")

For EACH EVENT:
- title
- description
- date: YYYY-MM-DD (required, estimate if relative like "next Monday")
- time: HH:MM 24hr if mentioned
- duration_minutes: estimate if not explicit, default 60
- location: if mentioned
- is_recurring: true if repeating
- recurrence_pattern: one of [daily, weekdays, weekly, biweekly, monthly, yearly, custom]
- recurrence_days_of_week: array [MO,TU,WE,TH,FR,SA,SU]
- recurrence_day_of_month: 1-31
- recurrence_interval: for custom patterns
- recurrence_end_date: YYYY-MM-DD
- recurrence_count: occurrences count

IMPORTANT:
- Be precise — only set is_recurring=true if the document clearly implies repetition.
- Do NOT create duplicate tasks. Each distinct action item should appear only ONCE.
- If the same task is implied multiple times in the document, extract it once with the earliest due date.
- Keep task titles concise and unique — avoid slight variations of the same task.`,
      file_urls: [file_url],
      response_json_schema: {
        type: "object",
        properties: {
          summary: { type: "string" },
          raw_text: { type: "string" },
          tasks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                due_date: { type: "string" },
                priority: { type: "string" },
                category: { type: "string" },
                is_recurring: { type: "boolean" },
                recurrence_pattern: { type: "string" },
                recurrence_days_of_week: { type: "array", items: { type: "string" } },
                recurrence_day_of_month: { type: "number" },
                recurrence_interval: { type: "number" },
                recurrence_end_date: { type: "string" },
                recurrence_count: { type: "number" }
              }
            }
          },
          events: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                date: { type: "string" },
                time: { type: "string" },
                duration_minutes: { type: "number" },
                location: { type: "string" },
                is_recurring: { type: "boolean" },
                recurrence_pattern: { type: "string" },
                recurrence_days_of_week: { type: "array", items: { type: "string" } },
                recurrence_day_of_month: { type: "number" },
                recurrence_interval: { type: "number" },
                recurrence_end_date: { type: "string" },
                recurrence_count: { type: "number" }
              }
            }
          }
        }
      }
    });

    // Deduplicate extracted tasks against existing tasks in the DB
    const existingTasks = await base44.entities.Task.list("-created_date", 500);
    const normalize = s => (s || "").toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();

    // Fuzzy similarity: ratio of shared words
    function isSimilar(a, b) {
      const na = normalize(a), nb = normalize(b);
      if (na === nb) return true;
      const wordsA = new Set(na.split(" ").filter(w => w.length > 2));
      const wordsB = new Set(nb.split(" ").filter(w => w.length > 2));
      if (wordsA.size === 0 || wordsB.size === 0) return false;
      let shared = 0;
      for (const w of wordsA) { if (wordsB.has(w)) shared++; }
      const similarity = shared / Math.max(wordsA.size, wordsB.size);
      return similarity >= 0.6; // 60% word overlap = duplicate
    }

    const newTasks = (result.tasks || []).filter(task =>
      !existingTasks.some(et => isSimilar(et.title, task.title))
    );

    // Deduplicate within the extracted batch itself
    const dedupedTasks = [];
    for (const task of newTasks) {
      if (!dedupedTasks.some(dt => isSimilar(dt.title, task.title))) {
        dedupedTasks.push(task);
      }
    }

    const savedTasks = await Promise.all(
      dedupedTasks.map(task =>
        base44.entities.Task.create({ ...cleanItem(task), source_scan_id: scan_id })
      )
    );

    // Deduplicate events against existing events
    const existingEvents = await base44.entities.CalendarEvent.list("-date", 500);
    const newEvents = (result.events || []).filter(event => {
      const norm = normalize(event.title);
      return !existingEvents.some(ee => normalize(ee.title) === norm && ee.date === event.date);
    });

    const seenEvents = new Set();
    const dedupedEvents = newEvents.filter(event => {
      const key = normalize(event.title) + (event.date || "");
      if (seenEvents.has(key)) return false;
      seenEvents.add(key);
      return true;
    });

    const savedEvents = await Promise.all(
      dedupedEvents.map(event =>
        base44.entities.CalendarEvent.create({ ...cleanItem(event), source_scan_id: scan_id })
      )
    );

    if (scan_id) {
      await base44.entities.Scan.update(scan_id, {
        status: "completed",
        summary: result.summary,
        raw_text: result.raw_text,
        tasks_count: savedTasks.length,
        events_count: savedEvents.length
      });
    }

    return Response.json({ summary: result.summary, tasks: savedTasks, events: savedEvents });
  } catch (error) {
    console.error("Scan error:", error.message);
    try {
      const base44b = createClientFromRequest(req);
      const { scan_id } = await req.clone().json().catch(() => ({}));
      if (scan_id) await base44b.entities.Scan.update(scan_id, { status: "failed" });
    } catch (_) { /* ignore */ }
    return Response.json({ error: error.message }, { status: 500 });
  }
});