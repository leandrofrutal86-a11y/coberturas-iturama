(()=>{
'use strict';
const d=document,w=window,$=id=>d.getElementById(id),E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function token(){return sessionStorage.getItem('admToken')||''}
function post(x){return typeof w.post==='function'?w.post(x):Promise.reject(Error('Sessão do ADM indisponível.'))}
function trunc2(n){return Math.trunc(Number(n||0)*100)/100}
function fmt2(n){return trunc2(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}
function fmtMl(ml){return ml>=1000?(String(ml/1000).replace('.',',')+' L'):(ml+' ml')}
function css(){if($('admCalcTeamStyle'))return;const s=d.createElement('style');s.id='admCalcTeamStyle';s.textContent=`
#admTeamCalc{position:fixed;inset:0;z-index:18000;background:#f3f6f8;display:none;overflow:auto;color:#172534;font-family:Arial,sans-serif}#admTeamCalc.show{display:block}.atcWrap{width:min(980px,calc(100% - 16px));margin:12px auto 90px}.atcHead{background:linear-gradient(135deg,#0f172a,#0f766e);color:#fff;border-radius:18px;padding:15px;display:flex;align-items:center;justify-content:space-between;gap:10px}.atcHead h2{margin:0}.atcHead button{border:0;border-radius:10px;padding:10px 13px;font-weight:900}.atcBox{background:#fff;border:1px solid #e1e7ed;border-radius:16px;padding:14px;margin-top:12px;box-shadow:0 4px 14px #172b400d}.atcGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.atcGrid label{font-size:11px;font-weight:900}.atcGrid select,.atcGrid input{display:block;width:100%;box-sizing:border-box;margin-top:5px;min-height:45px;border:1px solid #cfd8e3;border-radius:12px;padding:9px 11px}.atcActions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.atcActions button{border:0;border-radius:11px;padding:11px 14px;font-weight:900}.atcPrimary{background:#0f766e;color:#fff}.atcDark{background:#111827;color:#fff}.atcBlue{background:#0b63ce;color:#fff}.atcResult{margin-top:14px;background:#eef8ff;border-radius:16px;padding:18px;text-align:center}.atcResult small{display:block;color:#64748b;font-weight:900}.atcResult>strong{display:block;font-size:38px;color:#0b6b9a;margin-top:4px}.atcSteps{margin-top:14px;text-align:left;background:#fff;border:1px solid #dbe6ef;border-radius:12px;padding:12px}.atcSteps b{display:block;margin-bottom:8px}.atcStep{padding:6px 0;border-bottom:1px dashed #dbe2e8;font-size:13px}.atcStep:last-child{border-bottom:0}.atcHistFilters{display:grid;grid-template-columns:2fr 1fr auto;gap:8px;margin-bottom:10px}.atcHistFilters select{min-height:42px;border:1px solid #cfd8e3;border-radius:10px;padding:8px}.atcTable{overflow:auto;border:1px solid #dce4eb;border-radius:12px}.atcTable table{width:100%;border-collapse:collapse;min-width:900px}.atcTable th,.atcTable td{padding:8px;border-bottom:1px solid #e6ebef;text-align:left;font-size:12px}.atcTable th{background:#172534;color:#fff}.atcBadge{display:inline-block;padding:4px 7px;border-radius:999px;background:#eef2f7;font-weight:900}.atcEmpty{padding:18px;text-align:center;color:#64748b;font-weight:800}
@media(max-width:700px){.atcGrid{grid-template-columns:1fr}.atcHistFilters{grid-template-columns:1fr}.atcActions button{flex:1 1 100%}.atcResult>strong{font-size:31px}}
`;d.head.appendChild(s)}
function ensure(){css();let p=$('admTeamCalc');if(p)return p;p=d.createElement('section');p.id='admTeamCalc';p.innerHTML=`
<div class="atcWrap"><div class="atcHead"><div><h2>🧮 Caixa Unitária (CXU) / Hectolitros (HEC)</h2><small>Calculadora da equipe e acompanhamento de uso</small></div><button id="atcClose">✕ Fechar</button></div>
<div class="atcBox"><div class="atcGrid">
<label>Tipo de cálculo<select id="atcType"><option value="CU">Caixa Unitária (CXU)</option><option value="HL">Hectolitros (HEC)</option></select></label>
<label>Referência<select id="atcRef"><option value="VENDEU">Quantidade vendida (Caixa Física)</option><option value="FALTA">Quantidade que falta (Caixa Unitária)</option></select></label>
<label>Tamanho da embalagem<select id="atcSize"></select></label>
<label>Quantidade que vem na caixa<select id="atcUnits"></select></label>
<label id="atcQtyLabel">Quantidade vendida (caixas/pacotes)<input id="atcQty" type="number" min="0" step="0.01" value="1" inputmode="decimal"></label>
</div><div class="atcActions"><button id="atcCalc" class="atcPrimary">CALCULAR</button><button id="atcHistory" class="atcBlue">📜 HISTÓRICO</button><button id="atcClear" class="atcDark">LIMPAR</button></div><div id="atcStatus" style="margin-top:9px;font-size:12px;color:#64748b"></div></div>
<div class="atcBox"><div id="atcResult" class="atcResult"><small>RESULTADO</small><strong>0,00</strong><div>Escolha os dados e faça o cálculo.</div></div></div>
<div class="atcBox" id="atcHistoryBox" hidden><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px"><div><h3 style="margin:0">📜 Histórico de uso</h3><small>Quem abriu a calculadora e quais cálculos foram realizados.</small></div></div><div class="atcHistFilters"><select id="atcHistUser"><option value="ALL">Todos os usuários</option></select><select id="atcHistEvent"><option value="ALL">Todos os eventos</option><option value="ABRIU">Abriu</option><option value="CALCULOU">Calculou</option></select><button id="atcHistRefresh" class="atcDark">ATUALIZAR</button></div><div id="atcHistBody"></div></div></div>`;d.body.appendChild(p);
$('atcClose').onclick=()=>p.classList.remove('show');$('atcType').onchange=()=>{renderOptions();updateReferenceLabels();updateMode()};$('atcRef').onchange=updateMode;$('atcCalc').onclick=calc;$('atcHistory').onclick=toggleHistory;$('atcHistRefresh').onclick=loadHistory;$('atcHistUser').onchange=renderHistory;$('atcHistEvent').onchange=renderHistory;$('atcClear').onclick=()=>{$('atcQty').value='';$('atcResult').innerHTML='<small>RESULTADO</small><strong>0,00</strong><div>Escolha os dados e faça o cálculo.</div>'};return p}
function renderOptions(){const type=$('atcType').value,sizes=type==='HL'?[330,350,355,473,600]:[200,220,290,300,310,350,450,500,600,1000,1500,2000,2500,3000],units=type==='HL'?[6,12,24]:[4,6,12];$('atcSize').innerHTML=sizes.map(v=>'<option value="'+v+'">'+fmtMl(v)+'</option>').join('');$('atcUnits').innerHTML=units.map(v=>'<option value="'+v+'">'+v+' unidades</option>').join('')}
function updateReferenceLabels(){
 const type=$('atcType').value,ref=$('atcRef'),current=ref.value;
 ref.innerHTML='<option value="VENDEU">Quantidade vendida (Caixa Física)</option><option value="FALTA">'+(type==='HL'?'Quantidade que falta (Hectolitros)':'Quantidade que falta (Caixa Unitária)')+'</option>';
 ref.value=current;
}
function updateMode(){
 const ref=$('atcRef').value,type=$('atcType').value,label=$('atcQtyLabel'),input=$('atcQty');
 if(ref==='FALTA'){
   label.childNodes[0].nodeValue=type==='HL'?'Quantidade Hectolitros (HEC)':'Quantidade Caixa Unitária (CXU)';
   input.placeholder=type==='HL'?'Ex.: 5,00 HEC':'Ex.: 20,00 CXU';
 }else{
   label.childNodes[0].nodeValue='Quantidade de caixas/pacotes';
   input.placeholder='Ex.: 10';
 }
}
async function calc(){
 const ref=$('atcRef').value,type=$('atcType').value,ml=Number($('atcSize').value||0),units=Number($('atcUnits').value||0),qty=Number(String($('atcQty').value||0).replace(',','.'));
 if(!(ml>0&&units>0&&qty>=0)){$('atcStatus').textContent='Informe os dados do cálculo.';return}
 const volumeMl=ml*units,volumeL=volumeMl/1000;let unitValue,total,label;
 if(type==='CU'){unitValue=volumeL/5.69;label='CXU'}else{unitValue=volumeL/100;label='HEC'}
 if(ref==='VENDEU'){
   total=unitValue*qty;
   $('atcResult').innerHTML='<small>VENDA EQUIVALENTE A</small><strong>'+fmt2(total)+' '+label+'</strong><div class="atcSteps"><b>Como foi feita a conta:</b><div class="atcStep">1. '+ml+' ml × '+units+' = '+volumeMl.toLocaleString('pt-BR')+' ml</div><div class="atcStep">2. '+volumeMl.toLocaleString('pt-BR')+' ml ÷ 1.000 = '+fmt2(volumeL)+' L</div><div class="atcStep">3. Cada caixa/pacote vale '+fmt2(unitValue)+' '+label+'</div><div class="atcStep">4. '+fmt2(unitValue)+' '+label+' × '+qty.toLocaleString('pt-BR')+' = <strong>'+fmt2(total)+' '+label+'</strong></div></div>';
 }else{
   total=unitValue>0?qty/unitValue:0;
   $('atcResult').innerHTML='<small>PARA COBRIR A FALTA</small><strong>'+fmt2(total)+' caixa(s)/pacote(s)</strong><div class="atcSteps"><b>Como foi feita a conta inversa:</b><div class="atcStep">1. '+ml+' ml × '+units+' = '+volumeMl.toLocaleString('pt-BR')+' ml</div><div class="atcStep">2. '+volumeMl.toLocaleString('pt-BR')+' ml ÷ 1.000 = '+fmt2(volumeL)+' L</div><div class="atcStep">3. Cada caixa/pacote vale '+fmt2(unitValue)+' '+label+'</div><div class="atcStep">4. '+fmt2(qty)+' '+label+' ÷ '+fmt2(unitValue)+' '+label+' = <strong>'+fmt2(total)+' caixa(s)/pacote(s)</strong></div></div>';
 }
 $('atcStatus').textContent='';try{await post({action:'calculator_history_log',token:token(),evento:'CALCULOU',tipo_calculo:type,embalagem_ml:ml,unidades_caixa:units,quantidade:qty,referencia:ref,resultado:trunc2(total)})}catch{}
}
let HIST=[];
async function toggleHistory(){const b=$('atcHistoryBox');b.hidden=!b.hidden;if(!b.hidden)await loadHistory()}
async function loadHistory(){const body=$('atcHistBody');body.innerHTML='<div class="atcEmpty">Carregando histórico...</div>';try{const r=await post({action:'calculator_history_admin',token:token()});HIST=r.items||[];const users=new Map();HIST.forEach(x=>{const k=(x.matricula||'')+'|'+(x.nome||'')+'|'+(x.rota||'');if(!users.has(k))users.set(k,{key:k,label:(x.nome||x.perfil||'Usuário')+(x.rota&&x.rota!=='TODOS'?' • '+x.rota:'')+(x.matricula?' • '+x.matricula:'')})});$('atcHistUser').innerHTML='<option value="ALL">Todos os usuários</option>'+[...users.values()].map(x=>'<option value="'+E(x.key)+'">'+E(x.label)+'</option>').join('');renderHistory()}catch(e){body.innerHTML='<div class="atcEmpty">Erro ao carregar histórico: '+E(e.message)+'</div>'}}
function renderHistory(){const user=$('atcHistUser').value,event=$('atcHistEvent').value;let rows=HIST.filter(x=>(event==='ALL'||x.evento===event));if(user!=='ALL')rows=rows.filter(x=>((x.matricula||'')+'|'+(x.nome||'')+'|'+(x.rota||''))===user);$('atcHistBody').innerHTML=rows.length?'<div class="atcTable"><table><thead><tr><th>Data/Hora</th><th>Usuário</th><th>Rota</th><th>Evento</th><th>Tipo</th><th>Embalagem</th><th>Caixa</th><th>Entrada</th><th>Referência</th><th>Resultado</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+E(new Date(x.created_at).toLocaleString('pt-BR'))+'</td><td><b>'+E(x.nome||x.perfil||'')+'</b><br><small>'+E(x.matricula||'')+'</small></td><td>'+E(x.rota||'')+'</td><td><span class="atcBadge">'+E(x.evento)+'</span></td><td>'+E(x.tipo_calculo||'—')+'</td><td>'+(x.embalagem_ml?E(fmtMl(Number(x.embalagem_ml))):'—')+'</td><td>'+(x.unidades_caixa?E(x.unidades_caixa+' un.'):'—')+'</td><td>'+(x.quantidade!=null?E(x.referencia==='FALTA'?fmt2(x.quantidade)+(x.tipo_calculo==='HL'?' HEC':' CXU'):fmt2(x.quantidade)+' cx/pct'):'—')+'</td><td>'+E(x.referencia||'—')+'</td><td>'+(x.resultado!=null?E(fmt2(x.resultado)+(x.referencia==='FALTA'?' cx/pct':(x.tipo_calculo==='HL'?' HEC':' CXU'))):'—')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="atcEmpty">Nenhum registro encontrado para este filtro.</div>'}
async function open(){const p=ensure();p.classList.add('show');renderOptions();updateReferenceLabels();updateMode();$('atcHistoryBox').hidden=true;$('atcStatus').textContent='Mesma calculadora disponível para os consultores.';try{await post({action:'calculator_history_log',token:token(),evento:'ABRIU'})}catch{}}
w.openAdminTeamCalculator=open;
})();