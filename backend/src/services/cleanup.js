import cron from "node-cron";
import Application from "../models/Application.js";
import { getImageKit } from "../config/imagekit.js";

export function startResumeCleanup() {
  cron.schedule("0 * * * *", async () => {
    try {
      const expired = await Application.find({ resumeDeleteAt: { $lte: new Date() }, imagekitFileId: { $ne: "" } }).limit(100);
      if (!expired.length) return;
      const ik = getImageKit();
      for (const app of expired) {
        try {
          await ik.deleteFile(app.imagekitFileId);
          app.imagekitFileId = "";
          app.resumeUrl = "";
          await app.save();
        } catch (err) {
          console.error("Resume cleanup failed for", app._id, err.message);
        }
      }
    } catch (err) {
      console.error("Cleanup worker error:", err.message);
    }
  });
}
