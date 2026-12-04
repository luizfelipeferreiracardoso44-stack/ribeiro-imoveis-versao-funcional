import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/database.js";

interface TokenPayload {
  sub: string;
  role: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      usuario?: TokenPayload;
    }
  }
}

export async function autenticar(req: Request, res: Response, next: NextFunction) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Autenticação necessária." });
  }

  const token = authorization.slice(7).trim();
  if (!token) return res.status(401).json({ message: "Token não informado." });

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (typeof payload === "string" || !payload.sub) {
      return res.status(401).json({ message: "Token inválido." });
    }

    // Revalida usuário e permissões no banco em cada requisição, permitindo revogação imediata.
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        status: true,
        role: {
          select: {
            name: true,
            permissions: { select: { permission: { select: { key: true } } } },
          },
        },
      },
    });

    if (!user || user.status !== "ACTIVE") {
      return res.status(401).json({ message: "Usuário não encontrado ou inativo." });
    }

    req.usuario = {
      sub: user.id,
      role: user.role.name,
      permissions: user.role.permissions.map((item) => item.permission.key),
    };
    return next();
  } catch {
    return res.status(401).json({ message: "Token inválido ou expirado." });
  }
}
