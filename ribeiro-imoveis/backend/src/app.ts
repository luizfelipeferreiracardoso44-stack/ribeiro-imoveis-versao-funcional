import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { healthRoutes } from "./routes/health.routes.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { managementRoutes } from "./modules/management/management.routes.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/api", (_req, res) => {
  res.json({ name: "Ribeiro Imóveis API", version: "1.0.0" });
});
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", managementRoutes);

app.use(errorHandler);
