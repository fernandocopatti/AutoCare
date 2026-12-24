# Integração Supabase: etapa inicial

1. Crie um projeto Supabase próprio.
2. Execute `schema.sql` no SQL Editor, em projeto novo.
3. Copie `config.example.js` para `config.js` e preencha a URL e a chave **publicável**. Nunca inclua `service_role` no navegador.
4. Sirva a pasta por HTTPS ou localhost; abra `supabase/auth.html` e teste cadastro, confirmação de e-mail, entrada e saída.
5. Provisione administradores somente por processo seguro, fora do navegador, após verificar identidade. Não há interface pública para isso.
6. Teste RLS com duas contas: uma não deve ler, alterar ou apagar veículos, abastecimentos e manutenções da outra. Teste que usuários comuns não podem inserir em `app_admins` ou aprovar estabelecimentos.

## Limitações importantes
O Auth é funcional **após configurar o projeto**, mas ainda está separado do aplicativo legado. O `index.html` antigo não está integrado à sessão Supabase, nem suas entidades locais migradas. Não publique o legado. As políticas cobrem apenas as tabelas criadas aqui. Aprovação de estabelecimentos, vínculo de funcionários, sincronização offline, upload de fotos, backup e conversão Android requerem backend e testes adicionais.
