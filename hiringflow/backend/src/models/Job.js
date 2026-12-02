import mongoose from "mongoose";
const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  location: { type: String, default: "Not specified" },
  employmentType: { type: String, default: "Full-time" },
  experience: { type: String, default: "Not specified" },
  description: { type: String, required: true },
  requiredSkills: [{ type: String, trim: true }],
  applicationFormType: { type: String, enum: ["article_oom", "article_standard", "professional"], default: "article_oom" },
  status: { type: String, enum: ["open", "closed"], default: "open" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });
export default mongoose.model("Job", jobSchema);
