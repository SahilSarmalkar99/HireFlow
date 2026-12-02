import mongoose from "mongoose";
const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  experienceYears: { type: Number, default: 0, min: 0 },
  coverNote: { type: String, default: "" },
  resume: {
    fileId: String,
    fileName: String,
    uploadedAt: Date,
    expiresAt: Date,
    deletedAt: Date,
    deleted: { type: Boolean, default: false }
  },
  agent: {
    status: { type: String, enum: ["Pending", "Completed", "Failed"], default: "Pending" },
    suitabilityScore: { type: Number, min: 0, max: 10, default: null },
    summary: { type: String, default: "" },
    matchedSkills: [String],
    missingSkills: [String],
    experienceAssessment: { type: String, default: "" },
    evaluatedAt: Date,
    error: { type: String, default: "" }
  },
  status: {
    type: String,
    enum: ["New", "Under Review", "Shortlisted", "Interview Scheduled", "Selected", "Rejected"],
    default: "New"
  },
  recruiterNotes: { type: String, default: "" },
  interview: {
    startAt: Date,
    endAt: Date,
    timezone: { type: String, default: "Asia/Kolkata" },
    meetingLink: String,
    message: String,
    scheduledBy: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter" }
  }
}, { timestamps: true });
candidateSchema.index({ job: 1, createdAt: -1 });
candidateSchema.index({ "resume.expiresAt": 1, "resume.deleted": 1 });
candidateSchema.index({ email: 1, job: 1 });
export default mongoose.model("Candidate", candidateSchema);
