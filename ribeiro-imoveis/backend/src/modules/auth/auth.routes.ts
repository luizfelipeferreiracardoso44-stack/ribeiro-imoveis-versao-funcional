
import { Router } from "express";
import { prisma } from "../../config/database.js";
import { autenticar } from "../../middlewares/auth.middleware.js";
import { loginSchema } from "./auth.schema.js";
import { loginService } from "./auth.service.js";

export const authRoutes = Router();

// LOGIN
authRoutes.post("/login", async (req, res, next) => {
  const validacao = loginSchema.safeParse(req.body);

  if (!validacao.success) {
    return res.status(400).json({
      message: "Dados de login inválidos.",
      errors: validacao.error.flatten().fieldErrors,
    });
  }

  try {
    const resultado = await loginService(validacao.data);

    return res.status(200).json({
      message: "Login realizado com sucesso.",
      ...resultado,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "E-mail ou senha inválidos."
    ) {
      return res.status(401).json({
        message: "E-mail ou senha inválidos.",
      });
    }

    return next(error);
  }
});

// USUÁRIO AUTENTICADO
authRoutes.get("/me", autenticar, async (req, res, next) => {
  try {
    const usuarioId = req.usuario?.sub;

    if (!usuarioId) {
      return res.status(401).json({
        message: "Usuário não autenticado.",
      });
    }

    const usuario = await prisma.user.findUnique({
      where: { id: usuarioId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
        department: true,
      },
    });

    if (!usuario || usuario.status !== "ACTIVE") {
      return res.status(401).json({
        message: "Usuário não encontrado ou inativo.",
      });
    }

    return res.status(200).json({
      usuario: {
        id: usuario.id,
        nome: usuario.name,
        email: usuario.email,
        cargo: usuario.role.name,
        departamento: usuario.department?.name ?? null,
        permissoes: usuario.role.permissions.map(
          (item) => item.permission.key
        ),
      },
    });
  } catch (error) {
    return next(error);
  }
});
