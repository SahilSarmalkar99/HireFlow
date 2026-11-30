import multer from "multer";
import { env } from "../config/env.js";

const allowed = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
]);

export const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxResumeSizeMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!allowed.has(file.mimetype)) return cb(new Error("Upload a PDF, DOC or DOCX resume."));
    cb(null, true);
  }
});
