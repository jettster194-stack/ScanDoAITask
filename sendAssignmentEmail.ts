import { createClientFromRequest } from "npm:@base44/sdk@0.8.20";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { tasks, source } = await req.json();
    if (!tasks?.length) return Response.json({ sent: false, reason: "No tasks" });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("gmail");

    // Get user email
    const meRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const me = await meRes.json();
    const toEmail = me.email;

    if (!toEmail) return Response.json({ sent: false, reason: "No email found" });

    const sourceLabel = source === "canvas" ? "Canvas LMS" : source === "schoology" ? "Schoology" : "Google Classroom";

    const taskRows = tasks.map(t => {
      const due = t.due_date ? `<span style="color:#ff4f1f;font-weight:600;">${t.due_date}</span>` : "No date";
      return `
        <tr style="border-bottom:1px solid #1e1e1e;">
          <td style="padding:10px 12px;color:#fff;font-size:13px;">${t.title}</td>
          <td style="padding:10px 12px;color:#888;font-size:12px;">${t.category || ""}</td>
          <td style="padding:10px 12px;font-size:12px;text-align:right;">${due}</td>
        </tr>`;
    }).join("");

    const html = `
      <div style="background:#0d0d0d;padding:32px;font-family:'Inter',sans-serif;max-width:600px;margin:0 auto;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:24px;">
          <div style="background:#ff4f1f;width:32px;height:32px;border-radius:6px;display:flex;align-items:center;justify-content:center;">
            <span style="color:white;font-weight:900;font-size:16px;">S</span>
          </div>
          <span style="color:#fff;font-weight:700;font-size:18px;letter-spacing:0.1em;">SCANDO</span>
        </div>

        <h2 style="color:#fff;font-size:20px;margin:0 0 6px;">📚 ${tasks.length} new assignment${tasks.length > 1 ? "s" : ""} added</h2>
        <p style="color:#888;font-size:13px;margin:0 0 24px;">Synced from <strong style="color:#ccc;">${sourceLabel}</strong> and added to your Scando task list.</p>

        <table style="width:100%;border-collapse:collapse;background:#111;border:1px solid #1e1e1e;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background:#1a1a1a;">
              <th style="padding:10px 12px;text-align:left;color:#888;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;">Assignment</th>
              <th style="padding:10px 12px;text-align:left;color:#888;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;">Course</th>
              <th style="padding:10px 12px;text-align:right;color:#888;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;">Due</th>
            </tr>
          </thead>
          <tbody>${taskRows}</tbody>
        </table>

        <p style="color:#555;font-size:11px;margin-top:24px;text-align:center;">
          You're receiving this because you connected ${sourceLabel} to Scando.
        </p>
      </div>`;

    // Build RFC 2822 email
    const subject = `Scando: ${tasks.length} new assignment${tasks.length > 1 ? "s" : ""} from ${sourceLabel}`;
    const rawEmail = [
      `To: ${toEmail}`,
      `Subject: ${subject}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/html; charset=UTF-8`,
      ``,
      html
    ].join("\r\n");

    const encoded = btoa(unescape(encodeURIComponent(rawEmail)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    const sendRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ raw: encoded })
    });

    if (!sendRes.ok) {
      const err = await sendRes.json();
      console.error("Gmail send error:", JSON.stringify(err));
      return Response.json({ sent: false, error: err?.error?.message });
    }

    console.log(`Email sent to ${toEmail} for ${tasks.length} tasks from ${source}`);
    return Response.json({ sent: true, to: toEmail });
  } catch (error) {
    console.error("sendAssignmentEmail error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});