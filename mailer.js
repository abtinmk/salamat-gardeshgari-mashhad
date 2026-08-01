const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!process.env.SMTP_HOST) {
    console.warn('[mailer] SMTP_HOST not set — emails will be logged, not sent.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });

  return transporter;
}

/**
 * Sends an email. Never throws — logs failures instead, so a mail
 * outage never breaks a form submission that already made it to disk/DB.
 */
async function sendMail({ to, subject, text, html }) {
  const t = getTransporter();
  const from = process.env.MAIL_FROM || 'no-reply@example.com';

  if (!t) {
    console.log(`[mailer] (dry run) To: ${to}\nSubject: ${subject}\n${text}`);
    return;
  }

  try {
    await t.sendMail({ from, to, subject, text, html });
  } catch (err) {
    console.error('[mailer] Failed to send email:', err.message);
  }
}

module.exports = { sendMail };
