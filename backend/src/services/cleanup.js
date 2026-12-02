import cron from "node-cron";
import Application from "../models/Application.js";
import { getImageKit } from "../config/imagekit.js";

export function startResumeCleanup() {
  cron.schedule("0 * * * *", async () => {
    try {
      const expired = await Application.find({
        resumeDeleteAt: { $lte: new Date() },
        $or: [
          { imagekitFileId: { $ne: "" } },
          { photoFileId: { $ne: "" } }
        ]
      }).limit(100);
      if (!expired.length) return;
      const ik = getImageKit();
      for (const app of expired) {
        let changed = false;
        if (app.imagekitFileId) {
          try {
            await ik.deleteFile(app.imagekitFileId);
            app.imagekitFileId = "";
            app.resumeUrl = "";
            changed = true;
          } catch (err) {
            console.error("Resume cleanup failed for", app._id, err.message);
          }
        }
        if (app.photoFileId) {
          try {
            await ik.deleteFile(app.photoFileId);
            app.photoFileId = "";
            app.photoUrl = "";
            changed = true;
          } catch (err) {
            console.error("Candidate photo cleanup failed for", app._id, err.message);
          }
        }
        if (changed) await app.save();
      }
    } catch (err) {
      console.error("Cleanup worker error:", err.message);
    }
  });
}
