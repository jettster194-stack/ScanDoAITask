import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { canvasDomain, canvasToken } = await req.json();
    if (!canvasDomain || !canvasToken) {
      return Response.json({ error: "Missing canvasDomain or canvasToken" }, { status: 400 });
    }

    const domain = canvasDomain.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const baseUrl = `https://${domain}/api/v1`;
    const headers = { Authorization: `Bearer ${canvasToken}` };

    // Fetch active courses
    const coursesRes = await fetch(`${baseUrl}/courses?enrollment_state=active&per_page=50`, { headers });
    if (!coursesRes.ok) {
      const err = await coursesRes.text();
      console.error("Canvas courses error:", err);
      return Response.json({ error: "Invalid Canvas token or domain" }, { status: 400 });
    }
    const courses = await coursesRes.json();

    const assignments = [];

    for (const course of courses) {
      if (!course.id || !course.name) continue;
      const assignRes = await fetch(
        `${baseUrl}/courses/${course.id}/assignments?bucket=future&per_page=50&order_by=due_at`,
        { headers }
      );
      if (!assignRes.ok) continue;
      const courseAssignments = await assignRes.json();

      for (const a of courseAssignments) {
        if (!a.name) continue;
        const dueAt = a.due_at ? new Date(a.due_at) : null;
        assignments.push({
          id: `canvas_${a.id}`,
          title: a.name,
          description: a.description
            ? a.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500)
            : "",
          due_date: dueAt ? dueAt.toISOString().split("T")[0] : null,
          due_time: dueAt ? dueAt.toTimeString().slice(0, 5) : null,
          category: course.name,
          priority: "medium",
          source: "canvas",
          html_url: a.html_url || ""
        });
      }
    }

    console.log(`Fetched ${assignments.length} Canvas assignments from ${domain}`);
    return Response.json({ assignments });
  } catch (error) {
    console.error("Canvas fetch error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});