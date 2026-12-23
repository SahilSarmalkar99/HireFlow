import { Router } from "express";
import { listJobs, getJob, createJob, updateJob, deleteJob } from "../controllers/jobController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
const router = Router();
router.get("/", asyncHandler(listJobs));
router.get("/:id", asyncHandler(getJob));
router.post("/", requireAuth, asyncHandler(createJob));
router.put("/:id", requireAuth, asyncHandler(updateJob));
// PATCH is used by the recruiter dashboard when editing an existing job.
router.patch("/:id", requireAuth, asyncHandler(updateJob));
router.delete("/:id", requireAuth, asyncHandler(deleteJob));
export default router;
