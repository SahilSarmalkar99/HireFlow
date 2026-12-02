import { Router } from "express";
import { login } from "../controllers/authController.js";
import { createJob, deleteJob, getPublicJob, listJobs, updateJob } from "../controllers/jobController.js";
import { listApplications, rescheduleInterview, scheduleInterview, submitApplication, updateStatus, upload } from "../controllers/applicationController.js";
import { requireAuth } from "../middleware/auth.js";
import rateLimit from "express-rate-limit";

const router = Router();
const applyLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: "draft-7", legacyHeaders: false });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post("/auth/login", wrap(login));
router.get("/jobs", requireAuth, wrap(listJobs));
router.post("/jobs", requireAuth, wrap(createJob));
router.patch("/jobs/:id", requireAuth, wrap(updateJob));
router.delete("/jobs/:id", requireAuth, wrap(deleteJob));
router.get("/public/jobs/:id", wrap(getPublicJob));
router.post("/public/jobs/:id/apply", applyLimiter, upload.fields([{ name: "resume", maxCount: 1 }, { name: "photo", maxCount: 1 }]), wrap(submitApplication));
router.get("/applications", requireAuth, wrap(listApplications));
router.patch("/applications/:id/status", requireAuth, wrap(updateStatus));
router.post("/applications/:id/interview", requireAuth, wrap(scheduleInterview));
router.patch("/applications/:id/interview/reschedule", requireAuth, wrap(rescheduleInterview));
export default router;
