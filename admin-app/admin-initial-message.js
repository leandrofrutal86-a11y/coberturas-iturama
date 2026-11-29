(()=>{const d=document,$=id=>d.getElementById(id),API='https://harlrfhukjvhpufwhtep.supabase.co/functions/v1/admin-config-api';
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function activeAdminToken(){
 let t='';
 try{if(typeof token!=='undefined'&&token)t=String(token)}catch{}
 if(!t)try{t=String(sessionStorage.getItem('admToken')||'')}catch{}
 if(!t)try{t=String(parent?.sessionStorage?.getItem('admToken')||'')}catch{}
 return t
}
async function post(body){
 const t=activeAdminToken();
 const r=await fetch(API+'?v='+Date.now(),{method:'POST',mode:'cors',cache:'no-store',credentials:'omit',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({...body,token:t})});
 const j=await r.json().catch(()=>({}));
 if(!r.ok||j.error)throw Error(j.error||'Falha ao salvar');
 return j
}
function css(){if($('admInitialMessageStyle'))return;const s=d.createElement('style');s.id='admInitialMessageStyle';s.textContent=`
#aimOverlay{display:none;position:fixed;inset:0;z-index:36000;background:#0009;padding:12px;align-items:center;justify-content:center}
#aimOverlay.open{display:flex}#aimSheet{width:min(920px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:#f4f6f8;border-radius:20px;box-shadow:0 20px 60px #0005}
.aimTop{position:sticky;top:0;z-index:4;background:linear-gradient(120deg,#e30613,#9c0008 62%,#111);color:#fff;padding:15px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.aimTop h2{margin:0;font-size:22px}.aimTop small{display:block;margin-top:3px;color:#ffe6e8}.aimClose{border:0;background:#fff;color:#222;border-radius:10px;padding:9px 13px;font-weight:900}
.aimBody{padding:14px 14px 90px}.aimCard{background:#fff;border:1px solid #dfe6ec;border-radius:17px;padding:14px;box-shadow:0 5px 15px #172b400d}
.aimSwitch{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #e1e6ea}.aimSwitch:first-child{padding-top:0}.aimSwitch input{width:22px;height:22px;accent-color:#e30613}.aimSwitch b{font-size:15px}.aimSwitch small{display:block;color:#6c7b88;margin-top:2px}
.aimField{margin-top:13px}.aimField label{display:block;font-size:11px;font-weight:950;color:#5e7080;margin-bottom:5px}.aimField input[type=text]{width:100%;height:44px;border:1px solid #cad4dc;border-radius:10px;padding:0 11px;font-size:14px}
.aimToolbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px;background:#edf2f6;border:1px solid #cad4dc;border-bottom:0;border-radius:10px 10px 0 0}.aimToolbar button{width:34px;height:34px;border:1px solid #cfd8df;background:#fff;border-radius:8px;font-weight:950}.aimToolbar input[type=color]{width:40px;height:34px;padding:2px;border:1px solid #cfd8df;border-radius:8px;background:#fff}
#aimEditor{min-height:300px;max-height:55vh;overflow:auto;background:#fff;border:1px solid #cad4dc;border-radius:0 0 10px 10px;padding:13px;font-size:15px;line-height:1.5;outline:none}
#aimEditor:empty:before{content:'Digite aqui a mensagem que será exibida aos consultores...';color:#9aa7b2}
.aimCount{text-align:right;font-size:10px;color:#778794;margin-top:4px}.aimActions{display:flex;gap:8px;flex-wrap:wrap;margin-top:13px}.aimActions button{border:0;border-radius:11px;padding:11px 15px;font-weight:950}.aimPreview{background:#eef2f5;color:#223}.aimSave{background:#e30613;color:#fff}.aimDisable{background:#fff;color:#c3131c;border:1px solid #e0aeb2!important}
.aimStatus{margin-top:9px;font-size:12px;font-weight:800}.aimStatus.ok{color:#087249}.aimStatus.bad{color:#b9141b}
#aimPreviewOverlay{display:none;position:fixed;inset:0;z-index:37000;background:#000a;padding:12px;align-items:center;justify-content:center}#aimPreviewOverlay.open{display:flex}
.aimPreviewBox{width:min(650px,100%);max-height:90dvh;overflow:auto;background:#fff;border-radius:20px;padding:20px;box-shadow:0 20px 60px #0006}.aimPreviewIcon{width:64px;height:64px;border-radius:50%;background:#e30613;color:#fff;display:grid;place-items:center;font-size:31px;margin:0 auto 10px}.aimPreviewBox h2{text-align:center;margin:0 0 12px}.aimPreviewContent{font-size:15px;line-height:1.5}.aimPreviewClose{width:100%;margin-top:14px;border:0;border-radius:10px;background:#202020;color:#fff;padding:11px;font-weight:900}
@media(max-width:650px){#aimOverlay{padding:0}#aimSheet{width:100%;height:100dvh;max-height:100dvh;border-radius:0}.aimTop h2{font-size:18px}.aimTop small{font-size:10px}.aimBody{padding:10px 8px 80px}#aimEditor{min-height:330px;font-size:14px}.aimActions{display:grid;grid-template-columns:1fr}.aimActions button{width:100%}}
`;d.head.appendChild(s)}
function ensure(){css();let ov=$('aimOverlay');if(ov)return ov;ov=d.createElement('div');ov.id='aimOverlay';ov.innerHTML=`<div id="aimSheet"><div class="aimTop"><div><h2>💬 Mensagem Inicial</h2><small>Mensagem exibida aos consultores ao entrar no aplicativo</small></div><button type="button" class="aimClose" id="aimClose">Fechar</button></div><div class="aimBody"><div class="aimCard"><div class="aimSwitch"><input id="aimActive" type="checkbox"><div><b>Exibir mensagem ao entrar</b><small>Desative quando não quiser mostrar nenhuma mensagem.</small></div></div><div class="aimSwitch"><input id="aimShowCoverage" type="checkbox"><div><b>Mostrar Coberturas por Dia depois da mensagem</b><small>Ao tocar em “Entendi”, o consultor verá o resultado das coberturas do dia anterior.</small></div></div><div class="aimField"><label>TÍTULO DA MENSAGEM</label><input id="aimTitle" type="text" maxlength="120" value="Mensagem do Dia"></div><div class="aimField"><label>CONTEÚDO DA MENSAGEM</label><div class="aimToolbar"><button type="button" data-cmd="bold" title="Negrito"><b>B</b></button><button type="button" data-cmd="italic" title="Itálico"><i>I</i></button><button type="button" data-cmd="underline" title="Sublinhado"><u>U</u></button><button type="button" data-cmd="insertUnorderedList" title="Lista">•≡</button><button type="button" data-cmd="insertOrderedList" title="Lista numerada">1≡</button><button type="button" id="aimLink" title="Adicionar link" aria-label="Adicionar link">🔗</button><input id="aimColor" type="color" value="#e30613" title="Cor do texto"></div><div id="aimEditor" contenteditable="true" spellcheck="true"></div><div id="aimCount" class="aimCount">0 caracteres</div></div><div class="aimActions"><button type="button" id="aimPreview" class="aimPreview">👁 Visualizar</button><button type="button" id="aimSave" class="aimSave">💾 Salvar</button><button type="button" id="aimDisable" class="aimDisable">⊘ Desativar</button></div><div id="aimStatus" class="aimStatus"></div></div></div></div>`;d.body.appendChild(ov);
 const pv=d.createElement('div');pv.id='aimPreviewOverlay';pv.innerHTML='<div class="aimPreviewBox"><div class="aimPreviewIcon">📣</div><h2 id="aimPreviewTitle"></h2><div id="aimPreviewContent" class="aimPreviewContent"></div><button type="button" id="aimPreviewClose" class="aimPreviewClose">Fechar prévia</button></div>';d.body.appendChild(pv);
 $('aimClose').onclick=()=>ov.classList.remove('open');ov.onclick=e=>{if(e.target===ov)ov.classList.remove('open')};$('aimPreviewClose').onclick=()=>pv.classList.remove('open');pv.onclick=e=>{if(e.target===pv)pv.classList.remove('open')};
 d.querySelectorAll('.aimToolbar button[data-cmd]').forEach(b=>b.onclick=()=>{d.execCommand(b.dataset.cmd,false);$('aimEditor').focus()});$('aimLink').onclick=addLink;$('aimColor').oninput=e=>{d.execCommand('foreColor',false,e.target.value);$('aimEditor').focus()};$('aimEditor').oninput=count;$('aimPreview').onclick=preview;$('aimSave').onclick=save;$('aimDisable').onclick=disable;return ov}
function count(){const n=String($('aimEditor')?.innerText||'').length;if($('aimCount'))$('aimCount').textContent=n+' caracteres'}
function addLink(){
 const ed=$('aimEditor');if(!ed)return;
 ed.focus();
 const sel=window.getSelection();let range=null;
 if(sel&&sel.rangeCount){const r=sel.getRangeAt(0);if(ed.contains(r.commonAncestorContainer))range=r.cloneRange()}
 const raw=prompt('Cole o link que deseja adicionar:','https://');
 if(raw===null)return;
 let url=String(raw||'').trim();if(!url)return;
 if(!/^https?:\/\//i.test(url))url='https://'+url;
 try{new URL(url)}catch{const st=$('aimStatus');st.className='aimStatus bad';st.textContent='Link inválido. Confira o endereço e tente novamente.';return}
 if(!range){range=d.createRange();range.selectNodeContents(ed);range.collapse(false)}
 const a=d.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';
 if(range.collapsed)a.textContent=url;
 else{const frag=range.extractContents();a.appendChild(frag)}
 range.insertNode(a);
 const after=d.createRange();after.setStartAfter(a);after.collapse(true);
 if(sel){sel.removeAllRanges();sel.addRange(after)}
 count()
}
async function open(){const ov=ensure();ov.classList.add('open');$('aimStatus').textContent='Carregando...';$('aimStatus').className='aimStatus';try{const j=await post({action:'get_initial_message'}),m=j.mensagem||{};$('aimActive').checked=!!m.ativo;$('aimShowCoverage').checked=m.mostrar_coberturas_dia!==false;$('aimTitle').value=m.titulo||'Mensagem do Dia';$('aimEditor').innerHTML=m.conteudo_html||'';count();$('aimStatus').textContent=''}catch(e){$('aimStatus').className='aimStatus bad';$('aimStatus').textContent=e.message}}
function preview(){$('aimPreviewTitle').textContent=$('aimTitle').value.trim()||'Mensagem do Dia';$('aimPreviewContent').innerHTML=$('aimEditor').innerHTML;$('aimPreviewOverlay').classList.add('open')}
async function save(){const st=$('aimStatus');st.className='aimStatus';st.textContent='Salvando...';try{await post({action:'save_initial_message',ativo:$('aimActive').checked,mostrar_coberturas_dia:$('aimShowCoverage').checked,titulo:$('aimTitle').value,conteudo_html:$('aimEditor').innerHTML});st.className='aimStatus ok';st.textContent=$('aimActive').checked?('Mensagem salva e ativada.'+($('aimShowCoverage').checked?' Coberturas por Dia aparecerão depois da mensagem.':' Coberturas por Dia não aparecerão automaticamente.')):'Mensagem salva, mas está desativada.'}catch(e){st.className='aimStatus bad';st.textContent=e.message}}
async function disable(){$('aimActive').checked=false;await save()}
function addCard(){const home=$('cokeHome');if(!home)return;const info=home.querySelector('.topicInfo .menuGrid');if(!info||$('admInitialMessageCard'))return;const btn=d.createElement('button');btn.id='admInitialMessageCard';btn.type='button';btn.className='menuCard';btn.innerHTML='<span class="mi" style="background:#e30613">💬</span><span><b>Mensagem Inicial</b><small>Mensagem exibida ao entrar no app</small></span>';btn.onclick=open;info.insertBefore(btn,info.firstChild)}
window.openInitialMessageAdmin=open;let tries=0;const timer=setInterval(()=>{addCard();if(++tries>120)clearInterval(timer)},300);new MutationObserver(()=>addCard()).observe(d.documentElement,{childList:true,subtree:true});
})();