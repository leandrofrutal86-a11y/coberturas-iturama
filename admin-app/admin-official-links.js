(()=>{
'use strict';
const d=document,API='https://harlrfhukjvhpufwhtep.supabase.co/functions/v1/admin-config-api';
const ICONS=['🔗','🎯','📱','💻','🏆','📣','📄','🛒','🍺','🥤','🧮','📊','📈','💡','⭐','🚀','🎁','💰','📚','☎️','🌐','✅','🔥','⚡','🎮','🧾','🏪','📍','🎉','🥇'];
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let links=[],editing=null,loaded=false,pending=false;
function token(){try{const w=d.querySelector('iframe')?.contentWindow;return w?.eval('typeof token!=="undefined"?token:""')||w?.sessionStorage.getItem('admToken')||sessionStorage.getItem('admToken')||''}catch{return sessionStorage.getItem('admToken')||''}}
async function post(body){
 const r=await fetch(API,{method:'POST',mode:'cors',cache:'no-store',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({...body,token:token()})});
 const j=await r.json().catch(()=>({}));if(!r.ok||j.error)throw Error(j.error||'Falha ao atualizar links');return j
}
function css(){if(d.getElementById('aolStyle'))return;const s=d.createElement('style');s.id='aolStyle';s.textContent=`
#aolOverlay{display:none;position:fixed;inset:0;z-index:39000;background:#0009;padding:12px;align-items:center;justify-content:center}#aolOverlay.open{display:flex}
#aolSheet{width:min(820px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:#f4f6f8;border-radius:20px;box-shadow:0 20px 60px #0005}
.aolTop{position:sticky;top:0;z-index:3;background:linear-gradient(120deg,#e30613,#8d0007 68%,#111);color:#fff;padding:15px 16px;display:flex;justify-content:space-between;gap:12px;align-items:center}.aolTop h2{margin:0}.aolTop small{display:block;margin-top:3px;color:#ffe6e8}.aolClose{border:0;background:#fff;border-radius:10px;padding:9px 13px;font-weight:900}
.aolBody{padding:14px 14px 80px}.aolAdd{width:100%;border:0;border-radius:12px;background:#e30613;color:#fff;padding:12px;font-weight:950;margin-bottom:12px}
.aolList{display:grid;gap:9px}.aolItem{background:#fff;border:1px solid #dce4ea;border-radius:15px;padding:11px;display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center}.aolIcon{width:44px;height:44px;border-radius:12px;background:#fff0f1;display:grid;place-items:center;font-size:23px}.aolText b{display:block}.aolText small{display:block;margin-top:3px;color:#66788a;overflow-wrap:anywhere}.aolBtns{display:flex;gap:6px}.aolBtns button{border:0;border-radius:9px;padding:8px 9px;font-weight:850}.aolEdit{background:#eef4f8}.aolDel{background:#fff0f1;color:#b4000b}
#aolForm{display:none;background:#fff;border:1px solid #dce4ea;border-radius:16px;padding:13px;margin-bottom:12px}#aolForm.open{display:block}
.aolGrid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.aolField label{display:block;font-size:10px;font-weight:950;color:#607386;margin-bottom:4px}.aolField input,.aolField select{box-sizing:border-box;width:100%;height:42px;border:1px solid #ccd6df;border-radius:10px;padding:0 10px;font-size:13px}
.aolIcons{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;margin-top:7px}.aolPick{height:38px;border:1px solid #d5dee5;background:#fff;border-radius:9px;font-size:19px}.aolPick.on{border:2px solid #e30613;background:#fff0f1}
.aolFormActions{display:flex;gap:8px;margin-top:11px}.aolSave{flex:1;border:0;border-radius:10px;background:#e30613;color:#fff;padding:11px;font-weight:950}.aolCancel{border:0;border-radius:10px;background:#edf2f6;padding:11px;font-weight:900}
.aolStatus{font-size:12px;font-weight:800;margin-top:8px}.aolStatus.bad{color:#b9141b}.aolStatus.ok{color:#087249}
@media(max-width:650px){#aolOverlay{padding:0}#aolSheet{height:100dvh;max-height:100dvh;border-radius:0}.aolBody{padding:10px 8px 80px}.aolGrid{grid-template-columns:1fr}.aolIcons{grid-template-columns:repeat(6,1fr)}.aolItem{grid-template-columns:auto 1fr}.aolBtns{grid-column:1/3;justify-content:flex-end}}
`;d.head.appendChild(s)}
function ensure(){
 css();let o=d.getElementById('aolOverlay');if(o)return o;
 o=d.createElement('div');o.id='aolOverlay';o.innerHTML=`<div id="aolSheet"><div class="aolTop"><div><h2>🔗 Links Oficiais</h2><small>Crie e organize os botões exibidos para a equipe</small></div><button class="aolClose" id="aolClose">Fechar</button></div><div class="aolBody"><button class="aolAdd" id="aolAdd">+ Adicionar link oficial</button><div id="aolForm"><input id="aolId" type="hidden"><div class="aolGrid"><div class="aolField"><label>NOME DO BOTÃO</label><input id="aolName" maxlength="80" placeholder="Ex.: Campanha de Verão"></div><div class="aolField"><label>ORDEM</label><input id="aolOrder" type="number" min="1" max="999" value="1"></div><div class="aolField" style="grid-column:1/-1"><label>LINK</label><input id="aolUrl" placeholder="https://..."></div></div><div class="aolField" style="margin-top:10px"><label for="aolVisibility">VISIBILIDADE DO LINK</label><select id="aolVisibility"><option value="admin">Somente administrador</option><option value="ambos">Administrador e consultores</option></select></div><div class="aolField" style="margin-top:10px"><label>ESCOLHA O ÍCONE</label><div class="aolIcons" id="aolIcons"></div><input id="aolIcon" type="hidden" value="🔗"></div><label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-weight:800"><input id="aolActive" type="checkbox" checked> Ativo</label><div class="aolFormActions"><button id="aolSave" class="aolSave">Salvar link</button><button id="aolCancel" class="aolCancel">Cancelar</button></div></div><div id="aolStatus" class="aolStatus"></div><div id="aolList" class="aolList"></div></div></div>`;
 d.body.appendChild(o);
 d.getElementById('aolClose').onclick=()=>o.classList.remove('open');
 d.getElementById('aolAdd').onclick=()=>edit(null);
 d.getElementById('aolCancel').onclick=()=>d.getElementById('aolForm').classList.remove('open');
 d.getElementById('aolSave').onclick=save;
 return o
}
function icons(selected){
 const box=d.getElementById('aolIcons');box.innerHTML=ICONS.map(x=>'<button type="button" class="aolPick'+(x===selected?' on':'')+'" data-icon="'+E(x)+'">'+E(x)+'</button>').join('');
 box.querySelectorAll('.aolPick').forEach(b=>b.onclick=()=>{d.getElementById('aolIcon').value=b.dataset.icon;box.querySelectorAll('.aolPick').forEach(x=>x.classList.toggle('on',x===b))})
}
function edit(x){
 editing=x||null;d.getElementById('aolVisibility').value=x?(x.visibilidade||'ambos'):'admin';const f=d.getElementById('aolForm');f.classList.add('open');
 d.getElementById('aolId').value=x?.id||'';d.getElementById('aolName').value=x?.nome||'';d.getElementById('aolUrl').value=x?.url||'https://';d.getElementById('aolOrder').value=x?.ordem||((links.length||0)+1);d.getElementById('aolActive').checked=x?.ativo!==false;d.getElementById('aolIcon').value=x?.icone||'🔗';icons(x?.icone||'🔗');setTimeout(()=>d.getElementById('aolName').focus(),40)
}
function render(){
 const box=d.getElementById('aolList');if(!box)return;
 box.innerHTML=links.length?links.map(x=>`<div class="aolItem"><div class="aolIcon">${E(x.icone||'🔗')}</div><div class="aolText"><b>${E(x.nome)} ${x.ativo===false?'<span style="color:#b9141b">(inativo)</span>':''}</b><small>${E(x.url)}</small><small>Ordem: ${Number(x.ordem||0)} • ${x.visibilidade==='admin'?'🔒 Somente administrador':'Administrador e consultores'}</small></div><div class="aolBtns"><button class="aolEdit" data-edit="${x.id}">Editar</button><button class="aolDel" data-del="${x.id}">Excluir</button></div></div>`).join(''):'<div style="padding:20px;text-align:center;color:#687987">Nenhum link cadastrado.</div>';
 box.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(links.find(x=>String(x.id)===String(b.dataset.edit))));
 box.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir este link oficial?'))return;try{const j=await post({action:'delete_official_link',id:Number(b.dataset.del)});links=j.links||[];loaded=true;render();syncLegacy();status('Link excluído.',true)}catch(e){status(e.message,false)}})
}
function status(t,ok){const el=d.getElementById('aolStatus');if(!el)return;el.textContent=t||'';el.className='aolStatus '+(ok?'ok':'bad')}
async function load(){const j=await post({action:'list_official_links'});links=j.links||[];render();syncLegacy()}
async function save(){
 const item={visibilidade:d.getElementById('aolVisibility').value,id:Number(d.getElementById('aolId').value)||null,nome:d.getElementById('aolName').value.trim(),url:d.getElementById('aolUrl').value.trim(),icone:d.getElementById('aolIcon').value||'🔗',ordem:Number(d.getElementById('aolOrder').value)||999,ativo:d.getElementById('aolActive').checked};
 status('Salvando...',true);
 try{const j=await post({action:'save_official_link',item});links=j.links||[];d.getElementById('aolForm').classList.remove('open');render();syncLegacy();status('Link salvo com a visibilidade selecionada.',true)}
 catch(e){status(e.message,false)}
}
function syncLegacy(){
 const fr=d.querySelector('iframe');const doc=fr?.contentDocument;if(!doc)return;
 const host=doc.getElementById('admOfficialLinksDynamic');if(!host)return;
 const home=doc.getElementById('cokeHome'),box=host.closest('.box');if(!home||!box)return;
 box.style.display='none';
 if(!loaded){if(!pending&&token()){pending=true;post({action:'list_official_links'}).then(j=>{links=j.links||[];loaded=true;syncLegacy()}).catch(()=>{}).finally(()=>{pending=false})}return}
 const active=links.filter(x=>x.ativo!==false).sort((a,b)=>Number(a.ordem||999)-Number(b.ordem||999));
 host.innerHTML=active.map(x=>'<a href="'+E(x.url)+'" target="_blank" rel="noopener noreferrer" style="text-decoration:none;background:#d80712;color:#fff;border-radius:10px;padding:10px 12px;font-weight:800">'+E(x.icone||'🔗')+' '+E(x.nome)+' ›</a>').join('');
}
async function open(){const o=ensure();o.classList.add('open');status('Carregando...',true);try{await load();status('',true)}catch(e){status(e.message,false)}}
function addCard(){
 const fr=d.querySelector('iframe'),doc=fr?.contentDocument;if(!doc)return;
 const home=doc.getElementById('cokeHome');const grid=home?.querySelector('.topicInfo .menuGrid');if(!grid||doc.getElementById('admOfficialLinksCard'))return;
 const b=doc.createElement('button');b.id='admOfficialLinksCard';b.type='button';b.className='menuCard';b.innerHTML='<span class="mi" style="background:#e30613">🔗</span><span><b>Gerenciar Links Oficiais</b><small>Adicionar, editar e organizar botões oficiais</small></span>';b.onclick=open;grid.appendChild(b)
}
window.openAdminOfficialLinks=open;
let tries=0;const timer=setInterval(()=>{addCard();syncLegacy();if(++tries>300)clearInterval(timer)},400);
})();