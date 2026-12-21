import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { hashPassword, verifyPassword } from "../utils/password.js";

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

export async function login(req, res) {
  const email = String(req.body.email || "").toLowerCase().trim();
  const password = String(req.body.password || "");
  const user = await User.findOne({ email });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  const token = jwt.sign(
    { id: user._id, email: user.email, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
  res.json({ token, user: publicUser(user) });
}

export async function listUsers(req, res) {
  const users = await User.find({}, "name email role createdAt").sort({ createdAt: -1 }).lean();
  res.json({ users });
}

export async function createUser(req, res) {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").toLowerCase().trim();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const role = String(req.body.role || "recruiter").toLowerCase();

  if (!name) return res.status(400).json({ message: "Name is required." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (!password) return res.status(400).json({ message: "Password is required." });
  if (!["admin", "recruiter"].includes(role)) {
    return res.status(400).json({ message: "Role must be admin or recruiter." });
  }

  const existing = await User.findOne({ email }).lean();
  if (existing) return res.status(409).json({ message: "A user with this email already exists." });

  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash, role });
  return res.status(201).json({ message: "User created successfully.", user: publicUser(user) });
}

export async function me(req, res) {
  const user = await User.findById(req.user.id, "name email role createdAt").lean();
  if (!user) return res.status(404).json({ message: "User account not found." });
  res.json({ user });
}
