import multer from "multer";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import { getImageKit } from "../config/imagekit.js";
import { extractResumeText } from "../services/resumeText.js";
import { analyzeCandidate } from "../services/agentClient.js";
import { notifyRecruiter, sendMail } from "../services/mailer.js";

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 2, fields: 100, fieldSize: 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const resumeTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain"
    ];
    const photoTypes = ["image/jpeg", "image/png", "image/webp"];
    const allowed = file.fieldname === "resume"
      ? resumeTypes.includes(file.mimetype)
      : file.fieldname === "photo" && photoTypes.includes(file.mimetype);
    cb(allowed ? null : new Error(file.fieldname === "photo"
      ? "Photo must be JPG, PNG or WEBP"
      : "Resume must be PDF, DOCX or TXT"), allowed);
  }
});

const allowedFormTypes = ["article_oom", "article_standard", "professional"];

function parseApplicationFormData(raw) {
  if (!raw) return {};
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const error = new Error("Application form data is not valid JSON");
    error.status = 400;
    throw error;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    const error = new Error("Application form data must be an object");
    error.status = 400;
    throw error;
  }
  return parsed;
}

export async function submitApplication(req, res) {
  const job = await Job.findOne({ _id: req.params.id, status: "open" });
  if (!job) return res.status(404).json({ message: "Job not found or closed" });

  const resume = req.files?.resume?.[0];
  const photo = req.files?.photo?.[0];
  const { candidateName, candidateEmail, phone } = req.body;
  const formType = req.body.applicationFormType || job.applicationFormType || "article_oom";
  if (!allowedFormTypes.includes(formType)) return res.status(400).json({ message: "Invalid application form category" });
  if (formType !== (job.applicationFormType || "article_oom")) {
    return res.status(400).json({ message: "The application form category does not match this job. Please refresh the page." });
  }
  if (!candidateName?.trim() || !candidateEmail?.trim() || !phone?.trim() || !resume || !photo) {
    return res.status(400).json({ message: "Name, email, mobile number, photo and resume are required" });
  }

  const formData = parseApplicationFormData(req.body.formData);
  if (JSON.stringify(formData).length > 900_000) {
    return res.status(413).json({ message: "Application form answers are too large. Please shorten long responses." });
  }
  if (photo && photo.size > 5 * 1024 * 1024) {
    return res.status(400).json({ message: "Photo must be 5 MB or smaller." });
  }
  if (String(formData.name || "").trim() !== candidateName.trim() || String(formData.email || "").trim().toLowerCase() !== candidateEmail.trim().toLowerCase()) {
    return res.status(400).json({ message: "Candidate name or email is missing from the application form" });
  }
  const requiredAnswers = ["name", "email", "mobileNumber", "signature", "declarationName", "declarationDate"];
  if (formType === "professional") requiredAnswers.push("positionAppliedFor");
  const missingAnswer = requiredAnswers.find(key => !String(formData[key] || "").trim());
  if (missingAnswer) return res.status(400).json({ message: `Please complete the required application field: ${missingAnswer}` });
  if (formType === "professional") {
    const criteriaRows = Array.isArray(formData.jobAcceptanceCriteria) ? formData.jobAcceptanceCriteria : [];
    const totalPoints = criteriaRows.reduce((sum, row) => sum + (Number(row?.["Criteria weight (points)"]) || 0), 0);
    if (totalPoints !== 100) return res.status(400).json({ message: `Job acceptance criteria must total exactly 100 points. Current total: ${totalPoints}.` });
  }

  const text = await extractResumeText(resume.buffer, resume.mimetype);
  if (text.trim().length < 40) return res.status(400).json({ message: "Could not read enough text from this resume. Try a text-based PDF or DOCX." });

  const ik = getImageKit();
  let uploadedResume;
  let uploadedPhoto;
  try {
    uploadedResume = await ik.upload({
      file: resume.buffer.toString("base64"),
      fileName: `resume-${Date.now()}-${resume.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
      folder: "/recruitment-resumes",
      useUniqueFileName: true,
      tags: ["recruitment-resume"]
    });
    if (photo) {
      uploadedPhoto = await ik.upload({
        file: photo.buffer.toString("base64"),
        fileName: `candidate-photo-${Date.now()}-${photo.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
        folder: "/recruitment-photos",
        useUniqueFileName: true,
        tags: ["recruitment-candidate-photo"]
      });
    }

    const deleteAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const application = await Application.create({
      job: job._id,
      candidateName: candidateName.trim(),
      candidateEmail: candidateEmail.trim(),
      phone: phone.trim(),
      applicationFormType: formType,
      formData,
      photoUrl: uploadedPhoto?.url || "",
      photoFileId: uploadedPhoto?.fileId || "",
      resumeUrl: uploadedResume.url,
      imagekitFileId: uploadedResume.fileId,
      resumeDeleteAt: deleteAt,
      status: "received"
    });

    try {
      const analysis = await analyzeCandidate({ resumeText: text.slice(0, 45000), job });
      application.score = Number(analysis.score);
      application.analysis = analysis;
      application.status = application.score > 8 ? "shortlisted" : "under_review";
      await application.save();
      if (application.score > 8) {
        await notifyRecruiter(application, job, analysis).catch(err => console.error("Recruiter email failed:", err.message));
      }
    } catch (err) {
  application.agentError = err.message || "Unknown agent error";
  await application.save();

  console.error("========== AI AGENT FAILURE ==========");
  console.error("Message:", err.message);
  console.error("Cause:", err.cause?.message);
  console.error("Error code:", err.cause?.code);
  console.error("Error name:", err.name);
  console.error("Stack:", err.stack);
  console.error("=======================================");
}

    return res.status(201).json({
      message: "Application submitted successfully",
      applicationId: application._id,
      status: application.status,
      note: "Your application is submitted. The recruitment team will contact you if shortlisted."
    });
  } catch (err) {
    if (uploadedResume?.fileId) await ik.deleteFile(uploadedResume.fileId).catch(() => {});
    if (uploadedPhoto?.fileId) await ik.deleteFile(uploadedPhoto.fileId).catch(() => {});
    throw err;
  }
}

export async function listApplications(req, res) {
  const { jobId, status, search } = req.query;
  const filter = {};
  if (jobId) filter.job = jobId;
  if (status) filter.status = status;
  if (search) filter.$or = [
    { candidateName: { $regex: search, $options: "i" } },
    { candidateEmail: { $regex: search, $options: "i" } }
  ];
  const items = await Application.find(filter).populate("job", "title company").sort({ createdAt: -1 }).lean();
  res.json(items);
}
export async function updateStatus(req, res) {
  const allowed = ["received", "under_review", "shortlisted", "interview_scheduled", "rejected", "hired"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid status" });
  const item = await Application.findByIdAndUpdate(req.params.id, { status: req.body.status, recruiterNotes: req.body.recruiterNotes || "" }, { new: true }).populate("job", "title company");
  if (!item) return res.status(404).json({ message: "Application not found" });
  res.json(item);
}

function validTimezone(timezone) {
  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone
    }).format(new Date());

    return true;
  } catch {
    return false;
  }
}

function validateInterviewPayload(body = {}) {
  const {
    startAt,
    interviewAt,
    dateTime,
    interviewDateTime,
    timezone = "Asia/Kolkata",
    meetingLink = ""
  } = body;

  const rawDate = startAt || interviewAt || dateTime || interviewDateTime;

  if (typeof rawDate !== "string" || !rawDate.trim()) {
    return { error: "Please select a valid interview date and time." };
  }

  const start = new Date(rawDate);

  if (Number.isNaN(start.getTime())) {
    return { error: "Choose a valid interview date and time." };
  }

  if (start.getTime() <= Date.now()) {
    return { error: "Interview date and time must be in the future." };
  }

  if (!validTimezone(timezone)) {
    return { error: "Please provide a valid timezone." };
  }

  if (meetingLink && !/^https?:\/\//i.test(meetingLink)) {
    return { error: "Meeting link must start with http:// or https://" };
  }

  return { start, timezone, meetingLink };
}


function interviewMail(
  item,
  { start, timezone, meetingLink, message },
  isReschedule = false
) {
  const formatter = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timezone
  });

  const formattedStart = formatter.format(start);

  const greeting = `Hello ${item.candidateName},`;

  const introduction = isReschedule
    ? "Your interview has been rescheduled."
    : "You are invited to an interview.";

  const text = [
    greeting,
    "",
    introduction,
    "",
    `Position: ${item.job.title}`,
    `Company: ${item.job.company || "Recruitment Team"}`,
    `Date and time: ${formattedStart}`,
    `Timezone: ${timezone}`,
    meetingLink ? `Meeting link: ${meetingLink}` : "",
    "",
    message || "",
    "",
    "Regards,",
    "Recruitment Team"
  ].filter(Boolean).join("\n");

  return {
    to: item.candidateEmail,
    subject: `${
      isReschedule ? "Updated interview details" : "Interview invitation"
    } — ${item.job.title}`,
    text
  };
}

async function deliverInterview(req, res, isReschedule = false) {
  const parsed = validateInterviewPayload(req.body);

  if (parsed.error) {
    return res.status(400).json({
      message: parsed.error
    });
  }

  const id = req.params.id;

  const claimFilter = {
    _id: id,
    interviewInvitationSending: { $ne: true },
    ...(isReschedule
      ? { interviewInvitationSentAt: { $ne: null } }
      : { interviewInvitationSentAt: null })
  };

  const claimed = await Application.findOneAndUpdate(
    claimFilter,
    {
      $set: { interviewInvitationSending: true }
    },
    { new: true }
  );

  if (!claimed) {
    const existing = await Application.findById(id)
      .select("interviewInvitationSentAt interviewInvitationSending");

    if (!existing) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    if (existing.interviewInvitationSending) {
      return res.status(409).json({
        message: "An interview invitation is already being sent. Please wait."
      });
    }

    if (!isReschedule && existing.interviewInvitationSentAt) {
      return res.status(409).json({
        message: "An interview invitation has already been sent. Use Reschedule Interview."
      });
    }

    if (isReschedule && !existing.interviewInvitationSentAt) {
      return res.status(409).json({
        message: "Schedule the first interview before rescheduling."
      });
    }

    return res.status(409).json({
      message: "Interview invitation state changed. Refresh and try again."
    });
  }

  try {
    const item = await Application.findById(id)
      .populate("job", "title company");

    if (!item) {
      await Application.updateOne(
        { _id: id },
        { $set: { interviewInvitationSending: false } }
      );

      return res.status(404).json({
        message: "Application not found"
      });
    }

    // Save the interview details before sending the email.
    item.interviewAt = parsed.start;
    item.interviewTimezone = parsed.timezone;
    item.meetingLink = parsed.meetingLink;
    item.interviewMessage = req.body.message || "";

    await item.save();

    // Send the invitation through the configured transactional email provider.
    const emailResult = await sendMail({
      ...interviewMail(item, parsed, isReschedule),
      idempotencyKey: `interview-${item._id}-${isReschedule ? "reschedule" : "initial"}-${parsed.start.getTime()}`
    });

    item.interviewInvitationSentAt = new Date();
    item.interviewInvitationSending = false;
    item.status = "interview_scheduled";

    await item.save();

    return res.json({
      message: isReschedule
        ? "Interview rescheduled and invitation email accepted by the email provider."
        : "Interview scheduled and invitation email accepted by the email provider.",
      emailId: emailResult?.id,
      application: item
    });

  } catch (error) {
    await Application.updateOne(
      { _id: id },
      {
        $set: {
          interviewInvitationSending: false
        }
      }
    );

    console.error(
      isReschedule
        ? "Interview reschedule failed:"
        : "Interview scheduling failed:",
      error
    );

    return res.status(502).json({
      message: "Interview details were saved, but the invitation email could not be sent.",
      detail: error.message
    });
  }
}

export async function scheduleInterview(req, res) {
  return deliverInterview(req, res, false);
}

export async function rescheduleInterview(req, res) {
  return deliverInterview(req, res, true);
}
