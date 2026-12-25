import { Router } from "express";
import { createUser, listUsers, login } from "../controllers/authController.js";
import { createJob, deleteJob, getPublicJob, listJobs, updateJob } from "../controllers/jobController.js";
import { listApplications, rescheduleInterview, scheduleInterview, submitApplication, updateStatus, deleteApplication, upload } from "../controllers/applicationController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import rateLimit from "express-rate-limit";
import { sendChatMessage, resetChatSession } from "../services/chatbotClient.js";
import { approveChatAction, rejectChatAction } from "../controllers/chatbotActionController.js";

const router = Router();
const chatLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false });
const applyLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: "draft-7", legacyHeaders: false });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post("/auth/login", wrap(login));
router.get("/auth/users", requireAuth, requireAdmin, wrap(listUsers));
router.post("/auth/users", requireAuth, requireAdmin, wrap(createUser));
router.post("/chatbot/chat", requireAuth, chatLimiter, wrap(async (req, res) => {
  const { session_id, message } = req.body || {};
  if (typeof session_id !== "string" || session_id.length < 1 || session_id.length > 120) return res.status(400).json({ message: "Invalid chat session." });
  if (typeof message !== "string" || !message.trim() || message.length > 6000) return res.status(400).json({ message: "Message must contain 1–6000 characters." });
  const recruiterId = String(req.user.id || req.user._id || "");
  const scopedSession = `${recruiterId}:${session_id}`;
  res.json(await sendChatMessage(scopedSession, message.trim(), recruiterId));
}));
router.post("/chatbot/actions/:actionId/approve", requireAuth, chatLimiter, wrap(approveChatAction));
router.post("/chatbot/actions/:actionId/reject", requireAuth, chatLimiter, wrap(rejectChatAction));
router.post("/chatbot/reset", requireAuth, chatLimiter, wrap(async (req, res) => {
  const { session_id } = req.body || {};
  if (typeof session_id !== "string" || session_id.length < 1 || session_id.length > 120) return res.status(400).json({ message: "Invalid chat session." });
  const scopedSession = `${String(req.user.id || req.user._id || req.user.email || "recruiter")}:${session_id}`;
  res.json(await resetChatSession(scopedSession));
}));

router.get("/jobs", requireAuth, wrap(listJobs));
router.post("/jobs", requireAuth, wrap(createJob));
router.patch("/jobs/:id", requireAuth, wrap(updateJob));
router.delete("/jobs/:id", requireAuth, wrap(deleteJob));
router.get("/public/jobs/:id", wrap(getPublicJob));
router.post("/public/jobs/:id/apply", applyLimiter, upload.fields([{ name: "resume", maxCount: 1 }, { name: "photo", maxCount: 1 }]), wrap(submitApplication));
router.get("/applications", requireAuth, wrap(listApplications));
router.patch("/applications/:id/status", requireAuth, wrap(updateStatus));
router.delete("/applications/:id", requireAuth, wrap(deleteApplication));
router.post("/applications/:id/interview", requireAuth, wrap(scheduleInterview));
router.patch("/applications/:id/interview/reschedule", requireAuth, wrap(rescheduleInterview));
export default router;
