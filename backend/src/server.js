import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { connectDB } from "./config/db.js";
import routes from "./routes/index.js";
import { startResumeCleanup } from "./services/cleanup.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL?.split(",") || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => res.json({ ok: true, service: "recruitment-backend" }));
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
