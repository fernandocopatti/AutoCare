// AutoCare V6: complemento da V5. Nao substituir js/supabase-veiculos-v5.js.
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const config=window.AUTOCARE_SUPABASE;
const panel=document.querySelector('#ac-v5 #panel');
if(!panel){console.error('V6: modulo V5 nao encontrado. Carregue a V5 antes da V6.');}
else if(!config?.url||!config?.anonKey){console.error('V6: supabase/config.js ausente.');}
else{
const db=createClient(config.url,config.anonKey,{auth:{storageKey:'sb-'+new URL(config.url).hostname.split('.')[0]+'-auth-token'}});
// A chave de armazenamento acima segue a convencao do cliente padrao; testar com o projeto.
const section=document.createElement('section');section.id='ac-v6';section.innerHTML=`
<h2>Manutenções e abastecimentos • V6</h2>
<label>Veículo<select id="v6-vehicle"></select></label>
<button type="button" id="v6-refresh">Atualizar dados</button>
<h3>1. Histórico de manutenções</h3>
<form id="v6-maint-form"><input type="hidden" id="v6-maint-id"><label>Descrição<input id="v6-desc" required maxlength="250"></label><label>Data<input id="v6-maint-date" type="date"></label><label>Quilometragem<input id="v6-maint-km" type="number" min="0" step="1"></label><label>Custo (R$)<input id="v6-cost" type="number" min="0" step="0.01"></label><button>Salvar manutenção</button><button type="button" id="v6-maint-clear">Cancelar edição</button></form>
<div id="v6-maint-list"></div>
<h3>2. Histórico de abastecimentos</h3>
<form id="v6-fuel-form"><input type="hidden" id="v6-fuel-id"><label>Data<input id="v6-fuel-date" type="date" required></label><label>Odômetro (km)<input id="v6-fuel-km" type="number" min="0" step="1"></label><label>Litros<input id="v6-liters" type="number" min="0.001" step="0.001" required></label><label>Valor total (R$)<input id="v6-total" type="number" min="0" step="0.01" required></label><button>Salvar abastecimento</button><button type="button" id="v6-fuel-clear">Cancelar edição</button></form>
<div id="v6-fuel-list"></div>
<h3>3. Resumo de despesas</h3><p id="v6-summary">Selecione um veículo.</p>
<p id="v6-msg" role="status" aria-live="polite"></p>`;
const css=document.createElement('style');css.textContent=`#ac-v6{margin-top:24px;padding-top:16px;border-top:2px solid #cbd5e1}#ac-v6 form{background:#f8fafc;padding:12px;border-radius:10px;margin-bottom:12px}#ac-v6 label{display:block;margin:9px 0}#ac-v6 input,#ac-v6 select{display:block;width:100%;padding:10px;border:1px solid #94a3b8;border-radius:6px;background:white}#ac-v6 .entry{border-bottom:1px solid #cbd5e1;padding:9px 0}#ac-v6 .entry button{margin:5px}#ac-v6 #v6-msg{white-space:pre-wrap;color:#1e3a8a}`;
document.head.append(css);panel.append(section);
const el=id=>section.querySelector('#'+id), say=t=>el('v6-msg').textContent=t;
let user=null, cars=[], maintenance=[], fuels=[];
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const selected=()=>el('v6-vehicle').value;
async function check(){const {data,error}=await db.auth.getUser();if(error||!data.user)throw Error('Sessão inválida. Entre novamente.');user=data.user;return user;}
function reset(type){el(type==='maint'?'v6-maint-form':'v6-fuel-form').reset();el(type==='maint'?'v6-maint-id':'v6-fuel-id').value='';}
async function guard(fn){try{await check();await fn();}catch(e){say('Erro: '+(e.message||e));}}
async function query(table){const {data,error}=await db.from(table).select('*').eq('owner_id',user.id).eq('vehicle_id',selected());if(error)throw error;return data||[];}
async function load(){if(!selected()){maintenance=[];fuels=[];render();return;}[maintenance,fuels]=await Promise.all([query('maintenance'),query('fuel_entries')]);render();say('Históricos atualizados.');}
async function loadCars(){await check();const previous=selected();const {data,error}=await db.from('vehicles').select('id,brand,model').eq('owner_id',user.id).order('model');if(error)throw error;cars=data||[];el('v6-vehicle').replaceChildren();for(const car of cars){const o=document.createElement('option');o.value=car.id;o.textContent=car.brand+' '+car.model;el('v6-vehicle').append(o);}if(cars.some(c=>c.id===previous))el('v6-vehicle').value=previous;await load();}
function action(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',()=>guard(fn));return b;}
function renderList(listId,items,type){const host=el(listId);host.replaceChildren();for(const item of items){const row=document.createElement('div');row.className='entry';const label=document.createElement('div');label.textContent=type==='maint'?`${item.description} • ${item.performed_on||'sem data'} • ${money(item.cost)}`:`${item.filled_on} • ${item.liters} L • ${money(item.total)}`;row.append(label,action('Editar',async()=>{if(type==='maint'){el('v6-maint-id').value=item.id;el('v6-desc').value=item.description;el('v6-maint-date').value=item.performed_on||'';el('v6-maint-km').value=item.odometer_km??'';el('v6-cost').value=item.cost??'';}else{el('v6-fuel-id').value=item.id;el('v6-fuel-date').value=item.filled_on;el('v6-fuel-km').value=item.odometer_km??'';el('v6-liters').value=item.liters;el('v6-total').value=item.total??0;}}),action('Excluir',async()=>{if(!confirm('Excluir este registro de teste?'))return;const table=type==='maint'?'maintenance':'fuel_entries';const {error}=await db.from(table).delete().eq('id',item.id).eq('owner_id',user.id).eq('vehicle_id',selected());if(error)throw error;await load();}));host.append(row);}if(!items.length)host.textContent='Nenhum registro.';}
function render(){renderList('v6-maint-list',maintenance,'maint');renderList('v6-fuel-list',fuels,'fuel');const a=maintenance.reduce((s,x)=>s+Number(x.cost||0),0),b=fuels.reduce((s,x)=>s+Number(x.total||0),0);el('v6-summary').textContent=`Manutenções: ${money(a)} | Abastecimentos: ${money(b)} | Total: ${money(a+b)} (registros deste veículo).`;}
function num(id,positive=false){const s=el(id).value;if(s==='')return null;const n=Number(s);if(!Number.isFinite(n)||n<0||(positive&&n<=0))throw Error('Número inválido: '+id);return n;}
async function save(type){await check();if(!selected())throw Error('Cadastre um veículo antes.');const maint=type==='maint',table=maint?'maintenance':'fuel_entries',id=el(maint?'v6-maint-id':'v6-fuel-id').value;
const data=maint?{description:el('v6-desc').value.trim(),performed_on:el('v6-maint-date').value||null,odometer_km:num('v6-maint-km'),cost:num('v6-cost')}:{filled_on:el('v6-fuel-date').value,odometer_km:num('v6-fuel-km'),liters:num('v6-liters',true),total:num('v6-total')};
if(maint&&!data.description)throw Error('Informe a descrição.');if(!maint&&(!data.filled_on||!data.liters||data.total===null))throw Error('Preencha data, litros e valor.');
const q=id?db.from(table).update(data).eq('id',id).eq('owner_id',user.id).eq('vehicle_id',selected()):db.from(table).insert({...data,vehicle_id:selected(),owner_id:user.id});const {error}=await q;if(error)throw error;reset(type);await load();say('Registro salvo.');}
el('v6-refresh').addEventListener('click',()=>guard(loadCars));el('v6-vehicle').addEventListener('change',()=>guard(load));
el('v6-maint-clear').addEventListener('click',()=>reset('maint'));el('v6-fuel-clear').addEventListener('click',()=>reset('fuel'));
el('v6-maint-form').addEventListener('submit',e=>{e.preventDefault();guard(()=>save('maint'));});el('v6-fuel-form').addEventListener('submit',e=>{e.preventDefault();guard(()=>save('fuel'));});
// A V5 alterna a propriedade hidden do painel após autenticação.
const observer=new MutationObserver(()=>{if(!panel.hidden)guard(loadCars);else{user=null;cars=[];maintenance=[];fuels=[];el('v6-vehicle').replaceChildren();render();}});
observer.observe(panel,{attributes:true,attributeFilter:['hidden']});if(!panel.hidden)guard(loadCars);
}
