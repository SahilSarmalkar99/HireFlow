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
  const formDefinitions = {
    article_oom: {
      fields: ["name", "gender", "dateSubmitted", "age", "dateOfBirth", "referenceSource", "mobileNumber", "homeContact", "email", "currentAddress", "permanentAddress", "willingToRelocate", "relocationDate", "relocationPlace", "otherOccupation", "coachingClasses", "icitss", "outstationAssignments", "transferIndustrialTraining", "otherLeave", "expectedStipend", "otherFirms", "signature", "declarationName", "declarationDate"],
      tables: {
        education: { rows: 3, columns: ["Year of passing", "University name", "Percentage obtained"], label: "Education qualification" },
        family: { rows: 4, columns: ["Name", "Occupation", "Organization name", "Designation", "Age"], label: "Family details" },
        otherCourses: { rows: 6, columns: ["F.Y. B.Com (Sem I & II)", "S.Y. B.Com (Sem III & IV)", "T.Y. B.Com (Sem V & VI)", "Any other course (CS, ICWA etc.)"], label: "Other courses" }
      }
    },
    article_standard: {
      fields: ["name", "gender", "dateSubmitted", "age", "dateOfBirth", "referenceSource", "mobileNumber", "homeContact", "email", "currentAddress", "permanentAddress", "expectedStipend", "otherOccupation", "coachingClasses", "icitss", "outstationAssignments", "transferIndustrialTraining", "otherLeave", "otherFirms", "signature", "declarationName", "declarationDate"],
      tables: {
        education: { rows: 3, columns: ["Year of passing", "University name", "Percentage obtained"], label: "Education qualification" },
        family: { rows: 4, columns: ["Name", "Occupation", "Organization name", "Designation", "Age"], label: "Family details" },
        otherCourses: { rows: 5, columns: ["F.Y. B.Com (Sem I & II)", "S.Y. B.Com (Sem III & IV)", "T.Y. B.Com (Sem V & VI)", "Any other course (CS, ICWA etc.)"], label: "Other courses" }
      }
    },
    professional: {
      fields: ["name", "gender", "dateSubmitted", "positionAppliedFor", "dateOfBirth", "referenceSource", "mobileNumber", "homeContact", "email", "currentAddress", "graduationQualification", "pgQualificationName", "experienceType", "otherOccupation", "otherCourses", "otherFirmsText", "minimumYearlySalary", "professionalVision", "questionsForUs", "declarationDate", "signature", "declarationName"],
      tables: {
        education: { rows: 3, columns: ["Year of passing", "University name", "Percentage obtained"], label: "Standard education details" },
        postGraduation: { rows: 1, columns: ["Year of passing", "University name", "Percentage obtained"], label: "PG qualification details" },
        family: { rows: 5, columns: ["Name", "Occupation", "Organization name", "Designation", "Age"], label: "Family details" },
        jobAcceptanceCriteria: { rows: 5, columns: ["Job acceptance criteria", "Criteria weight (points)"], label: "Job acceptance criteria" },
        experience: { rows: 15, columns: ["Current job", "Previous job 1", "Previous job 2", "Previous job 3"], label: "Relevant experience" },
        references: { rows: 2, columns: ["Name", "Contact number", "Current organization", "Position / designation / role"], label: "Reporting manager references" }
      }
    }
  };
  const definition = formDefinitions[formType];
  const missing = (label, value) => !String(value ?? "").trim()
    ? `Please complete "${label}". Enter N/A or - if it does not apply.`
    : null;
  for (const key of definition.fields) {
    const value = formData[key];
    const isList = key === "otherFirms";
    const isMissing = isList ? !Array.isArray(value) || value.some(item => !String(item ?? "").trim()) : !String(value ?? "").trim();
    if (isMissing) return res.status(400).json({ message: `Please complete the required application field: ${key}. Enter N/A or - if it does not apply.` });
  }
  for (const [tableName, table] of Object.entries(definition.tables)) {
    if (tableName === "experience" || tableName === "references") {
      if (formData.experienceType !== "Experienced") continue;
    }
    const rows = formData[tableName];
    if (!Array.isArray(rows) || rows.length !== table.rows) {
      return res.status(400).json({ message: `Please complete the ${table.label} table.` });
    }
    for (let rowIndex = 0; rowIndex < table.rows; rowIndex += 1) {
      for (const column of table.columns) {
        const error = missing(`${table.label} — row ${rowIndex + 1}, ${column}`, rows[rowIndex]?.[column]);
        if (error) return res.status(400).json({ message: error });
      }
    }
  }
  if (formType === "professional") {
    if (!["Fresher", "Experienced"].includes(formData.experienceType)) {
      return res.status(400).json({ message: "Please select Fresher or Experienced." });
    }
    const weights = (formData.jobAcceptanceCriteria || []).map(row => Number(row?.["Criteria weight (points)"]));
    if (weights.some(weight => !Number.isInteger(weight) || weight < 0 || weight > 100)) {
      return res.status(400).json({ message: "Each job acceptance criteria weight must be a whole number from 0 to 100." });
    }
    const totalPoints = weights.reduce((sum, weight) => sum + weight, 0);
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

export async function deleteApplication(req, res) {
  const application = await Application.findById(req.params.id);
  if (!application) return res.status(404).json({ message: "Application not found" });

  await Application.findByIdAndDelete(application._id);

  // Best-effort cleanup of stored resume and photo assets.
  try {
    const ik = getImageKit();
    const fileIds = [application.imagekitFileId, application.photoFileId].filter(Boolean);
    for (const fileId of fileIds) {
      try { await ik.deleteFile(fileId); }
      catch (error) { console.error("Application deleted, but ImageKit cleanup failed:", error.message); }
    }
  } catch (error) {
    console.error("Application deleted, but ImageKit cleanup could not run:", error.message);
  }

  return res.json({ message: "Candidate application deleted successfully.", id: String(application._id) });
}


function normalizeTimezone(value) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "Asia/Kolkata";

  // Accept common labels users may enter instead of an IANA timezone ID.
  const aliases = {
    IST: "Asia/Kolkata",
    "ASIA/MUMBAI": "Asia/Kolkata",
    "MUMBAI": "Asia/Kolkata",
    "INDIA STANDARD TIME": "Asia/Kolkata",
    "INDIAN STANDARD TIME": "Asia/Kolkata",
    "GMT+5:30": "Asia/Kolkata",
    "UTC+5:30": "Asia/Kolkata",
    "GMT+05:30": "Asia/Kolkata",
    "UTC+05:30": "Asia/Kolkata",
    "GMT": "UTC",
    "Z": "UTC"
  };
  const candidate = aliases[raw.toUpperCase()] || raw;

  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: candidate })
      .resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

function validateInterviewPayload(body = {}) {
  const {
    startAt,
    interviewAt,
    dateTime,
    interviewDateTime,
    timezone: requestedTimezone = "Asia/Kolkata",
    meetingLink = ""
  } = body;
  const timezone = normalizeTimezone(requestedTimezone);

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

  if (!timezone) {
    return { error: "Please provide a valid timezone (for example, Asia/Kolkata, Europe/London, or America/New_York)." };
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
