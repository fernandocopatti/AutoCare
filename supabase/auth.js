import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cfg = window.AUTOCARE_SUPABASE;
const msg = document.getElementById('msg');
const show = t => { msg.textContent = t; };
if (!cfg || !/^https:\/\//.test(cfg.url) || cfg.url.includes('SEU-PROJETO') || !cfg.anonKey || cfg.anonKey.includes('SUA_CHAVE')) {
 show('Configure config.js com URL e chave publicável do Supabase.');
 document.querySelectorAll('button').forEach(b => b.disabled = true);
} else {
 const supabase = createClient(cfg.url,cfg.anonKey);
 const credentials = () => ({email:document.getElementById('email').value.trim(),password:document.getElementById('password').value});
 document.getElementById('signup').addEventListener('click',async()=>{
  const {error} = await supabase.auth.signUp(credentials()); show(error ? error.message : 'Cadastro solicitado. Confira seu e-mail, se a confirmação estiver ativada.');
 });
 document.getElementById('signin').addEventListener('click',async()=>{
  const {error} = await supabase.auth.signInWithPassword(credentials()); show(error ? error.message : 'Autenticado. O aplicativo legado permanece isolado até migrar os dados e telas.');
 });
 document.getElementById('signout').addEventListener('click',async()=>{
  const {error} = await supabase.auth.signOut(); show(error ? error.message : 'Sessão encerrada.');
 });
 const {data:{user}} = await supabase.auth.getUser(); if(user) show('Sessão verificada: '+user.email);
}
