import dotenv from "dotenv";
dotenv.config();

const required = ["MONGO_URI", "JWT_SECRET", "IMAGEKIT_PRIVATE_KEY", "IMAGEKIT_URL_ENDPOINT"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
if (process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters.");
}
export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  resumeExpiryDays: Number(process.env.RESUME_EXPIRY_DAYS || 7),
  maxResumeSizeMb: Number(process.env.MAX_RESUME_SIZE_MB || 5),
  agentUrl: process.env.AGENT_URL || "http://127.0.0.1:8000",
  agentApiKey: process.env.AGENT_API_KEY || "",
  matchScoreAlertThreshold: Number(process.env.MATCH_SCORE_ALERT_THRESHOLD || 8),
};
