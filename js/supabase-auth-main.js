// AutoCare V4 - modulo de autenticacao (integracao segura inicial)
// Uso: script type="module" em index.html, apos config.js.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cfg = window.AUTOCARE_SUPABASE;
const panel = document.createElement('section');
panel.id = 'autocare-auth-v4';
panel.setAttribute('aria-label', 'Autenticacao AutoCare');
panel.innerHTML = `<div class="ac-auth-card"><h1>AutoCare</h1><p>Entre para acessar sua conta</p><form id="ac-auth-form"><label>E-mail<input id="ac-auth-email" type="email" autocomplete="email" required></label><label>Senha<input id="ac-auth-pass" type="password" autocomplete="current-password" minlength="8" required></label><button type="submit" data-action="signin">Entrar</button><button type="button" id="ac-signup">Criar conta</button></form><p id="ac-auth-msg" role="status" aria-live="polite"></p></div>`;
const style = document.createElement('style');
style.textContent = `#autocare-auth-v4{position:fixed;inset:0;z-index:2147483647;background:#f1f5f9;display:grid;place-items:center;padding:18px;overflow:auto;font:16px system-ui;color:#0f172a}#autocare-auth-v4 .ac-auth-card{width:min(100%,410px);background:white;padding:24px;border-radius:16px;box-shadow:0 8px 30px #0002}#autocare-auth-v4 input,#autocare-auth-v4 button{box-sizing:border-box;width:100%;padding:12px;margin:7px 0;border:1px solid #94a3b8;border-radius:8px}#autocare-auth-v4 button{background:#2563eb;color:white;cursor:pointer}#autocare-auth-v4 button:disabled{opacity:.5}#ac-auth-msg{white-space:pre-wrap;overflow-wrap:anywhere}`;
document.head.append(style);
document.body.append(panel);
const msg = panel.querySelector('#ac-auth-msg');
const show = text => {msg.textContent = text;};
let client = null;
const valid = cfg && /^https:\/\/[^/]+\.supabase\.co\/?$/.test(cfg.url) && typeof cfg.anonKey === 'string' && !cfg.anonKey.includes('SUA_CHAVE');
if (!valid) {
 show('Configure supabase/config.js com a URL base do projeto e a chave publica.');
 panel.querySelectorAll('button').forEach(b => b.disabled = true);
} else {
 client = createClient(cfg.url, cfg.anonKey);
 const credentials = () => ({email:panel.querySelector('#ac-auth-email').value.trim(), password:panel.querySelector('#ac-auth-pass').value});
 const busy = value => panel.querySelectorAll('button').forEach(b => b.disabled = value);
 async function signIn(ev) {
  ev.preventDefault(); busy(true); show('Validando credenciais...');
  try {const {error}=await client.auth.signInWithPassword(credentials());if(error) throw error;await verifyAndContinue();}
  catch(e){show('Nao foi possivel entrar: '+(e.message||'erro desconhecido'));}finally{busy(false);}
 }
 async function signUp() {
  const form=panel.querySelector('form');if(!form.reportValidity())return;
  busy(true);show('Enviando cadastro...');
  try {const {error}=await client.auth.signUp(credentials());if(error)throw error;show('Solicitacao enviada. Confirme seu e-mail, se exigido, e depois clique em Entrar.');}
  catch(e){show('Nao foi possivel cadastrar: '+(e.message||'erro desconhecido'));}finally{busy(false);}
 }
 async function verifyAndContinue() {
  const {data,error}=await client.auth.getUser();
  if(error||!data.user){show('Entre com sua conta para continuar.');return;}
  // Nao habilitar as funcoes antigas com PIN como autorizacao.
  // O legado continua bloqueado ate migrar telas e dados para Supabase.
  show('Conta autenticada: '+(data.user.email||'usuario')+'. A migracao do aplicativo principal ainda nao foi concluida.');
  window.dispatchEvent(new CustomEvent('autocare:authenticated',{detail:{id:data.user.id,email:data.user.email}}));
 }
 panel.querySelector('form').addEventListener('submit',signIn);
 panel.querySelector('#ac-signup').addEventListener('click',signUp);
 client.auth.onAuthStateChange((_event,_session)=>{ /* sessao so sera considerada valida apos getUser() */ });
 await verifyAndContinue();
}
window.AutoCareSupabase = {getClient:()=>client, signOut:async()=>{if(!client)return;await client.auth.signOut();show('Sessao encerrada.');}};
