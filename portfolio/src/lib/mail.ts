import "server-only";

type Mail = {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  calendar?: string;
};

export const mailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

/** Returns false instead of throwing: a lost e-mail must never lose the request itself. */
export async function sendMail(mail: Mail): Promise<boolean> {
  if (!mailReady()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [mail.to],
        reply_to: mail.replyTo,
        subject: mail.subject.replace(/\s+/g, " "),
        text: mail.text,
        attachments: mail.calendar
          ? [
              {
                filename: "meeting.ics",
                content: Buffer.from(mail.calendar).toString("base64"),
                content_type: "text/calendar",
              },
            ]
          : undefined,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Resend:", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("Resend:", e instanceof Error ? e.message : e);
    return false;
  }
}
