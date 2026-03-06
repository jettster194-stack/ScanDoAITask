import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { source, assignments, isPro } = await req.json();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Filter out past-due assignments
    const validAssignments = assignments.filter(a => {
      if (!a.due_date) return false;
      const due = new Date(a.due_date);
      return due >= today;
    });

    const skipped = assignments.length - validAssignments.length;
    console.log(`Filtered ${skipped} past-due assignments, importing ${validAssignments.length}`);

    if (validAssignments.length === 0) {
      return Response.json({ added: 0, skipped, message: "No upcoming assignments to import." });
    }

    // Fetch existing task titles to avoid duplicates
    const existingTasks = await base44.entities.Task.list();
    const existingTitles = new Set(existingTasks.map(t => t.title.toLowerCase().trim()));

    const newTasks = [];
    for (const a of validAssignments) {
      const titleKey = a.title.toLowerCase().trim();
      if (existingTitles.has(titleKey)) continue; // skip duplicates

      const task = await base44.entities.Task.create({
        title: a.title,
        description: a.description || "",
        due_date: a.due_date,
        due_time: a.due_time || null,
        category: a.category || source,
        priority: a.priority || "medium",
        status: "pending"
      });
      newTasks.push(task);
      existingTitles.add(titleKey);
    }

    // Sync to Google Calendar if Pro
    if (isPro && newTasks.length > 0) {
      await base44.functions.invoke("autoSyncToCalendar", { tasks: newTasks, events: [] });
    }

    // Send Gmail notification if new tasks were added
    if (newTasks.length > 0) {
      try {
        const { accessToken } = await base44.asServiceRole.connectors.getConnection("gmail");

        const taskListHtml = newTasks.map(t =>
          `<tr>
            <td style="padding:8px 12px;border-bottom:1px solid #222;color:#fff;font-size:13px;">${t.title}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #222;color:#ff4f1f;font-size:13px;">${t.due_date || "No date"}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #222;color:#888;font-size:13px;">${t.category || ""}</td>
          </tr>`
        ).join("");

        const emailBody = `
<!DOCTYPE html>
<html>
<body style="background:#0d0d0d;font-family:Inter,sans-serif;margin:0;padding:20px;">
  <div style="max-width:600px;margin:0 auto;">
    <div style="border-left:4px solid #ff4f1f;padding-left:16px;margin-bottom:24px;">
      <h1 style="color:#fff;font-size:22px;margin:0;letter-spacing:2px;">SCANDO</h1>
      <p style="color:#ff4f1f;font-size:11px;margin:4px 0 0;letter-spacing:4px;text-transform:uppercase;">Assignment Sync</p>
    </div>
    <p style="color:#aaa;font-size:14px;">Hey ${user.full_name || "there"}, ${newTasks.length} new assignment${newTasks.length !== 1 ? "s were" : " was"} added to your Scando tasks from <strong style="color:#fff;">${source}</strong>:</p>
    <table style="width:100%;border-collapse:collapse;background:#111;border:1px solid #222;margin:16px 0;">
      <thead>
        <tr style="background:#1a1a1a;">
          <th style="padding:10px 12px;text-align:left;color:#888;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Assignment</th>
          <th style="padding:10px 12px;text-align:left;color:#888;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Due Date</th>
          <th style="padding:10px 12px;text-align:left;color:#888;font-size:11px;letter-spacing:2px;text-transform:uppercase;">Course</th>
        </tr>
      </thead>
      <tbody>${taskListHtml}</tbody>
    </table>
    ${isPro ? '<p style="color:#888;font-size:12px;">✅ These have also been synced to your Google Calendar.</p>' : ''}
    <p style="color:#444;font-size:11px;margin-top:32px;">You received this because you have a ${source} integration connected in Scando.</p>
  </div>
</body>
</html>`;

        // Build raw RFC 2822 email
        const emailLines = [
          `To: ${user.email}`,
          `Subject: Scando — ${newTasks.length} new assignment${newTasks.length !== 1 ? "s" : ""} added`,
          `MIME-Version: 1.0`,
          `Content-Type: text/html; charset=UTF-8`,
          ``,
          emailBody
        ].join("\r\n");

        const encoded = btoa(unescape(encodeURIComponent(emailLines)))
          .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

        const gmailRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ raw: encoded })
        });

        if (!gmailRes.ok) {
          const err = await gmailRes.text();
          console.error("Gmail send error:", err);
        } else {
          console.log(`Email sent to ${user.email} about ${newTasks.length} new tasks`);
        }
      } catch (emailErr) {
        console.error("Email notification failed:", emailErr.message);
        // Don't fail the whole request if email fails
      }
    }

    return Response.json({
      added: newTasks.length,
      skipped,
      message: newTasks.length > 0
        ? `Added ${newTasks.length} new assignment${newTasks.length !== 1 ? "s" : ""}. ${skipped > 0 ? `${skipped} past-due skipped.` : ""}`
        : `No new assignments. ${skipped > 0 ? `${skipped} past-due skipped.` : "All up to date."}`
    });

  } catch (error) {
    console.error("syncAndNotify error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});