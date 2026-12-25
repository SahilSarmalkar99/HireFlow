import Candidate from "../models/Candidate.js";
import Job from "../models/Job.js";
import { AppError } from "../utils/AppError.js";
import { uploadResume, deleteResume } from "../services/imagekitService.js";
import { evaluateResume } from "../services/agentClient.js";
import { sendHighMatchAlert, sendInterviewInvite } from "../services/mailer.js";

export async function apply(req, res) {
  const { name, email, phone, jobId, experienceYears, coverNote } = req.body;
  if (!name || !email || !phone || !jobId || !req.file) throw new AppError("Name, email, phone, job and resume are required.", 400);
  const job = await Job.findOne({ _id: jobId, status: "Open" });
  if (!job) throw new AppError("This job is not available.", 404);

  const duplicate = await Candidate.findOne({ job: jobId, email: email.toLowerCase() });
  if (duplicate) throw new AppError("You have already applied for this job.", 409);

  // Basic signature checks. Add antivirus scanning (e.g. ClamAV) before production.
  const b = req.file.buffer;
  const isPdf = b.subarray(0, 5).toString() === "%PDF-";
  const isZipDocx = b[0] === 0x50 && b[1] === 0x4b;
  const isLegacyDoc = b.subarray(0, 8).toString("hex") === "d0cf11e0a1b11ae1";
  if (!(isPdf || isZipDocx || isLegacyDoc)) throw new AppError("The uploaded file does not look like a supported document.", 400);

  const stored = await uploadResume(req.file);
  const uploadedAt = new Date();
  const expiresAt = new Date(uploadedAt.getTime() + Number(process.env.RESUME_EXPIRY_DAYS || 7) * 86400000);

  let candidate;
  try {
    candidate = await Candidate.create({
      name, email: email.toLowerCase(), phone, job: jobId,
      experienceYears: Number(experienceYears || 0), coverNote,
      resume: { ...stored, uploadedAt, expiresAt }
    });
  } catch (error) {
    // Avoid orphaned ImageKit file if Mongo insert fails.
    try { const { deleteResume } = await import("../services/imagekitService.js"); await deleteResume(stored.fileId); } catch {}
    throw error;
  }

  // Agent evaluation is synchronous in this starter; move to a queue (BullMQ) for
  // high-volume workloads. Application is saved even if agent evaluation fails.
  try {
    const result = await evaluateResume({
      fileBuffer: req.file.buffer,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      job
    });
    candidate.agent = {
      status: "Completed",
      suitabilityScore: result.suitability_score,
      summary: result.summary,
      matchedSkills: result.matched_skills || [],
      missingSkills: result.missing_skills || [],
      experienceAssessment: result.experience_assessment || "",
      evaluatedAt: new Date()
    };
    await candidate.save();
    if (result.suitability_score > Number(process.env.MATCH_SCORE_ALERT_THRESHOLD || 8)) {
      await sendHighMatchAlert(candidate, job);
    }
  } catch (error) {
    candidate.agent = { ...candidate.agent.toObject(), status: "Failed", error: "Screening could not be completed. Manual review required." };
    await candidate.save();
    console.error("Agent evaluation failed:", error.message);
  }

  res.status(201).json({
    message: "Application received. The recruitment team will review it.",
    candidate: { id: candidate._id, status: candidate.status, agentStatus: candidate.agent.status }
  });
}

export async function listCandidates(req, res) {
  const { jobId, status, search } = req.query;
  const filter = {};
  if (jobId) filter.job = jobId;
  if (status) filter.status = status;
  if (search) filter.$or = [
    { name: { $regex: search, $options: "i" } },
    { email: { $regex: search, $options: "i" } }
  ];
  const candidates = await Candidate.find(filter).populate("job", "title department").sort({ createdAt: -1 }).limit(300);
  res.json({ candidates });
}

export async function getCandidate(req, res) {
  const candidate = await Candidate.findById(req.params.id).populate("job");
  if (!candidate) throw new AppError("Candidate not found.", 404);
  res.json({ candidate });
}

export async function updateStatus(req, res) {
  const allowed = ["New", "Under Review", "Shortlisted", "Rejected", "Selected"];
  if (!allowed.includes(req.body.status)) throw new AppError("Invalid candidate status.", 400);
  const candidate = await Candidate.findByIdAndUpdate(req.params.id, {
    status: req.body.status,
    ...(req.body.recruiterNotes !== undefined ? { recruiterNotes: req.body.recruiterNotes } : {})
  }, { new: true, runValidators: true });
  if (!candidate) throw new AppError("Candidate not found.", 404);
  res.json({ candidate });
}

export async function scheduleInterview(req, res) {
  const { startAt, endAt, timezone = "Asia/Kolkata", meetingLink = "", message = "" } = req.body;
  const start = new Date(startAt), end = new Date(endAt);
  if (!startAt || !endAt || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start || start <= new Date()) {
    throw new AppError("Provide a valid future interview start and end time.", 400);
  }
  const candidate = await Candidate.findById(req.params.id).populate("job");
  if (!candidate) throw new AppError("Candidate not found.", 404);
  if (candidate.resume.deleted) {
    // Resume expiry does not prevent scheduling, but recruiter should know it is unavailable.
  }
  candidate.interview = { startAt: start, endAt: end, timezone, meetingLink, message, scheduledBy: req.recruiter._id };
  candidate.status = "Interview Scheduled";
  await candidate.save();
  await sendInterviewInvite(candidate, candidate.job);
  res.json({ message: "Interview scheduled and invitation email attempted.", candidate });
}


export async function deleteCandidate(req, res) {
  const candidate = await Candidate.findById(req.params.id);
  if (!candidate) throw new AppError("Candidate not found.", 404);

  await Candidate.findByIdAndDelete(candidate._id);

  // Best-effort removal of the associated private resume from ImageKit.
  if (candidate.resume?.fileId) {
    try {
      await deleteResume(candidate.resume.fileId);
    } catch (error) {
      console.error("Candidate deleted, but resume cleanup failed:", error.message);
    }
  }

  res.json({ message: "Candidate deleted successfully.", id: String(candidate._id) });
}
