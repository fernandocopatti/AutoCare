# AutoCare V7 consolidada | versão de homologação

## Entrega
- `index.html` único, interface AutoCare azul/branco inspirada no layout original.
- `js/app-v7.js`: **um único cliente Supabase**, login, cadastro, logout, restauração de sessão, veículos, manutenções, abastecimentos, totais e nome de exibição.
- `css/styles.css`: layout responsivo; `css/styles-legacy-reference.css` preserva o CSS anterior.
- `referencias/app-original-nao-ativar.js` e `referencias/rodagem-original.html`: cópias de referência do legado, **não carregadas** na V7.
- `supabase/schema-original-NAO-REEXECUTAR.sql`: documentação da estrutura existente, não execute novamente.

## Instalação
1. Faça backup da branch que passou nos testes V6 e dos dados Supabase.
2. Crie a branch `v7-consolidacao-teste`.
3. Copie `index.html`, `css/styles.css` e `js/app-v7.js` mantendo os caminhos.
4. Copie `supabase/config.example.js` para `supabase/config.js` e **preencha localmente** com URL base e chave publicável; não coloque segredos no repositório.
5. Publique a branch de testes pelo GitHub Pages; use contas e veículos fictícios.
6. **Não carregue** `js/app.js`, `supabase-auth-main.js`, `supabase-veiculos-v5.js` ou `supabase-historicos-v6.js` na mesma página. O novo módulo substitui esses fluxos de teste.

## Atenção à fidelidade
O HTML original completo (`index 5.html`) não estava disponível como arquivo binário local nesta execução, embora seu conteúdo tenha sido lido na conversa. Por isso, esta V7 é uma **reconstrução consolidada da experiência do proprietário**, não uma fusão byte a byte de todas as telas legadas. O código original foi preservado como referência; oficinas, lavagens, agendamentos, backup GitHub, importação de PDF, OCR, biometria e admin ainda **não estão operacionais**.

## Dados
- Os registros já existentes em `vehicles`, `maintenance` e `fuel_entries` são consultados sem migração destrutiva.
- Dados do `localStorage` antigo **não são importados automaticamente**.
- Excluir veículo pode apagar históricos por `ON DELETE CASCADE`. Testar apenas com dados fictícios.
- Perfil usa `public.profiles` com `display_name`.

## Checklist de homologação
- [ ] Login, cadastro, confirmação, logout e restauração de sessão.
- [ ] Veículos: listar, criar, editar e excluir, refletindo no banco.
- [ ] Manutenções: criar, editar, excluir e consultar por veículo.
- [ ] Abastecimentos: criar, editar, excluir e consultar por veículo.
- [ ] Resumo financeiro: somas corretas por veículo.
- [ ] Troca de conta: nenhum dado anterior visível.
- [ ] RLS: tentar SELECT/INSERT/UPDATE/DELETE em dados de outra conta por API autenticada, além de conferir a interface.
- [ ] Testes mobile, acessibilidade e rede indisponível.
- [ ] Investigar aviso de site perigoso antes de usar credenciais reais.

## Pendências finais
- Reintegração dos fluxos de oficinas/lavagens/agendamentos com autorização no servidor.
- Backup/migração de dados locais e sincronização offline.
- Recuperar recursos Rodagem, OCR e documentos com backend seguro.
- Android e publicação; **personalização de e-mails somente na etapa final**, conforme combinado.

## Validação nesta entrega
- Verificação estática dos arquivos e sintaxe JS realizada.
- Não foi possível executar contra o banco real nem testar navegação em navegador com login; não considerar homologada para produção.
