import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import routes from "./routes/index.js";
import { startResumeCleanup } from "./services/cleanup.js";

const app = express();
// Render deployment behind a reverse proxy
app.set("trust proxy", 1);
app.use(helmet());
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173").split(",").map(origin => origin.trim()).filter(Boolean);
// const allowedOrigins = (process.env.FRONTEND_URL || "https://hireflow-tau-five.vercel.app").split(",").map(origin => origin.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins, methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"], allowedHeaders: ["Content-Type", "Authorization"] }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 200, standardHeaders: "draft-7", legacyHeaders: false }));
app.get("/api/health", (_req, res) => {
  const database = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  res.status(database === "connected" ? 200 : 503).json({ ok: database === "connected", service: "recruitment-backend", database });
});
app.use("/api", routes);
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || err.statusCode || (err.name === "MulterError" ? 400 : 500);
  res.status(status).json({ message: status >= 500 ? "Internal server error" : (err.message || "Request failed") });
});

const port = Number(process.env.PORT || 5000);
connectDB().then(() => {
  app.listen(port, () => console.log(`Backend listening on ${port}`));
  startResumeCleanup();
}).catch(err => {
  console.error("Startup failed:", err);
  process.exit(1);
});
