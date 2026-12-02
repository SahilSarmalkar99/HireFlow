import pdf from "pdf-parse";
import mammoth from "mammoth";
import fs from "fs/promises";

export async function extractResumeText(buffer, mimetype) {
  if (mimetype === "application/pdf") {
    const result = await pdf(buffer);
    return result.text;
  }
  if (mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  if (mimetype === "text/plain") return buffer.toString("utf8");
  throw new Error("Unsupported resume format. Upload PDF, DOCX or TXT.");
}
