# Banco de dados

O schema Prisma inicial está em `backend/prisma/schema.prisma`.
Ele cobre usuários e permissões, clientes, imóveis, contratos, agenda, processos,
fases, tarefas, histórico, ocorrências, garantias, seguros, manutenções, financeiro,
documentos, feriados, eventos, auditoria, integrações e notificações.

Antes da primeira migration em produção, revisar cardinalidades, política de exclusão,
retenção de documentos e requisitos de auditoria com a administração.
