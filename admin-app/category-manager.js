(()=>{
const CFGAPI='https://harlrfhukjvhpufwhtep.supabase.co/functions/v1/admin-config-api';
let cmVolumePacks={},cmVolumeSeq=0,cmVolumeTimer=null,cmVolumeKey='',cmVolumeRemote=[],cmVolumeExcluded=[],cmVolumeRequired=[],cmVolumeLoaded=false,cmVolumeError='';const converted=t=>['volume_cxu','volume_hec'].includes(String(t||'')),volumeType=t=>t==='volume'||converted(t),volumeUnit=t=>t==='volume_cxu'?'CXU':t==='volume_hec'?'HEC':'cx';
let cmGroups=[[]],cmRules=[],cmOptionsCache={},cmOptionsPending={},cmCardFile=null,cmColorDirty=false,cmProductState=null,cmProductTimer=null;
let impCat='',impRows=[],impLoadSeq=0,impBusy=false,impEdit=null,impDirty=false;
const q=id=>document.getElementById(id);
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fieldLabel=f=>({material:'Código / Material',marca:'Marca',descricao:'Produto / Descrição',origem:'Origem',grupo_faturamento:'Categoria da planilha'}[f]||f);
async function cfgPost(x){const r=await fetch(CFGAPI,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)}),j=await r.json();if(!r.ok)throw Error(j.error||'Erro');return j}
async function cmResizeCardImage(file){
 if(!file)return null;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use uma imagem JPG, PNG ou WEBP.');
 if(file.size>12*1024*1024)throw Error('A imagem original deve ter no máximo 12 MB.');
 const bmp=await createImageBitmap(file),max=900,scale=Math.min(1,max/Math.max(bmp.width,bmp.height)),w=Math.max(1,Math.round(bmp.width*scale)),h=Math.max(1,Math.round(bmp.height*scale));
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d');ctx.clearRect(0,0,w,h);ctx.drawImage(bmp,0,0,w,h);bmp.close?.();
 const blob=await new Promise(res=>cv.toBlob(res,'image/webp',0.88));if(!blob)throw Error('Não foi possível preparar a imagem.');
 return new File([blob],'categoria-card.webp',{type:'image/webp'});
}
async function cmUploadCard(id,file){
 const resized=await cmResizeCardImage(file),fd=new FormData();fd.append('action','upload_category_card');fd.append('token',token);fd.append('id',String(id));fd.append('file',resized);
 const r=await fetch(CFGAPI,{method:'POST',body:fd}),j=await r.json();if(!r.ok||j.error)throw Error(j.error||'Erro ao enviar imagem');return j
}
function cmPreviewCard(url,color){
 const box=q('cmCardPreview');if(!box)return;
 box.style.background=color||'#e30613';
 box.innerHTML=url?'<div style="height:110px;background:#fff;border-radius:12px;display:grid;place-items:center;overflow:hidden"><img src="'+E(url)+'" style="max-width:92%;max-height:96px;object-fit:contain"></div><div style="padding:9px 4px;color:#fff;font-weight:900">Prévia do cartão</div>':'<div style="height:110px;background:#fff;border-radius:12px;display:grid;place-items:center;color:#73808c">Sem imagem</div><div style="padding:9px 4px;color:#fff;font-weight:900">Prévia do cartão</div>';
}
window.cmCardFileChanged=function(input){cmCardFile=input?.files?.[0]||null;if(!cmCardFile)return;const u=URL.createObjectURL(cmCardFile);cmPreviewCard(u,q('cmColor')?.value||'#e30613')}
window.cmCardColorChanged=function(){cmColorDirty=true;cmPreviewCard(q('cmCardImageUrl')?.value||'',q('cmColor')?.value||'#e30613')}
window.cmGetVisualColor=function(id){return id&&!cmColorDirty?(config?.categorias?.find(x=>Number(x.id)===Number(id))?.cor_card||''):(q('cmColor')?.value||'#e30613')}
window.cmHasSelectedCardImage=function(){return !!cmCardFile}
window.cmUploadSelectedCardImage=async function(id){if(!cmCardFile)return null;const r=await cmUploadCard(id,cmCardFile);cmCardFile=null;return r}
window.cmRemoveCardImage=async function(){const id=Number(q('cmId')?.value||0);if(!id){cmCardFile=null;q('cmCardFile').value='';q('cmCardImageUrl').value='';cmPreviewCard('',q('cmColor').value);return}if(!confirm('Remover a imagem desta categoria?'))return;await cfgPost({action:'remove_category_card',token,id});cmCardFile=null;await carregarTudo();await cmEditCategory(id)}
function cmMetaState(){
 const rota=q('metaRota')?.value||sessionStorage.getItem('adm_meta_rota')||'';
 const cat=q('metaCat')?.value||sessionStorage.getItem('adm_meta_cat')||'';
 return{rota,cat}
}
function cmSaveMetaState(){
 const s=cmMetaState();
 try{if(s.rota)sessionStorage.setItem('adm_meta_rota',s.rota);if(s.cat)sessionStorage.setItem('adm_meta_cat',s.cat)}catch{}
 return s
}
function cmRestoreMetaState(s){
 if(!s)s=cmMetaState();
 const r=q('metaRota'),cat=q('metaCat');if(!r||!cat)return;
 if(s.rota&&[...r.options].some(o=>o.value===s.rota))r.value=s.rota;
 if(s.cat&&[...cat.options].some(o=>o.value===String(s.cat)))cat.value=String(s.cat);
 try{if(r.value)sessionStorage.setItem('adm_meta_rota',r.value);if(cat.value)sessionStorage.setItem('adm_meta_cat',cat.value)}catch{}
 carregaMetaAtual();
}
function install(){
  const btn=[...document.querySelectorAll('.tabs button')].find(b=>String(b.getAttribute('onclick')||'').includes("aba('metas'"));
  if(btn)btn.textContent='🎯 Metas e Categorias';
  const sec=q('metas');if(!sec)return;
  sec.innerHTML=`<div class="box"><h2>Metas e Categorias</h2><div class="notice"><b>Defina como a categoria será encontrada na planilha de vendas.</b> Escolha a coluna da planilha e selecione os valores que já existem na base de Vendas.</div><div class="form2"><div><h3>Categorias</h3><button class="red" onclick="cmNewCategory()">+ NOVA CATEGORIA</button><div id="cmCatList" style="margin-top:12px"><p class="small">Carregando categorias...</p></div></div><div><h3>Editar categoria</h3><input id="cmId" type="hidden"><div class="form2"><div><label>Nome da categoria</label><input id="cmName" placeholder="Ex.: FATURAMENTO ESTRELLA"></div><div><label>Tipo de resultado</label><select id="cmResultType" onchange="cmResultTypeChanged()"><option value="cobertura">Cobertura / quantidade de clientes</option><option value="volume">Volume / caixas físicas</option><option value="volume_cxu">Volume / Caixa Unitária (CXU)</option><option value="volume_hec">Volume / Hectolitros (HEC)</option><option value="faturamento">Faturamento / valor vendido</option><option value="imperdoaveis_ssd">Imperdoáveis SSD</option><option value="imperdoaveis_still">Imperdoáveis STILL</option><option value="imperdoaveis_artd">Imperdoáveis ARTD</option></select></div></div><div style="margin-top:10px"><label>Categoria principal (opcional)</label><select id="cmParent"><option value="">Nenhuma — categoria independente</option></select><p class="small">Escolha uma categoria principal para agrupar este incentivo dentro dela. A regra e a meta da categoria continuam independentes.</p></div><div class="form2" style="margin-top:10px"><div><label>Buscar na coluna da planilha</label><select id="cmField" onchange="cmFieldChanged()"><option value="material">Código / Material</option><option value="marca">Marca</option><option value="grupo_faturamento">Categoria da planilha</option><option value="descricao">Produto / Descrição</option><option value="origem">Origem</option></select><p class="small" style="margin-top:6px">Você pode montar Cobertura, Volume ou Faturamento por código, marca, categoria da planilha ou produto.</p></div><div id="cmResultHint" class="notice" style="margin:0;padding:9px">Cobertura: conta clientes que atenderam à regra.</div></div><div style="margin-top:10px"><label>Regra</label><select id="cmMode" onchange="cmModeChanged()"><option value="ou">Qualquer um (OU)</option><option value="todos">Todos obrigatórios (E)</option><option value="grupos">Grupos obrigatórios</option></select></div><div id="cmBuilder" style="border:1px solid #e1e5e9;border-radius:14px;padding:14px;margin-top:12px;background:#fafbfc"></div><div id="cmVolumes" style="display:none;margin-top:10px;padding:10px;border:1px solid #cbd5e1;border-radius:10px"><b>Embalagens dos produtos</b><p class="small">Ao incluir um código, informe o tamanho em ml e a quantidade de unidades por caixa. Os campos aparecem automaticamente. Dados identificados na descrição serão preenchidos e podem ser corrigidos. Vasilhames e mercearia doce não entram na conversão.</p><button type="button" onclick="cmLoadVolumePacks()">ATUALIZAR EMBALAGENS</button><div id="cmVolumeStatus" class="small"></div><div id="cmVolumeRows" style="max-height:460px;overflow:auto"></div></div><div style="margin-top:10px"><label>Tabela no Acompanhamento (ADM)</label><select id="cmPriority"><option value="1">Prioridade (Tabela 1)</option><option value="2">Prioridade 2 (Tabela 2)</option><option value="3">Faturamento</option><option value="4">Volume (CXU / HEC)</option></select><p class="small">Categorias de faturamento ficam exclusivamente na tabela Faturamento.</p></div><div class="action" style="margin-top:10px"><button type="button" onclick="cmSavePlacement()" style="background:#1769aa;color:#fff">SALVAR SOMENTE TABELA</button></div><div style="margin-top:10px"><label>Excluir subcanal (opcional)</label><input id="cmExclude" onchange="cmVolumeSync()" placeholder="Ex.: DEPOSITO DE BEBIDAS"></div><div id="cmB2BPrevWrap" style="display:none;margin-top:12px;border:1px solid #f0c36d;border-radius:14px;padding:12px;background:#fff8e8"><h3 style="margin:0 0 8px">Regra da Recompra B2B</h3><label>Considerar 1 compra no mês anterior + 1 compra no mês atual?</label><select id="cmB2BPrev"><option value="sim">SIM — considerar mês anterior</option><option value="nao">NÃO — exigir 2 compras no mês atual</option></select><p class="small" style="margin-top:7px">SIM: vale 2 compras no mês atual OU 1 no mês anterior + 1 no atual. NÃO: vale somente 2 compras no mês atual.</p></div><div style="margin-top:12px;border:1px solid #dce5ed;border-radius:14px;padding:12px;background:#f8fafc"><h3 style="margin:0 0 10px">Visual em Coberturas dos Incentivos</h3><div class="form2"><div><label>Imagem do cartão</label><input id="cmCardFile" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onchange="cmCardFileChanged(this)"><input id="cmCardImageUrl" type="hidden"><p class="small">A imagem é reduzida automaticamente antes do envio para caber corretamente no cartão, sem deformar.</p></div><div><label>Cor da faixa inferior</label><input id="cmColor" type="color" value="#e30613" onchange="cmCardColorChanged()" style="width:100%;height:48px;padding:4px"><p class="small">Escolha a cor que aparecerá na parte inferior do cartão.</p></div></div><div id="cmCardPreview" style="max-width:220px;margin-top:10px;border-radius:16px;padding:8px;background:#e30613"></div><button type="button" onclick="cmRemoveCardImage()" style="margin-top:8px">REMOVER IMAGEM</button></div><div class="action" style="margin-top:12px"><button class="red" onclick="cmSaveCategory()">SALVAR CATEGORIA E REGRA</button><button onclick="cmNewCategory()">NOVA / LIMPAR</button><button id="cmDelete" class="dark" onclick="cmDeleteCategory()">EXCLUIR CATEGORIA</button></div><p id="cmStatus"></p><div id="cmPreview" class="notice" style="background:#f7f8fa"></div></div></div></div><div class="box"><h2>Alterar Meta</h2><div class="form3"><div><label>Consultor</label><select id="metaRota" onchange="cmSaveMetaState();carregaMetaAtual()"></select></div><div><label>Categoria</label><select id="metaCat" onchange="cmSaveMetaState();carregaMetaAtual()"></select></div><div><label>Nova meta</label><input id="metaValor" type="number" min="0" step="0.01"></div></div><button class="red" onclick="salvarMeta()">SALVAR META</button><p id="metaStatus"></p></div>`;
  q('cmExclude')?.addEventListener('change',()=>{cmVolumeSync();cmProductSync()});
  const old=renderBase;renderBase=function(){const keep=cmSaveMetaState();cmRenderCategoryList();try{old()}finally{setTimeout(()=>cmRestoreMetaState(keep),0)}};
  if(config){const keep=cmMetaState();const opts=(dash?.consultores||config.consultores||[]).map(c=>`<option value="${E(c.rota)}">${E(c.rota)} - ${E(c.nome)}</option>`).join('');q('metaRota').innerHTML=opts;q('metaCat').innerHTML=(dash?.categorias||(config.categorias||[]).filter(c=>c.ativo!==false&&!c.is_principal)).map(c=>`<option value="${c.id}">${E(c.nome)}</option>`).join('');cmRenderCategoryList();cmRestoreMetaState(keep)}
  cmNewCategory();
}
window.cmRenderCategoryList=cmRenderCategoryList;
window.cmCategoryLoadError=function(){if(!config&&q('cmCatList'))q('cmCatList').innerHTML='<p class="small">Não foi possível carregar as categorias. Nenhum cadastro foi alterado.</p><button type="button" onclick="window.__refreshAdminData?.(true)">TENTAR NOVAMENTE</button>'};
window.cmSaveMetaState=cmSaveMetaState;
window.cmRestoreMetaState=cmRestoreMetaState;
function cmRenderCategoryList(){if(!config||!q('cmCatList'))return;
 const cats=[...(config.categorias||[])].sort((a,b)=>Number(a.posicao_acomp??a.ordem??999)-Number(b.posicao_acomp??b.ordem??999)||Number(a.id)-Number(b.id));
 const group=(priority,title)=>{const items=cats.filter(c=>Number(c.prioridade_acomp||2)===priority);return `<section style="border:1px solid #dce5ef;border-radius:14px;padding:10px;margin:12px 0;background:#fff"><h3 style="margin:0 0 10px;padding:10px;border-radius:9px;background:${priority===1?'#dceefa':priority===2?'#fff0d7':'#e8f8ef'};color:#1e3446">${title} <small style="font-weight:normal">(${items.length})</small></h3>${items.map((c,i)=>`<div class="cmQuickRow" style="display:flex;align-items:center;gap:5px;margin-bottom:7px;background:#f6f7f8;border-radius:12px;padding:5px;min-width:0"><button id="cmCat_${c.id}" style="flex:1;min-width:0;text-align:left;background:transparent;color:#161b20;font-size:13px;overflow-wrap:anywhere;padding:9px 4px" onclick="cmEditCategory(${c.id})">${c.ativo===false?'🙈 [OCULTA] ':''}${c.is_principal===true?'📁 ':''}${E(c.nome)}${c.is_principal===true?' • Principal':c.tipo_regra==='recompra'?' • 🔁 Recompra':c.tipo_regra==='faturamento'?' • 💰 Faturamento':volumeType(c.tipo_regra)?' • Volume ('+volumeUnit(c.tipo_regra)+')':''}</button><button type="button" title="${c.ativo===false?'Voltar a exibir no acompanhamento':'Ocultar do acompanhamento'}" style="padding:7px 8px;background:${c.ativo===false?'#d8f3df':'#fbe3e3'};color:#233;white-space:nowrap;font-size:11px" onclick="cmToggleVisibility(${c.id})">${c.ativo===false?'👁 Exibir':'🙈 Ocultar'}</button><button type="button" title="Enviar para ${priority===1?'Prioridade 2':'Prioridade'}" aria-label="Mover ${E(c.nome)} para ${priority===1?'Prioridade 2':'Prioridade'}" style="padding:8px 6px;background:#e8edf5;color:#17496d;font-size:11px;white-space:nowrap" onclick="cmQuickTable(${c.id},'${priority===1?2:1}')">→ T${priority===1?2:1}</button><div style="display:flex;flex-direction:column;gap:3px"><button type="button" title="Subir" aria-label="Subir ${E(c.nome)}" ${i===0?'disabled':''} style="padding:4px 9px;background:#dce9f5;color:#16446c" onclick="cmQuickMove(${c.id},-1)">↑</button><button type="button" title="Descer" aria-label="Descer ${E(c.nome)}" ${i===items.length-1?'disabled':''} style="padding:4px 9px;background:#dce9f5;color:#16446c" onclick="cmQuickMove(${c.id},1)">↓</button></div></div>`).join('')||'<p class="small">Nenhuma categoria nesta tabela.</p>'}</section>`};
 q('cmCatList').innerHTML=group(1,'PRIORIDADE — TABELA 1')+group(2,'PRIORIDADE 2 — TABELA 2')+group(3,'💰 FATURAMENTO')+group(4,'📦 VOLUME — CXU / HEC');
}
let cmQuickBusy=false;
window.cmToggleVisibility=async function(id){if(cmQuickBusy)return;const c=config?.categorias?.find(x=>Number(x.id)===Number(id));if(!c)return;const visible=c.ativo===false;cmQuickBusy=true;try{await cfgPost({action:'set_category_visibility',token,id,ativo:visible});c.ativo=visible;cmRenderCategoryList();q('cmStatus').className='ok';q('cmStatus').textContent=visible?'Categoria reativada. Atualize o acompanhamento para visualizá-la.':'Categoria ocultada do acompanhamento. Regras e metas foram mantidas.';if(typeof carregarTudo==='function')await carregarTudo()}catch(e){q('cmStatus').className='bad';q('cmStatus').textContent=e.message}finally{cmQuickBusy=false}};

window.cmQuickTable=async function(id,value,sel){if(cmQuickBusy)return;const c=config.categorias.find(x=>Number(x.id)===Number(id));if(!c)return;if(converted(c.tipo_regra)||String(c.tipo_regra||'')==='faturamento'){q('cmStatus').className='bad';q('cmStatus').textContent='Esta categoria fica exclusivamente na tabela do seu tipo de resultado.';return;}cmQuickBusy=true;if(sel)sel.disabled=true;try{await cfgPost({action:'set_category_placement',token,id,prioridade_acomp:Number(value),posicao_acomp:9999});c.prioridade_acomp=Number(value);c.posicao_acomp=9999;if(Number(q('cmId')?.value)===Number(id)){q('cmPriority').value=String(value);}cmRenderCategoryList();q('cmStatus').className='ok';q('cmStatus').textContent='Tabela alterada. Regras e metas preservadas.'}catch(e){if(sel)sel.value=String(c.prioridade_acomp||2);q('cmStatus').className='bad';q('cmStatus').textContent=e.message}finally{cmQuickBusy=false;if(sel)sel.disabled=false}};
window.cmQuickMove=async function(id,direction){if(cmQuickBusy)return;const c=config.categorias.find(x=>Number(x.id)===Number(id));if(!c)return;cmQuickBusy=true;try{await cfgPost({action:'reorder_category_placement',token,id,prioridade_acomp:Number(c.prioridade_acomp||2),direction});const list=config.categorias.filter(x=>Number(x.prioridade_acomp||2)===Number(c.prioridade_acomp||2)).sort((a,b)=>Number(a.posicao_acomp??a.ordem??999)-Number(b.posicao_acomp??b.ordem??999)||Number(a.id)-Number(b.id));const ix=list.findIndex(x=>Number(x.id)===Number(id)),to=ix+direction;if(to>=0&&to<list.length){[list[ix],list[to]]=[list[to],list[ix]];list.forEach((x,i)=>x.posicao_acomp=i+1)}cmRenderCategoryList();q('cmStatus').className='ok';q('cmStatus').textContent='Posição atualizada no acompanhamento.'}catch(e){q('cmStatus').className='bad';q('cmStatus').textContent=e.message}finally{cmQuickBusy=false}};
window.cmSyncB2BPrev=cmSyncB2BPrev;
function cmSyncB2BPrev(){
 const name=String(q('cmName')?.value||'').trim().toUpperCase();
 const wrap=q('cmB2BPrevWrap');
 if(wrap)wrap.style.display=name==='RECOMPRA B2B'?'block':'none';
}
function cmFillParentOptions(selected='',excludeId=0){const el=q('cmParent');if(!el)return;const parents=(config?.categorias||[]).filter(c=>c.is_principal===true&&Number(c.id)!==Number(excludeId)&&c.ativo!==false).sort((a,b)=>Number(a.ordem||999)-Number(b.ordem||999)||String(a.nome).localeCompare(String(b.nome),'pt-BR'));el.innerHTML='<option value="">Nenhuma — categoria independente</option>'+parents.map(c=>'<option value="'+Number(c.id)+'">'+E(c.nome)+'</option>').join('');el.value=String(selected||'');}
window.cmNewCategory=function(){cmProductReset();q('cmId').value='';q('cmName').value='';q('cmResultType').disabled=false;q('cmResultType').value='cobertura';q('cmField').value='material';q('cmMode').value='ou';q('cmExclude').value='';q('cmPriority').value='2';q('cmColor').value='#e30613';if(q('cmB2BPrev'))q('cmB2BPrev').value='sim';q('cmCardImageUrl').value='';q('cmCardFile').value='';cmCardFile=null;cmColorDirty=true;cmPreviewCard('','#e30613');cmGroups=[[]];cmRules=[];cmVolumeReset();cmVolumePacks={};q('cmDelete').style.display='none';document.querySelectorAll('[id^=cmCat_]').forEach(x=>x.style.background='#f6f7f8');q('cmStatus').textContent='';cmFillParentOptions('',0);cmSyncB2BPrev();cmResultTypeChanged();cmRenderBuilder()};
window.cmEditCategory=async function(id){cmProductReset();const c=config.categorias.find(x=>Number(x.id)===Number(id));if(!c)return;cmVolumeReset();cmGroups=[[]];cmRules=[];cmVolumePacks={...(c.volume_embalagens||{})};document.querySelectorAll('[id^=cmCat_]').forEach(x=>x.style.background='#f6f7f8');const b=q('cmCat_'+id);if(b)b.style.background='#ffe5e5';q('cmId').value=id;q('cmName').value=c.nome;q('cmResultType').value=['imperdoaveis_ssd','imperdoaveis_still','imperdoaveis_artd','faturamento','volume','volume_cxu','volume_hec'].includes(String(c.tipo_regra||''))?c.tipo_regra:'cobertura';q('cmResultType').disabled=String(c.tipo_regra||'').startsWith('imperdoaveis_');cmFillParentOptions(c.categoria_principal_id||'',id);q('cmPriority').value=String(c.prioridade_acomp||2);cmResultTypeChanged();q('cmColor').value=c.cor_card||'#e30613';if(q('cmB2BPrev'))q('cmB2BPrev').value=c.b2b_considerar_mes_anterior===false?'nao':'sim';cmSyncB2BPrev();q('cmCardImageUrl').value=c.imagem_card_url||'';q('cmCardFile').value='';cmCardFile=null;cmColorDirty=false;cmPreviewCard(c.imagem_card_url||'',c.cor_card||'#e30613');q('cmDelete').style.display='inline-block';q('cmStatus').textContent='Carregando regra...';try{const r=await cfgPost({action:'category_rules',token,id});if(Number(q('cmId').value)!==Number(id))return;cmRules=r.regras||[];const campo=String(cmRules[0]?.campo||'material');q('cmField').value=['material','marca','descricao','origem','grupo_faturamento'].includes(campo)?campo:'material';const gs=[...new Set(cmRules.map(x=>Number(x.grupo||0)))];if(String(c.tipo_regra||'').toLowerCase()==='grupos'){if(cmRules.length===gs.length&&cmRules.every(x=>(x.valores||[]).length===1))q('cmMode').value='todos';else q('cmMode').value='grupos'}else q('cmMode').value='ou';cmGroups=gs.length?gs.map(g=>cmRules.filter(x=>Number(x.grupo||0)===g).flatMap(x=>x.valores||[]).map(String)):[[]];q('cmExclude').value=[...new Set(cmRules.flatMap(x=>x.excluir_subcanais||[]))].join(', ');q('cmStatus').textContent='';cmResultTypeChanged();cmRenderBuilder()}catch(e){q('cmStatus').className='bad';q('cmStatus').textContent=e.message}};

function cmImpType(){const t=q('cmResultType')?.value||'';return /^imperdoaveis_(ssd|still|artd)$/.test(t)?t.slice(13).toUpperCase():''}
function cmImpSync(){
 const enabled=!!cmImpType();
 if(!q('cmImpCss')){const s=document.createElement('style');s.id='cmImpCss';s.textContent='[data-cm-imp-hidden="1"]{display:none!important}.cmImpGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.cmImpList{max-height:370px;overflow:auto;overscroll-behavior:contain;border:1px solid #dce5ed;border-radius:10px;background:#fff}.cmImpRow{padding:10px;display:flex;align-items:flex-start;gap:8px;border-bottom:1px solid #e6ebef}.cmImpRow:last-child{border:0}.cmImpRow button{flex-shrink:0}.cmImpRow div{overflow-wrap:anywhere;min-width:0;flex:1}.cmImpEdit{background:#fff;border:1px solid #dce5ed;border-radius:12px;padding:12px;margin-top:12px}.cmImpEdit label{display:block;margin-top:8px}.cmImpEdit textarea{width:100%;min-height:84px;resize:vertical;border:1px solid #c6d1da;border-radius:8px;padding:10px;font:inherit}.cmImpActions{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}@media(max-width:650px){.cmImpGrid{grid-template-columns:1fr}}';document.head.appendChild(s)}
 const mode=q('cmMode');
 [q('cmField')?.parentElement,mode,mode?.previousElementSibling,q('cmExclude')?.parentElement,q('cmQtyWrap'),q('cmB2BPrevWrap')].filter(Boolean).forEach(el=>{if(enabled)el.dataset.cmImpHidden='1';else delete el.dataset.cmImpHidden});
 if(enabled){if(q('cmUseQty'))q('cmUseQty').checked=false;if(q('cmUseRepurchase'))q('cmUseRepurchase').checked=false;if(q('cmPreview'))q('cmPreview').innerHTML='<b>Validação por PV:</b> para cada subcanal, todos os grupos ativos devem ser atendidos. Basta vender um dos códigos de cada grupo.'}
 else if(impCat){impCat='';impRows=[];impEdit=null;impDirty=false;impLoadSeq++}
}
function cmImpOpen(){
 const cat=cmImpType();if(!cat)return;
 cmImpSync();
 if(impCat===cat&&q('cmImpPanel'))return;
 impCat=cat;impRows=[];impEdit=null;impDirty=false;
 q('cmBuilder').innerHTML='<div id="cmImpPanel"><b>Regras atuais — '+E(cat)+'</b><p class="small">Cada grupo ativo é obrigatório para o subcanal; os códigos dentro dele são alternativas (OU). As regras são compartilhadas pelo ADM e pelos consultores.</p><p id="cmImpStatus" role="status">Carregando regras...</p><div class="cmImpGrid"><div><label>Subcanal</label><select id="cmImpFilterSub"><option value="">Todos os subcanais</option></select></div><div><label>Situação</label><select id="cmImpFilterState"><option value="active">Ativas (valendo)</option><option value="all">Todas as regras</option><option value="inactive">Inativas</option></select></div></div><label style="display:block;margin-top:8px">Pesquisar código ou grupo</label><input id="cmImpSearch" placeholder="Ex.: 1704 ou Coca-Cola"><div class="cmImpActions"><button type="button" id="cmImpNew">+ NOVO GRUPO</button><button type="button" id="cmImpReload">RECARREGAR</button></div><p class="small" id="cmImpCount"></p><div class="cmImpList" id="cmImpList"></div><div id="cmImpEditor"></div></div>';
 q('cmImpFilterSub').onchange=cmImpRenderRows;q('cmImpFilterState').onchange=cmImpRenderRows;q('cmImpSearch').oninput=cmImpRenderRows;
 q('cmImpNew').onclick=()=>cmImpStart(0);
 q('cmImpReload').onclick=()=>{if(!impDirty||confirm('Descartar as alterações ainda não salvas?'))cmImpLoad()};
 cmImpLoad();
}
async function cmImpLoad(){
 const cat=impCat,seq=++impLoadSeq;
 if(!cat)return;
 q('cmImpStatus').textContent='Carregando regras...';q('cmImpNew').disabled=true;
 try{
   const result=await cfgPost({action:'imperdoaveis_rules',token,categoria:cat});
   if(seq!==impLoadSeq||cat!==cmImpType())return;
   impRows=result.items||[];impEdit=null;impDirty=false;cmImpFillSubs();cmImpRenderRows();q('cmImpEditor').innerHTML='';
   q('cmImpNew').disabled=false;q('cmImpStatus').textContent=impRows.filter(r=>r.ativo!==false).length+' grupos ativos carregados.';
 }catch(e){if(seq!==impLoadSeq)return;q('cmImpStatus').textContent=e.message||'Não foi possível carregar as regras.'}
}
function cmImpFillSubs(){
 const el=q('cmImpFilterSub'),old=el.value;
 const subs=[...new Set(impRows.map(r=>r.subcanal))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 el.innerHTML='<option value="">Todos os subcanais</option>'+subs.map(x=>'<option value="'+E(x)+'">'+E(x==='*'?'Todos (*)':x)+'</option>').join('');
 if(subs.includes(old))el.value=old;
}
const cmImpNorm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
function cmImpRenderRows(){
 const host=q('cmImpList');if(!host)return;
 const sub=q('cmImpFilterSub').value,st=q('cmImpFilterState').value,search=cmImpNorm(q('cmImpSearch').value).trim();
 const rows=impRows.filter(r=>(!sub||r.subcanal===sub)&&(st==='all'||(st==='active'&&r.ativo!==false)||(st==='inactive'&&r.ativo===false))&&(!search||cmImpNorm([r.nome_slot,r.subcanal,...(r.valores||[])].join(' ')).includes(search)));
 q('cmImpCount').textContent=rows.length+' grupo(s) encontrado(s)';
 host.innerHTML=rows.length?rows.map(r=>'<div class="cmImpRow"><div><b>'+E(r.nome_slot)+'</b><div class="small">'+E(r.subcanal==='*'?'Todos os subcanais':r.subcanal)+' • '+(r.ativo===false?'INATIVA':'ATIVA')+'</div><div style="margin-top:5px;font-size:13px">'+E((r.valores||[]).join(', '))+'</div></div><button type="button" onclick="cmImpStart('+Number(r.id)+')">Editar</button></div>').join(''):'<p class="small" style="padding:10px">Nenhum grupo encontrado.</p>';
}
function cmImpPeers(r){
 if(!r?.id)return [];
 const key=v=>JSON.stringify((Array.isArray(v)?v:[]).map(String).sort());
 return impRows.filter(x=>Number(x.id)!==Number(r.id)&&x.nome_slot===r.nome_slot&&x.campo===r.campo&&x.operador===r.operador&&x.ativo===r.ativo&&key(x.valores)===key(r.valores));
}
window.cmImpStart=function(id){
 if(impBusy)return;
 if(impDirty&&!confirm('Descartar as alterações ainda não salvas deste grupo?'))return;
 const sub=q('cmImpFilterSub').value;
 impEdit=id?impRows.find(r=>Number(r.id)===Number(id)):{categoria:impCat,subcanal:sub||'',nome_slot:'',campo:'material',operador:'IN',valores:[],ordem:1000,ativo:true};
 if(!impEdit)return;
 impDirty=false;
 const r=impEdit,peers=cmImpPeers(r),subs=[...new Set(impRows.map(x=>x.subcanal))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const sel=(v,arr)=>arr.map(([k,label])=>'<option value="'+E(k)+'" '+(k===v?'selected':'')+'>'+E(label)+'</option>').join('');
 q('cmImpEditor').innerHTML='<div class="cmImpEdit"><h3 style="margin:0">'+(id?'Editar grupo':'Novo grupo')+'</h3><label>Nome do grupo obrigatório</label><input id="cmImpName" value="'+E(r.nome_slot)+'" placeholder="Ex.: CCO LT 310ml"><label>Subcanal (* para todos)</label><input id="cmImpSub" list="cmImpSubList" value="'+E(r.subcanal)+'" placeholder="Selecione ou digite o subcanal"><datalist id="cmImpSubList"><option value="*">'+subs.filter(x=>x!=='*').map(x=>'<option value="'+E(x)+'">').join('')+'</datalist><div class="cmImpGrid"><div><label>Campo da venda</label><select id="cmImpField">'+sel(r.campo,[['material','Código / Material'],['marca','Marca'],['descricao','Descrição'],['marca_descricao','Marca + descrição']])+'</select></div><div><label>Comparação</label><select id="cmImpOp">'+sel(r.operador,[['IN','Igual a um dos valores (OU)'],['PREFIX_IN','Começa com um dos valores'],['CONTAINS','Contém um dos valores']])+'</select></div></div><label>Códigos / valores válidos</label><textarea id="cmImpCodes" placeholder="Separe por vírgulas ou quebras de linha">'+E((r.valores||[]).join(', '))+'</textarea><p class="small">Inclua ou apague os códigos diretamente. Para retirar um grupo inteiro da validação, desmarque Ativa.</p><div class="cmImpGrid"><div><label>Ordem do grupo</label><input id="cmImpOrder" type="number" min="0" max="99999" value="'+Number(r.ordem??1000)+'"></div><div><label style="display:flex;align-items:center;gap:7px"><input id="cmImpActive" type="checkbox" style="width:auto" '+(r.ativo!==false?'checked':'')+'> Regra ativa / obrigatória</label></div></div>'+(peers.length?'<label style="display:flex;align-items:flex-start;gap:7px"><input id="cmImpApplySame" type="checkbox" style="width:auto"> Aplicar somente os novos códigos também em '+peers.length+' outra(s) regra(s) idêntica(s): '+E([...new Set(peers.map(x=>x.subcanal))].join(', '))+'</label>':'')+'<div class="cmImpActions"><button type="button" class="red" id="cmImpSave">SALVAR GRUPO</button><button type="button" id="cmImpCancel">CANCELAR</button></div><p id="cmImpEditStatus" role="status"></p></div>';
 q('cmImpEditor').oninput=()=>{impDirty=true};q('cmImpEditor').onchange=()=>{impDirty=true};
 q('cmImpSave').onclick=()=>cmImpSaveRule();q('cmImpCancel').onclick=()=>{if(!impDirty||confirm('Descartar as alterações não salvas?')){impEdit=null;impDirty=false;q('cmImpEditor').innerHTML=''}};
 q('cmImpEditor').scrollIntoView({block:'nearest',behavior:'smooth'});
};
async function cmImpSaveRule(){
 const r=impEdit,st=q('cmImpEditStatus');if(!r||impBusy||!st)return false;
 const field=q('cmImpField').value,op=q('cmImpOp').value;
 const codes=[...new Set(q('cmImpCodes').value.split(field==='material'?/[\s,;]+/:/[,;\n\r]+/).map(v=>v.trim()).filter(Boolean))];
 const item={id:r.id,updated_at:r.updated_at,categoria:impCat,nome_slot:q('cmImpName').value.trim(),subcanal:q('cmImpSub').value.trim().toUpperCase(),campo:field,operador:op,valores:codes,ordem:Number(q('cmImpOrder').value),ativo:q('cmImpActive').checked,apply_same:q('cmImpApplySame')?.checked===true,peer_ids:cmImpPeers(r).map(x=>Number(x.id))};
 if(!item.nome_slot||!item.subcanal||!codes.length){st.textContent='Preencha o nome, o subcanal e pelo menos um código.';st.className='bad';return false}
 if(item.apply_same&&!confirm('Atualizar os códigos deste grupo e das outras regras idênticas nos subcanais indicados?'))return false;
 const cat=impCat;
 impBusy=true;q('cmImpSave').disabled=true;st.textContent='Salvando...';
 try{
  const result=await cfgPost({action:'save_imperdoavel_rule',token,item});
  if(impCat===cat&&q('cmImpEditor')){impRows=result.items||[];impEdit=null;impDirty=false;q('cmImpEditor').innerHTML='';cmImpFillSubs();cmImpRenderRows();q('cmImpStatus').textContent='Regra salva: '+result.updated+' grupo(s) atualizado(s). O cálculo já usa os códigos registrados.'}
  return true;
 }catch(e){st.textContent=e.message||'Falha ao salvar a regra.';st.className='bad';return false}
 finally{impBusy=false;if(q('cmImpSave'))q('cmImpSave').disabled=false}
}
async function cmSaveImpCategory(id,nome,parentId){
 const st=q('cmStatus'),tipo=q('cmResultType').value;
 const other=(config?.categorias||[]).find(c=>c.tipo_regra===tipo&&Number(c.id)!==Number(id));
 if(other){st.className='bad';st.textContent='Já existe '+other.nome+'. Selecione essa categoria para editar os códigos.';return}
 if(impBusy){st.textContent='Aguarde o salvamento do grupo.';return}
 if(impEdit&&impDirty&&!(await cmImpSaveRule())){st.className='bad';st.textContent='Revise e salve o grupo antes de salvar a categoria.';return}
 st.textContent='Salvando categoria de imperdoáveis...';st.className='';
 try{
  const result=await cfgPost({action:'save_category_full',token,id,nome,tipo_regra:tipo,prioridade_acomp:Number(q('cmPriority').value),cor_card:window.cmGetVisualColor(id),categoria_principal_id:parentId,regras:[]});
  if(cmCardFile)await cmUploadCard(result.id,cmCardFile);
  cmCardFile=null;await carregarTudo();await window.cmEditCategory(result.id);st.className='ok';st.textContent='Categoria de imperdoáveis salva. Os grupos e códigos estão preservados.';
 }catch(e){st.className='bad';st.textContent=e.message}
}

window.cmResultTypeChanged=function(){
 const type=q('cmResultType')?.value||'cobertura',hint=q('cmResultHint');
 if(hint)hint.textContent=cmImpType()?'Imperdoáveis: cada subcanal possui grupos obrigatórios e códigos alternativos.':converted(type)?('Volume: soma os litros vendidos de cada produto, dividido por '+(type==='volume_cxu'?'5,69 (CXU)':'100 (HEC)')+'. Confira as embalagens antes de salvar.'):type==='volume'?'Volume: soma a Quantidade Caixa de todas as vendas dos produtos selecionados, independentemente do cliente. A meta será em caixas.':type==='faturamento'?'Faturamento: soma o valor vendido das linhas que atenderem ao filtro. A meta também pode ser informada em R$.':'Cobertura: conta clientes que atenderam à regra.';const p=q('cmPriority');if(p){if(converted(type)){p.value='4';p.disabled=true}else if(type==='faturamento'){p.value='3';p.disabled=true}else{if(['3','4'].includes(p.value))p.value='2';p.disabled=false}}
 if(p){const o=p.querySelector('option[value="4"]');if(o)o.disabled=!converted(type)}const wasImp=!!impCat;cmImpSync();const mode=q('cmMode');if(mode){mode.disabled=volumeType(type);if(volumeType(type)){mode.value='ou';cmGroups=[[...new Set(cmGroups.flat().filter(Boolean))]]}}if(q('cmQtyWrap')){q('cmQtyWrap').style.display=volumeType(type)?'none':'grid';if(volumeType(type)){for(const id of ['cmUseQty','cmUseRepurchase'])if(q(id))q(id).checked=false;for(const id of ['cmQtyFields','cmRepFields'])if(q(id))q(id).style.display='none'}}if(q('cmVolumes'))q('cmVolumes').style.display=converted(type)?'block':'none';cmRenderBuilder();
}
window.cmFieldChanged=function(){cmGroups=[[]];q('cmStatus').className='';q('cmStatus').textContent='Coluna alterada. Selecione os valores da planilha para esta origem.';cmRenderBuilder()};
window.cmModeChanged=function(){const m=q('cmMode').value;if(m!=='grupos')cmGroups=[cmGroups.flat().filter(Boolean)];if(!cmGroups.length)cmGroups=[[]];cmRenderBuilder()};
window.cmAddValue=function(g){const id=q('cmMode').value==='grupos'?'cmVal_'+g:'cmVal',el=q(id),v=String(el?.value||'').trim();if(!v)return;if(!cmGroups[g])cmGroups[g]=[];cmGroups[g]=cmGroups[g].filter(Boolean);if(!cmGroups[g].includes(v))cmGroups[g].push(v);cmRenderBuilder()};
window.cmAddPicked=function(g){const el=q('cmPick_'+g),v=String(el?.value||'').trim();if(!v)return;if(!cmGroups[g])cmGroups[g]=[];cmGroups[g]=cmGroups[g].filter(Boolean);if(!cmGroups[g].includes(v))cmGroups[g].push(v);cmRenderBuilder()};
window.cmDelValue=function(g,i){cmGroups[g]=cmGroups[g].filter(Boolean);cmGroups[g].splice(i,1);cmRenderBuilder()};
window.cmAddGroup=function(){cmGroups.push([]);cmRenderBuilder()};
window.cmDelGroup=function(i){if(cmGroups.length<=1)return;cmGroups.splice(i,1);cmRenderBuilder()};
function chips(g,gi){return `<div id="cmChips_${gi}" style="display:flex;flex-wrap:wrap;gap:7px;margin-top:8px">${g.filter(Boolean).map((v,i)=>`<span style="background:#eef2f4;border-radius:999px;padding:7px 10px;font-weight:700">${E(v)} <button style="padding:0 3px;background:transparent;color:#b00" onclick="cmDelValue(${gi},${i})">×</button></span>`).join('')}</div>`}
function picker(gi,label){return `<div style="margin:10px 0;padding:10px;border:1px solid #e1e5e9;border-radius:10px;background:#fff"><label>Marcar ${E(label)} da planilha de Vendas</label><input id="cmPickFilter_${gi}" placeholder="Pesquisar..." oninput="cmFilterOptions(${gi})" style="margin:6px 0"><div id="cmPick_${gi}" data-cm-picker="${gi}" style="max-height:220px;overflow:auto;overscroll-behavior:contain;border:1px solid #dce5ed;border-radius:8px"><p class="small" style="padding:8px">Carregando opções...</p></div><div id="cmOptStatus_${gi}" class="small" style="margin-top:5px"></div></div>`}
const cmSearchNorm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
window.cmFilterOptions=function(gi){const host=q('cmPick_'+gi),needle=cmSearchNorm(q('cmPickFilter_'+gi)?.value);if(!host)return;for(const row of host.querySelectorAll('[data-cm-option]'))row.style.display=cmSearchNorm(row.textContent).includes(needle)?'flex':'none'};
function cmUpdatePickerCount(gi){const host=q('cmPick_'+gi),status=q('cmOptStatus_'+gi);if(host&&status)status.textContent=(cmGroups[gi]||[]).filter(Boolean).length+' selecionado(s) • '+host.querySelectorAll('[data-cm-option]').length+' opção(ões) disponíveis.'}
window.cmToggleValue=function(gi,input){const v=String(input.value||'').trim();if(!v)return;const g=cmGroups[gi]||[];cmGroups[gi]=input.checked?[...new Set([...g.filter(Boolean),v])]:g.filter(x=>x!==v);const chip=q('cmChips_'+gi);if(chip)chip.outerHTML=chips(cmGroups[gi],gi);cmUpdatePickerCount(gi);cmPreview();cmVolumeSync();cmProductSync()};
function fillPickers(field){const vals=cmOptionsCache[field];if(!vals)return;document.querySelectorAll('[data-cm-picker]').forEach(host=>{const gi=Number(host.dataset.cmPicker),selected=new Set((cmGroups[gi]||[]).filter(Boolean)),all=[...new Set([...vals.map(String),...selected])];host.innerHTML=all.length?all.map(v=>`<label data-cm-option style="display:flex;align-items:center;gap:9px;padding:7px 9px;margin:0;border-bottom:1px solid #eef2f5;cursor:pointer;text-align:left;line-height:1.35;font-weight:500"><input type="checkbox" style="flex:0 0 auto;width:18px;height:18px;margin:0" value="${E(v)}" ${selected.has(v)?'checked':''} onchange="cmToggleValue(${gi},this)"><span style="overflow-wrap:anywhere">${E(v)}</span></label>`).join(''):'<p class="small" style="padding:8px">Nenhuma opção encontrada.</p>';cmFilterOptions(gi);cmUpdatePickerCount(gi)})}
async function cmLoadOptions(field){
 if(cmOptionsCache[field]){if(q('cmField')?.value===field)fillPickers(field);return}
 if(typeof token==='undefined'||!token){document.querySelectorAll('[id^=cmOptStatus_]').forEach(el=>el.textContent='As opções serão carregadas após entrar no ADM.');return}
 document.querySelectorAll('[id^=cmOptStatus_]').forEach(el=>el.textContent='Carregando opções da planilha...');
 try{
  if(!cmOptionsPending[field])cmOptionsPending[field]=cfgPost({action:'sales_options',token,campo:field}).then(r=>{cmOptionsCache[field]=r.valores||[]}).finally(()=>{delete cmOptionsPending[field]});
  await cmOptionsPending[field];if(q('cmField')?.value===field)fillPickers(field)
 }catch(e){if(q('cmField')?.value===field)document.querySelectorAll('[id^=cmOptStatus_]').forEach(el=>el.textContent='Não foi possível carregar as opções: '+e.message)}
}
function cmRenderBuilder(){if(!q('cmBuilder'))return;if(cmImpType()){cmProductReset();cmVolumeSync();cmImpOpen();return;}const m=q('cmMode').value,f=q('cmField').value,label=fieldLabel(f);if(m==='ou'||m==='todos'){const vals=cmGroups.flat().filter(Boolean);cmGroups=[vals];q('cmBuilder').innerHTML=`<b>${m==='ou'?'Qualquer um (OU)':'Todos obrigatórios (E)'}</b><p class="small">${m==='ou'?(volumeType(q('cmResultType')?.value)?`Soma o volume de qualquer ${E(label)} selecionado, mesmo para o mesmo cliente.`:q('cmResultType')?.value==='faturamento'?`Soma o valor vendido dos itens selecionados.`:`Se vender qualquer valor de ${E(label)}, conta 1 cobertura por cliente.`):`O cliente precisa atender todos os valores de ${E(label)} cadastrados.`}</p>${picker(0,label)}<div class="form2"><input id="cmVal" placeholder="Ou digite ${E(label)} manualmente"><button onclick="cmAddValue(0)">+ ADICIONAR</button></div>${chips(cmGroups[0],0)}`}else{q('cmBuilder').innerHTML=`<b>Grupos obrigatórios</b><p class="small">Dentro do grupo vale OU; todos os grupos precisam ser atendidos.</p>${cmGroups.map((g,gi)=>`<div style="border:1px solid #dfe4e8;border-radius:12px;padding:12px;margin:10px 0;background:#fff"><div class="action"><b>Grupo ${gi+1}</b><button onclick="cmDelGroup(${gi})">Excluir grupo</button></div>${picker(gi,label)}<div class="form2"><input id="cmVal_${gi}" placeholder="Ou digite ${E(label)} manualmente"><button onclick="cmAddValue(${gi})">+ ADICIONAR</button></div>${chips(g,gi)}</div>`).join('')}<button onclick="cmAddGroup()">+ ADICIONAR GRUPO</button>`}if(m==='ou'&&['grupo_faturamento','marca','descricao'].includes(f))q('cmBuilder').insertAdjacentHTML('beforeend',cmProductPanel());cmPreview();cmLoadOptions(f);cmVolumeSync();cmProductSync()}
function cmPreview(){const m=q('cmMode').value,f=q('cmField').value;let t='';if(m==='ou')t=(cmGroups[0]||[]).filter(Boolean).join(' OU ');if(m==='todos')t=(cmGroups[0]||[]).filter(Boolean).join(' E ');if(m==='grupos')t=cmGroups.map(g=>'('+(g.filter(Boolean).join(' OU '))+')').join(' E ');q('cmPreview').innerHTML=`<b>Como será buscado nas vendas:</b><div>${E(fieldLabel(f))}: ${E(t||'selecione os valores da planilha acima')}</div>`}

// Refinar uma categoria/marca da planilha usando apenas materiais explicitamente escolhidos.
function cmProductPanel(){return `<div id="cmProductPanel" style="margin-top:12px;padding:12px;border:1px solid #b9d8ee;border-radius:12px;background:#fff"><b>Produtos da seleção</b><p class="small" style="margin:6px 0">Marque os produtos que devem contar. Enquanto não definir uma seleção por código, vale a categoria ou marca inteira.</p><div id="cmProdStatus" class="small" role="status"></div><div id="cmProdControls" style="display:none"><input id="cmProdSearch" placeholder="Pesquisar código ou descrição" oninput="cmProductFilter()" style="margin:8px 0"><div class="action" style="margin:4px 0 8px;flex-wrap:wrap"><button type="button" onclick="cmProductAll(true)">MARCAR TODOS</button><button type="button" onclick="cmProductAll(false)">DESMARCAR TODOS</button></div><div id="cmProdRows" style="max-height:320px;overflow:auto;overscroll-behavior:contain;border:1px solid #dce5ed;border-radius:8px"></div><button type="button" id="cmProdApply" style="margin-top:10px;background:#1769aa;color:#fff" onclick="cmApplyProducts()">USAR SOMENTE OS MARCADOS</button><p class="small" style="margin-bottom:0">A seleção por código ficará salva com a regra, inclusive se a categoria da planilha receber novos produtos depois.</p></div></div>`}
function cmProductContext(){const field=q('cmField')?.value,mode=q('cmMode')?.value,type=q('cmResultType')?.value,vals=cmVolumeSelection(),ex=q('cmExclude')?.value.split(',').map(x=>x.trim()).filter(Boolean)||[];if(mode!=='ou'||!['grupo_faturamento','marca','descricao'].includes(field)||!vals.length)return null;return{field,vals,ex,converted:converted(type),key:JSON.stringify([q('cmId')?.value,field,[...vals].sort(),converted(type)])}}
function cmProductReset(){clearTimeout(cmProductTimer);cmProductTimer=null;cmProductState=null}
function cmProductRowsFrom(r,onlyBeverages){const map=new Map();for(const x of [...(r.produtos||[]),...(onlyBeverages?[]:r.excluidos||[])]){const code=cmVolumeCode(x.material);if(code&&!map.has(code))map.set(code,{code,name:String(x.descricao||'Produto')})}return [...map.values()].sort((a,b)=>a.code.localeCompare(b.code,'pt-BR',{numeric:true}))}
function cmProductReceive(state,r){if(cmProductState!==state)return;state.loading=false;state.error='';state.rows=cmProductRowsFrom(r,state.converted);state.chosen=new Set(state.rows.map(x=>x.code));state.ready=true;cmDrawProductPanel()}
function cmProductFromVolume(){const state=cmProductState,ctx=cmProductContext();if(!state||!ctx||!ctx.converted||state.key!==ctx.key||!cmVolumeLoaded||state.ready)return;if(cmVolumeError){state.loading=false;state.error=cmVolumeError;cmDrawProductPanel();return}cmProductReceive(state,{produtos:cmVolumeRemote,excluidos:cmVolumeExcluded})}
function cmProductSync(){const host=q('cmProductPanel'),ctx=cmProductContext();if(!host||!ctx){cmProductReset();if(host&&q('cmProdStatus'))q('cmProdStatus').textContent='Selecione primeiro uma categoria, marca ou descrição acima.';return}if(cmProductState?.key===ctx.key){if(ctx.converted)cmProductFromVolume();cmDrawProductPanel();return}cmProductReset();const state={...ctx,rows:[],chosen:new Set(),dirty:false,loading:true,ready:false,error:''};cmProductState=state;cmDrawProductPanel();if(ctx.converted){cmProductFromVolume();return}cmProductTimer=setTimeout(async()=>{cmProductTimer=null;try{const r=await cfgPost({action:'volume_packages',token,regras:[{campo:ctx.field,operador:ctx.field==='marca'?'PREFIX_IN':ctx.field==='descricao'?'CONTAINS':'IN',valores:ctx.vals,excluir_subcanais:ctx.ex}],volume_embalagens:{}});cmProductReceive(state,r)}catch(e){if(cmProductState!==state)return;state.loading=false;state.error='Não foi possível listar os produtos. '+e.message;cmDrawProductPanel()}},350)}
function cmDrawProductPanel(){const host=q('cmProdRows'),controls=q('cmProdControls'),status=q('cmProdStatus'),state=cmProductState;if(!host||!controls||!status||!state)return;controls.style.display=state.ready&&state.rows.length?'block':'none';if(state.error){status.textContent=state.error;const retry=document.createElement('button');retry.type='button';retry.textContent='TENTAR NOVAMENTE';retry.style.margin='6px';retry.onclick=()=>{cmProductReset();if(converted(q('cmResultType')?.value))cmVolumeSync(true);cmProductSync()};status.appendChild(retry);return}if(state.loading){status.textContent='Carregando os produtos...';return}if(!state.rows.length){status.textContent='Nenhum produto encontrado para esta seleção.';return}host.innerHTML=state.rows.map(x=>`<label data-cm-product style="display:flex;align-items:center;gap:9px;padding:8px 9px;margin:0;border-bottom:1px solid #eef2f5;cursor:pointer;line-height:1.35;font-weight:500"><input type="checkbox" style="flex:0 0 auto;width:18px;height:18px;margin:0" value="${E(x.code)}" ${state.chosen.has(x.code)?'checked':''} onchange="cmProductToggle(this)"><span style="overflow-wrap:anywhere"><b>${E(x.code)}</b> — ${E(x.name)}</span></label>`).join('');cmProductCount();cmProductFilter()}
function cmProductCount(){const state=cmProductState,status=q('cmProdStatus'),apply=q('cmProdApply');if(!state||!status)return;status.textContent=state.chosen.size+' de '+state.rows.length+' produto(s) marcados.'+(state.dirty?' A regra usará somente os marcados ao salvar.':'');if(apply)apply.disabled=!state.chosen.size}
window.cmProductFilter=function(){const needle=cmSearchNorm(q('cmProdSearch')?.value);for(const row of q('cmProdRows')?.querySelectorAll('[data-cm-product]')||[])row.style.display=cmSearchNorm(row.textContent).includes(needle)?'flex':'none'};
window.cmProductToggle=function(input){const s=cmProductState;if(!s?.ready)return;input.checked?s.chosen.add(input.value):s.chosen.delete(input.value);s.dirty=true;cmProductCount();if(s.converted)cmVolumeDraw()};
window.cmProductAll=function(on){const s=cmProductState;if(!s?.ready)return;s.chosen=new Set(on?s.rows.map(x=>x.code):[]);s.dirty=true;for(const input of q('cmProdRows')?.querySelectorAll('input[type=checkbox]')||[])input.checked=s.chosen.has(input.value);cmProductCount();if(s.converted)cmVolumeDraw()};
function cmCommitProducts(){const s=cmProductState,ctx=cmProductContext();if(!s?.ready||s.key!==ctx?.key)return false;if(!s.chosen.size){q('cmStatus').className='bad';q('cmStatus').textContent='Marque pelo menos um produto para salvar.';q('cmProductPanel')?.scrollIntoView({block:'nearest'});return false}const chosen=[...s.chosen];q('cmField').value='material';cmGroups=[chosen];cmProductReset();q('cmStatus').className='';q('cmStatus').textContent=chosen.length+' produto(s) selecionados por código. Confira e salve a categoria.';cmRenderBuilder();return true}
window.cmApplyProducts=function(){cmCommitProducts()};
function cmVolumeCode(k){return String(k??'').trim().replace(/^0+(?=\d)/,'')}
function cmVolumeReset(){
 clearTimeout(cmVolumeTimer);cmVolumeTimer=null;cmVolumeSeq++;cmVolumeKey='';cmVolumeRemote=[];cmVolumeExcluded=[];cmVolumeRequired=[];cmVolumeLoaded=false;cmVolumeError='';
 const host=q('cmVolumeRows');if(host)host.innerHTML='';const status=q('cmVolumeStatus');if(status)status.textContent='';
}
function cmValidPacks(){return Object.fromEntries(Object.entries(cmVolumePacks).filter(([k,x])=>/^\d+$/.test(k)&&Number.isFinite(Number(x?.ml))&&Number(x.ml)>0&&Number.isInteger(Number(x?.units))&&Number(x.units)>0))}
function cmVolumeSelection(){return [...new Set(cmGroups.flat().map(String).map(v=>v.trim()).filter(Boolean))]}
function cmVolumeProducts(){
 const map=new Map(),excluded=new Set(cmVolumeExcluded.map(x=>cmVolumeCode(x.material)));
 for(const x of cmVolumeRemote){const code=cmVolumeCode(x.material);if(code&&!excluded.has(code)&&!map.has(code))map.set(code,{...x,material:code})}
 const direct=q('cmField')?.value==='material'?cmVolumeSelection():[];
 for(const raw of [...direct,...cmVolumeRequired]){const code=cmVolumeCode(raw);if(/^\d+$/.test(code)&&!excluded.has(code)&&!map.has(code))map.set(code,{material:code,descricao:cmVolumeLoaded?'Código selecionado — informe a embalagem':'Código selecionado',ml:null,units:null,manual:false})}
 const rows=[...map.values()];const sel=cmProductState;return sel?.converted&&sel.ready&&sel.dirty&&sel.key===cmProductContext()?.key?rows.filter(x=>sel.chosen.has(x.material)):rows;
}
function cmVolumeDraft(x){
 const code=cmVolumeCode(x.material),draft=cmVolumePacks[code];
 const ml=draft?.ml??x.ml??'',units=draft?.units??x.units??'';
 if(draft){if(draft.ml==null&&ml!=='')draft.ml=Number(ml);if(draft.units==null&&units!=='')draft.units=Number(units)}
 return{ml,units};
}
function cmVolumeComplete(p){return Number.isFinite(Number(p.ml))&&Number(p.ml)>0&&Number.isInteger(Number(p.units))&&Number(p.units)>0}
function cmVolumeUpdateStatus(){
 const status=q('cmVolumeStatus');if(!status)return;
 if(!cmVolumeSelection().length){status.textContent='Inclua os códigos, marcas ou categorias para preencher as embalagens.';return}
 const rows=cmVolumeProducts(),missing=rows.filter(x=>!cmVolumeComplete(cmVolumeDraft(x)));
 status.textContent=(rows.length?rows.length+' produto(s) • '+missing.length+' pendente(s)':'')+(cmVolumeError?' • '+cmVolumeError:cmVolumeLoaded?' • '+cmVolumeExcluded.length+' excluído(s)':' • Buscando informações da planilha...');
}
function cmVolumeDraw(){
 const host=q('cmVolumeRows');if(!host)return;
 const rows=cmVolumeProducts(),wanted=new Set(rows.map(x=>x.material)),current=new Map([...host.querySelectorAll('[data-code]')].map(el=>[el.dataset.code,el]));
 for(const [code,el] of current)if(!wanted.has(code)){el.remove();current.delete(code)}
 for(const x of rows){
  const code=x.material;let el=current.get(code);
  if(!el){el=document.createElement('div');el.dataset.code=code;el.style.cssText='padding:10px;border-bottom:1px solid #dce5ed;background:#fff';
   el.innerHTML='<b data-pack-name></b><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-top:6px"><label>Embalagem (ml)<input data-ml type="number" inputmode="decimal" min="1" step="any" placeholder="Ex.: 350"></label><label>Unidades por caixa<input data-units type="number" inputmode="numeric" min="1" step="1" placeholder="Ex.: 12"></label></div><small data-pack-state style="display:block;margin-top:5px"></small>';
   host.appendChild(el);
   const ml=el.querySelector('[data-ml]'),units=el.querySelector('[data-units]');
   const update=(field,input,otherField,otherInput)=>{const draft={...(cmVolumePacks[code]||{})};draft[field]=input.value===''?0:Number(input.value);if(draft[otherField]==null&&otherInput.value!=='')draft[otherField]=Number(otherInput.value);cmVolumePacks[code]=draft;cmVolumeDrawState(el,cmVolumeComplete(draft),true);cmVolumeUpdateStatus()};
   ml.oninput=()=>update('ml',ml,'units',units);units.oninput=()=>update('units',units,'ml',ml);
  }
  el.querySelector('[data-pack-name]').textContent=code+' — '+String(x.descricao||'Produto');
  const p=cmVolumeDraft(x);
  for(const [field,input] of [['ml',el.querySelector('[data-ml]')],['units',el.querySelector('[data-units]')]]){const val=p[field]>0?String(p[field]):'';if(document.activeElement!==input&&input.value!==val)input.value=val}
  cmVolumeDrawState(el,cmVolumeComplete(p),!!cmVolumePacks[code]||x.manual);
 }
 cmVolumeUpdateStatus();cmProductFromVolume();
}
function cmVolumeDrawState(el,ok,manual){const out=el.querySelector('[data-pack-state]');out.style.color=ok?'#166534':'#b91c1c';out.textContent=ok?(manual?'Informado manualmente — será salvo com a categoria.':'Identificado na descrição — você pode corrigir.'):'Pendente — informe embalagem e unidades por caixa.';el.style.borderLeft=ok?'3px solid #86c99b':'3px solid #ef4444'}
window.cmVolumeSync=function(force=false){
 const host=q('cmVolumeRows'),status=q('cmVolumeStatus');if(!host||!status)return;
 if(!converted(q('cmResultType')?.value)){if(cmVolumeKey||host.children.length)cmVolumeReset();return}
 const field=q('cmField').value,vals=cmVolumeSelection(),ex=q('cmExclude').value.split(',').map(x=>x.trim()).filter(Boolean);
 const key=JSON.stringify([field,[...vals].sort(),[...ex].sort()]);
 if(!force&&key===cmVolumeKey)return;
 const changed=key!==cmVolumeKey,seq=++cmVolumeSeq;clearTimeout(cmVolumeTimer);cmVolumeTimer=null;cmVolumeKey=key;
 if(changed){cmVolumeRemote=[];cmVolumeExcluded=[];cmVolumeRequired=[]}
 cmVolumeLoaded=false;cmVolumeError='';cmVolumeDraw();
 if(!vals.length)return;
 cmVolumeTimer=setTimeout(async()=>{
  cmVolumeTimer=null;
  try{
   const r=await cfgPost({action:'volume_packages',token,regras:[{campo:field,operador:field==='marca'?'PREFIX_IN':field==='descricao'?'CONTAINS':'IN',valores:vals,excluir_subcanais:ex}],volume_embalagens:cmValidPacks()});
   if(seq!==cmVolumeSeq)return;
   cmVolumeRemote=Array.isArray(r.produtos)?r.produtos:[];cmVolumeExcluded=Array.isArray(r.excluidos)?r.excluidos:[];cmVolumeLoaded=true;cmVolumeDraw();
  }catch(e){if(seq!==cmVolumeSeq)return;cmVolumeLoaded=true;cmVolumeError='Não foi possível buscar os dados automáticos. Preencha manualmente ou toque em Atualizar embalagens.';cmVolumeDraw()}
 },350);
};
window.cmLoadVolumePacks=function(){cmVolumeSync(true)};
function cmVolumeShowPending(message){
 const match=String(message||'').match(/Pendentes:\s*([\d,\s]+)/i);
 if(!match)return;
 cmVolumeRequired=[...new Set([...cmVolumeRequired,...match[1].split(',').map(cmVolumeCode).filter(k=>/^\d+$/.test(k))])];
 cmVolumeDraw();
 q('cmVolumes')?.scrollIntoView({behavior:'smooth',block:'center'});
 const host=q('cmVolumeRows'),first=[...(host?.querySelectorAll('[data-code]')||[])].find(el=>cmVolumeRequired.includes(el.dataset.code)&&!cmVolumeComplete({ml:el.querySelector('[data-ml]').value,units:el.querySelector('[data-units]').value}));
 if(first){const ml=first.querySelector('[data-ml]'),units=first.querySelector('[data-units]');(Number(ml.value)>0?units:ml).focus({preventScroll:true});first.scrollIntoView({behavior:'smooth',block:'nearest'})}
}
window.cmSavePlacement=async function(){const id=Number(q('cmId').value),priority=Number(q('cmPriority').value),position=Number(config.categorias.find(x=>Number(x.id)===id)?.posicao_acomp||9999);if(!id){q('cmStatus').textContent='Selecione uma categoria existente.';return}if(!Number.isInteger(position)||position<1||position>9999){q('cmStatus').textContent='Informe uma posição entre 1 e 9999.';return}q('cmStatus').textContent='Salvando tabela e posição...';try{await cfgPost({action:'set_category_placement',token,id,prioridade_acomp:priority,posicao_acomp:position});q('cmStatus').className='ok';q('cmStatus').textContent='Tabela salva. Regras e metas preservadas.';await carregarTudo();cmRenderCategoryList()}catch(e){q('cmStatus').className='bad';q('cmStatus').textContent=e.message}};
window.cmSaveCategory=async function(){if(cmProductState?.dirty&&!cmCommitProducts())return;const id=+q('cmId').value||null,nome=q('cmName').value.trim(),campo=q('cmField').value,modo=q('cmMode').value,resultType=volumeType(q('cmResultType')?.value)?q('cmResultType').value:/faturamento/i.test(nome)?'faturamento':(q('cmResultType')?.value||'cobertura'),parentId=Number(q('cmParent')?.value||0)||null,ex=q('cmExclude').value.split(',').map(x=>x.trim()).filter(Boolean),isRecompra=String(nome).trim().toUpperCase()==='RECOMPRA B2B',b2bPrev=q('cmB2BPrev')?.value!=='nao';if(!nome){q('cmStatus').className='bad';q('cmStatus').textContent='Informe o nome da categoria.';return}if(cmImpType())return cmSaveImpCategory(id,nome,parentId);const vals=cmGroups.map(g=>g.filter(Boolean)).filter(g=>g.length);if(!vals.length){q('cmStatus').className='bad';q('cmStatus').textContent='Selecione pelo menos uma opção da planilha de vendas.';return}const op=campo==='marca'?'PREFIX_IN':campo==='descricao'?'CONTAINS':'IN';let regras=[],tipo='simples';if(modo==='ou')regras=[{grupo:1,campo,operador:op,valores:vals.flat(),obrigatorio:true,excluir_subcanais:ex}];else if(modo==='todos'){tipo='grupos';regras=vals.flat().map((v,i)=>({grupo:i+1,campo,operador:op,valores:[v],obrigatorio:true,excluir_subcanais:ex}))}else{tipo='grupos';regras=vals.map((g,i)=>({grupo:i+1,campo,operador:op,valores:g,obrigatorio:true,excluir_subcanais:ex}))}if(isRecompra)tipo='recompra';else if(volumeType(resultType))tipo=resultType;else if(resultType==='faturamento')tipo='faturamento';q('cmStatus').className='';q('cmStatus').textContent='Salvando...';try{const r=await cfgPost({action:'save_category_full',token,id,nome,tipo_regra:tipo,volume_embalagens:cmValidPacks(),prioridade_acomp:converted(tipo)?4:tipo==='faturamento'?3:Number(q('cmPriority').value),cor_card:window.cmGetVisualColor(id),b2b_considerar_mes_anterior:b2bPrev,categoria_principal_id:parentId,regras});if(cmCardFile){q('cmStatus').textContent='Categoria salva. Preparando e enviando imagem...';await cmUploadCard(r.id,cmCardFile)}q('cmStatus').className='ok';q('cmStatus').textContent=cmCardFile?'Categoria, regra, imagem e cor salvas.':'Categoria, regra e cor salvas.';cmCardFile=null;await carregarTudo();await cmEditCategory(r.id)}catch(e){q('cmStatus').className='bad';q('cmStatus').textContent=e.message;if(converted(tipo))cmVolumeShowPending(e.message)}};
window.cmDeleteCategory=async function(){const id=+q('cmId').value;if(!id||!confirm('Excluir esta categoria, suas regras e metas?'))return;try{await cfgPost({action:'delete_category',token,id});cmNewCategory();await carregarTudo()}catch(e){q('cmStatus').className='bad';q('cmStatus').textContent=e.message}};
setTimeout(install,50)
})();