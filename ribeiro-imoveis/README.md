# Ribeiro Imóveis — Sistema administrativo

Monorepo com frontend React + TypeScript + Vite e backend Node.js + Express + TypeScript, usando PostgreSQL e Prisma.

## Funcionalidades desta versão

- Login individual, JWT e consulta da sessão autenticada.
- Revalidação do usuário e das permissões no banco a cada requisição.
- Perfis, permissões e departamentos.
- Dashboard com indicadores calculados a partir dos registros reais.
- Cadastro e edição de clientes e imóveis, com arquivamento lógico.
- Contratos, agendamentos com visualização semanal, bloqueio de conflitos por imóvel/responsável e vínculo de proprietários aos imóveis.
- Processos de locação, fases F1–F13 configuráveis, tarefas e ocorrências.
- Registro manual da visita realizada e da entrega das chaves.
- Cálculo do SLA em horas úteis: expediente de segunda a sexta, das 08h às 18h; verde até 36h, amarelo acima de 36h até 48h e vermelho acima de 48h.
- Garantias locatícias, seguros incêndio e manutenções.
- Lançamentos financeiros e relatório com exportação CSV.
- Upload, download e exclusão de documentos com limite de 15 MB.
- Notificações internas para atribuições e histórico de auditoria.

## Requisitos

- Node.js 20 ou superior
- npm
- PostgreSQL 16 ou superior
- Banco `ribeiro_imoveis` criado

## Configuração inicial

1. Copie `backend/.env.example` para `backend/.env`.
2. Preencha `DATABASE_URL`, `JWT_SECRET`, `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`.
3. Use uma senha forte e única. Nunca envie `.env` para o GitHub.
4. Na raiz do projeto, execute:

```bash
npm install
npm run db:generate -w backend
npm run db:migrate -w backend
npm run db:seed -w backend
npm run dev
```

5. Abra `http://localhost:5173`.
6. A API fica em `http://localhost:3333/api`; verifique `http://localhost:3333/api/health`.

## Verificações

```bash
npm run typecheck
npm run build
```

## Observações importantes

- O seed cria as fases F1–F13 com títulos genéricos. Ajuste os nomes em Configurações conforme o fluxo operacional oficial da Ribeiro Imóveis. Não foram inventados nomes para etapas cujo conteúdo não constava na documentação recebida.
- O armazenamento de documentos desta versão é local e privado no backend (`backend/storage/documents`). Em produção, configure volume persistente, permissões restritas e backups protegidos.
- A aplicação ainda precisa de testes de homologação com usuários da imobiliária, revisão de segurança e configuração de produção antes de receber dados reais.
- Integrações externas (Vista, Loft, Rede Vistorias, CredPago e Superlógica) e Ribeiro IA permanecem desativadas, aguardando documentação e credenciais oficiais.
- Não há sincronização externa nem chamadas de IA nesta versão.

## Estrutura

```text
backend/
  prisma/
  src/
    config/
    middlewares/
    modules/
    routes/
frontend/
  src/
    layouts/
    pages/
    services/
    styles/
docs/
```
