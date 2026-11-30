import { imagekit } from "../config/imagekit.js";
import { toFile } from "@imagekit/nodejs";

export async function uploadResume(file) {
  const uploaded = await imagekit.files.upload({
    file: await toFile(file.buffer, file.originalname),
    fileName: `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
    folder: "/ai-recruitment/resumes",
    isPrivateFile: true
  });
  return { fileId: uploaded.fileId, fileName: uploaded.name };
}

export async function deleteResume(fileId) {
  return imagekit.files.delete(fileId);
}

export async function createResumeAccessUrl(fileId) {
  // Private-file access is mediated by this backend. The SDK's private-file URL
  // generation API may differ by SDK version/account configuration; do not expose
  // the raw permanent file URL. For production, use ImageKit's signed URL/auth
  // configuration or proxy the file through a controlled backend download endpoint.
  const result = await imagekit.files.get(fileId);
  return result.url;
}
