import { Router } from "express";
import { dashboardStats } from "../controllers/dashboardController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
const router = Router();
router.get("/stats", requireAuth, asyncHandler(dashboardStats));
export default router;
