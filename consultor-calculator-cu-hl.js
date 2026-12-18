(()=>{
'use strict';
const $=id=>document.getElementById(id),E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let PACKS=null;
function css(){if($('calcCuHlStyle'))return;const s=document.createElement('style');s.id='calcCuHlStyle';s.textContent=`
#calcCuHl{position:fixed;inset:0;z-index:43000;background:#f2f5f8;display:none;overflow:auto;color:#172534;font-family:Arial,sans-serif}#calcCuHl.show{display:block}.cchWrap{width:min(900px,calc(100% - 16px));margin:12px auto 90px}.cchHead{background:linear-gradient(135deg,#0f172a,#0f766e);color:#fff;border-radius:18px;padding:15px;display:flex;justify-content:space-between;gap:10px;align-items:center}.cchHead h2{margin:0}.cchBox{background:#fff;border-radius:16px;padding:14px;margin-top:12px;box-shadow:0 4px 14px #172b400d}.cchGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.cchGrid label{font-size:11px;font-weight:900}.cchGrid input,.cchGrid select{display:block;width:100%;box-sizing:border-box;margin-top:5px;min-height:46px;border:1px solid #cfd8e3;border-radius:12px;padding:9px 11px;font-size:15px}.cchResult{margin-top:14px;border-radius:16px;padding:18px;background:#eef8ff;text-align:center}.cchResult small{display:block;color:#64748b;font-weight:900}.cchResult strong{display:block;font-size:38px;margin-top:4px;color:#0b6b9a}.cchFormula{font-size:12px;color:#64748b;margin-top:7px}.cchSteps{margin-top:14px;text-align:left;background:#fff;border:1px solid #dbe6ef;border-radius:12px;padding:12px}.cchSteps b{display:block;margin-bottom:8px;color:#172534}.cchStep{padding:6px 0;border-bottom:1px dashed #dbe2e8;font-size:13px;line-height:1.35}.cchStep:last-child{border-bottom:0}.cchStep strong{font-size:14px;color:#0b6b9a;display:inline}.cchActions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.cchActions button{border:0;border-radius:11px;padding:12px 15px;font-weight:900}.cchPrimary{background:#0f766e;color:#fff}.cchDark{background:#111827;color:#fff}.cchNote{font-size:12px;color:#64748b;margin-top:10px}
@media(max-width:650px){.cchGrid{grid-template-columns:1fr}.cchActions button{flex:1 1 100%}.cchResult strong{font-size:32px}}
`;document.head.appendChild(s)}
function ensure(){css();let p=$('calcCuHl');if(p)return p;p=document.createElement('section');p.id='calcCuHl';p.innerHTML=`
<div class="cchWrap"><div class="cchHead"><div><h2>🧮 Calculadora CXU / HEC</h2><small>Converta caixas e pacotes por tamanho da embalagem</small></div><button id="cchClose">✕ Fechar</button></div>
<div class="cchBox"><div class="cchGrid">
<label>Tipo de cálculo<select id="cchType"><option value="CU">Caixa Unitária (CXU)</option><option value="HL">Hectolitros (HEC)</option></select></label>
<label>Referência<select id="cchRef"><option value="VENDEU">Quantidade vendida (Caixa Física)</option><option value="FALTA">Quantidade que falta (Caixa Unitária)</option></select></label>
<label>Tamanho da embalagem<select id="cchSize"></select></label>
<label>Quantidade que vem na caixa<select id="cchUnits"></select></label>
<label id="cchQtyLabel">Quantidade vendida (caixas/pacotes)<input id="cchQty" type="number" min="0" step="0.01" inputmode="decimal" value="1"></label>
</div><div class="cchActions"><button id="cchCalc" class="cchPrimary">CALCULAR</button><button id="cchClear" class="cchDark">LIMPAR</button></div><div id="cchStatus" class="cchNote"></div></div>
<div class="cchBox"><div id="cchResult" class="cchResult"><small>RESULTADO</small><strong>0</strong><div class="cchFormula">Escolha a embalagem e informe a quantidade.</div></div></div></div>`;document.body.appendChild(p);
$('cchClose').onclick=()=>p.classList.remove('show');$('cchType').onchange=()=>{renderPacks();updateReferenceLabels();updateMode()};$('cchRef').onchange=updateMode;$('cchCalc').onclick=calc;$('cchClear').onclick=()=>{$('cchQty').value='';$('cchResult').innerHTML='<small>RESULTADO</small><strong>0</strong><div class="cchFormula">Escolha a embalagem e informe a quantidade.</div>'};return p}
async function loadPacks(){if(PACKS)return PACKS;const j=await api('calculator_packages');PACKS=j.packages||[];return PACKS}
function trunc2(n){return Math.trunc(Number(n||0)*100)/100}
function fmt2(n){return trunc2(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}
function fmtMl(ml){return ml>=1000&&ml%1000===0?(ml/1000)+' L':ml+' ml'}
function renderPacks(){
 const type=$('cchType').value,size=$('cchSize'),units=$('cchUnits');
 const cuSizes=[200,220,290,300,310,350,450,500,600,1000,1500,2000,2500,3000];
 const hlSizes=[330,350,355,473,600];
 const sizes=type==='HL'?hlSizes:cuSizes;
 size.innerHTML=sizes.map(v=>'<option value="'+v+'">'+fmtMl(v)+'</option>').join('');
 const unitOptions=type==='HL'?[6,12,24]:[4,6,12];
 units.innerHTML=unitOptions.map(v=>'<option value="'+v+'">'+v+' unidades</option>').join('');
}
function updateReferenceLabels(){
 const type=$('cchType').value,ref=$('cchRef'),current=ref.value;
 ref.innerHTML='<option value="VENDEU">Quantidade vendida (Caixa Física)</option><option value="FALTA">'+(type==='HL'?'Quantidade que falta (Hectolitros)':'Quantidade que falta (Caixa Unitária)')+'</option>';
 ref.value=current;
}
function updateMode(){
 const ref=$('cchRef').value,type=$('cchType').value,label=$('cchQtyLabel'),input=$('cchQty');
 if(ref==='FALTA'){
   label.childNodes[0].nodeValue=type==='HL'?'Quantidade Hectolitros (HEC)':'Quantidade Caixa Unitária (CXU)';
   input.placeholder=type==='HL'?'Ex.: 5,00 HEC':'Ex.: 20,00 CXU';
 }else{
   label.childNodes[0].nodeValue='Quantidade de caixas/pacotes';
   input.placeholder='Ex.: 10';
 }
}
function calc(){
 const ref=$('cchRef').value,type=$('cchType').value,ml=Number($('cchSize').value||0),units=Number($('cchUnits').value||0),qty=Number(String($('cchQty').value||0).replace(',','.'));
 if(!(ml>0&&units>0&&qty>=0)){$('cchStatus').textContent='Informe os dados do cálculo.';return}
 const volumeMl=ml*units,volumeL=volumeMl/1000;
 let unitValue,total,label,steps='';
 if(type==='CU'){unitValue=volumeL/5.69;label='CXU'}else{unitValue=volumeL/100;label='HEC'}
 if(ref==='VENDEU'){
   total=unitValue*qty;
   steps='<div class="cchSteps"><b>Como foi feita a conta:</b>'+
    '<div class="cchStep">1. Volume da caixa: <strong>'+ml.toLocaleString('pt-BR')+' ml × '+units+' = '+volumeMl.toLocaleString('pt-BR')+' ml</strong></div>'+
    '<div class="cchStep">2. Convertendo para litros: <strong>'+volumeMl.toLocaleString('pt-BR')+' ml ÷ 1.000 = '+fmt2(volumeL)+' L</strong></div>'+
    '<div class="cchStep">3. Cada caixa/pacote vale: <strong>'+fmt2(unitValue)+' '+label+'</strong></div>'+
    '<div class="cchStep">4. Venda informada: <strong>'+fmt2(unitValue)+' '+label+' × '+qty.toLocaleString('pt-BR')+' = '+fmt2(total)+' '+label+'</strong></div></div>';
   $('cchResult').innerHTML='<small>VENDA EQUIVALENTE A</small><strong>'+fmt2(total)+' '+label+'</strong><div class="cchFormula">'+qty.toLocaleString('pt-BR')+' caixa(s)/pacote(s) vendidos</div>'+steps;
 }else{
   total=unitValue>0?qty/unitValue:0;
   steps='<div class="cchSteps"><b>Como foi feita a conta inversa:</b>'+
    '<div class="cchStep">1. Volume da caixa: <strong>'+ml.toLocaleString('pt-BR')+' ml × '+units+' = '+volumeMl.toLocaleString('pt-BR')+' ml</strong></div>'+
    '<div class="cchStep">2. Convertendo para litros: <strong>'+volumeMl.toLocaleString('pt-BR')+' ml ÷ 1.000 = '+fmt2(volumeL)+' L</strong></div>'+
    '<div class="cchStep">3. Cada caixa/pacote vale: <strong>'+fmt2(unitValue)+' '+label+'</strong></div>'+
    '<div class="cchStep">4. Falta informada: <strong>'+fmt2(qty)+' '+label+' ÷ '+fmt2(unitValue)+' '+label+' = '+fmt2(total)+' caixa(s)/pacote(s)</strong></div></div>';
   $('cchResult').innerHTML='<small>PARA COBRIR A FALTA</small><strong>'+fmt2(total)+' caixa(s)/pacote(s)</strong><div class="cchFormula">Falta informada: '+fmt2(qty)+' '+label+'</div>'+steps;
 }
 $('cchStatus').textContent='';try{api('calculator_history_log',{evento:'CALCULOU',tipo_calculo:type,embalagem_ml:ml,unidades_caixa:units,quantidade:qty,referencia:ref,resultado:trunc2(total)}).catch(()=>{})}catch{}
}
async function open(){
 const p=ensure();p.classList.add('show');renderPacks();updateReferenceLabels();updateMode();try{api('calculator_history_log',{evento:'ABRIU'}).catch(()=>{})}catch{};
 $('cchStatus').textContent='Escolha o tipo, o tamanho da embalagem, a quantidade que vem na caixa e informe a venda em caixas/pacotes ou a falta em CXU/HEC.'
}
window.openCalculatorCuHl=open;
})();