import cron from "node-cron";
import Candidate from "../models/Candidate.js";
import { deleteResume } from "./imagekitService.js";

export async function cleanupExpiredResumes() {
  const expired = await Candidate.find({
    "resume.deleted": false,
    "resume.expiresAt": { $lte: new Date() },
    "resume.fileId": { $exists: true, $ne: null }
  }).limit(100);
  for (const candidate of expired) {
    try {
      await deleteResume(candidate.resume.fileId);
      candidate.resume.deleted = true;
      candidate.resume.deletedAt = new Date();
      candidate.resume.fileId = undefined;
      await candidate.save();
      console.info(`Expired resume deleted for candidate ${candidate._id}`);
    } catch (error) {
      console.error(`Resume deletion failed for ${candidate._id}:`, error.message);
    }
  }
}
export function startResumeCleanup() {
  cron.schedule("0 * * * *", () => cleanupExpiredResumes().catch(console.error));
  cleanupExpiredResumes().catch(console.error);
}
