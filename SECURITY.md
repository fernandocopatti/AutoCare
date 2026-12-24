# Segurança - etapa 1 (mitigações temporárias)

Esta versão **NÃO está pronta para produção**.

## Alterações efetivas
- Bloqueio de cadastro, login e entrada em perfis administrador, oficina e lavagem no fluxo principal.
- Sessões persistidas de perfis privilegiados deixam de ser restauradas no fluxo revisado.
- Login Google não interpreta mais JWT sem validação.
- Entrada por biometria desativada enquanto não houver verificação confiável.
- Aviso visível de ambiente de testes.

## Riscos ainda abertos
- PIN do proprietário usa hash fraco e armazenamento local acessível ao JavaScript.
- Código e dados no cliente podem ser modificados; os bloqueios não substituem autorização no servidor.
- Funções internas antigas de administração permanecem no código, mas não devem ser expostas em produção.
- Backup GitHub/Gist e sincronização existentes precisam de revisão de credenciais e isolamento.
- Nenhuma política RLS, Supabase Auth, SQLite criptografado ou autenticação offline segura foi implantada.

## Antes de publicar
Implementar Supabase Auth com validação de sessão e RLS por proprietário e estabelecimento; atribuição de admin exclusivamente via backend; substituir o PIN local por desbloqueio nativo protegido; remover mecanismos antigos de autenticação e testar autorização negativa com duas contas.
