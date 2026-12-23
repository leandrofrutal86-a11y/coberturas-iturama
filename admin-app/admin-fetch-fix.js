(()=>{
const project='harlrfhukjvhpufwhtep';
const primary=`https://${project}.supabase.co/functions/v1`;
const fallback=`https://${project}.functions.supabase.co`;
const LOGIN=`${primary}/admin-login-api`;
const ADMIN=`${primary}/admin-api`;
const FALLBACK_ADMIN=`${fallback}/admin-api`;

const timeoutFor=p=>p?.action==='login'?15000:p?.action==='dashboard'?30000:p?.action==='admin_config'?18000:22000;
async function call(url,payload,ms){
  const ctrl=new AbortController(),to=setTimeout(()=>ctrl.abort(),ms);
  try{
    const r=await fetch(url+'?v='+Date.now(),{method:'POST',mode:'cors',cache:'no-store',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8','Accept':'application/json'},body:JSON.stringify(payload),signal:ctrl.signal});
    let j={};try{j=await r.json()}catch{}
    if(r.ok&&!j.error)return j;
    const e=new Error(j.error||('Erro '+r.status));e.status=r.status;if([400,401,403].includes(r.status)||/senha inv[aá]lida|credenciais inv[aá]lidas|acesso negado|n[aã]o autorizado/i.test(String(j.error||'')))e.noRetry=true;throw e;
  }finally{clearTimeout(to)}
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function robustPost(payload){
  payload={...(payload||{})};
  const isLogin=payload?.action==='login';
  if(!isLogin&&!payload.token){
    try{payload.token=String(sessionStorage.getItem('admToken')||'')}catch{}
  }
  const ms=timeoutFor(payload);
  if(isLogin){
    // Uma falha de rede não significa senha inválida: preserve a sessão e
    // tente novamente antes de mostrar o erro ao usuário.
    const targets=[
      [LOGIN,12000],
      [ADMIN,15000],
      [`${fallback}/admin-login-api`,15000],
      [FALLBACK_ADMIN,15000],
      [LOGIN,20000],
      [ADMIN,20000]
    ];
    let last=null;
    for(let i=0;i<targets.length;i++){
      try{
        const res=await call(targets[i][0],payload,targets[i][1]);
        if(res?.token){
          try{sessionStorage.setItem('admToken',String(res.token))}catch{}
          try{token=String(res.token)}catch{}
          try{window.token=String(res.token)}catch{}
        }
        return res
      }
      catch(e){
        if(e?.noRetry)throw e;
        last=e;
        await wait(Math.min(800*(i+1),2400))
      }
    }
    throw new Error(navigator.onLine===false?'Sem conexão com a internet. Verifique a rede e tente novamente.':'Não foi possível conectar ao ADM por nenhuma das rotas disponíveis. Atualize a página e tente novamente.');
  }
  try{return await call(ADMIN,payload,ms)}catch(e){
    if(e?.noRetry)throw e;
    try{return await call(FALLBACK_ADMIN,payload,Math.min(ms,15000))}
    catch(err){if(err?.noRetry)throw err;throw new Error(navigator.onLine===false?'Sem conexão com a internet. Verifique a rede.':'Falha temporária de conexão com o ADM. Atualize a página e tente novamente.')}
  }
}

let refreshPromise=null,lastRefresh=0;
function publishDash(d){
  if(!d)return;
  window.__adminDash=d;
  try{if(typeof window.renderAcompSplitNow==='function')window.renderAcompSplitNow(d)}catch(e){console.warn('Acompanhamento render',e)}
  try{window.dispatchEvent(new CustomEvent('iturama:admindash',{detail:d}))}catch{}
}
async function refreshAdminData(force=false){
  try{if((typeof token==='undefined'||!token)&&sessionStorage.getItem('admToken'))token=sessionStorage.getItem('admToken')}catch{}
  const now=Date.now();
  if(refreshPromise)return refreshPromise;
  if(!force&&now-lastRefresh<15000&&typeof dash!=='undefined'&&dash&&typeof config!=='undefined'&&config){publishDash(dash);return {dash,config}}
  refreshPromise=(async()=>{
    let c=null,d=null;
    try{c=await robustPost({action:'admin_config',token});if(c){config=c;try{window.cmRenderCategoryList?.()}catch(e){console.warn('Lista de categorias',e)}}}catch(e){console.warn('admin_config indisponível temporariamente',e);try{window.cmCategoryLoadError?.()}catch{}}
    await new Promise(r=>setTimeout(r,80));
    try{
      d=await robustPost({action:'dashboard',token});
      if(d){dash=d;publishDash(d)}
    }catch(e){console.warn('dashboard indisponível temporariamente',e)}
    if((d||typeof dash!=='undefined'&&dash)&&(c||typeof config!=='undefined'&&config)){
      try{renderBase()}catch(e){console.warn(e)}
      try{renderVisaoResumo()}catch(e){console.warn(e)}
      try{detectarLegado()}catch(e){console.warn(e)}
      try{publishDash(typeof dash!=='undefined'?dash:d)}catch{}
      lastRefresh=Date.now();
    }
    return {dash:typeof dash!=='undefined'?dash:null,config:typeof config!=='undefined'?config:null};
  })().finally(()=>{refreshPromise=null});
  return refreshPromise;
}

async function fetchDashboardOnly(force=false){
  try{
    try{if((typeof token==='undefined'||!token)&&sessionStorage.getItem('admToken'))token=sessionStorage.getItem('admToken')}catch{}
    if(!force&&window.__adminDash?.individual?.length)return window.__adminDash;
    const d=await robustPost({action:'dashboard',token});
    if(d){try{dash=d}catch{}publishDash(d);lastRefresh=Date.now()}
    return d;
  }catch(e){console.warn('dashboard acompanhamento',e);throw e}
}

function fastCarregarTudo(){
  try{if((typeof token==='undefined'||!token)&&sessionStorage.getItem('admToken'))token=sessionStorage.getItem('admToken')}catch{}
  try{document.getElementById('login')?.classList.add('hide');document.getElementById('app')?.classList.remove('hide')}catch{}
  setTimeout(()=>refreshAdminData(false),120);
  return Promise.resolve();
}

window.__adminRobustPost=robustPost;
window.__refreshAdminData=refreshAdminData;
window.__fetchAdminDashboard=fetchDashboardOnly;
window.ensureAdminData=()=>refreshAdminData(false);
window.post=robustPost;
window.__fastAdminLoad=fastCarregarTudo;
try{post=robustPost;carregarTudo=fastCarregarTudo}catch{}
window.carregarTudo=fastCarregarTudo;
try{if(typeof dash!=='undefined'&&dash)publishDash(dash)}catch{}

// Não enviar GET de aquecimento à função POST de autenticação.

let n=0;const guard=setInterval(()=>{
  window.post=robustPost;window.carregarTudo=fastCarregarTudo;
  try{post=robustPost;carregarTudo=fastCarregarTudo}catch{}
  try{if(typeof dash!=='undefined'&&dash&&!window.__adminDash)publishDash(dash)}catch{}
  if(++n>12)clearInterval(guard)
},250);
})();