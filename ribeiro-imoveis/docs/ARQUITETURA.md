# Arquitetura

Monorepo npm com frontend React/Vite e backend Express/TypeScript independentes.
A comunicação entre camadas ocorre por API REST. PostgreSQL é a fonte de verdade,
com Prisma como ORM. Arquivos enviados devem ser armazenados em serviço privado,
nunca diretamente em diretório público do frontend.

## Limites
- Frontend: apresentação, validação de formulário e chamadas HTTP.
- Backend: autenticação, autorização, regras de negócio, auditoria e persistência.
- Banco: integridade referencial e armazenamento relacional.
- Integrações: adaptadores isolados no backend, ativados somente com documentação
  e credenciais oficiais.
