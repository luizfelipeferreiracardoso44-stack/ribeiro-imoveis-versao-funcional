
import { Router } from "express";
import { prisma } from "../config/database.js";

export const healthRoutes = Router();

healthRoutes.get("/", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      status: "ok",
      service: "ribeiro-imoveis-api",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Erro ao verificar banco de dados:", error);

    return res.status(503).json({
      status: "error",
      service: "ribeiro-imoveis-api",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});
