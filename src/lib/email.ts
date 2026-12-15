/** Account emails, sent through Resend (https://resend.com). */

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM;

/** Email sign-up stays off until this is true: people could not verify otherwise. */
export const isEmailConfigured = Boolean(apiKey && from);

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type ActionEmail = {
  to: string;
  subject: string;
  intro: string;
  buttonLabel: string;
  url: string;
  outro: string;
};

export async function sendActionEmail(email: ActionEmail): Promise<void> {
  if (!isEmailConfigured) throw new Error("Email sending is not set up.");

  const url = escapeHtml(email.url);
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.6;max-width:480px;margin:0 auto;padding:24px;color:#18181b">
<p>${escapeHtml(email.intro)}</p>
<p><a href="${url}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600">${escapeHtml(email.buttonLabel)}</a></p>
<p style="font-size:14px;color:#52525b">If the button doesn't work, open this link:<br><a href="${url}" style="color:#2563eb;word-break:break-all">${url}</a></p>
<p style="font-size:14px;color:#52525b">${escapeHtml(email.outro)}</p>
</div>`;

  const response = await fetch(
    `${process.env.RESEND_API_URL ?? "https://api.resend.com"}/emails`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: email.to,
        subject: email.subject,
        html,
        text: `${email.intro}\n\n${email.url}\n\n${email.outro}`,
      }),
    }
  );
  if (!response.ok) {
    throw new Error(`Resend returned ${response.status}: ${await response.text()}`);
  }
}
