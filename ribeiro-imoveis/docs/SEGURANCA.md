# Segurança e homologação

## Implementado nesta versão
- Hash de senha com bcrypt.
- JWT com expiração configurável.
- Revalidação de usuário ativo e permissões atuais no banco em cada requisição.
- Middleware RBAC no backend.
- Validação de payloads com Zod.
- Helmet e CORS com origem configurada.
- Registro de auditoria para operações administrativas.
- Armazenamento de arquivos fora do diretório público, com limite de tamanho e lista de MIME types permitidos.
- `.env` ignorado pelo Git.

## Obrigatório antes de produção
- Configurar HTTPS e proxy reverso.
- Adicionar rate limiting persistente para login e endpoints sensíveis.
- Configurar política de senha, recuperação e troca de senha.
- Configurar backup automático e testar restauração do PostgreSQL e dos documentos.
- Usar armazenamento privado persistente para documentos.
- Revisar LGPD, retenção, base legal, consentimentos e política de acesso aos documentos.
- Revisar trilhas de auditoria e mascaramento de dados pessoais.
- Fazer testes de segurança, carga e homologação com a imobiliária.
- Rotacionar credenciais que tenham sido compartilhadas em chats, arquivos ou repositórios.

Esta versão é uma base funcional de desenvolvimento e homologação. Não deve ser considerada pronta para produção sem as verificações acima.
