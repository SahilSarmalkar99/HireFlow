import Job from "../models/Job.js";
import Application from "../models/Application.js";

export async function listJobs(req, res) {
  const jobs = await Job.find().sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([{ $group: { _id: "$job", count: { $sum: 1 } } }]);
  const map = new Map(counts.map(x => [String(x._id), x.count]));
  res.json(jobs.map(j => ({ ...j, applicationCount: map.get(String(j._id)) || 0 })));
}
export async function createJob(req, res) {
  const { title, company, description } = req.body;
  if (!title || !company || !description) return res.status(400).json({ message: "Title, company and description are required" });
  const allowedFormTypes = ["article_oom", "article_standard", "professional"];
  const applicationFormType = req.body.applicationFormType || "article_oom";
  if (!allowedFormTypes.includes(applicationFormType)) return res.status(400).json({ message: "Invalid application form category" });
  const job = await Job.create({ ...req.body, applicationFormType, createdBy: req.user.id });
  res.status(201).json(job);
}
export async function updateJob(req, res) {
  const updates = { ...req.body };
  if (updates.applicationFormType && !["article_oom", "article_standard", "professional"].includes(updates.applicationFormType)) {
    return res.status(400).json({ message: "Invalid application form category" });
  }
  const job = await Job.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!job) return res.status(404).json({ message: "Job not found" });
  res.json(job);
}
export async function deleteJob(req, res) {
  const job = await Job.findByIdAndDelete(req.params.id);
  if (!job) return res.status(404).json({ message: "Job not found" });
  res.json({ message: "Job deleted" });
}
export async function getPublicJob(req, res) {
  const job = await Job.findOne({ _id: req.params.id, status: "open" }).select("title company location employmentType experience description requiredSkills applicationFormType");
  if (!job) return res.status(404).json({ message: "This job is no longer accepting applications" });
  res.json(job);
}
