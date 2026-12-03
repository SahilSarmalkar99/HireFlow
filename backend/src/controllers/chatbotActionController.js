import mongoose from "mongoose";
import PendingAction from "../models/PendingAction.js";
import { sendMail } from "../services/mailer.js";

export async function approveChatAction(req, res) {
  const { actionId } = req.params;
  if (!mongoose.isValidObjectId(actionId)) return res.status(400).json({ message: "Invalid action reference." });

  const action = await PendingAction.findOneAndUpdate(
    { _id: actionId, recruiterId: req.user.id, status: "pending", actionType: "candidate_email" },
    { $set: { status: "processing", errorMessage: "" } },
    { new: true }
  );
  if (!action) return res.status(409).json({ message: "This action is no longer pending. Refresh the conversation." });

  try {
    await sendMail({
      to: action.candidateEmail,
      subject: action.subject,
      text: action.body,
    });
    action.status = "sent";
    action.sentAt = new Date();
    await action.save();
    return res.json({ message: `Email sent to ${action.candidateName}.`, status: action.status });
  } catch (error) {
    action.status = "failed";
    action.errorMessage = String(error.message || "Email delivery failed").slice(0, 300);
    await action.save();
    return res.status(502).json({ message: "Email delivery failed. The draft was not marked as sent. Check mail configuration and try again." });
  }
}

export async function rejectChatAction(req, res) {
  const { actionId } = req.params;
  if (!mongoose.isValidObjectId(actionId)) return res.status(400).json({ message: "Invalid action reference." });
  const action = await PendingAction.findOneAndUpdate(
    { _id: actionId, recruiterId: req.user.id, status: "pending" },
    { $set: { status: "rejected" } },
    { new: true }
  );
  if (!action) return res.status(409).json({ message: "This action is no longer pending." });
  return res.json({ message: "Draft rejected. No email was sent.", status: action.status });
}
