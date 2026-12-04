
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const permissoes = [
  { key: "dashboard.view", description: "Visualizar painel inicial" },
  { key: "users.manage", description: "Gerenciar usuários" },
  { key: "properties.manage", description: "Gerenciar imóveis" },
  { key: "clients.manage", description: "Gerenciar clientes" },
  { key: "contracts.manage", description: "Gerenciar contratos" },
  { key: "appointments.manage", description: "Gerenciar agendamentos" },
  { key: "processes.manage", description: "Gerenciar processos de locação" },
  { key: "finance.manage", description: "Gerenciar financeiro" },
  { key: "reports.view", description: "Visualizar relatórios" },
  { key: "settings.manage", description: "Gerenciar configurações" },
  { key: "documents.manage", description: "Gerenciar documentos" },
  { key: "notifications.view", description: "Visualizar notificações" },
  { key: "audit.view", description: "Visualizar auditoria" },
];

async function main() {
  console.log("Iniciando configuração do sistema...");

  const nome = process.env.SEED_ADMIN_NAME;
  const email = process.env.SEED_ADMIN_EMAIL;
  const senha = process.env.SEED_ADMIN_PASSWORD;

  if (!nome || !email || !senha || senha.length < 12) {
    throw new Error(
      "Configure SEED_ADMIN_NAME, SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD no arquivo .env. A senha deve ter pelo menos 12 caracteres."
    );
  }

  const departamento = await prisma.department.upsert({
    where: { name: "Administrativo" },
    update: {},
    create: {
      name: "Administrativo",
      active: true,
    },
  });

  const cargo = await prisma.role.upsert({
    where: { name: "Administrador" },
    update: {},
    create: {
      name: "Administrador",
      description: "Acesso administrativo ao sistema.",
    },
  });

  for (const item of permissoes) {
    const permissao = await prisma.permission.upsert({
      where: { key: item.key },
      update: { description: item.description },
      create: item,
    });

    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: cargo.id,
          permissionId: permissao.id,
        },
      },
      update: {},
      create: {
        roleId: cargo.id,
        permissionId: permissao.id,
      },
    });
  }

  // Fases iniciais neutras: os títulos podem ser ajustados conforme o fluxo oficial da imobiliária.
  for (let index = 1; index <= 13; index++) {
    const code = `F${index}`;
    await prisma.processPhase.upsert({
      where: { code },
      update: {},
      create: {
        code,
        title: `Fase ${String(index).padStart(2, "0")}`,
        description: "Etapa configurável do processo de locação.",
        groupName: "Locação",
        order: index,
        active: true,
      },
    });
  }

  const senhaHash = await bcrypt.hash(senha, 12);

  const administrador = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: nome,
      email,
      passwordHash: senhaHash,
      departmentId: departamento.id,
      roleId: cargo.id,
    },
  });

  console.log("Configuração inicial concluída!");
  console.log("Departamento:", departamento.name);
  console.log("Cargo:", cargo.name);
  console.log("Permissões:", permissoes.length);
  console.log("Administrador:", administrador.email);
}

main()
  .catch((error) => {
    console.error("Erro na configuração inicial:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
