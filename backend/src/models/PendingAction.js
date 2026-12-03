import mongoose from "mongoose";

const pendingActionSchema = new mongoose.Schema({
  recruiterId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  sessionId: { type: String, required: true, maxlength: 140 },
  actionType: { type: String, enum: ["candidate_email"], required: true },
  status: { type: String, enum: ["pending", "processing", "sent", "rejected", "failed"], default: "pending", index: true },
  candidateName: { type: String, required: true },
  candidateEmail: { type: String, required: true },
  jobTitle: { type: String, default: "" },
  subject: { type: String, required: true, maxlength: 180 },
  body: { type: String, required: true, maxlength: 8000 },
  sentAt: { type: Date, default: null },
  errorMessage: { type: String, default: "" },
}, { timestamps: true, collection: "pending_actions" });

pendingActionSchema.index({ recruiterId: 1, sessionId: 1, createdAt: -1 });
export default mongoose.model("PendingAction", pendingActionSchema);
