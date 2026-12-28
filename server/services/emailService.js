import nodemailer from 'nodemailer';

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export async function sendEveningReminderEmail({ to, istDate, pendingTasks }) {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      reason: 'SMTP is not configured in server/.env (SMTP_HOST, SMTP_USER, SMTP_PASS).',
    };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST.trim(),
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASS.trim(),
    },
  });

  const lines = pendingTasks
    .map((t, i) => `${i + 1}. ${t.title} (${t.estimatedMinutes} min)\n   Done when: ${t.doneWhen}`)
    .join('\n\n');

  const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER.trim();

  await transporter.sendMail({
    from,
    to,
    subject: `Impactos: ${pendingTasks.length} pending task(s) for today (${istDate})`,
    text: `Here are your pending Impactos tasks for today (${istDate} IST):\n\n${lines}\n\nOpen Impactos to mark them done or reschedule missed tasks.`,
  });

  return { sent: true };
}
