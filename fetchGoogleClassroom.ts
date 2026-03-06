import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Get Google Calendar connector access token (same Google account)
    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googlecalendar");

    const today = new Date().toISOString();
    const assignments = [];

    // Fetch active courses
    const coursesRes = await fetch(
      "https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE&pageSize=20",
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!coursesRes.ok) {
      const err = await coursesRes.json();
      console.error("Classroom courses error:", JSON.stringify(err));
      return Response.json({ error: "Could not access Google Classroom. Make sure you're signed in with a Google account that has Classroom access.", details: err?.error?.message }, { status: 400 });
    }

    const coursesData = await coursesRes.json();
    const courses = coursesData.courses || [];
    console.log(`Found ${courses.length} Classroom courses`);

    for (const course of courses) {
      // Fetch coursework with due dates
      const cwRes = await fetch(
        `https://classroom.googleapis.com/v1/courses/${course.id}/courseWork?courseWorkStates=PUBLISHED&pageSize=50`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!cwRes.ok) continue;
      const cwData = await cwRes.json();
      const works = cwData.courseWork || [];

      for (const cw of works) {
        if (!cw.dueDate) continue; // skip if no due date

        const { year, month, day } = cw.dueDate;
        const dueStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        // Skip past assignments
        if (dueStr < today.split("T")[0]) continue;

        let dueTime = null;
        if (cw.dueTime?.hours !== undefined) {
          const h = String(cw.dueTime.hours || 0).padStart(2, "0");
          const m = String(cw.dueTime.minutes || 0).padStart(2, "0");
          dueTime = `${h}:${m}`;
        }

        assignments.push({
          id: `classroom_${cw.id}`,
          title: cw.title,
          description: cw.description || "",
          due_date: dueStr,
          due_time: dueTime,
          category: course.name,
          priority: "medium",
          source: "google_classroom",
          url: cw.alternateLink || ""
        });
      }
    }

    assignments.sort((a, b) => (a.due_date || "").localeCompare(b.due_date || ""));
    console.log(`Fetched ${assignments.length} Google Classroom assignments`);
    return Response.json({ assignments });
  } catch (error) {
    console.error("Google Classroom fetch error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});