(()=>{
'use strict';
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const qty=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(Number(v||0));
const metric=(r,v)=>r?.tipo_regra==='volume'?qty(v)+' cx':String(Number(v||0));
let busy=false,last='',lastData=null;
function css(){if(document.getElementById('qicStyle'))return;const s=document.createElement('style');s.id='qicStyle';s.textContent=`
#quickIncentiveSlot[hidden],#quickIncentiveConsultor[hidden]{display:none!important}
#quickIncentiveConsultor{width:min(1180px,calc(100% - 18px));margin:14px auto 20px;background:#fff;border-radius:18px;padding:15px;box-shadow:0 5px 16px #172b400e}
.qicHead{display:flex;justify-content:space-between;gap:10px;align-items:end}.qicHead h2{margin:0}.qicPeriod{font-size:11px;font-weight:800;color:#667585}
.qicBlock{margin-top:12px;border:1px solid #dce3e9;border-radius:14px;overflow:hidden}.qicTitle{background:linear-gradient(135deg,#e30613,#8c0007);color:#fff;padding:12px 14px}.qicTitle b{font-size:17px}.qicTitle small{display:block;margin-top:3px}
.qicWrap{overflow:visible}.qicRows{display:grid}.qicRow{padding:12px;border-bottom:1px solid #e8edf1}.qicRow:last-child{border-bottom:0}.qicRowTop{display:flex;justify-content:space-between;gap:10px;align-items:center}.qicRowTop b{font-size:15px;color:#16283b}.qicMetrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:10px}.qicMetric{background:#f4f7f9;border-radius:10px;padding:8px;text-align:center}.qicMetric small{display:block;color:#64748b;font-size:10px;font-weight:800}.qicMetric strong{display:block;margin-top:2px;font-size:18px}.qicReal{background:#eef8ff}.qicReal strong{color:#0b6b9a;font-size:24px}.qicOnlyReal{margin-top:10px;background:#eef8ff;border-radius:12px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center}.qicOnlyReal span{font-size:12px;font-weight:900;color:#64748b}.qicOnlyReal strong{font-size:28px;color:#0b6b9a}.qicGood{color:#087249;font-weight:900}.qicBad{color:#c8151d;font-weight:900}.qicListBtn{padding:6px 9px;border:0;border-radius:8px;background:#111827;color:#fff;font-size:11px;font-weight:900}.qicOverlay{position:fixed;inset:0;z-index:250;background:#0009;display:none;align-items:center;justify-content:center;padding:12px}.qicOverlay.open{display:flex}.qicSheet{width:min(760px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:#fff;border-radius:16px}.qicTop{position:sticky;top:0;background:#fff;display:flex;justify-content:space-between;gap:8px;align-items:center;padding:12px;border-bottom:1px solid #e5e7eb}.qicBody{padding:10px}.qicClient{border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-bottom:8px}.qicClient b{display:block}.qicClient small{display:block;color:#64748b;margin-top:3px}
@media(max-width:600px){#quickIncentiveConsultor{width:calc(100% - 10px);padding:10px}.qicHead{display:block}.qicRow{padding:11px}.qicRowTop{align-items:flex-start}.qicRowTop b{font-size:14px}.qicMetrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.qicMetric{padding:7px 4px}.qicMetric strong{font-size:16px}.qicMetric small{font-size:9px}.qicListBtn{padding:6px 8px;font-size:10px}}
`;document.head.appendChild(s)}
function host(){
 const slot=document.getElementById('quickIncentiveSlot');if(!slot)return null;
 let h=document.getElementById('quickIncentiveConsultor');
 if(h&&h.parentElement!==slot){h.remove();h=null}
 if(!h){h=document.createElement('section');h.id='quickIncentiveConsultor';h.hidden=true;slot.hidden=true;slot.appendChild(h)}
 return h
}
function openClients(title,clientes,tipo){
 let ov=document.getElementById('qicClientsOverlay');
 if(!ov){ov=document.createElement('div');ov.id='qicClientsOverlay';ov.className='qicOverlay';ov.innerHTML='<div class="qicSheet"><div class="qicTop"><div><b id="qicClientTitle">Clientes realizados</b><small id="qicClientCount"></small></div><button type="button" id="qicClientClose">Fechar</button></div><div id="qicClientBody" class="qicBody"></div></div>';document.body.appendChild(ov);document.getElementById('qicClientClose').onclick=()=>ov.classList.remove('open');ov.onclick=e=>{if(e.target===ov)ov.classList.remove('open')}}
 document.getElementById('qicClientTitle').textContent=title||'Clientes realizados';
 document.getElementById('qicClientCount').textContent=(clientes||[]).length+' cliente(s)';
 const body=document.getElementById('qicClientBody');
 body.innerHTML=(clientes||[]).length?(clientes||[]).map(x=>{
   const marca=(x.marcas||[]).length?'<small>Marca: '+E((x.marcas||[]).join(', '))+'</small>':'';
   const codigo=(x.materiais||[]).length?'<small>Código: '+E((x.materiais||[]).join(', '))+'</small>':'';
   const desc=(x.descricoes||[]).length?'<small>Produto: '+E((x.descricoes||[]).join(', '))+'</small>':'';
   return '<div class="qicClient"><b>'+E(x.pv)+' - '+E(x.razao||'Cliente')+'</b><small>Data: '+E(x.data||'')+'</small>'+(tipo==='volume'?'<small><b>Volume: '+qty(x.quantidade)+' cx</b></small>':'')+marca+codigo+desc+'</div>'
 }).join(''):'<div class="qicClient">Nenhum cliente realizado.</div>';
 ov.classList.add('open')
}
function render(j){
 css();lastData=j;const h=host();if(!h)return;const items=(j?.items||[]).filter(x=>x.ativo!==false&&x.ativo!==0&&x.ativo!=='false');h.parentElement.hidden=!items.length;if(!items.length){h.hidden=true;h.innerHTML='';return}
 h.hidden=false;
 h.innerHTML='<div class="qicHead"><div><h2>⚡ Acompanhamento Rápido</h2><div class="qicPeriod">Seu acompanhamento • sua rota e meta coletiva quando definida</div></div><b>Rota '+E(j.rota||'')+'</b></div>'+
 items.map(inc=>'<div class="qicBlock"><div class="qicTitle"><b>'+E(inc.nome)+'</b><small>Período considerado: '+E(inc.data_inicio)+' até '+E(inc.data_fim)+'</small></div><div class="qicRows">'+
 (inc.categorias||[]).map(r=>{
   const modo=inc.modo_meta||(inc.usar_meta===true?'individual':'sem_meta'),useMeta=modo==='individual',ok=Number(r.meta)>0&&Number(r.realizado)>=Number(r.meta),teamOk=Number(r.falta_equipe||0)===0;
   const metrics=modo==='equipe'?'<div class="qicOnlyReal"><span>REALIZADO NA SUA ROTA</span><strong>'+metric(r,r.realizado)+'</strong></div><div style="margin-top:10px;font-size:12px;font-weight:800;color:#64748b">META COLETIVA — EQUIPE</div><div class="qicMetrics"><div class="qicMetric"><small>Meta equipe</small><strong>'+metric(r,r.meta_equipe)+'</strong></div><div class="qicMetric qicReal"><small>Real equipe</small><strong>'+metric(r,r.realizado_equipe)+'</strong></div><div class="qicMetric"><small>Falta equipe</small><strong class="'+(teamOk?'qicGood':'qicBad')+'">'+metric(r,r.falta_equipe)+'</strong></div></div>':useMeta
    ?'<div class="qicMetrics"><div class="qicMetric"><small>Meta</small><strong>'+metric(r,r.meta)+'</strong></div><div class="qicMetric qicReal"><small>Realizado</small><strong>'+metric(r,r.realizado)+'</strong></div><div class="qicMetric"><small>Falta</small><strong class="'+(ok?'qicGood':'qicBad')+'">'+metric(r,r.falta)+'</strong></div></div>'
    :'<div class="qicOnlyReal"><span>REALIZADO NO PERÍODO</span><strong>'+metric(r,r.realizado)+'</strong></div>';
   return '<div class="qicRow"><div class="qicRowTop"><b>'+E(r.nome)+'<small style="display:block;font-size:11px;color:#64748b">'+(r.tipo_regra==='volume'?'Volume (caixas)':'Cobertura (clientes)')+'</small></b><button type="button" class="qicListBtn" data-inc="'+E(inc.id)+'" data-item="'+E(r.item_id)+'">Listar clientes</button></div>'+metrics+'</div>'
 }).join('')+'</div></div>').join('');
 h.querySelectorAll('.qicListBtn').forEach(b=>b.onclick=()=>{const inc=items.find(x=>String(x.id)===String(b.dataset.inc)),row=inc?.categorias?.find(x=>String(x.item_id)===String(b.dataset.item));openClients((inc?.nome||'Incentivo')+' • '+(row?.nome||''),row?.clientes||[],row?.tipo_regra)})
}
window.__renderQuickIncentive=()=>{if(lastData)render(lastData);else load(true)};
async function load(force=false){
 if(busy||typeof api!=='function')return;busy=true;
 try{
   const j=await api('quick_incentives'),sig=JSON.stringify(j);lastData=j;
   if(force||sig!==last||!document.getElementById('quickIncentiveConsultor')){last=sig;render(j)}
 }catch(e){
   const h=host();
   if(h){css();h.hidden=true;h.parentElement.hidden=true;h.innerHTML='';lastData=null;last='';}
 }finally{busy=false}
}
window.addEventListener('iturama:dashboard-ready',()=>setTimeout(()=>load(true),150));
window.addEventListener('pageshow',()=>setTimeout(()=>load(true),500));
setTimeout(()=>{try{window.__renderQuickIncentive?.()}catch{}},300);
setInterval(()=>{try{if(typeof TOKEN!=='undefined'&&TOKEN)load(false)}catch{}},10000);
let qicObsTimer=null;
const qicObserver=new MutationObserver(()=>{
 try{
  const slot=document.getElementById('quickIncentiveSlot');
  if(!slot||typeof TOKEN==='undefined'||!TOKEN)return;
  if(!document.getElementById('quickIncentiveConsultor')){
   clearTimeout(qicObsTimer);
   qicObsTimer=setTimeout(()=>{if(lastData)render(lastData);else load(true)},120);
  }
 }catch{}
});
qicObserver.observe(document.documentElement,{childList:true,subtree:true});
let qicBoot=0;
const qicBootTimer=setInterval(()=>{
 try{
  if(typeof TOKEN!=='undefined'&&TOKEN&&document.getElementById('quickIncentiveSlot')){
   if(lastData)render(lastData);else load(true);
   if(++qicBoot>20)clearInterval(qicBootTimer)
  }
 }catch{}
},500);
})();