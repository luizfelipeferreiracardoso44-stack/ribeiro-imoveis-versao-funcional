
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";
import type { LoginInput } from "./auth.schema.js";

export async function loginService(data: LoginInput) {
  const usuario = await prisma.user.findUnique({
    where: {
      email: data.email,
    },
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
    throw new Error("E-mail ou senha inválidos.");
  }

  const senhaValida = await bcrypt.compare(
    data.password,
    usuario.passwordHash
  );

  if (!senhaValida) {
    throw new Error("E-mail ou senha inválidos.");
  }

  const permissoes = usuario.role.permissions.map(
    (item) => item.permission.key
  );

  const token = jwt.sign(
    {
      sub: usuario.id,
      role: usuario.role.name,
      permissions: permissoes,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
    }
  );

  await prisma.user.update({
    where: { id: usuario.id },
    data: { lastAccessAt: new Date() },
  });

  return {
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.name,
      email: usuario.email,
      cargo: usuario.role.name,
      departamento: usuario.department?.name ?? null,
      permissoes,
    },
  };
}
