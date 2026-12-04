import { Router, raw } from "express";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../../config/database.js";
import { autenticar } from "../../middlewares/auth.middleware.js";
import { exigirPermissao } from "../../middlewares/permission.middleware.js";
import { buildProcessSla } from "../processes/business-time.js";

const router = Router();
const db = prisma as any;

const id = z.string().min(1);
const nullableText = z.string().trim().optional().nullable();
const date = z.coerce.date().optional().nullable();
const money = z.coerce.number().finite().nonnegative();
const integer = z.coerce.number().int().nonnegative().optional().nullable();

const schemas: Record<string, z.ZodTypeAny> = {
  clients: z.object({
    fullName: z.string().trim().min(2),
    document: nullableText,
    email: z.string().email().optional().nullable().or(z.literal("")),
    phone: nullableText,
    whatsapp: nullableText,
    birthDate: date,
    type: z.enum(["OWNER", "TENANT", "APPLICANT", "FINANCIAL_RESPONSIBLE", "OTHER"]),
    address: nullableText,
    notes: nullableText,
  }),
  properties: z.object({
    code: z.string().trim().min(1),
    type: z.enum(["HOUSE", "APARTMENT", "COMMERCIAL", "LAND", "RURAL", "OTHER"]),
    status: z.enum(["AVAILABLE", "RESERVED", "RENTAL_PROCESS", "RENTED", "INACTIVE"]).optional(),
    street: z.string().trim().min(2),
    number: nullableText,
    complement: nullableText,
    neighborhood: z.string().trim().min(2),
    city: z.string().trim().min(2).optional(),
    state: z.string().trim().length(2).optional(),
    postalCode: nullableText,
    bedrooms: integer,
    bathrooms: integer,
    parkingSpaces: integer,
    builtArea: z.coerce.number().nonnegative().optional().nullable(),
    totalArea: z.coerce.number().nonnegative().optional().nullable(),
    rentAmount: money,
    condominiumAmount: money.optional().nullable(),
    iptuAmount: money.optional().nullable(),
    notes: nullableText,
    ownerIds: z.array(id).optional(),
  }),
  contracts: z.object({
    number: z.string().trim().min(1),
    propertyId: id,
    ownerId: id,
    tenantId: id,
    status: z.enum(["DRAFT", "PENDING_SIGNATURE", "ACTIVE", "ENDED", "CANCELED"]).optional(),
    startDate: date,
    endDate: date,
    rentAmount: money,
    dueDay: z.coerce.number().int().min(1).max(31).optional().nullable(),
    adjustmentIndex: nullableText,
    notes: nullableText,
  }),
  appointments: z.object({
    propertyId: id,
    clientId: id,
    assigneeId: id,
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    status: z.enum(["SCHEDULED", "CONFIRMED", "COMPLETED", "CANCELED", "RESCHEDULED"]).optional(),
    result: nullableText,
    notes: nullableText,
  }),
  financial: z.object({
    description: z.string().trim().min(2),
    category: z.string().trim().min(1),
    type: z.enum(["INCOME", "EXPENSE"]),
    amount: money,
    competenceAt: z.coerce.date(),
    dueAt: z.coerce.date(),
    paidAt: date,
    paymentMethod: nullableText,
    status: z.enum(["PENDING", "RECEIVED", "PAID", "OVERDUE", "CANCELED"]).optional(),
    contractId: id.optional().nullable(),
    notes: nullableText,
  }),
  processes: z.object({
    propertyId: id,
    tenantId: id,
    appointmentId: id.optional().nullable(),
    contractId: id.optional().nullable(),
    status: z.enum(["IN_PROGRESS", "COMPLETED", "CANCELED", "ON_HOLD"]).optional(),
    visitCompletedAt: date,
    keysDeliveredAt: date,
    currentPhaseCode: nullableText,
  }),
  tasks: z.object({
    processId: id,
    phaseId: id,
    title: z.string().trim().min(2),
    description: nullableText,
    departmentId: id.optional().nullable(),
    assigneeId: id.optional().nullable(),
    status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "NOT_APPLICABLE", "BLOCKED"]).optional(),
    startedAt: date,
    completedAt: date,
    dueAt: date,
    notes: nullableText,
  }),
  occurrences: z.object({
    processId: id,
    title: z.string().trim().min(2),
    reason: z.string().trim().min(2),
    description: z.string().trim().min(2),
    departmentId: id.optional().nullable(),
    assigneeId: id.optional().nullable(),
    status: z.enum(["OPEN", "RESOLVED"]).optional(),
    resolvedAt: date,
  }),
  maintenances: z.object({
    propertyId: id.optional().nullable(),
    processId: id.optional().nullable(),
    description: z.string().trim().min(2),
    assigneeId: id.optional().nullable(),
    dueAt: date,
    status: z.string().trim().min(1),
    notes: nullableText,
  }),
  guarantees: z.object({
    processId: id.optional().nullable(),
    contractId: id.optional().nullable(),
    provider: z.enum(["LOFT", "CREDPAGO", "PORTO_SEGURO", "TOKIO_MARINE", "OTHER"]),
    modality: z.string().trim().min(1),
    amount: money.optional().nullable(),
    reference: nullableText,
    validFrom: date,
    validUntil: date,
    status: z.string().trim().min(1),
    notes: nullableText,
  }),
  insurances: z.object({
    processId: id.optional().nullable(),
    contractId: id.optional().nullable(),
    provider: z.enum(["YELUM", "PORTO_SEGURO", "OTHER"]),
    amount: money.optional().nullable(),
    policyNumber: nullableText,
    validFrom: date,
    validUntil: date,
    notes: nullableText,
  }),
  holidays: z.object({
    date: z.coerce.date(),
    name: z.string().trim().min(2),
    scope: z.string().trim().min(1),
    active: z.boolean().optional(),
  }),
};

type ResourceConfig = {
  path: string;
  delegate: string;
  permission: string;
  search: string[];
  archive?: boolean;
  include?: Record<string, unknown>;
};
const resources: ResourceConfig[] = [
  { path: "clients", delegate: "client", permission: "clients.manage", search: ["fullName", "document", "email", "phone"], archive: true },
  { path: "properties", delegate: "property", permission: "properties.manage", search: ["code", "street", "neighborhood", "city"], archive: true, include: { owners: { include: { client: { select: { id: true, fullName: true } } } } } },
  { path: "contracts", delegate: "contract", permission: "contracts.manage", search: ["number"], include: { property: true, owner: true, tenant: true } },
  { path: "appointments", delegate: "appointment", permission: "appointments.manage", search: ["result", "notes"], include: { property: true, client: true, assignee: { select: { id: true, name: true, email: true } } } },
  { path: "financial", delegate: "financialEntry", permission: "finance.manage", search: ["description", "category"], include: { contract: { select: { id: true, number: true } } } },
  { path: "processes", delegate: "rentalProcess", permission: "processes.manage", search: ["currentPhaseCode"], include: { property: true, tenant: true, tasks: { include: { phase: true, assignee: { select: { id: true, name: true } } } }, occurrences: true } },
  { path: "tasks", delegate: "processTask", permission: "processes.manage", search: ["title", "description"], include: { phase: true, assignee: { select: { id: true, name: true } }, process: { select: { id: true, status: true } } } },
  { path: "occurrences", delegate: "occurrence", permission: "processes.manage", search: ["title", "reason", "description"], include: { assignee: { select: { id: true, name: true } }, process: { select: { id: true } } } },
  { path: "maintenances", delegate: "maintenance", permission: "properties.manage", search: ["description", "status"], include: { property: true, process: true } },
  { path: "guarantees", delegate: "guarantee", permission: "contracts.manage", search: ["reference", "modality", "status"], include: { contract: true, process: true } },
  { path: "insurances", delegate: "fireInsurance", permission: "contracts.manage", search: ["policyNumber"], include: { contract: true, process: true } },
  { path: "holidays", delegate: "holiday", permission: "settings.manage", search: ["name", "scope"] },
] as const;

function cleanData(data: Record<string, unknown>) {
  const output = { ...data };
  for (const [key, value] of Object.entries(output)) {
    if (value === "") output[key] = null;
  }
  return output;
}

function validateVisitSlot(startsAt: Date, endsAt: Date) {
  const durationMinutes = (endsAt.getTime() - startsAt.getTime()) / 60_000;
  if (durationMinutes < 30 || durationMinutes > 45) return "A visita deve durar entre 30 e 45 minutos.";
  const localStart = new Date(startsAt.getTime() - 3 * 60 * 60 * 1000);
  const localEnd = new Date(endsAt.getTime() - 3 * 60 * 60 * 1000);
  const weekday = localStart.getUTCDay();
  if (weekday === 0 || weekday === 6) return "As visitas devem ser agendadas de segunda a sexta-feira.";
  const startMinute = localStart.getUTCHours() * 60 + localStart.getUTCMinutes();
  const endMinute = localEnd.getUTCHours() * 60 + localEnd.getUTCMinutes();
  const morning = startMinute >= 9 * 60 + 30 && endMinute <= 11 * 60 + 30;
  const afternoon = startMinute >= 13 * 60 + 30 && endMinute <= 17 * 60 + 30;
  if (!morning && !afternoon) return "Horários de visita: 09h30–11h30 ou 13h30–17h30.";
  return null;
}

async function audit(req: any, entity: string, entityId: string, action: string, before?: unknown, after?: unknown) {
  if (!req.usuario?.sub) return;
  await db.auditLog.create({
    data: {
      actorId: req.usuario.sub,
      entity,
      entityId,
      action,
      before: before ?? undefined,
      after: after ?? undefined,
      ipAddress: req.ip,
      userAgent: req.get("user-agent") ?? null,
    },
  }).catch((error: unknown) => console.error("Falha ao registrar auditoria:", error));
}

async function notifyUser(userId: string | null | undefined, title: string, message: string) {
  if (!userId) return;
  await db.notification.create({ data: { userId, title, message } })
    .catch((error: unknown) => console.error("Falha ao criar notificação:", error));
}

for (const resource of resources) {
  const schema = schemas[resource.path] as z.AnyZodObject;
  const permission = exigirPermissao(resource.permission);
  const base = `/${resource.path}`;

  router.get(base, autenticar, permission, async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20));
      const q = String(req.query.q ?? "").trim();
      const where: Record<string, unknown> = {};
      if (resource.archive) where.archivedAt = null;
      if (q && resource.search.length) {
        where.OR = resource.search.map((field) => ({ [field]: { contains: q, mode: "insensitive" } }));
      }
      const delegate = db[resource.delegate];
      const [items, total] = await Promise.all([
        delegate.findMany({
          where,
          include: "include" in resource ? resource.include : undefined,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        delegate.count({ where }),
      ]);
      if (resource.path === "processes") {
        const holidayRows = await db.holiday.findMany({ where: { active: true }, select: { date: true } });
        const holidays = new Set<string>(holidayRows.map((holiday: { date: Date }) =>
          holiday.date.toISOString().slice(0, 10)
        ));
        const withSla = items.map((item: any) => ({
          ...item,
          sla: buildProcessSla(item.visitCompletedAt, item.keysDeliveredAt, holidays),
        }));
        return res.json({ items: withSla, pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) } });
      }
      return res.json({ items, pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) } });
    } catch (error) { return next(error); }
  });

  router.post(base, autenticar, permission, async (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Dados inválidos.", errors: parsed.error.flatten().fieldErrors });
    try {
      if (resource.path === "appointments") {
        const startsAt = parsed.data.startsAt as Date;
        const endsAt = parsed.data.endsAt as Date;
        if (endsAt <= startsAt) return res.status(400).json({ message: "O horário final deve ser posterior ao inicial." });
        const slotError = validateVisitSlot(startsAt, endsAt);
        if (slotError) return res.status(400).json({ message: slotError });
        const conflict = await db.appointment.findFirst({
          where: {
            status: { notIn: ["CANCELED", "RESCHEDULED"] },
            startsAt: { lt: endsAt }, endsAt: { gt: startsAt },
            OR: [{ assigneeId: parsed.data.assigneeId }, { propertyId: parsed.data.propertyId }],
          },
        });
        if (conflict) return res.status(409).json({ message: "Já existe um agendamento conflitante para o responsável ou imóvel neste horário." });
      }
      const createData = cleanData(parsed.data);
      const ownerIds = resource.path === "properties" ? (createData.ownerIds as string[] | undefined) : undefined;
      delete createData.ownerIds;
      if (ownerIds?.length) {
        const owners = await db.client.findMany({ where: { id: { in: ownerIds }, type: "OWNER" }, select: { id: true } });
        if (owners.length !== ownerIds.length) return res.status(400).json({ message: "Selecione apenas clientes cadastrados como proprietários." });
      }
      const created = await db[resource.delegate].create({ data: createData, include: "include" in resource ? resource.include : undefined });
      if (ownerIds?.length) {
        await db.propertyOwner.createMany({ data: ownerIds.map((clientId) => ({ propertyId: created.id, clientId })) });
      }
      await audit(req, resource.path, created.id, "CREATE", undefined, created);
      if (resource.path === "appointments") await notifyUser(created.assigneeId, "Novo agendamento", "Um agendamento foi atribuído a você.");
      if (resource.path === "tasks") await notifyUser(created.assigneeId, "Nova tarefa", `Uma tarefa foi atribuída a você: ${created.title}.`);
      if (resource.path === "occurrences") await notifyUser(created.assigneeId, "Nova ocorrência", `Uma ocorrência foi atribuída a você: ${created.title}.`);
      return res.status(201).json({ item: created });
    } catch (error) { return next(error); }
  });

  router.patch(`${base}/:id`, autenticar, permission, async (req, res, next) => {
    const parsed = schema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Dados inválidos.", errors: parsed.error.flatten().fieldErrors });
    try {
      const delegate = db[resource.delegate];
      const before = await delegate.findUnique({ where: { id: req.params.id } });
      if (!before || (resource.archive && before.archivedAt)) return res.status(404).json({ message: "Registro não encontrado." });
      if (resource.path === "appointments") {
        const startsAt = parsed.data.startsAt ?? before.startsAt;
        const endsAt = parsed.data.endsAt ?? before.endsAt;
        if (endsAt <= startsAt) return res.status(400).json({ message: "O horário final deve ser posterior ao inicial." });
        const slotError = validateVisitSlot(startsAt, endsAt);
        if (slotError) return res.status(400).json({ message: slotError });
        const assigneeId = parsed.data.assigneeId ?? before.assigneeId;
        const propertyId = parsed.data.propertyId ?? before.propertyId;
        const conflict = await db.appointment.findFirst({
          where: {
            id: { not: req.params.id },
            status: { notIn: ["CANCELED", "RESCHEDULED"] },
            startsAt: { lt: endsAt }, endsAt: { gt: startsAt },
            OR: [{ assigneeId }, { propertyId }],
          },
        });
        if (conflict) return res.status(409).json({ message: "Já existe um agendamento conflitante para o responsável ou imóvel neste horário." });
      }
      const updateData = cleanData(parsed.data);
      const ownerIds = resource.path === "properties" && Object.prototype.hasOwnProperty.call(updateData, "ownerIds")
        ? updateData.ownerIds as string[] : undefined;
      delete updateData.ownerIds;
      if (ownerIds) {
        const owners = await db.client.findMany({ where: { id: { in: ownerIds }, type: "OWNER" }, select: { id: true } });
        if (owners.length !== ownerIds.length) return res.status(400).json({ message: "Selecione apenas clientes cadastrados como proprietários." });
      }
      const updated = await delegate.update({ where: { id: req.params.id }, data: updateData, include: "include" in resource ? resource.include : undefined });
      if (ownerIds) {
        await db.propertyOwner.deleteMany({ where: { propertyId: updated.id } });
        if (ownerIds.length) await db.propertyOwner.createMany({ data: ownerIds.map((clientId) => ({ propertyId: updated.id, clientId })) });
      }
      if (resource.path === "tasks" && parsed.data.status && parsed.data.status !== before.status) {
        await db.taskHistory.create({
          data: {
            taskId: updated.id,
            actorId: req.usuario!.sub,
            action: "STATUS_CHANGED",
            oldValue: { status: before.status },
            newValue: { status: updated.status },
          },
        });
      }
      await audit(req, resource.path, updated.id, "UPDATE", before, updated);
      if (resource.path === "tasks" && parsed.data.status && parsed.data.status !== before.status) {
        await notifyUser(updated.assigneeId, "Tarefa atualizada", `A tarefa "${updated.title}" teve seu status alterado para ${updated.status}.`);
      }
      return res.json({ item: updated });
    } catch (error) { return next(error); }
  });

  if (resource.archive) {
    router.delete(`${base}/:id`, autenticar, permission, async (req, res, next) => {
      try {
        const before = await db[resource.delegate].findUnique({ where: { id: req.params.id } });
        if (!before || before.archivedAt) return res.status(404).json({ message: "Registro não encontrado." });
        const updated = await db[resource.delegate].update({ where: { id: req.params.id }, data: { archivedAt: new Date() } });
        await audit(req, resource.path, updated.id, "ARCHIVE", before, updated);
        return res.json({ message: "Registro arquivado." });
      } catch (error) { return next(error); }
    });
  }
}


router.get("/process-phases", autenticar, exigirPermissao("processes.manage"), async (_req, res, next) => {
  try {
    const items = await db.processPhase.findMany({ where: { active: true }, orderBy: { order: "asc" } });
    return res.json({ items });
  } catch (error) { return next(error); }
});

router.patch("/process-phases/:id", autenticar, exigirPermissao("settings.manage"), async (req, res, next) => {
  const schema = z.object({
    title: z.string().trim().min(2).optional(),
    description: nullableText,
    groupName: z.string().trim().min(1).optional(),
    order: z.coerce.number().int().positive().optional(),
    active: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dados inválidos.", errors: parsed.error.flatten().fieldErrors });
  try {
    const before = await db.processPhase.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ message: "Fase não encontrada." });
    const item = await db.processPhase.update({ where: { id: req.params.id }, data: parsed.data });
    await audit(req, "processPhases", item.id, "UPDATE", before, item);
    return res.json({ item });
  } catch (error) { return next(error); }
});


router.post("/processes/:id/register-visit", autenticar, exigirPermissao("processes.manage"), async (req, res, next) => {
  try {
    const process = await db.rentalProcess.findUnique({ where: { id: req.params.id } });
    if (!process) return res.status(404).json({ message: "Processo não encontrado." });
    if (process.visitCompletedAt) return res.status(409).json({ message: "A visita já foi registrada neste processo." });
    const now = new Date();
    const updated = await db.rentalProcess.update({ where: { id: process.id }, data: { visitCompletedAt: now } });
    await db.processEvent.create({ data: { processId: process.id, actorId: req.usuario!.sub, eventType: "VISIT_COMPLETED", description: "Visita realizada registrada manualmente.", metadata: { at: now.toISOString() } } });
    await audit(req, "processes", process.id, "REGISTER_VISIT", process, updated);
    return res.json({ item: updated, message: "Visita realizada registrada." });
  } catch (error) { return next(error); }
});

router.post("/processes/:id/register-keys", autenticar, exigirPermissao("processes.manage"), async (req, res, next) => {
  try {
    const process = await db.rentalProcess.findUnique({ where: { id: req.params.id } });
    if (!process) return res.status(404).json({ message: "Processo não encontrado." });
    if (!process.visitCompletedAt) return res.status(409).json({ message: "Registre a visita realizada antes da entrega das chaves." });
    if (process.keysDeliveredAt) return res.status(409).json({ message: "A entrega das chaves já foi registrada." });
    const now = new Date();
    const updated = await db.rentalProcess.update({ where: { id: process.id }, data: { keysDeliveredAt: now, status: "COMPLETED" } });
    await db.processEvent.create({ data: { processId: process.id, actorId: req.usuario!.sub, eventType: "KEYS_DELIVERED", description: "Entrega das chaves registrada manualmente.", metadata: { at: now.toISOString() } } });
    await audit(req, "processes", process.id, "REGISTER_KEYS", process, updated);
    return res.json({ item: updated, message: "Entrega das chaves registrada." });
  } catch (error) { return next(error); }
});


const documentStorage = path.resolve(process.cwd(), "storage", "documents");
const allowedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

router.get("/documents", autenticar, exigirPermissao("documents.manage"), async (req, res, next) => {
  try {
    const q = String(req.query.q ?? "").trim();
    const where = q ? { fileName: { contains: q, mode: "insensitive" } } : {};
    const rows = await db.document.findMany({ where, orderBy: { uploadedAt: "desc" }, take: 100 });
    const items = rows.map((item: any) => ({ ...item, sizeBytes: Number(item.sizeBytes) }));
    return res.json({ items });
  } catch (error) { return next(error); }
});

router.post("/documents", autenticar, exigirPermissao("documents.manage"), raw({ type: "*/*", limit: "15mb" }), async (req, res, next) => {
  try {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ message: "Envie um arquivo válido." });
    const mimeType = String(req.headers["content-type"] ?? "").split(";")[0];
    if (!allowedMimeTypes.has(mimeType)) return res.status(415).json({ message: "Tipo de arquivo não permitido. Envie PDF, JPG, PNG, DOC, DOCX, XLS ou XLSX." });
    let originalName = String(req.headers["x-file-name"] ?? "documento").slice(0, 540);
    try { originalName = decodeURIComponent(originalName); } catch { /* mantém o nome recebido */ }
    originalName = path.basename(originalName).slice(0, 180);
    const extension = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, "");
    const storageKey = `${randomUUID()}${extension}`;
    await mkdir(documentStorage, { recursive: true });
    await writeFile(path.join(documentStorage, storageKey), req.body, { flag: "wx" });
    const propertyId = req.headers["x-property-id"] ? String(req.headers["x-property-id"]) : null;
    const contractId = req.headers["x-contract-id"] ? String(req.headers["x-contract-id"]) : null;
    const processId = req.headers["x-process-id"] ? String(req.headers["x-process-id"]) : null;
    const item = await db.document.create({
      data: {
        fileName: path.basename(originalName),
        storageKey,
        mimeType,
        sizeBytes: BigInt(req.body.length),
        propertyId,
        contractId,
        processId,
      },
    });
    await audit(req, "documents", item.id, "UPLOAD", undefined, { id: item.id, fileName: item.fileName, mimeType, sizeBytes: req.body.length });
    return res.status(201).json({ item: { ...item, sizeBytes: Number(item.sizeBytes) } });
  } catch (error) { return next(error); }
});

router.get("/documents/:id/download", autenticar, exigirPermissao("documents.manage"), async (req, res, next) => {
  try {
    const item = await db.document.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: "Documento não encontrado." });
    const file = await readFile(path.join(documentStorage, path.basename(item.storageKey)));
    res.setHeader("Content-Type", item.mimeType);
    res.setHeader("Content-Length", file.length);
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(item.fileName)}`);
    return res.send(file);
  } catch (error) { return next(error); }
});

router.delete("/documents/:id", autenticar, exigirPermissao("documents.manage"), async (req, res, next) => {
  try {
    const item = await db.document.findUnique({ where: { id: req.params.id } });
    if (!item) return res.status(404).json({ message: "Documento não encontrado." });
    await unlink(path.join(documentStorage, path.basename(item.storageKey))).catch(() => undefined);
    await db.document.delete({ where: { id: item.id } });
    await audit(req, "documents", item.id, "DELETE", { id: item.id, fileName: item.fileName });
    return res.json({ message: "Documento removido." });
  } catch (error) { return next(error); }
});


router.get("/reports/overview", autenticar, exigirPermissao("reports.view"), async (_req, res, next) => {
  try {
    const [properties, activeContracts, processes, upcomingAppointments, pendingFinance, overdueFinance, openOccurrences] = await Promise.all([
      db.property.count({ where: { archivedAt: null } }),
      db.contract.count({ where: { status: "ACTIVE" } }),
      db.rentalProcess.count({ where: { status: "IN_PROGRESS" } }),
      db.appointment.count({ where: { startsAt: { gte: new Date() }, status: { in: ["SCHEDULED", "CONFIRMED"] } } }),
      db.financialEntry.aggregate({ where: { status: "PENDING" }, _sum: { amount: true } }),
      db.financialEntry.count({ where: { status: "OVERDUE" } }),
      db.occurrence.count({ where: { status: "OPEN" } }),
    ]);
    return res.json({ properties, activeContracts, processes, upcomingAppointments, pendingFinancialAmount: pendingFinance._sum.amount ?? 0, overdueFinancialEntries: overdueFinance, openOccurrences });
  } catch (error) { return next(error); }
});

router.get("/reports/financial", autenticar, exigirPermissao("reports.view"), async (_req, res, next) => {
  try {
    const items = await db.financialEntry.findMany({
      select: { description: true, category: true, type: true, amount: true, dueAt: true, status: true },
      orderBy: { dueAt: "desc" },
      take: 100,
    });
    return res.json({ items });
  } catch (error) { return next(error); }
});

// Dashboard com indicadores reais
router.get("/dashboard/summary", autenticar, exigirPermissao("dashboard.view"), async (_req, res, next) => {
  try {
    const [properties, activeContracts, processes, appointments, pendingFinance, overdueFinance, openOccurrences] = await Promise.all([
      db.property.count({ where: { archivedAt: null } }),
      db.contract.count({ where: { status: "ACTIVE" } }),
      db.rentalProcess.count({ where: { status: "IN_PROGRESS" } }),
      db.appointment.count({ where: { startsAt: { gte: new Date() }, status: { in: ["SCHEDULED", "CONFIRMED"] } } }),
      db.financialEntry.aggregate({ where: { status: "PENDING" }, _sum: { amount: true } }),
      db.financialEntry.count({ where: { status: "OVERDUE" } }),
      db.occurrence.count({ where: { status: "OPEN" } }),
    ]);
    return res.json({
      properties,
      activeContracts,
      processes,
      upcomingAppointments: appointments,
      pendingFinancialAmount: pendingFinance._sum.amount ?? 0,
      overdueFinancialEntries: overdueFinance,
      openOccurrences,
    });
  } catch (error) { return next(error); }
});

// Cadastro e administração de usuários. Senhas nunca são retornadas.
router.get("/users", autenticar, exigirPermissao("users.manage"), async (_req, res, next) => {
  try {
    const users = await db.user.findMany({
      select: { id: true, name: true, email: true, position: true, status: true, lastAccessAt: true, createdAt: true, role: { select: { id: true, name: true } }, department: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    });
    return res.json({ items: users });
  } catch (error) { return next(error); }
});

router.post("/users", autenticar, exigirPermissao("users.manage"), async (req, res, next) => {
  const schema = z.object({
    name: z.string().trim().min(2),
    email: z.string().email().transform((v) => v.trim().toLowerCase()),
    password: z.string().min(12),
    position: nullableText,
    status: z.enum(["ACTIVE", "INACTIVE", "BLOCKED"]).optional(),
    roleId: id,
    departmentId: id.optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dados inválidos.", errors: parsed.error.flatten().fieldErrors });
  try {
    const { password, ...data } = parsed.data;
    const created = await db.user.create({
      data: { ...cleanData(data), passwordHash: await bcrypt.hash(password, 12) },
      select: { id: true, name: true, email: true, position: true, status: true, role: { select: { id: true, name: true } }, department: { select: { id: true, name: true } } },
    });
    await audit(req, "users", created.id, "CREATE", undefined, created);
    return res.status(201).json({ item: created });
  } catch (error) { return next(error); }
});


router.patch("/users/:id", autenticar, exigirPermissao("users.manage"), async (req, res, next) => {
  const schema = z.object({
    name: z.string().trim().min(2).optional(),
    email: z.string().email().transform((v) => v.trim().toLowerCase()).optional(),
    password: z.string().min(12).optional(),
    position: nullableText,
    status: z.enum(["ACTIVE", "INACTIVE", "BLOCKED"]).optional(),
    roleId: id.optional(),
    departmentId: id.optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dados inválidos.", errors: parsed.error.flatten().fieldErrors });
  try {
    const { password, ...data } = parsed.data;
    const updated = await db.user.update({
      where: { id: req.params.id },
      data: { ...cleanData(data), ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) },
      select: { id: true, name: true, email: true, position: true, status: true, role: { select: { id: true, name: true } }, department: { select: { id: true, name: true } } },
    });
    await audit(req, "users", updated.id, "UPDATE", undefined, updated);
    return res.json({ item: updated });
  } catch (error) { return next(error); }
});


router.post("/roles", autenticar, exigirPermissao("users.manage"), async (req, res, next) => {
  const schema = z.object({
    name: z.string().trim().min(2),
    description: nullableText,
    permissionIds: z.array(id).default([]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dados inválidos.", errors: parsed.error.flatten().fieldErrors });
  try {
    const role = await db.role.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        permissions: { create: parsed.data.permissionIds.map((permissionId) => ({ permissionId })) },
      },
      include: { permissions: { include: { permission: true } } },
    });
    await audit(req, "roles", role.id, "CREATE", undefined, role);
    return res.status(201).json({ item: role });
  } catch (error) { return next(error); }
});

router.patch("/roles/:id", autenticar, exigirPermissao("users.manage"), async (req, res, next) => {
  const schema = z.object({
    name: z.string().trim().min(2).optional(),
    description: nullableText,
    permissionIds: z.array(id).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dados inválidos.", errors: parsed.error.flatten().fieldErrors });
  try {
    const before = await db.role.findUnique({ where: { id: req.params.id }, include: { permissions: true } });
    if (!before) return res.status(404).json({ message: "Perfil não encontrado." });
    const updated = await db.role.update({
      where: { id: req.params.id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        ...(parsed.data.permissionIds ? {
          permissions: {
            deleteMany: {},
            create: parsed.data.permissionIds.map((permissionId) => ({ permissionId })),
          },
        } : {}),
      },
      include: { permissions: { include: { permission: true } } },
    });
    await audit(req, "roles", updated.id, "UPDATE", before, updated);
    return res.json({ item: updated });
  } catch (error) { return next(error); }
});

router.post("/departments", autenticar, exigirPermissao("users.manage"), async (req, res, next) => {
  const schema = z.object({ name: z.string().trim().min(2) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Informe um nome válido para o departamento." });
  try {
    const item = await db.department.create({ data: parsed.data });
    await audit(req, "departments", item.id, "CREATE", undefined, item);
    return res.status(201).json({ item });
  } catch (error) { return next(error); }
});

router.patch("/departments/:id", autenticar, exigirPermissao("users.manage"), async (req, res, next) => {
  const schema = z.object({ name: z.string().trim().min(2).optional(), active: z.boolean().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dados inválidos." });
  try {
    const before = await db.department.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ message: "Departamento não encontrado." });
    const item = await db.department.update({ where: { id: req.params.id }, data: parsed.data });
    await audit(req, "departments", item.id, "UPDATE", before, item);
    return res.json({ item });
  } catch (error) { return next(error); }
});

router.get("/roles", autenticar, exigirPermissao("users.manage"), async (_req, res, next) => {
  try {
    const [roles, departments, permissions] = await Promise.all([
      db.role.findMany({ orderBy: { name: "asc" } }),
      db.department.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
      db.permission.findMany({ orderBy: { key: "asc" } }),
    ]);
    return res.json({ roles, departments, permissions });
  } catch (error) { return next(error); }
});


router.get("/audit", autenticar, exigirPermissao("audit.view"), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 50));
    const [items, total] = await Promise.all([
      db.auditLog.findMany({ include: { actor: { select: { id: true, name: true, email: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      db.auditLog.count(),
    ]);
    return res.json({ items, pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) } });
  } catch (error) { return next(error); }
});

router.get("/notifications", autenticar, async (req, res, next) => {
  try {
    const items = await db.notification.findMany({ where: { userId: req.usuario!.sub }, orderBy: { createdAt: "desc" }, take: 50 });
    return res.json({ items });
  } catch (error) { return next(error); }
});

router.patch("/notifications/:id/read", autenticar, async (req, res, next) => {
  try {
    const result = await db.notification.updateMany({ where: { id: req.params.id, userId: req.usuario!.sub, readAt: null }, data: { readAt: new Date() } });
    if (!result.count) return res.status(404).json({ message: "Notificação não encontrada ou já lida." });
    return res.json({ message: "Notificação marcada como lida." });
  } catch (error) { return next(error); }
});

export const managementRoutes = router;
