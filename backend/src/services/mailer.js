
import { BrevoClient } from "@getbrevo/brevo";

let brevoClient;

function getBrevo() {
  if (!process.env.BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is missing");
  }

  if (!brevoClient) {
    brevoClient = new BrevoClient({
      apiKey: process.env.BREVO_API_KEY,
    });
  }

  return brevoClient;
}

export async function sendMail({
  to,
  subject,
  text,
  html,
}) {
  if (!to) {
    throw new Error("Recipient email is required");
  }

  if (!process.env.MAIL_FROM) {
    throw new Error("MAIL_FROM is missing");
  }

  const brevo = getBrevo();

  try {
    const recipients = (Array.isArray(to) ? to : [to]).map(
      (email) => ({ email })
    );

    const result =
      await brevo.transactionalEmails.sendTransacEmail({
        sender: {
          name: process.env.MAIL_FROM_NAME || "HireFlow",
          email: process.env.MAIL_FROM,
        },
        to: recipients,
        subject,
        ...(text ? { textContent: text } : {}),
        ...(html ? { htmlContent: html } : {}),
      });

    console.log("Brevo email sent:", result.messageId);

    return result;
  } catch (error) {
    console.error("Brevo email error:", {
      message: error.message,
      statusCode: error.statusCode,
      body: error.body,
    });

    throw new Error(
      error.message || "Brevo email delivery failed"
    );
  }
}

export async function notifyRecruiter(application, job, analysis) {
  const to = process.env.ADMIN_EMAIL;

  if (!to) {
    console.warn("ADMIN_EMAIL is missing. Recruiter notification skipped.");
    return null;
  }

  return sendMail({
    to,
    subject: `New candidate: ${application.candidateName} - ${job.title}`,
    text: [
      `New candidate applied for ${job.title}.`,
      "",
      `Name: ${application.candidateName}`,
      `Email: ${application.candidateEmail}`,
      `Score: ${analysis?.score ?? application.score ?? "N/A"}/10`,
      `Status: ${application.status}`,
    ].join("\n"),
  });
}
