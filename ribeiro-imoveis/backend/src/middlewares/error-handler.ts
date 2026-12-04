import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);

  const code = (error as { code?: string })?.code;
  if (code === "P2002") {
    return res.status(409).json({ error: "CONFLICT", message: "Já existe um registro com esses dados únicos." });
  }
  if (code === "P2003") {
    return res.status(409).json({ error: "RELATION_CONFLICT", message: "Este registro está vinculado a outros dados e não pode ser alterado dessa forma." });
  }
  if (code === "P2025") {
    return res.status(404).json({ error: "NOT_FOUND", message: "Registro não encontrado." });
  }

  return res.status(500).json({
    error: "INTERNAL_SERVER_ERROR",
    message: "Ocorreu um erro interno. Tente novamente mais tarde.",
  });
};
