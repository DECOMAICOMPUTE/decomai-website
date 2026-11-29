import "server-only";

// Account emails (DEC-041). Sent through Resend's HTTP API when RESEND_API_KEY
// and MAIL_FROM are set. Otherwise nothing is sent: the message is logged on the
// server, and review builds (AUTH_EMAIL_PREVIEW=1) also keep the latest link per
// address in memory so the verify page can show it. Never set AUTH_EMAIL_PREVIEW
// on the live site: anyone could then verify an address they do not own.

export type Mail = { to: string; subject: string; text: string; link?: string };

// On globalThis, so the auth route and the pages share one store in a server process.
const store = globalThis as typeof globalThis & {
  __decomMailPreview?: Map<string, { subject: string; link?: string; at: number }>;
};
const preview = (store.__decomMailPreview ??= new Map());

export const mailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
export const emailPreview = process.env.AUTH_EMAIL_PREVIEW === "1" && process.env.VERCEL_ENV !== "production";

export async function sendMail(mail: Mail) {
  if (!mailConfigured) {
    // Links carry one-time tokens, so they are logged only in review builds.
    console.info(`[mail not sent: no RESEND_API_KEY] to=${mail.to} subject="${mail.subject}"${emailPreview && mail.link ? ` link=${mail.link}` : ""}`);
    if (emailPreview) preview.set(mail.to.toLowerCase(), { subject: mail.subject, link: mail.link, at: Date.now() });
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Mail provider returned ${response.status}`);
}

/** Review builds only: the latest emailed link for an address, if recent. */
export function previewLink(email: string) {
  if (!emailPreview) return null;
  const entry = preview.get(email.toLowerCase());
  return entry && Date.now() - entry.at < 30 * 60_000 ? entry : null;
}
