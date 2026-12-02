import Candidate from "../models/Candidate.js";
import Job from "../models/Job.js";
export async function dashboardStats(req, res) {
  const [totalJobs, openJobs, totalCandidates, shortlisted, interviews, selected] = await Promise.all([
    Job.countDocuments(), Job.countDocuments({ status: "Open" }), Candidate.countDocuments(),
    Candidate.countDocuments({ status: "Shortlisted" }), Candidate.countDocuments({ status: "Interview Scheduled" }),
    Candidate.countDocuments({ status: "Selected" })
  ]);
  const recent = await Candidate.find().populate("job", "title").sort({ createdAt: -1 }).limit(6).select("name email status agent.suitabilityScore createdAt job");
  res.json({ stats: { totalJobs, openJobs, totalCandidates, shortlisted, interviews, selected }, recent });
}
