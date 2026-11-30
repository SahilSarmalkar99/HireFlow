import mongoose from "mongoose";
const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  candidateName: { type: String, required: true, trim: true },
  candidateEmail: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, default: "" },
  resumeUrl: { type: String, required: true },
  imagekitFileId: { type: String, required: true },
  resumeDeleteAt: { type: Date, required: true },
  status: { type: String, enum: ["received", "under_review", "shortlisted", "interview_scheduled", "rejected", "hired"], default: "received" },
  score: { type: Number, min: 0, max: 10 },
  analysis: { type: mongoose.Schema.Types.Mixed, default: null },
  recruiterNotes: { type: String, default: "" },
  interviewAt: { type: Date },
  interviewTimezone: { type: String, default: "Asia/Kolkata" },
  meetingLink: { type: String, default: "" },
  interviewMessage: { type: String, default: "" },
  interviewInvitationSentAt: { type: Date, default: null },
  interviewInvitationSending: { type: Boolean, default: false },
  agentError: { type: String, default: "" }
}, { timestamps: true });
applicationSchema.index({ resumeDeleteAt: 1 });
export default mongoose.model("Application", applicationSchema);
