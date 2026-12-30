import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./config/env.js";
import { adminRouter } from "./routes/admin.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { catalogRouter } from "./routes/catalog.routes.js";
import { donationsRouter } from "./routes/donations.routes.js";
import { leaderboardRouter } from "./routes/leaderboard.routes.js";
import { paymentsRouter } from "./routes/payments.routes.js";
import { publicRouter } from "./routes/public.routes.js";
import { rewardsRouter } from "./routes/rewards.routes.js";
import { shelterRouter } from "./routes/shelter.routes.js";
import { walletRouter } from "./routes/wallet.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: "2mb" }));
import notifyRouter from './routes/notify.js';
app.use('/api', notifyRouter);
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    name: "PawPawChain API",
    mode: env.demoMode ? "demo" : "production",
    timestamp: new Date().toISOString()
  });
});

app.use("/api/public", publicRouter);
app.use("/api/auth", authRouter);
app.use("/api/catalog", catalogRouter);
app.use("/api/donations", donationsRouter);
app.use("/api/leaderboard", leaderboardRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/rewards", rewardsRouter);
app.use("/api/wallet", walletRouter);
app.use("/api/shelter", shelterRouter);
app.use("/api/admin", adminRouter);

app.use((req, res) => {
  res.status(404).json({ message: `找不到 API：${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.response?.data) {
    return res.status(error.response.status ?? 500).json({
      message: error.response.data.message ?? error.response.data.error ?? error.message,
      details: error.response.data
    });
  }

  res.status(error.status ?? 500).json({
    message: error.message ?? "伺服器發生未預期錯誤。"
  });
});

app.listen(env.port, () => {
  console.log(`PawPawChain API listening on http://localhost:${env.port}`);
});
