import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import { hashPassword } from "../src/utils/password.js";

const rl = readline.createInterface({ input, output });
try {
  await mongoose.connect(process.env.MONGO_URI);
  const name = await rl.question("Admin name: ");
  const email = (await rl.question("Admin email: ")).trim().toLowerCase();
  const password = await rl.question("Admin password: ");
  if (!name || !email.includes("@") || !password) throw new Error("Enter a name, valid email and non-empty password.");
  const passwordHash = await hashPassword(password);
  await User.findOneAndUpdate({ email }, { name, email, passwordHash, role: "admin" }, { upsert: true, new: true });
  console.log("Admin account ready.");
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
