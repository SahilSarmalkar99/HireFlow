
import { Resend } from "resend";

let resendClient;

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is missing from environment variables");
  }

  if (!resendClient) {
    resendClient = new Resend(process.env.RESEND_API_KEY);
  }

  return resendClient;
}

export async function sendMail({
  to,
  subject,
  text,
  html,
  idempotencyKey
}) {
  if (!to) {
    throw new Error("Recipient email address is missing");
  }

  if (!process.env.MAIL_FROM) {
    throw new Error("MAIL_FROM is missing from environment variables");
  }

  const resend = getResend();

  const { data, error } = await resend.emails.send(
    {
      from: process.env.MAIL_FROM,
      to: Array.isArray(to) ? to : [to],
      subject,
      ...(text ? { text } : {}),
      ...(html ? { html } : {})
    },
    idempotencyKey ? { idempotencyKey } : undefined
  );

  if (error) {
    console.error("Resend API error:", error);
    throw new Error(error.message || "Email delivery request failed");
  }

  console.log("Email accepted by Resend:", data?.id);

  return data;
}

export async function notifyRecruiter(application, job, analysis) {
  const to = process.env.ADMIN_EMAIL;

  if (!to) {
    console.warn("ADMIN_EMAIL is not configured. Recruiter notification skipped.");
    return null;
  }

  return sendMail({
    to,
    subject: `New candidate: ${application.candidateName} — ${job.title}`,
    text: [
      `Candidate: ${application.candidateName}`,
      `Email: ${application.candidateEmail}`,
      `Job: ${job.title}`,
      `AI match score: ${analysis.score}/10`,
      "",
      "Please review the candidate in your recruiter dashboard."
    ].join("\n"),
    idempotencyKey: `recruiter-notification-${application._id}`
  });
}
