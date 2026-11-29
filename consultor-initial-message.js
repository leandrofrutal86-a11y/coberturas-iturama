(()=>{const d=document,$=id=>d.getElementById(id),API='https://harlrfhukjvhpufwhtep.supabase.co/functions/v1/consultor-api';
function css(){if($('cimStyle'))return;const s=d.createElement('style');s.id='cimStyle';s.textContent=`
#cimOverlay{display:none;position:fixed;inset:0;z-index:39000;background:#000a;padding:12px;align-items:center;justify-content:center}#cimOverlay.show{display:flex}
#cimBox{width:min(680px,100%);max-height:90dvh;overflow:auto;background:#fff;border-radius:20px;box-shadow:0 24px 70px #0007;padding:18px}
.cimIcon{width:68px;height:68px;border-radius:50%;background:#e30613;color:#fff;display:grid;place-items:center;font-size:32px;margin:0 auto 10px}
#cimTitle{text-align:center;margin:0 0 12px;font-size:25px;color:#172534}.cimRule{height:1px;background:#dce3e8;margin:0 0 13px}
#cimContent{font-size:16px;line-height:1.5;color:#202d39;overflow-wrap:anywhere}#cimContent a{color:#0866d9!important;text-decoration:underline!important;font-weight:800!important;cursor:pointer!important}#cimContent p{margin:0 0 9px}#cimContent ul,#cimContent ol{padding-left:22px}.cimCov{margin-top:15px;border-top:2px solid #e30613;padding-top:12px}.cimCovHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.cimCovHead b{font-size:15px;color:#172534}.cimCovHead small{font-size:9px;color:#6b7d8b;font-weight:800}.cimCovSummary{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:8px}.cimCovSum{background:#f5f7f9;border:1px solid #dde5eb;border-radius:10px;padding:7px 4px;text-align:center}.cimCovSum small{display:block;font-size:7px;font-weight:950;color:#687987;line-height:1.2}.cimCovSum b{display:block;font-size:18px;margin-top:3px}.cimCovSum.red b{color:#d8000c}.cimCovTableWrap{overflow:hidden;border:1px solid #dce4ea;border-radius:10px}.cimCovTable{width:100%!important;min-width:0!important;max-width:100%!important;border-collapse:collapse;table-layout:fixed!important}.cimCovTable th{background:#d90000;color:#fff;text-align:left;padding:6px 4px;font-size:8px;overflow-wrap:anywhere;word-break:break-word}.cimDesk{display:inline}.cimMob{display:none}.cimCovTable td{padding:6px 4px;border-bottom:1px solid #dce4ea;font-size:8.5px;overflow-wrap:anywhere}.cimCovTable tbody tr:nth-child(odd){background:#eef5fa}.cimCovNew{color:#087249;font-weight:950}.cimCovZero{color:#93a0aa}.cimCovLoading{background:#f5f7f9;border:1px dashed #ccd6de;border-radius:10px;padding:13px;text-align:center;color:#667987;font-size:11px;font-weight:850}.cimCovTable th:nth-child(1),.cimCovTable td:nth-child(1){width:31%}.cimCovTable th:nth-child(2),.cimCovTable td:nth-child(2){width:9%}.cimCovTable th:nth-child(3),.cimCovTable td:nth-child(3){width:18%}.cimCovTable th:nth-child(4),.cimCovTable td:nth-child(4){width:18%}.cimCovTable th:nth-child(5),.cimCovTable td:nth-child(5){width:24%}
.cimActions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}.cimActions button{border:0;border-radius:11px;padding:12px;font-weight:950;font-size:14px}.cimClose{background:#edf1f4;color:#202020}.cimOk{background:#e30613;color:#fff}
@media(max-width:600px){#cimOverlay{padding:8px}#cimBox{max-height:94dvh;padding:12px;border-radius:18px}.cimIcon{width:54px;height:54px;font-size:25px}#cimTitle{font-size:20px}#cimContent{font-size:13px}.cimCovHead b{font-size:13px}.cimCovSummary{gap:3px}.cimCovSum{padding:6px 2px}.cimCovSum small{font-size:6.2px}.cimCovSum b{font-size:16px}.cimCovTableWrap{overflow:hidden!important}.cimCovTable{width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed!important}.cimCovTable th,.cimCovTable td{font-size:6px!important;padding:4px 1px!important;line-height:1.08!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:break-word!important}.cimCovTable td:first-child{font-size:5.8px!important}.cimDesk{display:none!important}.cimMob{display:inline!important}.cimActions{grid-template-columns:1fr 1fr}.cimActions button{font-size:13px;padding:11px 7px}}
`;d.head.appendChild(s)}
function clean(html){
 const t=d.createElement('template');t.innerHTML=String(html||'');
 const allowed=new Set(['P','BR','B','STRONG','I','EM','U','UL','OL','LI','SPAN','A']);
 [...t.content.querySelectorAll('*')].forEach(el=>{
  if(!allowed.has(el.tagName)){el.replaceWith(...el.childNodes);return}
  [...el.attributes].forEach(a=>{
   if(el.tagName==='SPAN'&&a.name==='style'&&/^color\s*:\s*(#[0-9a-f]{3,6}|rgb\([^)]*\)|red|black|white|blue|green|orange|purple)\s*;?$/i.test(a.value))return;
   if(el.tagName==='A'&&a.name==='href'&&/^https?:\/\//i.test(a.value))return;
   if(el.tagName==='A'&&['target','rel'].includes(a.name))return;
   el.removeAttribute(a.name)
  });
  if(el.tagName==='A'){el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer')}
 });
 const walker=d.createTreeWalker(t.content,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(n=>{if(n.parentElement?.closest('a'))return;const txt=n.nodeValue||'';const re=/https?:\/\/[^\s<]+/gi;if(!re.test(txt))return;re.lastIndex=0;const frag=d.createDocumentFragment();let last=0,m;while((m=re.exec(txt))){frag.appendChild(d.createTextNode(txt.slice(last,m.index)));const a=d.createElement('a');a.href=m[0];a.target='_blank';a.rel='noopener noreferrer';a.textContent=m[0];frag.appendChild(a);last=m.index+m[0].length}frag.appendChild(d.createTextNode(txt.slice(last)));n.replaceWith(frag)});
 return t.innerHTML
}
function ensure(){css();let ov=$('cimOverlay');if(ov)return ov;ov=d.createElement('div');ov.id='cimOverlay';ov.innerHTML='<div id="cimBox" role="dialog" aria-modal="true" aria-labelledby="cimTitle"><div class="cimIcon">📣</div><h2 id="cimTitle">Mensagem do Dia</h2><div class="cimRule"></div><div id="cimContent"></div><div id="cimCoverage"></div><div class="cimActions"><button type="button" id="cimClose" class="cimClose">Fechar</button><button type="button" id="cimOk" class="cimOk">Entendi</button></div></div>';d.body.appendChild(ov);return ov}
function data(){try{return window.eval('DATA')}catch{return null}}
function token(){return sessionStorage.getItem('iturama_token')||''}
function fmt(iso){const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(iso||'')}
function yesterday(){const n=new Date(),d2=new Date(n.getFullYear(),n.getMonth(),n.getDate()-1,12,0,0);return d2.getFullYear()+'-'+String(d2.getMonth()+1).padStart(2,'0')+'-'+String(d2.getDate()).padStart(2,'0')}
function isRogerio(x){return String(x?.perfil||'')==='acompanhante'&&String(x?.acesso?.matricula||x?.consultor?.matricula||'')==='5125'}
async function loadCoverageInline(x,m){
 const host=$('cimCoverage');if(!host)return;
 if(!m?.mostrar_coberturas_dia||isRogerio(x)){host.innerHTML='';return}
 host.innerHTML='<div class="cimCov"><div class="cimCovLoading">Carregando as coberturas do dia anterior...</div></div>';
 try{
   const y=yesterday(),date=(x?.sales_period?.fim&&x.sales_period.fim<y)?x.sales_period.fim:y;
   const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'coverage_by_day',token:token(),date})});
   const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw Error(j.error||'Não foi possível carregar as coberturas.');
   const dl=fmt(j.date),pl=fmt(j.previous_date);
   host.innerHTML='<div class="cimCov"><div class="cimCovHead"><b>📈 Coberturas realizadas no dia '+dl+'</b><small>'+String(j.route||'')+' - '+String(j.nome||'')+'</small></div>'+
   '<div class="cimCovSummary"><div class="cimCovSum"><small>COBERTURAS EM '+pl+'</small><b>'+Number(j.total_anterior||0)+'</b></div><div class="cimCovSum red"><small>FEZ NO DIA '+dl+'</small><b>+'+Number(j.total_dia||0)+'</b></div><div class="cimCovSum"><small>COBERTURA REAL</small><b>'+Number(j.total_real||0)+'</b></div></div>'+
   '<div class="cimCovTableWrap"><table class="cimCovTable"><thead><tr><th>Categoria</th><th>Meta</th><th><span class="cimDesk">Coberturas em '+pl+'</span><span class="cimMob">Anterior<br>'+pl.slice(0,5)+'</span></th><th><span class="cimDesk">Realizado no dia '+dl+'</span><span class="cimMob">Fez<br>'+dl.slice(0,5)+'</span></th><th><span class="cimDesk">Cobertura Real</span><span class="cimMob">Cobertura<br>Real</span></th></tr></thead><tbody>'+
   (j.categorias||[]).map(v=>'<tr><td><b>'+String(v.nome||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))+'</b></td><td>'+Number(v.meta||0)+'</td><td>'+Number(v.realizado_anterior||0)+'</td><td class="'+(Number(v.realizado_dia||0)>0?'cimCovNew':'cimCovZero')+'">'+(Number(v.realizado_dia||0)>0?'+':'')+Number(v.realizado_dia||0)+'</td><td><b>'+Number(v.realizado_acumulado||0)+'</b></td></tr>').join('')+
   '</tbody></table></div></div>';
 }catch(e){host.innerHTML='<div class="cimCov"><div class="cimCovLoading">Coberturas indisponíveis no momento.</div></div>'}
}
function showIfNeeded(){const x=data(),m=x?.initial_message,t=token();if(!t||!m||!String(m.conteudo_html||'').trim())return false;const key='cim_seen_'+t+'_'+String(m.versao||1);if(sessionStorage.getItem(key)==='1')return false;const ov=ensure();$('cimTitle').textContent=m.titulo||'Mensagem do Dia';$('cimContent').innerHTML=clean(m.conteudo_html);$('cimCoverage').innerHTML='';const done=()=>{sessionStorage.setItem(key,'1');ov.classList.remove('show')};$('cimClose').onclick=done;$('cimOk').onclick=done;ov.classList.add('show');loadCoverageInline(x,m);return true}
let n=0;const timer=setInterval(()=>{if(showIfNeeded()||++n>80)clearInterval(timer)},250);window.addEventListener('pageshow',()=>setTimeout(showIfNeeded,300));window.addEventListener('iturama:dashboard-ready',()=>setTimeout(showIfNeeded,120));
})();