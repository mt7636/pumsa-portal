import { Resend } from "resend";

function client() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Missing RESEND_API_KEY environment variable");
  return new Resend(key);
}

const FROM = process.env.EMAIL_FROM || "PUMSA Funding Portal <onboarding@resend.dev>";

export async function sendPhotoReminderEmail(to: string, eventName: string, eventDate: string) {
  const resend = client();
  await resend.emails.send({
    from: FROM,
    to,
    subject: `📸 Reminder: Upload a photo for ${eventName}`,
    html: `
      <p>Hi,</p>
      <p>Your event <strong>${eventName}</strong> is happening today (${eventDate}).</p>
      <p>Don't forget to take a photo and upload it to the PUMSA Funding Portal afterward!</p>
      <p><a href="${process.env.NEXT_PUBLIC_APP_URL}">Open the portal</a></p>
    `,
  });
}

export async function sendWeeklyDigestEmail(
  to: string,
  items: { eventName: string; deadline: string; isDueToday: boolean }[]
) {
  const resend = client();
  const sorted = [...items].sort((a, b) => (a.isDueToday === b.isDueToday ? 0 : a.isDueToday ? -1 : 1));
  const rows = sorted
    .map(
      (i) =>
        `<tr><td>${i.isDueToday ? "🔴 DUE TODAY" : i.deadline}</td><td>${i.eventName}</td></tr>`
    )
    .join("");

  await resend.emails.send({
    from: FROM,
    to,
    subject: `PUMSA Funding — Weekly Digest`,
    html: `
      <p>Here's this week's funding request digest:</p>
      <table border="1" cellpadding="6" cellspacing="0">
        <tr><th>Request By</th><th>Event</th></tr>
        ${rows}
      </table>
      <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/admin">Open admin dashboard</a></p>
    `,
  });
}
