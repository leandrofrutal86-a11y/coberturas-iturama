(()=>{
'use strict';
const $=id=>document.getElementById(id);
let running=false;
const api='https://harlrfhukjvhpufwhtep.supabase.co/functions/v1/admin-api';
const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
function status(text,ok=false){
 const el=$('statusVendas');if(el){el.className=ok?'ok':/^(Falha|Erro|Não foi possível)/i.test(text)?'bad':'notice';el.textContent=text}
}

function nhead(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function parseDate(v){
 if(!v)return '';
 if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);
 if(typeof v==='number'&&window.XLSX?.SSF?.parse_date_code){const d=XLSX.SSF.parse_date_code(v);if(d)return String(d.y).padStart(4,'0')+'-'+String(d.m).padStart(2,'0')+'-'+String(d.d).padStart(2,'0')}
 const x=String(v).trim();let m=x.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);if(m)return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
 m=x.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
 const d=new Date(x);return isNaN(d)?'':d.toISOString().slice(0,10)
}
function parseNum(v){if(typeof v==='number')return Number.isFinite(v)?v:0;let x=String(v??'').trim().replace(/[^0-9,.-]/g,'');if(!x)return 0;if(x.includes(','))x=x.replace(/\./g,'').replace(',','.');const n=Number(x);return Number.isFinite(n)?n:0}
function autoGroup(marca,descricao){const x=nhead(String(marca||'')+' '+String(descricao||''));if(/(ESTRELLAGALICIA|EISENBAHN|KAISER|BAVARIA|CERVEJA|CHOPP|SOLPREMIUM)/.test(x))return'CERVEJA';if(/(AGUA|CRYSTAL)/.test(x))return'AGUA';if(/(RTD|SMIRNOFFICE|MIXEDDRINK|BEATS)/.test(x))return'ARTD';if(/(MONSTER|DELVALLE|POWERADE|ADES|LEAO|NECTAR|SUCO|CHA|MATTE)/.test(x))return'NCSD';if(/(COCACOLA|FANTA|SPRITE|KUAT|SCHWEPPES|GUARANA|REFRIGERANTE)/.test(x))return'SSD';return''}
async function robustValidate(file){
 const prev=$('prev'),btn=$('btnAtualizar');if(prev)prev.classList.add('hide');if(btn)btn.disabled=true;status('');
 if(!file)return;
 try{
  if(!window.XLSX)throw Error('Leitor de Excel ainda não carregou.');
  const ab=await file.arrayBuffer(),wb=XLSX.read(ab,{type:'array',cellDates:true}),ws=wb.Sheets[wb.SheetNames[0]],arr=XLSX.utils.sheet_to_json(ws,{defval:'',raw:true});
  if(!arr.length)throw Error('Planilha vazia.');
  const map={};Object.keys(arr[0]).forEach(k=>map[nhead(k)]=k);
  const find=(...names)=>names.map(n=>map[nhead(n)]).find(Boolean);
  const cCliente=find('Cliente','PV','Código Cliente','Cod Cliente'),cRota=find('Rota','Rota Consultor'),cRazao=find('Razão Social','Razao Social'),cMaterial=find('Material','Código Material','Cod Material'),cMarca=find('Marca'),cDesc=find('Descrição','Descricao'),cSub=find('Subcanal'),cData=find('Data Nota Fiscal','Data da Nota Fiscal'),cOrigem=find('Origem'),cQtd=find('Qtde','Qtd','Quantidade','Quantidade Caixa','Qtd Caixa'),cValor=find('Valor Pago','Valor Faturamento','Faturamento','Valor Líquido','Valor Venda','Receita','Valor Total'),cDoc=find('Tipo de Documento','Tipo Documento','Tipo Doc'),cCat=find('Categoria','Grupo Comercial','Grupo Faturamento','Segmento');
  if(!cCliente||!cRota||!cMaterial)throw Error('Planilha incompatível: faltam Cliente, Rota ou Material.');
  const out=[];
  for(const r of arr){
   const cliente=String(r[cCliente]??'').trim(),rota=String(r[cRota]??'').trim(),material=String(r[cMaterial]??'').trim();
   if(!cliente||!rota||!material)continue;
   const marca=String(r[cMarca]??'').trim(),descricao=String(r[cDesc]??'').trim();
   out.push({cliente,rota,razao:String(r[cRazao]??'').trim(),material,marca,descricao,subcanal:String(r[cSub]??'').trim(),data_nota_fiscal:parseDate(r[cData]),origem:String(r[cOrigem]??'').trim(),quantidade_caixa:parseNum(r[cQtd]),valor_faturamento:parseNum(r[cValor]),grupo_faturamento:cCat?String(r[cCat]??'').trim():autoGroup(marca,descricao),tipo_documento:String(r[cDoc]??'').trim()})
  }
  if(!out.length)throw Error('Nenhuma linha de venda válida encontrada.');
  try{linhasImport=out}catch(e){window.linhasImport=out}
  if($('pLinhas'))$('pLinhas').textContent=out.length.toLocaleString('pt-BR');
  if($('pRotas'))$('pRotas').textContent=new Set(out.map(x=>x.rota)).size;
  if($('pClientes'))$('pClientes').textContent=new Set(out.map(x=>x.cliente)).size;
  const ds=out.map(x=>x.data_nota_fiscal).filter(Boolean).sort();
  if($('pPeriodo'))$('pPeriodo').textContent=ds.length?ds[0].split('-').reverse().join('/')+' a '+ds[ds.length-1].split('-').reverse().join('/'):'Sem data';
  if(prev)prev.classList.remove('hide');if(btn)btn.disabled=false;status('Planilha pronta para atualizar.',true)
 }catch(e){status(String(e?.message||e))}
}
function installValidatorOverride(){
 try{window.validarExcel=robustValidate;validarExcel=robustValidate}catch(e){}
 const input=$('excel');if(!input||input.dataset.robustValidator==='1')return;
 input.dataset.robustValidator='1';
 input.onchange=e=>robustValidate(e.target.files?.[0]);
}

function sessionToken(){
 try{return String(typeof token!=='undefined'?token:sessionStorage.getItem('admToken')||'')}
 catch{return String(sessionStorage.getItem('admToken')||'')}
}
async function request(action,body={},timeout=23000){
 const ctrl=new AbortController(),abort=setTimeout(()=>ctrl.abort(),timeout);
 try{
  const resp=await fetch(api+'?v='+Date.now(),{
   method:'POST',mode:'cors',cache:'no-store',credentials:'omit',
   headers:{'Content-Type':'text/plain;charset=UTF-8','Accept':'application/json'},
   signal:ctrl.signal,body:JSON.stringify({action,token:sessionToken(),...body})
  });
  const j=await resp.json().catch(()=>({}));
  if(!resp.ok||j.error){
   const e=new Error(j.error||'Servidor respondeu com erro '+resp.status);
   e.permanent=[400,401,403].includes(resp.status);
   throw e
  }
  return j
 }finally{clearTimeout(abort)}
}
async function retry(action,body,attempts=3,timeout=23000){
 let last;
 for(let n=0;n<attempts;n++){
  try{return await request(action,body,timeout)}
  catch(e){
   if(e.permanent)throw e;last=e;
   if(n<attempts-1)await pause(650*(n+1))
  }
 }
 throw last
}
function summary(rows){
 const dates=rows.map(x=>String(x.data_nota_fiscal||'').slice(0,10)).filter(Boolean).sort();
 return{total:rows.length,latest:dates[dates.length-1]||''}
}
async function checkFinished(id,expected){
 for(let i=0;i<4;i++){
  try{
   const j=await retry('import_vendas_status',{import_id:id},2,15000);
   if(j.finished&&Number(j.registros)===expected)return true
  }catch(e){}
  if(i<3)await pause(1300)
 }
 return false
}
async function resilientImport(){
 if(running)return;
 const rows=typeof linhasImport!=='undefined'&&Array.isArray(linhasImport)?linhasImport:null;
 if(!rows?.length){status('Selecione uma planilha e aguarde a validação.');return}
 const btn=$('btnAtualizar'),sum=summary(rows),batchSize=400,totalBatches=Math.ceil(rows.length/batchSize);
 running=true;if(btn)btn.disabled=true;
 let id='',committed=false;
 try{
  status('Conferindo a base atual no servidor...');
  try{
   const old=await retry('vendas_resumo',{},2,15000);
   if(Number(old.registros)===sum.total&&String(old.ultima_data||'')===sum.latest){
    const update=confirm('O servidor já tem '+sum.total.toLocaleString('pt-BR')+' vendas e a mesma data final ('+sum.latest.split('-').reverse().join('/')+'). A atualização anterior pode ter sido concluída.\n\nOK = substituir novamente as vendas da planilha.\nCANCELAR = manter a base atual.');
    if(!update){
     status('✓ A base atual foi mantida. O servidor contém '+Number(old.registros).toLocaleString('pt-BR')+' vendas até '+sum.latest.split('-').reverse().join('/')+'.',true);
     return
    }
   }
  }catch(e){
   if(!confirm('Não foi possível verificar a base atual.\n\nDeseja continuar o envio da planilha mesmo assim?')){status('Envio cancelado. A base de vendas não foi alterada.');return}
  }
  if(!confirm('Confirma a substituição da base de vendas por '+rows.length.toLocaleString('pt-BR')+' linhas?\n\nA tabela atual só será substituída depois que todas as partes forem recebidas e conferidas.')){status('Envio cancelado. A base de vendas não foi alterada.');return}
  status('Iniciando envio seguro de '+totalBatches+' partes...');
  const start=await retry('import_vendas_inicio',{total:rows.length,lotes:totalBatches},3);
  id=start.import_id;
  let nextPart=0,partsSent=0,uploadError=null;
  const workers=Array.from({length:Math.min(5,totalBatches)},()=>async()=>{
   while(!uploadError){
    const partIndex=nextPart++;
    if(partIndex>=totalBatches)return;
    try{
     await retry('import_vendas_parte',{import_id:id,parte:partIndex,rows:rows.slice(partIndex*batchSize,(partIndex+1)*batchSize)},4,27000);
     partsSent++;
     status('Enviando vendas: '+partsSent+' de '+totalBatches+' partes concluídas ('+Math.min(partsSent*batchSize,rows.length).toLocaleString('pt-BR')+' / '+rows.length.toLocaleString('pt-BR')+' linhas)...');
    }catch(e){uploadError=e;return}
   }
  });
  await Promise.all(workers.map(worker=>worker()));
  if(uploadError)throw uploadError;
  if(partsSent!==totalBatches)throw Error('O envio não confirmou todos os lotes.');
  status('Todas as partes recebidas. Gravando e conferindo a base completa...');
  try{
   const done=await request('import_vendas_concluir',{import_id:id},125000);
   if(Number(done.registros)!==rows.length)throw Error('O total gravado não corresponde à planilha.');
   committed=true
  }catch(e){
   status('Conferindo se o servidor concluiu a atualização...');
   committed=await checkFinished(id,rows.length);
   if(!committed)throw e
  }
  status('✓ Atualização concluída e confirmada: '+rows.length.toLocaleString('pt-BR')+' vendas gravadas. Metas e demais cadastros preservados.',true);
  try{
   const fresh=window.__refreshAdminData?.(true);
   if(fresh&&typeof fresh.catch==='function')fresh.catch(e=>console.warn('Base gravada; painel ainda não recarregou.',e));
   else if(typeof renderBase==='function'&&typeof dash!=='undefined'&&dash)renderBase()
  }catch(e){console.warn('Base gravada; painel ainda não recarregou.',e)}
 }catch(e){
  if(id&&!committed){
   const confirmed=await checkFinished(id,rows.length);
   if(confirmed){status('✓ A atualização foi concluída no servidor: '+rows.length.toLocaleString('pt-BR')+' vendas gravadas.',true);return}
  }
  status('Falha no envio: '+String(e?.message||e)+'. A base anterior foi preservada se a confirmação não foi concluída. Tente novamente.');
 }finally{running=false;if(btn)btn.disabled=false}
}
window.__resilientImportVendas=resilientImport;installValidatorOverride();setTimeout(installValidatorOverride,250);setTimeout(installValidatorOverride,1000);
window.atualizarVendas=resilientImport;
try{atualizarVendas=resilientImport}catch(e){}
})();
;(()=>{if(document.getElementById('mesAnteriorB2BLoader'))return;const s=document.createElement('script');s.id='mesAnteriorB2BLoader';s.src='vendas-mes-anterior-b2b.js?v=20261129-novo-modelo-02';s.async=false;document.head.appendChild(s)})();
