import nodemailer from "nodemailer";

function transporter() {
  const required = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"];
  const missing = required.filter(k => !process.env[k]);
  if (missing.length) throw new Error(`Email is not configured: ${missing.join(", ")}`);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}

export async function sendMail({ to, subject, text, html }) {
  const tx = transporter();
  return tx.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
}

export async function notifyRecruiter(application, job, analysis) {
  const to = process.env.ADMIN_EMAIL || process.env.SMTP_USER;
  if (!to) return;
  await sendMail({
    to,
    subject: `New candidate: ${application.candidateName} — ${job.title}`,
    text: `Candidate: ${application.candidateName}\nEmail: ${application.candidateEmail}\nJob: ${job.title}\nAI match score: ${analysis.score}/10\nPlease review in the recruiter dashboard.`
  });
}
