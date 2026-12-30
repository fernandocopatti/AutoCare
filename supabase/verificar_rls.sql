-- Diagnóstico de leitura, sem alterar dados. Execute no SQL Editor.
select tablename, rowsecurity from pg_tables where schemaname='public' and tablename in ('vehicles','maintenance','fuel_entries');
select tablename, policyname, cmd, roles, qual, with_check from pg_policies where schemaname='public' and tablename in ('vehicles','maintenance','fuel_entries') order by tablename,cmd;
-- Teste negativo REAL: criar dois usuários via Auth e tentar acessar registros da outra conta via API autenticada.
-- Não execute operações de gravação no SQL Editor como teste de RLS, pois ele usa privilégios elevados.
