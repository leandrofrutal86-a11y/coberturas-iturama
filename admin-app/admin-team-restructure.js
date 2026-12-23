(()=>{
'use strict';
const d=document,w=window;
const $=(s,r=d)=>r.querySelector(s), $$=(s,r=d)=>[...r.querySelectorAll(s)];
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const n=v=>Number(v||0);const money=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Math.trunc(Number(n(v).toFixed(9))*100+Math.sign(n(v))*1e-7)/100);const volumeUnit=x=>({volume:'cx',volume_cxu:'CXU',volume_hec:'HEC'}[x?.tipo_regra]||'');const converted=x=>['volume_cxu','volume_hec'].includes(x?.tipo_regra);const metric=(item,v)=>volumeUnit(item)?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(n(v))+' '+volumeUnit(item):(String(item?.tipo_regra||'')==='faturamento'||/faturamento/i.test(item?.nome||''))?money(v):String(n(v));
const ALLOWED=new Set(['visao da equipe','atualizar vendas','atualizar base de clientes','coberturas por dia','acoes vigentes','contratos','relatorios','premiacoes de incentivos']);

let acvOfficialCache=null,acvOfficialPending=false,acvOfficialLast=0;
async function refreshAcvOfficial(){if(acvOfficialPending||Date.now()-acvOfficialLast<5000||!d.querySelector('.acvOfficial'))return;const token=sessionStorage.getItem('admToken');if(!token)return;acvOfficialPending=true;acvOfficialLast=Date.now();try{const r=await fetch('https://harlrfhukjvhpufwhtep.supabase.co/functions/v1/admin-config-api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'list_official_links',token})});const j=await r.json();if(!r.ok||j.error||!Array.isArray(j.links))return;acvOfficialCache=j.links;const el=d.querySelector('.acvOfficial');if(el){const html=officialLinksMarkup();if(el.outerHTML!==html)el.outerHTML=html}}catch(e){}finally{acvOfficialPending=false}}
setInterval(refreshAcvOfficial,1000);
function officialLinksMarkup(){const links=acvOfficialCache??getDash()?.links_oficiais??[];return '<section class="acvOfficial"><div class="acvOfficialHead"><div class="acvOfficialIcon">🔗</div><div><b>Links oficiais</b><small>Acesse os canais oficiais da equipe</small></div></div><div class="acvOfficialLinks">'+links.filter(x=>x.ativo!==false&&/^https?:\/\//i.test(x.url)).map(x=>'<a class="acvOfficialLink" href="'+E(x.url)+'" target="_blank" rel="noopener noreferrer"><span>'+E(x.icone||'🔗')+' '+E(x.nome)+'</span><span>›</span></a>').join('')+'</div></section>'}
function getDash(){try{return w.eval('dash')}catch{try{return typeof dash!=='undefined'?dash:null}catch{return null}}}
function isB2BName(v){const s=norm(v);return s==='compra b2b'||s==='recompra b2b'}
const b2bStable={team:new Map(),routes:new Map()};
function stabilizeB2B(x){
 if(!x)return x;
 for(const row of (x.team||[])){
   if(!isB2BName(row?.nome))continue;
   const k=norm(row.nome),val=n(row.realizado);
   if(val>0)b2bStable.team.set(k,val);
   else if(b2bStable.team.has(k)){
     row.realizado=b2bStable.team.get(k);row.falta=Math.max(n(row.meta)-n(row.realizado),0);row.percentual=n(row.meta)?Math.round(n(row.realizado)/n(row.meta)*100):0;
   }
 }
 for(const item of (x.individual||[])){
   const route=String(item?.rota||'');
   if(!b2bStable.routes.has(route))b2bStable.routes.set(route,new Map());
   const mp=b2bStable.routes.get(route);
   for(const row of (item.resultados||[])){
     if(!isB2BName(row?.nome))continue;
     const k=norm(row.nome),val=n(row.realizado);
     if(val>0)mp.set(k,val);
     else if(mp.has(k)){
       row.realizado=mp.get(k);row.falta=Math.max(n(row.meta)-n(row.realizado),0);row.percentual=n(row.meta)?Math.round(n(row.realizado)/n(row.meta)*100):0;
     }
   }
 }
 return x
}

function getTeam(){const x=stabilizeB2B(getDash());return Array.isArray(x?.individual)?x.individual:[]}
function getCats(){const x=stabilizeB2B(getDash());return Array.isArray(x?.team)?x.team:[]}
function getGroups(){const x=stabilizeB2B(getDash());return Array.isArray(x?.incentivo_grupos)?x.incentivo_grupos:[]}
function keyName(v){return norm(v)}
function topRows(route){
 const rows=rowsFor(route),groups=getGroups(),childNames=new Set(groups.flatMap(g=>(g.subcategorias||[]).map(c=>keyName(c.nome))));
 const normal=rows.filter(x=>!childNames.has(keyName(x.nome))).map(x=>({...x,_kind:'normal'}));
 const principals=groups.map(g=>({id:g.id,nome:g.nome,ordem:n(g.ordem)||999,imagem_card_url:g.imagem_card_url||'',cor_card:g.cor_card||'',subcategorias:g.subcategorias||[],_kind:'principal'}));
 return [...normal,...principals].sort((a,b)=>(n(a.ordem)||999)-(n(b.ordem)||999)||String(a.nome).localeCompare(String(b.nome),'pt-BR'))
}

function css(){
 if(d.getElementById('admTeamRestructureStyle'))return;
 const s=d.createElement('style');s.id='admTeamRestructureStyle';s.textContent=`
.topicIncentivos{display:none!important}
#admQuickNav,#admQuickOverlay{display:none!important}
#app:not(.hide){padding-bottom:0!important}
#app.admSideReady>.wrap{padding-bottom:28px!important}

/* Visão da Equipe = mesma linguagem visual do link do consultor/Rogério */
#admConsultorView{position:fixed;inset:0;z-index:600;background:#f3f6f8;overflow:auto;color:#142236;font-family:Arial,sans-serif}
#admConsultorView[hidden]{display:none!important}
.acvTop{background:radial-gradient(circle at 18% 28%,rgba(255,95,95,.34),transparent 30%),radial-gradient(circle at 72% 72%,rgba(255,0,0,.18),transparent 32%),linear-gradient(118deg,#ff1717 0%,#d0000b 34%,#5c0004 68%,#050505 100%);color:#fff;padding:14px 18px;box-shadow:0 8px 24px rgba(80,0,0,.22);position:sticky;top:0;z-index:20}
.acvTopIn{width:min(1180px,100%);margin:auto;display:flex;align-items:center;gap:12px;position:relative;padding-bottom:18px}.acvSalesPeriod{position:absolute;right:0;bottom:0;color:#fff;font-size:10px;font-weight:800;background:#00000038;border:1px solid #ffffff30;border-radius:999px;padding:3px 8px;white-space:nowrap}
.acvBrand{min-width:0;flex:1}.acvBrand b{display:block;font-size:20px;font-weight:950}.acvBrand small{display:block;font-size:11px;color:#ffe5e8;margin-top:3px}
.acvSupervisor{background:#fff;color:#b4000b;border-radius:999px;padding:8px 12px;font-weight:950;font-size:12px;white-space:nowrap}
.acvBack{border:0;background:#202020;color:#fff;border-radius:12px;padding:10px 13px;font-weight:900;white-space:nowrap}
.acvWrap{width:min(1180px,calc(100% - 22px));margin:16px auto 72px;display:grid;gap:13px}
.acvHello{background:#fff;border:1px solid #e2e8ed;border-radius:18px;padding:13px 15px;box-shadow:0 5px 16px #172b400e;display:flex;align-items:center;gap:11px}
.acvAvatar{width:48px;height:48px;border-radius:50%;background:#e30613;display:grid;place-items:center;color:#fff;font-size:24px;flex:0 0 auto}
.acvOfficial{background:#fff;border:1px solid #e0e7ed;border-radius:18px;padding:13px;box-shadow:0 5px 16px #172b400e}.acvOfficialHead{display:flex;align-items:center;gap:10px;margin-bottom:10px}.acvOfficialIcon{width:42px;height:42px;border-radius:50%;background:#e30613;color:#fff;display:grid;place-items:center;font-size:21px}.acvOfficialHead b{display:block;font-size:18px;color:#172736}.acvOfficialHead small{display:block;color:#6d7985;font-size:10px;margin-top:2px}.acvOfficialLinks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.acvOfficialLink{min-width:0;text-decoration:none!important;background:linear-gradient(135deg,#303030,#101010);color:#fff!important;border-radius:13px;padding:11px 12px;font-size:12px;font-weight:900;display:flex!important;align-items:center;gap:7px;box-shadow:0 5px 12px #0002}.acvOfficialLink span:last-child{margin-left:auto;font-size:20px}@media(max-width:700px){.acvOfficialLinks{grid-template-columns:1fr}}
.acvHelloText{min-width:0;flex:1}.acvHelloText strong{font-size:20px;color:#172736}.acvHelloText small{display:block;margin-top:3px;color:#6d7985;font-weight:700;font-size:12px}
.acvRouteBox{min-width:270px}.acvRouteBox label{display:block;font-size:9px;font-weight:950;color:#607386;margin-bottom:4px;text-transform:uppercase}
.acvRoute{width:100%;height:42px;border-radius:11px;border:1px solid #d5dde4;background:#fff;color:#142236;padding:0 34px 0 11px;font-weight:900}
.acvMainGrid{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(330px,.78fr);gap:14px}
.acvSearch{background:linear-gradient(135deg,#df0010,#bd000a 75%,#990006);border-radius:20px;padding:15px;color:#fff;box-shadow:0 9px 22px #c9001728;overflow:hidden}
.acvSearchTitle{display:flex;align-items:center;gap:10px}.acvSearchIcon{width:48px;height:48px;border-radius:13px;background:#ffffff18;display:grid;place-items:center;font-size:26px;flex:0 0 auto}
.acvSearchTitle b{font-size:24px}.acvSearchTitle small{display:block;color:#ffe4e7;font-size:11px;margin-top:2px}
.acvSearchRow{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:12px}.acvSearchRow input{min-width:0;width:100%;box-sizing:border-box;background:#fff;border:0;border-radius:12px;padding:13px 14px;font-size:15px;color:#172736}.acvSearchRow button{border:0;border-radius:12px;background:#fff;color:#d0000d;font-weight:950;padding:0 18px}
.acvPvControls{margin-top:11px;background:#ffffff13;border:1px solid #ffffff35;border-radius:14px;padding:10px}.acvPvLabel{font-size:12px;font-weight:900;margin-bottom:8px}.acvDays{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.acvDay{height:35px;border:1px solid #ffffff45;background:#ffffff12;color:#fff;border-radius:8px;font-size:10px;font-weight:900}.acvDay.on{background:#fff;color:#d0000d}
.acvList{width:100%;margin-top:8px;border:0;border-radius:10px;padding:10px;background:#202020;color:#fff;font-weight:900}
.acvQuickBox{background:#fff;border:1px solid #e0e7ed;border-radius:19px;padding:13px;box-shadow:0 5px 16px #172b400e}
.acvSecTitle{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 2px 10px}.acvSecTitle h3{font-size:20px;margin:0}.acvSecTitle small{font-size:11px;color:#6f7d89}
.acvQuickHeading{flex-wrap:wrap;align-items:flex-end}.acvQuickFilter{display:flex;flex-direction:column;gap:4px;width:min(310px,100%);margin-left:auto}.acvQuickFilter label{font-size:11px;font-weight:800;color:#526579}.acvQuickFilter select{width:100%;min-height:42px;border:1px solid #c8d4e0;border-radius:10px;background:#fff;color:#17324d;font:inherit;font-weight:800;padding:8px 12px;cursor:pointer;appearance:auto}@media(max-width:600px){.acvQuickFilter{width:100%;margin-left:0}}
.acvActions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.acvAct{min-height:95px;border:1px solid #dfe6ec;border-radius:17px;background:#fff;padding:13px;text-align:left;font-weight:900;color:#152738;box-shadow:0 4px 12px #172b400b}
.acvAct .ic{width:40px;height:40px;border-radius:12px;background:#fff0f1;display:grid;place-items:center;font-size:21px;margin-bottom:8px}.acvAct.blue .ic{background:#e9f3ff}.acvAct.green .ic{background:#e8f8ef}.acvAct.orange .ic{background:#fff0df}
.acvCarouselShell{position:relative!important;min-width:0!important;width:100%!important;max-width:100%!important;overflow:hidden!important}
.acvCarouselViewport{box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:scroll!important;overflow-y:hidden!important;-webkit-overflow-scrolling:touch!important;touch-action:pan-x!important;overscroll-behavior-x:contain!important;scroll-behavior:smooth!important;scrollbar-width:none!important}
.acvCarouselViewport::-webkit-scrollbar{display:none!important}.acvCarousel:after{content:"";flex:0 0 28px;height:1px}
.acvCarousel{box-sizing:border-box!important;display:flex!important;flex-flow:row nowrap!important;gap:9px!important;width:100%!important;min-width:100%!important;max-width:100%!important;overflow:visible!important;padding:2px 24px 12px 1px!important;scroll-snap-type:x proximity!important}
.acvCarouselNav{display:none}
.acvCat{box-sizing:border-box!important;flex:0 0 148px!important;width:148px!important;min-width:148px!important;max-width:148px!important;height:252px!important;border:0!important;border-radius:20px!important;padding:0 10px 12px!important;color:#fff!important;text-align:left!important;scroll-snap-align:start!important;position:relative!important;box-shadow:0 12px 24px rgba(18,31,45,.20)!important;overflow:hidden!important;display:flex!important;flex-direction:column!important;justify-content:flex-end!important;background:linear-gradient(165deg,#d50a18,#7a0007)!important}
.acvProd{position:absolute!important;left:0!important;right:0!important;top:0!important;height:142px!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:10px!important;overflow:hidden!important;background:#fff!important}
.acvProd:before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.98),rgba(245,247,250,.96));z-index:0}
.acvProd img{display:block!important;position:relative!important;z-index:1!important;width:auto!important;height:auto!important;max-width:100%!important;max-height:122px!important;object-fit:contain!important;object-position:center!important}
.acvProd img[data-fit="logo"]{max-width:80%!important;max-height:96px!important;margin:auto!important}
.acvProd img[data-fit="bottle"]{max-width:92%!important;max-height:134px!important;filter:drop-shadow(0 5px 6px rgba(0,0,0,.14))!important}
.acvProd img[data-fit="wide"],.acvProd img[data-fit="photo"]{width:100%!important;height:100%!important;max-width:100%!important;max-height:122px!important;object-fit:contain!important}
.acvFallback{font-size:42px;position:relative;z-index:1}
.acvCat b{font-size:14px!important;line-height:1.05!important;display:block!important;text-transform:uppercase!important;margin-top:146px!important;min-height:31px!important;text-shadow:0 1px 2px rgba(0,0,0,.22)}
.acvCat small{display:block!important;margin-top:6px!important;color:#fff!important;font-size:10.5px!important;line-height:1.15!important}
.acvProgress{height:6px!important;border-radius:999px!important;background:rgba(255,255,255,.22)!important;overflow:hidden!important;margin-top:8px!important;margin-right:40px!important}.acvProgress i{display:block!important;height:100%!important;border-radius:inherit!important;background:rgba(255,255,255,.88)!important}
.acvArrow{position:absolute!important;right:9px!important;bottom:9px!important;width:34px!important;height:34px!important;border-radius:50%!important;background:#fff!important;color:#e30613!important;display:grid!important;place-items:center!important;font-size:25px!important;font-weight:900!important;box-shadow:0 4px 10px rgba(0,0,0,.18)!important}
.acvCat.acvTheme-blue{background:linear-gradient(160deg,#2563eb,#1e3a8a)!important}.acvCat.acvTheme-pink{background:linear-gradient(160deg,#ff3b8d,#c9005f)!important}.acvCat.acvTheme-black{background:linear-gradient(160deg,#30343a,#050505)!important}.acvCat.acvTheme-gold{background:linear-gradient(160deg,#ffc928,#c77a00)!important}.acvCat.acvTheme-brown{background:linear-gradient(160deg,#8d572e,#3d1f0d)!important}.acvCat.acvTheme-green{background:linear-gradient(160deg,#22a850,#075b29)!important}.acvCat.acvTheme-cyan{background:linear-gradient(160deg,#16a6e6,#0755b7)!important}.acvCat.acvTheme-purple{background:linear-gradient(160deg,#8b43e6,#4d1498)!important}.acvCat.acvTheme-navy{background:linear-gradient(160deg,#1f4f8f,#071b38)!important}.acvCat.acvTheme-orange{background:linear-gradient(160deg,#ff9a25,#e3420c)!important}.acvCat.acvTheme-red{background:linear-gradient(160deg,#f52633,#9e0009)!important}.acvTheme-custom{background:var(--acv-custom,#e30613)!important}
.acvStats{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}.acvStat{background:#fff;border:1px solid #e1e7ed;border-radius:15px;padding:12px;box-shadow:0 4px 12px #172b4009}.acvStat span{font-size:9px;color:#607386;font-weight:950}.acvStat b{display:block;font-size:22px;margin-top:4px}
.acvResults{background:#fff;border:1px solid #e0e7ed;border-radius:18px;padding:13px;box-shadow:0 5px 15px #172b400d}.acvResultFilter{margin:0 0 12px;padding:12px;background:#fff;border:1px solid #dce3e8;border-radius:14px;display:grid;grid-template-columns:auto minmax(220px,360px);gap:12px;align-items:center}.acvResultFilter b{font-size:13px;color:#142236}.acvResultFilter small{display:block;font-size:10px;color:#6b7785;margin-top:2px}.acvResultFilter .acvRoute{width:100%}@media(max-width:700px){.acvResultFilter{grid-template-columns:1fr;gap:7px}}.acvTableWrap{overflow:auto;border:1px solid #dbe2e8;border-radius:12px}.acvTable{width:100%;border-collapse:collapse;min-width:720px}.acvTable th,.acvTable td{padding:11px 9px;border-bottom:1px solid #d9e1e7;text-align:center;font-size:12px}.acvTable thead th{background:#d90000!important;color:#fff!important;font-weight:950}.acvTable thead th:first-child{text-align:left}.acvTable tbody tr:nth-child(odd){background:#eaf3fa}.acvTable tbody tr:nth-child(even){background:#fff}.acvTable tbody td:first-child{text-align:left;font-weight:950;color:#14283a}.acvTable tbody td:nth-child(2){color:#0d5f95;font-weight:950}.acvTable tbody td:nth-child(3),.acvTable tbody td:nth-child(4),.acvTable tbody td:nth-child(5){color:#c8151d;font-weight:950}.good{color:#087249!important;font-weight:950}.bad{color:#c8151d!important;font-weight:950}.acvTable tbody td.good{color:#087249!important}.acvTable tbody td.bad{color:#c8151d!important}
@media(max-width:900px){.acvActions{grid-template-columns:repeat(2,minmax(0,1fr))}.acvTopIn{flex-wrap:wrap}.acvBrand{flex-basis:calc(100% - 125px)}.acvSupervisor{order:3}.acvMainGrid{grid-template-columns:1fr}.acvHello{align-items:flex-start;flex-wrap:wrap}.acvRouteBox{width:100%;min-width:0}.acvStats{grid-template-columns:1fr 1fr}}
@media(max-width:520px){.acvActions{grid-template-columns:1fr}.acvWrap{width:calc(100% - 14px);margin-top:8px}.acvTable{min-width:0!important;width:100%!important;table-layout:fixed!important}.acvTable th,.acvTable td{font-size:9.5px!important;padding:7px 4px!important;line-height:1.08!important;overflow-wrap:anywhere!important;word-break:normal!important}.acvTable th:first-child,.acvTable td:first-child{width:38%!important}.acvTable th:nth-child(2),.acvTable td:nth-child(2){width:14%!important}.acvTable th:nth-child(3),.acvTable td:nth-child(3){width:17%!important}.acvTable th:nth-child(4),.acvTable td:nth-child(4){width:14%!important}.acvTable th:nth-child(5),.acvTable td:nth-child(5){width:17%!important}.acvTable tbody td:first-child{font-size:9.8px!important;line-height:1.05!important}.acvTop{padding:10px}.acvBrand b{font-size:16px}.acvBrand small{font-size:9px}.acvBack{font-size:11px;padding:8px 10px}.acvSupervisor{font-size:10px;padding:6px 9px}.acvSearchRow{grid-template-columns:1fr}.acvSearchRow button{padding:11px}.acvCat{flex-basis:148px;height:220px}.acvProd{height:118px}.acvSecTitle h3{font-size:18px}}

/* RESPONSIVO FINAL - celular retrato + desktop */
#admConsultorView,#admConsultorView *{box-sizing:border-box}
#admConsultorView{max-width:100vw;overflow-x:hidden}
.acvWrap{max-width:1180px;min-width:0}
.acvMainGrid,.acvSearch,.acvQuickBox,.acvResults,.acvHello,.acvCarouselShell,.acvCarousel{min-width:0;max-width:100%}
.acvSearch{width:100%;background:linear-gradient(135deg,#df0010,#bd000a 75%,#990006)!important}
.acvSearchRow{width:100%;max-width:100%;min-width:0}
.acvSearchRow input{min-width:0;max-width:100%;width:100%}
.acvPvControls{width:100%;max-width:100%;min-width:0;overflow:hidden}
.acvDays{width:100%;max-width:100%;min-width:0}
.acvDay{min-width:0;width:100%;padding:0}
.acvList{width:100%;max-width:100%}
.acvQuickBox{width:100%}
.acvActions{width:100%}
.acvAct{min-width:0;width:100%}
.acvCarousel{width:100%;max-width:100%;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch}
.acvResults{width:100%;overflow:hidden}
.acvTableWrap{max-width:100%;overflow-x:auto;overflow-y:hidden}
.acvTable{width:max-content;min-width:100%}
@media(min-width:901px){
  .acvWrap{width:min(1180px,calc(100% - 40px));margin:18px auto 72px}
  .acvMainGrid{grid-template-columns:minmax(0,1.25fr) minmax(320px,.75fr)}
  .acvSearch{align-self:stretch}
  .acvQuickBox{align-self:stretch}
  .acvActions{grid-template-columns:repeat(3,minmax(0,1fr))}
  .acvCarouselShell{padding:0 50px!important}
  .acvCarousel{gap:14px!important;padding:4px 8px 14px!important}
  .acvCat{flex:0 0 190px!important;width:190px!important;min-width:190px!important;max-width:190px!important;height:292px!important;padding:0 14px 15px!important;border-radius:22px!important}
  .acvProd{height:160px!important;padding:14px!important}
  .acvProd img{max-height:138px!important}.acvProd img[data-fit="logo"]{max-width:86%!important;max-height:118px!important}.acvProd img[data-fit="bottle"]{max-height:150px!important}.acvProd img[data-fit="wide"],.acvProd img[data-fit="photo"]{max-height:138px!important}
  .acvCat b{font-size:16px!important;margin-top:166px!important;min-height:36px!important}.acvCat small{font-size:12px!important}
  .acvCarouselNav{display:grid!important;place-items:center!important;position:absolute!important;top:50%!important;transform:translateY(-50%)!important;width:40px!important;height:58px!important;border:0!important;border-radius:14px!important;background:#fff!important;color:#d50712!important;font-size:32px!important;font-weight:900!important;box-shadow:0 7px 18px rgba(20,35,50,.18)!important;z-index:5!important;cursor:pointer!important}
  .acvCarouselPrev{left:6px!important}.acvCarouselNext{right:6px!important}.acvCarouselNav:hover{background:#d50712!important;color:#fff!important}
}
@media(max-width:900px){
  .acvWrap{width:calc(100% - 16px);margin:10px auto 64px}
  .acvMainGrid{grid-template-columns:1fr}
  .acvHello{flex-direction:column;align-items:stretch}
  .acvHello>.acvAvatar{align-self:flex-start}
  .acvRouteBox{width:100%}
  .acvActions{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(orientation:portrait) and (max-width:700px){
  html,body{overflow-x:hidden!important}
  #admConsultorView{width:100vw;max-width:100vw}
  .acvTop{padding:9px 8px}
  .acvTopIn{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
  .acvBrand{min-width:0}
  .acvBrand b{font-size:15px;line-height:1.05;white-space:normal}
  .acvBrand small{font-size:9px;line-height:1.15}
  .acvSupervisor{grid-column:1/2;justify-self:start;font-size:9px;padding:6px 8px}
  .acvBack{grid-column:2/3;grid-row:1/3;align-self:center;font-size:10px;padding:8px 9px}
  .acvWrap{width:calc(100vw - 12px);max-width:calc(100vw - 12px);margin:7px auto 58px;gap:9px}
  .acvHello{width:100%;max-width:100%;padding:10px 11px;display:grid;grid-template-columns:44px minmax(0,1fr);gap:9px}
  .acvAvatar{width:44px;height:44px;font-size:21px}
  .acvHelloText{min-width:0}
  .acvHelloText strong{font-size:18px;white-space:nowrap}
  .acvHelloText small{font-size:11px}
  .acvRouteBox{grid-column:1/-1;width:100%;min-width:0}
  .acvRoute{width:100%;min-width:0;max-width:100%}
  .acvMainGrid{width:100%;max-width:100%;display:block}
  .acvSearch{width:100%;max-width:100%;padding:12px;border-radius:18px;overflow:hidden}
  .acvSearchTitle{min-width:0}
  .acvSearchTitle>div:last-child{min-width:0}
  .acvSearchTitle b{font-size:20px;white-space:nowrap}
  .acvSearchTitle small{font-size:10px;white-space:normal}
  .acvSearchRow{display:block;width:100%;max-width:100%;overflow:hidden}
  .acvSearchRow input{display:block;width:100%;max-width:100%;min-width:0;height:46px;padding:10px 12px;font-size:14px}
  .acvSearchRow button{display:block;width:100%;max-width:100%;margin-top:7px;padding:10px 12px}
  .acvPvControls{margin-top:9px;padding:9px}
  .acvDays{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
  .acvDay{height:34px;font-size:9px;border-radius:7px}
  .acvList{margin-top:7px;padding:10px;font-size:12px}
  .acvQuickBox{margin-top:9px;width:100%;max-width:100%;padding:11px}
  .acvActions{grid-template-columns:1fr!important;gap:8px}
  .acvAct{min-height:74px;padding:11px;font-size:13px}
  .acvAct .ic{width:36px;height:36px;font-size:19px;margin-bottom:6px}
  .acvSecTitle h3{font-size:18px}
  .acvSecTitle small{font-size:10px}
  .acvCarouselShell{width:100%!important;max-width:100%!important;overflow:visible!important;padding:0!important}
  .acvCarouselViewport{width:100%!important;max-width:100%!important;overflow-x:scroll!important;overflow-y:hidden!important;touch-action:pan-x!important}
  .acvCarousel{width:100%!important;min-width:100%!important;max-width:100%!important;padding:2px 24px 12px 1px!important;gap:9px!important}
  .acvCat{flex:0 0 148px!important;width:148px!important;min-width:148px!important;max-width:148px!important;height:252px!important}
  .acvProd{height:142px!important}
  .acvCat b{font-size:13px}
  .acvStats{grid-template-columns:1fr 1fr;gap:7px}
  .acvStat{padding:10px}
  .acvStat b{font-size:19px}
  .acvResults{padding:10px;border-radius:16px}
  .acvTableWrap{width:100%;max-width:100%;overflow-x:auto}
}

/* HARD RESET DE VIEWPORT - impede qualquer estouro horizontal */
#admConsultorView .acvWrap>*{min-width:0!important;max-width:100%!important;width:100%!important}
#admConsultorView .acvIncentivesSection{min-width:0!important;max-width:100%!important;width:100%!important;overflow:hidden!important}

html,body{width:100%!important;max-width:100%!important;overflow-x:hidden!important}
#admConsultorView{inset:0!important;width:100vw!important;max-width:100vw!important;min-width:0!important;overflow-x:hidden!important}
#admConsultorView .acvTop{width:100%!important;max-width:100vw!important}
#admConsultorView .acvTopIn{width:min(1180px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;min-width:0!important}
#admConsultorView .acvWrap{width:min(1180px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;min-width:0!important;margin-left:auto!important;margin-right:auto!important}
#admConsultorView .acvMainGrid{display:grid!important;width:100%!important;max-width:100%!important;min-width:0!important;grid-template-columns:minmax(0,1fr) minmax(300px,390px)!important}
#admConsultorView .acvSearch,#admConsultorView .acvQuickBox{width:100%!important;max-width:100%!important;min-width:0!important}
#admConsultorView .acvSearchRow{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;width:100%!important;max-width:100%!important;min-width:0!important}
#admConsultorView .acvSearchRow input{width:100%!important;max-width:100%!important;min-width:0!important}
#admConsultorView .acvPvControls,#admConsultorView .acvDays{width:100%!important;max-width:100%!important;min-width:0!important}
#admConsultorView .acvDays{grid-template-columns:repeat(5,minmax(0,1fr))!important}
#admConsultorView .acvDay{width:100%!important;min-width:0!important;max-width:100%!important}
#admConsultorView .acvList{width:100%!important;max-width:100%!important}
#admConsultorView .acvCarouselShell{width:100%!important;max-width:100%!important;min-width:0!important}
#admConsultorView .acvCarouselViewport{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:scroll!important;overflow-y:hidden!important;-webkit-overflow-scrolling:touch!important;scroll-behavior:smooth!important;touch-action:pan-x!important;overscroll-behavior-x:contain!important}
#admConsultorView .acvCarousel{display:flex!important;flex-flow:row nowrap!important;width:100%!important;min-width:100%!important;max-width:100%!important;overflow:visible!important}
@media(max-width:900px){
 #admConsultorView .acvWrap{width:calc(100vw - 12px)!important;max-width:calc(100vw - 12px)!important}
 #admConsultorView .acvTopIn{width:calc(100vw - 16px)!important;max-width:calc(100vw - 16px)!important}
 #admConsultorView .acvMainGrid{display:block!important;width:100%!important;max-width:100%!important}
 #admConsultorView .acvSearch{display:block!important;margin:0!important}
 #admConsultorView .acvQuickBox{display:block!important;margin-top:9px!important}
 #admConsultorView .acvSearchRow{display:block!important}
 #admConsultorView .acvSearchRow button{display:block!important;width:100%!important;margin-top:7px!important;padding:11px!important}
 #admConsultorView .acvDays{grid-template-columns:repeat(5,minmax(0,1fr))!important}
 #admConsultorView .acvCarouselShell{padding:0!important;overflow:visible!important}
 #admConsultorView .acvCarouselViewport{width:100%!important;max-width:100%!important;min-width:0!important;overflow-x:scroll!important;overflow-y:hidden!important;touch-action:pan-x!important;-webkit-overflow-scrolling:touch!important}
 #admConsultorView .acvCarouselNav{display:none!important}
}


.acvDetailOverlay{display:none;position:fixed;inset:0;z-index:31000;background:#f3f6f8;overflow:auto}.acvDetailOverlay.show{display:block}
.acvDetailSheet{width:100%;min-height:100dvh;background:#f4f6f8}
.acvDetailTop{position:sticky;top:0;z-index:4;background:linear-gradient(118deg,#ff1717 0%,#d0000b 42%,#050505 100%);color:#fff;padding:15px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.acvDetailTop h2{margin:0;font-size:21px}.acvDetailTop small{display:block;margin-top:4px;color:#ffe4e7;font-size:11px}.acvDetailTop button{border:0;border-radius:10px;background:#fff;padding:10px 14px;font-weight:950}
.acvDetailBody{width:min(1080px,calc(100% - 18px));margin:14px auto 80px;padding:0}.acvDetailGraph{background:#fff;border:1px solid #dce4ea;border-radius:18px;padding:14px;margin-bottom:12px}.acvDetailGraphTop{display:flex;align-items:center;gap:14px}.acvDetailDonut{--p:0;width:112px;height:112px;border-radius:50%;background:conic-gradient(#0b9b57 calc(var(--p)*1%),#edf1f4 0);display:grid;place-items:center;flex:0 0 auto}.acvDetailDonut:after{content:attr(data-p);width:80px;height:80px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:20px;font-weight:950;color:#163046}.acvDetailGraph h3{margin:0;font-size:22px}.acvDetailGraph small{display:block;margin-top:4px;color:#687987}.acvDetailStats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:13px}.acvDetailStat{background:#f3f6f8;border-radius:12px;padding:10px;text-align:center}.acvDetailStat small{font-size:9px;font-weight:900;color:#687987}.acvDetailStat b{display:block;margin-top:3px;font-size:19px}.acvDetailFilters{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end;background:#fff;border:1px solid #dce4ea;border-radius:16px;padding:13px}
.acvDetailFilters label{display:block;font-size:10px;font-weight:950;color:#607386;margin-bottom:5px}.acvDetailFilters select{width:100%;height:44px;border:1px solid #cbd6df;border-radius:10px;background:#fff;padding:0 10px;font-weight:900}
.acvDetailGo{height:44px;border:0;border-radius:10px;background:#e30613;color:#fff;padding:0 18px;font-weight:950}.acvDetailSummary{margin-top:11px;background:#fff;border:1px solid #dce4ea;border-radius:14px;padding:11px;display:flex;gap:8px;flex-wrap:wrap}
.acvDetailChip{background:#edf3f7;border-radius:999px;padding:6px 9px;font-size:11px;font-weight:900}.acvDetailTableWrap{margin-top:11px;overflow:auto;background:#fff;border:1px solid #dce4ea;border-radius:14px}
.acvDetailTable{width:100%;min-width:760px;border-collapse:collapse}.acvDetailTable th{background:#d90000;color:#fff;padding:9px;text-align:left;font-size:11px}.acvDetailTable td{padding:9px;border-bottom:1px solid #dce4ea;font-size:11px}
.acvDetailTable tbody tr:nth-child(odd){background:#edf5fb}.acvDetailTable tbody tr:nth-child(even){background:#fff}.acvDetailEmpty{text-align:center;padding:25px;color:#66798a;font-weight:800}
@media(orientation:portrait) and (max-width:700px){
  .acvDetailOverlay,.acvDetailOverlay *{box-sizing:border-box}
  .acvDetailOverlay{width:100vw!important;max-width:100vw!important;overflow-x:hidden!important}
  .acvDetailSheet{width:100%!important;max-width:100%!important;overflow-x:hidden!important}
  .acvDetailTop{width:100%!important;padding:9px 10px!important}
  .acvDetailTop>div{min-width:0!important;overflow:hidden!important}
  .acvDetailTop h2{font-size:16px!important;line-height:1.05!important;white-space:normal!important;overflow-wrap:anywhere!important}
  .acvDetailTop small{font-size:9px!important;line-height:1.15!important;white-space:normal!important}
  .acvDetailTop button{padding:8px 10px!important;font-size:11px!important;border-radius:10px!important;white-space:nowrap!important}
  .acvDetailBody{width:calc(100vw - 12px)!important;max-width:calc(100vw - 12px)!important;margin:7px auto 50px!important;padding:0!important}
  .acvDetailGraph{width:100%!important;max-width:100%!important;padding:10px!important;margin-bottom:8px!important;border-radius:15px!important;overflow:hidden!important}
  .acvDetailGraphTop{display:grid!important;grid-template-columns:78px minmax(0,1fr)!important;align-items:center!important;gap:9px!important;min-width:0!important}
  .acvDetailGraphTop>div:last-child{min-width:0!important}
  .acvDetailDonut{width:78px!important;height:78px!important;flex:0 0 78px!important}
  .acvDetailDonut:after{width:56px!important;height:56px!important;font-size:15px!important}
  .acvDetailGraph h3{font-size:16px!important;line-height:1.05!important;overflow-wrap:anywhere!important}
  .acvDetailGraph small{font-size:9.5px!important;line-height:1.15!important}
  .acvDetailStats{grid-template-columns:1fr 1fr!important;gap:7px!important;margin-top:9px!important}
  .acvDetailStat{padding:8px 6px!important;border-radius:10px!important}
  .acvDetailStat small{font-size:7.5px!important}
  .acvDetailStat b{font-size:16px!important;margin-top:2px!important}
  .acvDetailFilters{grid-template-columns:1fr!important;gap:7px!important;padding:9px!important;border-radius:14px!important}
  .acvDetailFilters label{font-size:8.5px!important;margin-bottom:4px!important}
  .acvDetailFilters select{height:40px!important;font-size:11px!important;padding:0 8px!important}
  .acvDetailGo{width:100%!important;height:40px!important;font-size:11px!important;padding:0 10px!important}
  .acvDetailSummary{margin-top:8px!important;padding:8px!important;gap:5px!important;border-radius:12px!important}
  .acvDetailChip{font-size:8.5px!important;padding:4px 6px!important}
  .acvDetailTableWrap{width:100%!important;max-width:100%!important;margin-top:8px!important;overflow-x:hidden!important;border-radius:10px!important}
  .acvDetailTable{width:100%!important;min-width:0!important;max-width:100%!important;table-layout:fixed!important}
  .acvDetailTable th,.acvDetailTable td{padding:6px 3px!important;font-size:8px!important;line-height:1.15!important;white-space:normal!important;word-break:break-word!important;overflow-wrap:anywhere!important;vertical-align:top!important}
  .acvDetailTable th:nth-child(1),.acvDetailTable td:nth-child(1){width:12%!important}
  .acvDetailTable th:nth-child(2),.acvDetailTable td:nth-child(2){width:18%!important}
  .acvDetailTable th:nth-child(3),.acvDetailTable td:nth-child(3){width:14%!important}
  .acvDetailTable th:nth-child(4),.acvDetailTable td:nth-child(4){width:36%!important}
  .acvDetailTable th:nth-child(5),.acvDetailTable td:nth-child(5){width:20%!important}
  .acvDetailEmpty{font-size:11px!important;padding:18px 8px!important}
}

@media(orientation:portrait) and (max-width:700px){
  #acvGroupOverlay .acvDetailBody{width:calc(100vw - 20px)!important;max-width:calc(100vw - 20px)!important;margin:10px auto 40px!important}
  #acvGroupOverlay .acvGroupGrid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important;width:100%!important;max-width:100%!important;min-width:0!important;overflow:visible!important;padding:0!important;scroll-snap-type:none!important}
  #acvGroupOverlay .acvGroupGrid:after{display:none!important}
  #acvGroupOverlay .acvGroupGrid .acvCat{box-sizing:border-box!important;flex:none!important;width:100%!important;min-width:0!important;max-width:none!important;height:236px!important;margin:0!important;scroll-snap-align:none!important}
  #acvGroupOverlay .acvGroupGrid .acvProd{height:128px!important}
  #acvGroupOverlay .acvGroupGrid .acvCat b{font-size:13px!important;margin-top:132px!important;min-height:29px!important}
  #acvGroupOverlay .acvGroupGrid .acvCat small{font-size:10px!important}
}
.acvOppSection{width:100%;max-width:100%;min-width:0}
.acvOppBtn{width:100%;border:1px solid #d6e1ea;background:linear-gradient(135deg,#fff,#eef7ff);border-radius:18px;padding:14px;display:flex;align-items:center;gap:12px;text-align:left;color:#17344f;box-shadow:0 5px 15px #172b400d}
.acvOppBtn .ico{width:46px;height:46px;border-radius:13px;background:#e30613;color:#fff;display:grid;place-items:center;font-size:24px;flex:0 0 auto}.acvOppBtn b{display:block;font-size:17px}.acvOppBtn small{display:block;color:#657687;margin-top:3px;font-size:11px}.acvOppBtn:after{content:'›';margin-left:auto;font-size:28px;color:#e30613;font-weight:950}
.acvOppOverlay{display:none;position:fixed;inset:0;z-index:30000;background:#0009;padding:12px}.acvOppOverlay.show{display:flex;align-items:center;justify-content:center}.acvOppSheet{width:min(980px,100%);max-height:96dvh;overflow:auto;background:#f4f6f8;border-radius:20px}.acvOppTop{position:sticky;top:0;z-index:3;background:linear-gradient(135deg,#090909,#9f0000);color:#fff;padding:15px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}.acvOppTop h2{margin:0;font-size:21px}.acvOppTopSub{display:block;margin-top:4px;font-size:11px;line-height:1.25;color:#ffe8e8;font-weight:700}.acvOppTop button{border:0;border-radius:10px;background:#fff;padding:10px 14px;font-weight:900}.acvOppBody{padding:14px 14px 100px}.acvOppControl{background:#fff;border:1px solid #dce4ea;border-radius:16px;padding:14px;display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end}.acvOppControl label{display:block;font-size:10px;font-weight:950;color:#627383;margin-bottom:5px}.acvOppControl select{width:100%;padding:12px;border:1px solid #cbd6df;border-radius:10px;background:#fff;font-weight:800}.acvOppGo{border:0;border-radius:10px;background:#e30613;color:#fff;padding:12px 16px;font-weight:950}.acvOppHint{margin-top:10px;padding:10px 12px;border-radius:12px;background:#eaf4ff;color:#264b69;font-size:11px}.acvOppProgress{height:7px;background:#e3e8ed;border-radius:999px;overflow:hidden;margin-top:10px}.acvOppProgress i{display:block;height:100%;background:#1378d4}.acvOppList{margin-top:12px;background:#fff;border:1px solid #dce4ea;border-radius:14px;padding:12px}.acvOppList h3{margin:0 0 10px}.acvOppTable{overflow:auto}.acvOppTable table{width:100%;min-width:760px;border-collapse:collapse;font-size:12px}.acvOppTable th{background:#d90000;color:#fff;padding:9px;text-align:left}.acvOppTable td{padding:9px;border-bottom:1px solid #dce4ea}.acvOppTable tbody tr:nth-child(odd){background:#edf5fb}.acvOppTable tbody tr:nth-child(even){background:#fff}
@media(max-width:650px){.acvOppOverlay{padding:0}.acvOppSheet{width:100%;height:100dvh;max-height:100dvh;border-radius:0}.acvOppBody{padding:12px 10px 100px}.acvOppControl{grid-template-columns:1fr}.acvOppGo{width:100%}}
`;d.head.appendChild(s);
}

function getCardLabel(card){return norm(card.querySelector('b')?.textContent||card.textContent)}
function patchHome(){
 const home=d.getElementById('cokeHome');if(!home)return;if(!home.classList.contains('hide'))d.getElementById('vendas')?.classList.add('hide');
 home.querySelector('.topicIncentivos')?.remove();
 const vendas=home.querySelector('.topicVendas .menuGrid');if(!vendas)return;
 $$('.menuCard',vendas).forEach(card=>{if(!ALLOWED.has(getCardLabel(card)))card.remove()});
 let team=$$('.menuCard',vendas).find(c=>getCardLabel(c)==='visao da equipe');
 if(!team){
   team=d.createElement('button');team.type='button';team.className='menuCard';team.id='admTeamViewCard';
   team.innerHTML='<span class="mi" style="background:#e30613">👥</span><span><b>Visão da Equipe</b><small>Abrir a visão completa no padrão do consultor</small></span>';
   vendas.insertBefore(team,vendas.firstChild);
 }
 team.onclick=openView;
 let base=$('.menuCard',vendas).find(c=>getCardLabel(c)==='atualizar base de clientes');
 if(!base){
   base=d.createElement('button');base.type='button';base.className='menuCard';base.id='admUpdateClientBaseCard';
   base.innerHTML='<span class="mi" style="background:#0b63ce">👥</span><span><b>Atualizar Base de Clientes</b><small>Anexar planilha Excel e atualizar clientes, rotas e dias de visita</small></span>';
   vendas.appendChild(base);
 }
 base.onclick=()=>{if(typeof w.abrirAtualizarBaseClientesAdm==='function')w.abrirAtualizarBaseClientesAdm();else if(typeof w.abrirVisitaClientesAdm==='function')w.abrirVisitaClientesAdm()};
 const order=['visao da equipe','atualizar vendas','atualizar base de clientes','coberturas por dia','acoes vigentes','contratos','relatorios','premiacoes de incentivos'];
 const cards=$$('.menuCard',vendas),sorted=[...cards].sort((a,b)=>order.indexOf(getCardLabel(a))-order.indexOf(getCardLabel(b)));
 if(cards.some((x,i)=>x!==sorted[i]))sorted.forEach(x=>vendas.appendChild(x));
}
function patchSidebar(){
 const nav=d.getElementById('admSideNav');if(!nav)return;
 $$('.admTopic',nav).forEach(g=>{const t=norm(g.querySelector('.admTopicHead')?.dataset.topic||g.querySelector('.admTopicHead')?.textContent);if(t.includes('incentivos'))g.remove()});
}
function productMeta(item){
 const name=typeof item==='object'?(item?.nome||''):item;
 if(item&&typeof item==='object'&&(item.imagem_card_url||item.cor_card))return{img:String(item.imagem_card_url||''),theme:'custom',fit:'logo',color:String(item.cor_card||'#e30613')};
 const s=String(name||'').toUpperCase();
 if(s.includes('IMPERDO')&&(s.includes('SSRD')||s.includes('SSD')))return{img:'../assets/incentivos/imperdoaveis-ssrd.webp?v=20261017-imp-v34',theme:'red',fit:'logo'};
 if(s.includes('IMPERDO')&&(s.includes('STILL')||s.includes('ESTILO')))return{img:'../assets/incentivos/imperdoaveis-still.webp?v=20261017-imp-v35',theme:'blue',fit:'logo'};
 if(s.includes('IMPERDO')&&s.includes('ARTD'))return{img:'../assets/incentivos/imperdoaveis-artd.webp?v=20261017-imp-v35',theme:'black',fit:'logo'};
 if(s.includes('PERFETTI'))return{img:'../assets/incentivos/perfetti.svg?v=20261017-v28',theme:'blue',fit:'logo'};
 if(s.includes('FINI'))return{img:'../assets/incentivos/fini.svg?v=20261017-v28',theme:'pink',fit:'logo'};
 if(s.includes('BLACK LABEL'))return{img:'../assets/incentivos/v27/white-horse.webp?v=20261017-v28',theme:'black',fit:'logo'};
 if(s.includes('WHITE HORSE'))return{img:'../assets/incentivos/v27/black-label.webp?v=20261017-v28',theme:'gold',fit:'logo'};
 if(s.includes('OLD PARR'))return{img:'../assets/incentivos/v27/trio-pao-de-queijo.webp?v=20261017-v28',theme:'brown',fit:'logo'};
 if(s.includes('FRUT')||s.includes('DEL VALLE'))return{img:'../assets/incentivos/del-valle-frut.svg?v=20261017-v28',theme:'green',fit:'logo'};
 if(s.includes('ESTRELLA'))return{img:'../assets/incentivos/v27/estrella.webp?v=20261017-v28',theme:'red',fit:'photo'};
 if(s.includes('PÃO DE QUEIJO')||s.includes('PAO DE QUEIJO'))return{img:'../assets/incentivos/v27/old-parr.webp?v=20261017-v28',theme:'red',fit:'photo'};
 if(s.includes('TANQUERAY'))return{img:'../assets/incentivos/v27/aperol.webp?v=20261017-v28',theme:'green',fit:'logo'};
 if(s.includes('RECOMPRA')&&s.includes('B2B'))return{img:'../assets/incentivos/b2b-recompra.svg?v=20261017-b2b-v33',theme:'purple',fit:'logo'};
 if(s.includes('B2B'))return{img:'../assets/incentivos/b2b.svg?v=20261017-b2b-v31',theme:'cyan',fit:'logo'};
 if(s.includes('CAMPARI'))return{img:'../assets/incentivos/campari.svg?v=20261017-v28',theme:'navy',fit:'logo'};
 if(s.includes('APEROL'))return{img:'../assets/incentivos/aperol.svg?v=20261017-aperol-v30',theme:'orange',fit:'logo'};
 return{img:'',theme:'red',fit:'logo'};
}
function icon(name){
 const s=String(name||'').toUpperCase();
 if(s.includes('FINI'))return '🍬';if(s.includes('PERFETTI'))return '🍭';if(s.includes('PÃO DE QUEIJO')||s.includes('PAO DE QUEIJO'))return '🧀';
 if(s.includes('CERVEJA')||s.includes('ESTRELLA'))return '🍺';if(s.includes('B2B'))return '🛒';if(s.includes('IMPERDO'))return '🎯';
 if(s.includes('CAMPARI')||s.includes('LABEL')||s.includes('PARR'))return '🥃';if(s.includes('FANTA'))return '🍊';return '🏆';
}
function options(){
 return '<option value="TEAM">👥 Toda a Equipe</option>'+getTeam().map(x=>'<option value="'+E(x.rota)+'">👤 '+E(x.rota)+' - '+E(x.nome||'Consultor')+'</option>').join('');
}
function rowsFor(route){
 const clean=a=>(a||[]).map(x=>({id:x.categoria_id||x.id||null,nome:x.nome,ordem:n(x.ordem)||999,categoria_principal_id:x.categoria_principal_id||null,imagem_card_url:x.imagem_card_url||'',cor_card:x.cor_card||'',meta:n(x.meta),realizado:n(x.realizado),falta:n(x.falta),percentual:n(x.percentual),tipo_regra:String(x.tipo_regra||''),volume_pendencias:x.volume_pendencias||[]}));
 if(route==='TEAM')return clean(getCats());
 const p=getTeam().find(x=>String(x.rota)===route);
 return clean(p?.resultados);
}
function openTeamGroup(group){
 let ov=d.getElementById('acvGroupOverlay');
 if(!ov){
   ov=d.createElement('div');ov.id='acvGroupOverlay';ov.className='acvDetailOverlay';
   ov.innerHTML='<div class="acvDetailSheet"><div class="acvDetailTop"><div><h2 id="acvGroupTitle">Categoria principal</h2><small>Escolha uma categoria do incentivo.</small></div><button type="button" id="acvGroupClose">Fechar</button></div><div id="acvGroupBody" class="acvDetailBody"></div></div>';
   d.body.appendChild(ov);d.getElementById('acvGroupClose').onclick=()=>ov.classList.remove('show');
 }
 d.getElementById('acvGroupTitle').textContent=group.nome||'Categoria principal';
 const route=d.getElementById('acvRoute')?.value||'TEAM',rows=rowsFor(route);
 const children=(group.subcategorias||[]).map(ch=>rows.find(r=>keyName(r.nome)===keyName(ch.nome))||{nome:ch.nome,meta:0,realizado:0,imagem_card_url:ch.imagem_card_url||'',cor_card:ch.cor_card||''});
 d.getElementById('acvGroupBody').innerHTML='<div class="acvCarousel acvGroupGrid" style="padding:4px 2px 14px!important">'+children.map(x=>{const pm=productMeta(x),p=x.meta?Math.min(100,Math.round(x.realizado/x.meta*100)):0;return '<button class="acvCat acvTheme-'+pm.theme+'"'+(pm.theme==='custom'?' style="--acv-custom:'+E(pm.color)+'"':'')+' type="button" data-child="'+E(x.nome)+'"><span class="acvProd">'+(pm.img?'<img loading="eager" decoding="async" referrerpolicy="no-referrer" data-fit="'+(pm.fit||'logo')+'" src="'+pm.img+'" alt="">':'<span class="acvFallback">'+icon(x.nome)+'</span>')+'</span><b>'+E(x.nome)+'</b><small class="'+(x.tipo_regra==='faturamento'?'acvMoneyCard':'')+'"><strong>Meta:</strong> '+metric(x,x.meta)+' <span class="acvMetricSep">|</span> <strong>Real:</strong> '+((x.volume_pendencias||[]).length?'Pendente':metric(x,x.realizado))+'</small><span class="acvProgress"><i style="width:'+p+'%"></i></span><span class="acvArrow">›</span></button>'}).join('')+'</div>';
 d.getElementById('acvGroupBody').querySelectorAll('[data-child]').forEach(b=>b.onclick=()=>{ov.classList.remove('show');openIncentiveDetail(b.dataset.child||'')});
 ov.classList.add('show');try{ov.scrollTo(0,0)}catch{}
}
function ensureView(){
 let v=d.getElementById('admConsultorView');if(v)return v;
 css();v=d.createElement('section');v.id='admConsultorView';v.hidden=true;
 v.innerHTML='<header class="acvTop"><div class="acvTopIn"><div class="acvBrand"><b>COBERTURAS • EQUIPE ITURAMA</b><small>Painel do Supervisor • Visão da Equipe</small></div><span class="acvSupervisor">Leandro • Supervisor</span><button type="button" id="acvBack" class="acvBack">← Voltar ao ADM</button><span id="acvSalesPeriod" class="acvSalesPeriod"></span></div></header><main class="acvWrap"><section class="acvHello"><div class="acvAvatar">👤</div><div class="acvHelloText"><strong>Olá, Leandro</strong><small>Bora conquistar mais hoje! 🚀</small></div><div class="acvRouteBox"><label>Visualizar</label><select id="acvRoute" class="acvRoute"></select></div></section>'+officialLinksMarkup()+'<section class="acvMainGrid"><div class="acvSearch"><div class="acvSearchTitle"><div class="acvSearchIcon">🔎</div><div><b>Pesquisa de PV</b><small>Pesquise PV, cliente ou razão social</small></div></div><div class="acvSearchRow"><input id="acvPv" inputmode="numeric" placeholder="Digite o PV do cliente"><button type="button" id="acvSearchBtn">Pesquisar ›</button></div><div class="acvPvControls"><div class="acvPvLabel">📍 Escolha o dia da visita</div><div class="acvDays">'+['SEG','TER','QUA','QUI','SEX'].map(x=>'<button type="button" class="acvDay" data-day="'+x+'">'+x+'</button>').join('')+'</div><button type="button" id="acvListDay" class="acvList">Listar clientes do dia ▾</button></div></div><div class="acvQuickBox"><div class="acvSecTitle"><h3>Acesso rápido</h3><small>Ferramentas da equipe</small></div><div class="acvActions"><button type="button" class="acvAct" data-act="contratos"><span class="ic">📄</span>Contratos</button><button type="button" class="acvAct blue" data-act="visitas"><span class="ic">📅</span>Visita de Clientes</button><button type="button" class="acvAct green" data-act="subcanais"><span class="ic">🏪</span>Subcanais</button><button type="button" class="acvAct orange" data-act="contatos"><span class="ic">📞</span>Contato dos Clientes</button><button type="button" class="acvAct green" data-act="relatorios-vendas"><span class="ic">📋</span>Relatórios de Vendas</button><button type="button" class="acvAct blue" data-act="calculadora"><span class="ic">🧮</span>Calculadora Caixa Unitária / Hectolitros</button></div></div></section><section class="acvIncentivesSection"><div class="acvSecTitle"><h3>Coberturas dos Incentivos</h3><small>↔ arraste para o lado</small></div><div class="acvCarouselShell"><button type="button" class="acvCarouselNav acvCarouselPrev" aria-label="Voltar incentivos">‹</button><div class="acvCarouselViewport"><div id="acvCats" class="acvCarousel"></div></div><button type="button" class="acvCarouselNav acvCarouselNext" aria-label="Avançar incentivos">›</button></div></section><section class="acvOppSection"><button type="button" id="acvOppBtn" class="acvOppBtn"><span class="ico">💡</span><span><b>Oportunidades</b><small>Clientes do dia ou toda a carteira que ainda faltam por categoria</small></span></button></section><section class="acvResultFilter"><div><b>Visualizar resultado</b><small>Escolha Toda a Equipe ou um consultor individual.</small></div><select id="acvResultRoute" class="acvRoute" aria-label="Selecionar resultado da equipe ou consultor"></select></section><section class="acvResults"><div class="acvSecTitle"><div><h3 id="acvResultTitle">Resultado da Equipe por incentivo</h3><small id="acvResultHint">Coberturas e metas das categorias.</small></div></div><div id="acvResultBody"></div></section><section class="acvResults" id="acvRevenueSection"><div class="acvSecTitle"><div><h3 id="acvRevenueTitle">💰 Faturamento</h3><small id="acvRevenueHint">Categorias de faturamento separadas das coberturas.</small></div></div><div id="acvRevenueBody"></div></section><section class="acvResults" id="acvQuickResultsSection" hidden><div class="acvSecTitle acvQuickHeading"><div><h3>⚡ Incentivos Rápidos</h3><small id="acvQuickScope">Toda a equipe • realizado por consultor e categoria</small></div><div class="acvQuickFilter"><label for="acvQuickFilter">Visualizar incentivo rápido</label><select id="acvQuickFilter"><option value="ALL">Todos os consultores + equipe</option><option value="TEAM_ONLY">Somente equipe</option></select></div></div><div id="acvQuickResultsBody"></div></section></main>';
 d.body.appendChild(v);
 $('#acvBack').onclick=closeView;
 $('#acvRoute').onchange=()=>{const r=d.getElementById('acvResultRoute');if(r)r.value=$('#acvRoute').value;renderView()};
 $('#acvResultRoute').onchange=()=>{const top=d.getElementById('acvRoute');if(top)top.value=$('#acvResultRoute').value;renderView()};
 const catsHost=d.getElementById('acvCats');
 if(catsHost&&!catsHost.dataset.detailClick){
   catsHost.dataset.detailClick='1';
   catsHost.addEventListener('click',e=>{
     const card=e.target.closest('.acvCat');
     if(!card||!catsHost.contains(card))return;
     e.preventDefault();
     e.stopPropagation();
     if(card.dataset.groupId){const g=getGroups().find(x=>String(x.id)===String(card.dataset.groupId));if(g)openTeamGroup(g);return}
     openIncentiveDetail(card.dataset.cat||'');
   });
 }
 $('#acvSearchBtn').onclick=searchPv;
 $('#acvPv').onkeydown=e=>{if(e.key==='Enter')searchPv()};
 $$('.acvDay',v).forEach(b=>b.onclick=()=>{$$('.acvDay',v).forEach(x=>x.classList.remove('on'));b.classList.add('on');try{sessionStorage.setItem('pv_dia_visita',b.dataset.day)}catch{}});
 $('#acvListDay').onclick=()=>openAdminFeature('Visita de Clientes');
 $('#acvOppBtn').onclick=openAdmOpportunities;
 const cv=$('.acvCarouselViewport',v),prev=$('.acvCarouselPrev',v),next=$('.acvCarouselNext',v);
 const moveCarousel=dir=>{
   if(!cv)return;
   const max=Math.max(0,cv.scrollWidth-cv.clientWidth);
   const card=cv.querySelector('.acvCat');
   const step=card?Math.max(170,card.getBoundingClientRect().width+14):Math.max(260,Math.floor(cv.clientWidth*.7));
   const target=Math.max(0,Math.min(max,cv.scrollLeft+(dir*step*2)));
   try{cv.scrollTo({left:target,behavior:'smooth'})}catch{cv.scrollLeft=target}
   requestAnimationFrame(()=>{if(Math.abs(cv.scrollLeft-target)>4)cv.scrollLeft=target});
 };
 if(prev)prev.onclick=e=>{e.preventDefault();e.stopPropagation();moveCarousel(-1)};
 if(next)next.onclick=e=>{e.preventDefault();e.stopPropagation();moveCarousel(1)};
 $$('.acvAct',v).forEach(b=>b.onclick=()=>{const a=b.dataset.act;if(a==='contratos')window.openTeamContracts?.();if(a==='visitas')openAdminFeature('Visita de Clientes');if(a==='subcanais')openAcvSubcanais();if(a==='contatos')openAdminFeature('Contato dos Clientes');if(a==='relatorios-vendas')window.openAdminSalesReports?.();if(a==='calculadora')window.openAdminTeamCalculator?.()});
 return v;
}


const acvDetailCache=new Map(),acvDayCache=new Map();
function ensureIncentiveDetail(){
 let ov=d.getElementById('acvDetailOverlay');if(ov)return ov;
 ov=d.createElement('div');ov.id='acvDetailOverlay';ov.className='acvDetailOverlay';
 ov.innerHTML='<div class="acvDetailSheet"><div class="acvDetailTop"><div><h2 id="acvDetailTitle">Cobertura</h2><small>Veja os clientes que realizaram a cobertura.</small></div><button type="button" id="acvDetailClose">Fechar</button></div><div id="acvDetailBody" class="acvDetailBody"></div></div>';
 d.body.appendChild(ov);d.getElementById('acvDetailClose').onclick=()=>ov.classList.remove('show');return ov
}
function detailRouteOptions(selected){
 const opts='<option value="TEAM">👥 Toda a Equipe</option>'+getTeam().map(x=>'<option value="'+E(x.rota)+'">👤 '+E(x.rota)+' - '+E(x.nome||'Consultor')+'</option>').join('');
 return opts
}
function detailDayOptions(){
 return '<option value="ALL">Todos os dias</option><option value="SEG">Segunda-feira</option><option value="TER">Terça-feira</option><option value="QUA">Quarta-feira</option><option value="QUI">Quinta-feira</option><option value="SEX">Sexta-feira</option>'
}
async function getRouteDetail(route){
 if(acvDetailCache.has(route))return acvDetailCache.get(route);
 const p=w.post({action:'consultor_view',token:sessionStorage.getItem('admToken')||'',rota:route});
 acvDetailCache.set(route,p);
 try{return await p}catch(e){acvDetailCache.delete(route);throw e}
}
async function getDaySet(route,day){
 if(day==='ALL')return null;
 const key=route+'|'+day;if(acvDayCache.has(key))return acvDayCache.get(key);
 const p=w.post({action:'day_clients',token:sessionStorage.getItem('admToken')||'',rota:route,day}).then(r=>new Set((r?.clients||[]).map(x=>String(x.pv||x.cliente||'').trim())));
 acvDayCache.set(key,p);
 try{return await p}catch(e){acvDayCache.delete(key);throw e}
}
function completedClients(row){
 return (row?.clientes||[]).filter(x=>x?.completo!==false)
}
async function loadIncentiveDetail(){
 const body=d.getElementById('acvDetailResult'),route=d.getElementById('acvDetailRoute')?.value||'TEAM',day=d.getElementById('acvDetailDay')?.value||'ALL',cat=d.getElementById('acvDetailCategory')?.value||'';
 if(!body||!cat)return;
 body.innerHTML='<div class="acvDetailEmpty">Carregando clientes...</div>';
 try{
   const routes=route==='TEAM'?getTeam().map(x=>String(x.rota)): [route];
   const people=new Map(getTeam().map(x=>[String(x.rota),String(x.nome||'Consultor')]));
   const rows=[];
   for(const rt of routes){
     const [detail,daySet]=await Promise.all([getRouteDetail(rt),getDaySet(rt,day)]);
     const res=(detail?.resultados||[]).find(x=>String(x.nome)===cat);
     for(const cl of completedClients(res)){
       const pv=String(cl.cliente||cl.pv||'').trim();
       if(daySet&&!daySet.has(pv))continue;
       rows.push({rota:rt,consultor:people.get(rt)||detail?.consultor?.nome||'',pv,razao:String(cl.razao||''),subcanal:String(cl.subcanal||''),qtd:Number(cl.quantidade||0),compras:Number(cl.compras||0),vendidos:Number(cl.vendidos||0)})
     }
   }
   rows.sort((a,b)=>a.rota.localeCompare(b.rota)||a.razao.localeCompare(b.razao,'pt-BR'));
   const dayName={ALL:'Todos os dias',SEG:'Segunda-feira',TER:'Terça-feira',QUA:'Quarta-feira',QUI:'Quinta-feira',SEX:'Sexta-feira'}[day]||day;
   const routeName=route==='TEAM'?'Toda a Equipe':route+' - '+(people.get(route)||'');
   body.innerHTML='<div class="acvDetailSummary"><span class="acvDetailChip">'+E(cat)+'</span><span class="acvDetailChip">'+E(routeName)+'</span><span class="acvDetailChip">'+E(dayName)+'</span><span class="acvDetailChip">'+rows.length+' cliente(s)</span></div>'+
   (rows.length?'<div class="acvDetailTableWrap"><table class="acvDetailTable"><thead><tr><th>Rota</th><th>Consultor</th><th>PV</th><th>Cliente</th><th>Subcanal</th></tr></thead><tbody>'+rows.map(x=>'<tr><td><b>'+E(x.rota)+'</b></td><td>'+E(x.consultor)+'</td><td><b>'+E(x.pv)+'</b></td><td>'+E(x.razao)+'</td><td>'+E(x.subcanal)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="acvDetailEmpty">Nenhum cliente realizou esta cobertura neste filtro.</div>');
 }catch(e){body.innerHTML='<div class="acvDetailEmpty">Não foi possível carregar os clientes: '+E(e?.message||'Erro')+'</div>'}
}
function renderDetailGraph(cat,route){
 const host=d.getElementById('acvDetailGraph');if(!host)return;
 let row=null;
 if(route==='TEAM')row=getCats().find(x=>String(x.nome)===cat);
 else row=(getTeam().find(x=>String(x.rota)===route)?.resultados||[]).find(x=>String(x.nome)===cat);
 if(!row){host.innerHTML='';return}
 const meta=n(row.meta),real=n(row.realizado),falta=Math.max(0,n(row.falta)),pct=meta?Math.round(real/meta*100):n(row.percentual);
 host.innerHTML='<div class="acvDetailGraphTop"><div class="acvDetailDonut" style="--p:'+Math.min(100,pct)+'" data-p="'+pct+'%"></div><div><h3>'+E(cat)+'</h3><small>Andamento da cobertura selecionada</small></div></div><div class="acvDetailStats"><div class="acvDetailStat"><small>META</small><b>'+metric(row,meta)+'</b></div><div class="acvDetailStat"><small>REALIZADO</small><b>'+metric(row,real)+'</b></div><div class="acvDetailStat"><small>FALTA</small><b>'+metric(row,falta)+'</b></div><div class="acvDetailStat"><small>ATINGIMENTO</small><b>'+pct+'%</b></div></div>'
}
function openIncentiveDetail(cat){
 acvDetailCache.clear();acvDayCache.clear();
 const ov=ensureIncentiveDetail(),body=d.getElementById('acvDetailBody'),current=d.getElementById('acvRoute')?.value||'TEAM';
 d.getElementById('acvDetailTitle').textContent=cat;
 body.innerHTML='<section id="acvDetailGraph" class="acvDetailGraph"></section><div class="acvDetailFilters"><div><label>VISUALIZAR</label><select id="acvDetailRoute">'+detailRouteOptions(current)+'</select></div><div><label>DIA DA SEMANA</label><select id="acvDetailDay">'+detailDayOptions()+'</select></div><button type="button" id="acvDetailGo" class="acvDetailGo">Ver clientes</button></div><input type="hidden" id="acvDetailCategory" value="'+E(cat)+'"><div id="acvDetailResult"></div>';
 const r=d.getElementById('acvDetailRoute');if(r&&[...r.options].some(o=>o.value===current))r.value=current;
 d.getElementById('acvDetailDay').value='ALL';
 const refresh=()=>{renderDetailGraph(cat,d.getElementById('acvDetailRoute')?.value||'TEAM');loadIncentiveDetail()};
 d.getElementById('acvDetailGo').onclick=refresh;
 d.getElementById('acvDetailRoute').onchange=refresh;
 d.getElementById('acvDetailDay').onchange=loadIncentiveDetail;
 ov.classList.add('show');try{ov.scrollTo(0,0)}catch{}refresh();
}

let admOppVisits=[],admOppVisitsLoaded=false,admOppScanId=0;
function admOppParse(text){const ls=text.trim().split(/\r?\n/);if(!ls.length)return[];const h=ls.shift().split(';');return ls.filter(Boolean).map(l=>{const a=l.split(';'),o={};h.forEach((k,i)=>o[k]=a[i]||'');return o})}
async function admOppLoadVisits(){if(admOppVisitsLoaded)return;const ps=await Promise.all([0,1,2,3,4].map(i=>fetch('visitas_full_part'+i+'.csv?v=20261017-opp-adm-01',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Não foi possível carregar a base de clientes.');return r.text()})));admOppVisits=ps.flatMap(admOppParse);admOppVisitsLoaded=true}
function admOppDay(){const s=String(sessionStorage.getItem('pv_dia_visita')||'').toUpperCase();if(['SEG','TER','QUA','QUI','SEX'].includes(s))return s;const d=['DOM','SEG','TER','QUA','QUI','SEX','SAB'][new Date().getDay()];return ['SEG','TER','QUA','QUI','SEX'].includes(d)?d:'SEG'}
function admOppClients(scope,route){const day=scope==='ALL'?admOppDay():scope,raw=admOppVisits.filter(x=>(route==='TEAM'||String(x.Rota||'').trim()===route)&&(scope==='ALL'||Number(x[day]||0)>0)),m=new Map();for(const x of raw){const key=String(x.Rota||'').trim()+'|'+String(x.Cliente||'').trim(),y={...x,_ord:Number(x[day]||9999)};if(!m.has(key)||y._ord<m.get(key)._ord)m.set(key,y)}return [...m.values()]}
function admOppResult(x){if(!x)return false;if(Object.prototype.hasOwnProperty.call(x,'realizado'))return !Boolean(x.realizado);const nm=norm(x.nome),st=norm(x.status);if(nm.includes('recompra b2b'))return st!=='recompra';if(nm.includes('compra b2b'))return st==='sem compra'||!st;return false}
function admOppDetail(x){if(!x)return '';const miss=(x.grupos||[]).filter(g=>!g.vendido).map(g=>'Grupo '+g.grupo);if(miss.length)return 'Falta: '+miss.join(', ');return String(x.status||'')}
function ensureAdmOpp(){let ov=d.getElementById('acvOppOverlay');if(ov)return ov;ov=d.createElement('div');ov.id='acvOppOverlay';ov.className='acvOppOverlay';ov.innerHTML='<div class="acvOppSheet"><div class="acvOppTop"><div><h2>💡 Oportunidades</h2><small class="acvOppTopSub">Pesquise os clientes que ainda não compraram as coberturas.</small></div><button type="button" id="acvOppClose">Fechar</button></div><div id="acvOppBody" class="acvOppBody"></div></div>';d.body.appendChild(ov);d.getElementById('acvOppClose').onclick=()=>ov.classList.remove('show');return ov}
function admOppCategories(){const route=d.getElementById('acvRoute')?.value||'TEAM';return rowsFor(route).map(x=>'<option value="'+E(norm(x.nome))+'">'+E(x.nome)+'</option>').join('')}
function renderAdmOppControls(){const body=d.getElementById('acvOppBody');if(!body)return;body.innerHTML='<div class="acvOppControl"><div><label>CLIENTES</label><select id="acvOppScope"><option value="SEG">Segunda-feira</option><option value="TER">Terça-feira</option><option value="QUA">Quarta-feira</option><option value="QUI">Quinta-feira</option><option value="SEX">Sexta-feira</option><option value="ALL">Todos os clientes</option></select></div><div><label>CATEGORIA</label><select id="acvOppCategory"><option value="">Selecione a categoria...</option>'+admOppCategories()+'</select></div><button type="button" id="acvOppGo" class="acvOppGo">Ver oportunidades</button></div><div class="acvOppHint">Pesquise os clientes que ainda não compraram as coberturas. O sistema considera os parâmetros atuais de cada cobertura e mostra somente clientes realmente elegíveis.</div><div id="acvOppStatus"></div><div id="acvOppResult"></div>';const scope=d.getElementById('acvOppScope'),def=admOppDay();if(scope&&[...scope.options].some(o=>o.value===def))scope.value=def;d.getElementById('acvOppGo').onclick=scanAdmOpp}
async function openAdmOpportunities(){const ov=ensureAdmOpp();ov.classList.add('show');renderAdmOppControls()}
function admOppProgress(done,total){const s=d.getElementById('acvOppStatus');if(s)s.innerHTML='<div class="acvOppHint">Analisando '+done+' de '+total+' cliente(s)...<div class="acvOppProgress"><i style="width:'+(total?Math.round(done/total*100):100)+'%"></i></div></div>'}
async function scanAdmOpp(){const myId=++admOppScanId,scope=d.getElementById('acvOppScope')?.value||admOppDay(),catKey=d.getElementById('acvOppCategory')?.value||'',route=d.getElementById('acvRoute')?.value||'TEAM';if(!catKey)return alert('Escolha uma categoria.');await admOppLoadVisits();const list=admOppClients(scope,route),rows=[],token=sessionStorage.getItem('admToken')||'';let next=0,done=0;async function worker(){while(next<list.length&&myId===admOppScanId){const c=list[next++],pv=String(c.Cliente||'').trim();let r=null;try{const req={action:'search_pv',token,pv};if(route==='TEAM'&&c.Rota)req.rota=String(c.Rota).trim();r=await w.post(req)}catch{}if(r?.found){const x=(r.categorias||[]).find(y=>norm(y.nome)===catKey);if(x&&admOppResult(x))rows.push({pv,razao:String(c['Razão Social']||r?.cliente?.razao||''),rota:String(c.Rota||route),ord:scope==='DAY'?(c._ord||''):'',subcanal:String(c.SubCanal||r?.cliente?.subcanal||''),detalhe:admOppDetail(x)})}done++;admOppProgress(done,list.length)}}await Promise.all(Array.from({length:Math.min(6,list.length||1)},worker));if(myId!==admOppScanId)return;const box=d.getElementById('acvOppResult'),name=rowsFor(route).find(x=>norm(x.nome)===catKey)?.nome||catKey;rows.sort((a,b)=>String(a.rota).localeCompare(String(b.rota))||Number(a.ord||9999)-Number(b.ord||9999)||a.razao.localeCompare(b.razao,'pt-BR'));box.innerHTML='<div class="acvOppList"><h3>💡 '+E(name)+' • '+rows.length+' oportunidade(s)</h3><div class="acvOppTable"><table><thead><tr><th>Ordem</th><th>PV</th><th>Cliente</th><th>Rota</th><th>Subcanal</th><th>Detalhe</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+E(x.ord)+'</td><td><b>'+E(x.pv)+'</b></td><td>'+E(x.razao)+'</td><td>'+E(x.rota)+'</td><td>'+E(x.subcanal)+'</td><td>'+E(x.detalhe)+'</td></tr>').join('')+'</tbody></table></div></div>'}

let acvSubCache=new Map();
function ensureAcvSubcanais(){
 let ov=d.getElementById('acvSubOverlay');if(ov)return ov;
 ov=d.createElement('div');ov.id='acvSubOverlay';ov.className='acvDetailOverlay';
 ov.innerHTML='<div class="acvDetailSheet"><div class="acvDetailTop"><div><h2>🏪 Subcanais</h2><small>Veja os clientes por subcanal e por rota.</small></div><button type="button" id="acvSubClose">Fechar</button></div><div class="acvDetailBody"><div class="acvDetailFilters"><div><label>VISUALIZAR</label><select id="acvSubRoute">'+detailRouteOptions('TEAM')+'</select></div><div><label>PESQUISAR SUBCANAL</label><input id="acvSubSearch" placeholder="Digite o subcanal"></div></div><div id="acvSubSummary" class="acvDetailSummary"></div><div id="acvSubCards" class="acvSubCards"></div><h3 id="acvSubTitle" style="margin:18px 0 8px">Clientes</h3><div id="acvSubTable"></div></div></div>';
 d.body.appendChild(ov);
 const st=d.createElement('style');st.textContent='.acvSubCards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-top:12px}.acvSubCard{border:1px solid #dfe6ec;background:#fff;border-radius:13px;padding:12px;text-align:left;cursor:pointer}.acvSubCard b{display:block;color:#172533}.acvSubCard strong{display:block;font-size:24px;color:#d90000;margin-top:4px}.acvSubCard small{color:#657785}.acvSubTableWrap{overflow:auto;background:#fff;border:1px solid #dde4e9;border-radius:14px}.acvSubTable{width:100%;min-width:680px;border-collapse:collapse}.acvSubTable th{background:#e30613;color:#fff;text-align:left}.acvSubTable th,.acvSubTable td{padding:9px;border-bottom:1px solid #e3e8ec}.acvSubTable tr:last-child td{border-bottom:0}';
 d.head.appendChild(st);
 d.getElementById('acvSubClose').onclick=()=>ov.classList.remove('show');
 ov.onclick=e=>{if(e.target===ov)ov.classList.remove('show')};
 d.getElementById('acvSubRoute').onchange=()=>loadAcvSubcanais();
 d.getElementById('acvSubSearch').oninput=()=>renderAcvSubcanais();
 return ov
}
let acvSubRows=[],acvSubSelected='ALL';
async function loadAcvSubcanais(force=false){
 const ov=ensureAcvSubcanais(),route=d.getElementById('acvSubRoute')?.value||'TEAM',apiRoute=route==='TEAM'?'TODAS':route,key=apiRoute;
 d.getElementById('acvSubSummary').innerHTML='<span class="acvDetailChip">Carregando...</span>';
 try{
   let res=acvSubCache.get(key);
   if(!res||force){res=await w.post({action:'search_clients',token:sessionStorage.getItem('admToken')||'',rota:apiRoute});acvSubCache.set(key,res)}
   acvSubRows=(res?.clients||[]).map(x=>({pv:String(x.pv||x.cliente||''),rota:String(x.rota||''),razao:String(x.razao||''),subcanal:String(x.subcanal||'').trim()||'SEM SUBCANAL'}));
   acvSubSelected='ALL';
   renderAcvSubcanais();
 }catch(e){
   d.getElementById('acvSubSummary').innerHTML='<span class="acvDetailChip">Erro ao carregar: '+E(e?.message||'Falha')+'</span>';
   d.getElementById('acvSubCards').innerHTML='';d.getElementById('acvSubTable').innerHTML='';
 }
}
function renderAcvSubcanais(){
 const route=d.getElementById('acvSubRoute')?.value||'TEAM',search=norm(d.getElementById('acvSubSearch')?.value||''),counts={};
 for(const x of acvSubRows){const k=x.subcanal;counts[k]=(counts[k]||0)+1}
 const keys=Object.keys(counts).filter(k=>!search||norm(k).includes(search)).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b,'pt-BR'));
 const routeName=route==='TEAM'?'Toda a Equipe':route+' - '+(getTeam().find(x=>String(x.rota)===route)?.nome||'');
 d.getElementById('acvSubSummary').innerHTML='<span class="acvDetailChip">'+E(routeName)+'</span><span class="acvDetailChip">'+acvSubRows.length+' cliente(s)</span><span class="acvDetailChip">'+Object.keys(counts).length+' subcanal(is)</span>';
 d.getElementById('acvSubCards').innerHTML=keys.map(k=>'<button type="button" class="acvSubCard" data-sub="'+E(k)+'"><b>'+E(k)+'</b><strong>'+counts[k]+'</strong><small>cliente(s) • clique para listar</small></button>').join('')||'<div class="acvDetailEmpty">Nenhum subcanal encontrado.</div>';
 d.querySelectorAll('#acvSubCards .acvSubCard').forEach(b=>b.onclick=()=>{acvSubSelected=b.dataset.sub||'ALL';renderAcvSubTable()});
 renderAcvSubTable();
}
function renderAcvSubTable(){
 let rows=acvSubSelected==='ALL'?acvSubRows:acvSubRows.filter(x=>x.subcanal===acvSubSelected);
 rows=[...rows].sort((a,b)=>a.rota.localeCompare(b.rota)||a.razao.localeCompare(b.razao,'pt-BR'));
 d.getElementById('acvSubTitle').textContent=acvSubSelected==='ALL'?'Clientes • Todos ('+rows.length+')':'Clientes • '+acvSubSelected+' ('+rows.length+')';
 d.getElementById('acvSubTable').innerHTML=rows.length?'<div class="acvSubTableWrap"><table class="acvSubTable"><thead><tr><th>Rota</th><th>PV</th><th>Razão Social</th><th>Subcanal</th></tr></thead><tbody>'+rows.map(x=>'<tr><td><b>'+E(x.rota)+'</b></td><td><b>'+E(x.pv)+'</b></td><td>'+E(x.razao)+'</td><td>'+E(x.subcanal)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="acvDetailEmpty">Nenhum cliente encontrado neste subcanal.</div>'
}
function openAcvSubcanais(){
 const ov=ensureAcvSubcanais(),topRoute=d.getElementById('acvRoute')?.value||'TEAM',sel=d.getElementById('acvSubRoute');
 sel.innerHTML=detailRouteOptions(topRoute);sel.value=[...sel.options].some(o=>o.value===topRoute)?topRoute:'TEAM';
 d.getElementById('acvSubSearch').value='';
 ov.classList.add('show');try{ov.scrollTo(0,0)}catch{}
 loadAcvSubcanais();
}
function openAdminFeature(label){
 closeView();
 try{w.cokeNav?.(label)}catch{}
}
function searchPv(){
 const val=$('#acvPv')?.value.trim()||'';
 closeView();
 try{w.cokeNav?.('Pesquisar PV')}catch{}
 setTimeout(()=>{
   const input=d.getElementById('pvBusca')||d.querySelector('#pesquisa input');
   if(input){input.value=val;try{if(val&&typeof w.pesquisarPV==='function')w.pesquisarPV()}catch{}}
 },220);
}
function openView(){
 const v=ensureView();v.hidden=false;
 const sel=$('#acvRoute'),rsel=$('#acvResultRoute');sel.innerHTML=options();sel.value='TEAM';if(rsel){rsel.innerHTML=options();rsel.value='TEAM'}
 const saved=(sessionStorage.getItem('pv_dia_visita')||'SEG').toUpperCase();$$('.acvDay',v).forEach(x=>x.classList.toggle('on',x.dataset.day===saved));
 renderView();try{w.scrollTo(0,0)}catch{}
}
function closeView(){const v=d.getElementById('admConsultorView');if(v)v.hidden=true;try{w.show?.()}catch{}try{w.scrollTo(0,0)}catch{}}

function openAdminQuickClients(title,clientes){
 let ov=d.getElementById('acvQuickClientsOverlay');
 if(!ov){ov=d.createElement('div');ov.id='acvQuickClientsOverlay';ov.className='acvDetailOverlay';ov.innerHTML='<div class="acvDetailSheet"><div class="acvDetailTop"><div><h2 id="acvQuickClientsTitle">Clientes realizados</h2><small id="acvQuickClientsCount"></small></div><button type="button" id="acvQuickClientsClose">Fechar</button></div><div id="acvQuickClientsBody" class="acvDetailBody"></div></div>';d.body.appendChild(ov);d.getElementById('acvQuickClientsClose').onclick=()=>ov.classList.remove('show')}
 d.getElementById('acvQuickClientsTitle').textContent=title||'Clientes realizados';d.getElementById('acvQuickClientsCount').textContent=(clientes||[]).length+' cliente(s)';
 d.getElementById('acvQuickClientsBody').innerHTML=(clientes||[]).length?'<div class="acvTableWrap"><table class="acvTable"><thead><tr><th>Rota</th><th>PV</th><th>Cliente</th><th>Data</th><th>Marca/Código</th></tr></thead><tbody>'+(clientes||[]).map(x=>'<tr><td>'+E(x.rota||'')+'</td><td>'+E(x.pv||'')+'</td><td>'+E(x.razao||'')+'</td><td>'+E(x.data||'')+'</td><td>'+E([...(x.marcas||[]),...(x.materiais||[])].join(', '))+'</td></tr>').join('')+'</tbody></table></div>':'<div class="acvDetailEmpty">Nenhum cliente realizado.</div>';
 ov.classList.add('show')
}
let acvQuickCache=null,acvQuickLoading=null;
async function loadQuickResults(_route,force=false){
 const sec=d.getElementById('acvQuickResultsSection'),body=d.getElementById('acvQuickResultsBody');if(!sec||!body)return;
 try{
  if(force||!acvQuickCache){
    if(!acvQuickLoading)acvQuickLoading=w.post({action:'quick_incentive_results',token:sessionStorage.getItem('admToken')||''}).finally(()=>{acvQuickLoading=null});
    acvQuickCache=await acvQuickLoading;
  }
  const items=acvQuickCache?.items||[];if(!items.length){sec.hidden=true;body.innerHTML='';return}
  const select=d.getElementById('acvQuickFilter'),peopleByRoute=new Map();
  for(const item of items)for(const person of item.individual||[]){const rt=String(person.rota||'');if(rt&&!peopleByRoute.has(rt))peopleByRoute.set(rt,String(person.nome||rt))}
  let filter='ALL';
  if(select){
    const previous=select.value||'ALL';
    select.innerHTML='<option value="ALL">Todos os consultores + equipe</option><option value="TEAM_ONLY">Somente equipe</option>'+[...peopleByRoute].map(([rt,name])=>'<option value="route:'+E(rt)+'">'+E(name)+' — '+E(rt)+'</option>').join('');
    select.value=[...select.options].some(o=>o.value===previous)?previous:'ALL';filter=select.value;
    select.onchange=()=>loadQuickResults();
  }
  const individualRoute=filter.startsWith('route:')?filter.slice(6):'';
  const scope=d.getElementById('acvQuickScope');if(scope)scope.textContent=filter==='TEAM_ONLY'?'Somente equipe • resultado consolidado':individualRoute?'Somente '+(peopleByRoute.get(individualRoute)||individualRoute)+' • '+individualRoute:'Todos os consultores • incluindo o total da equipe';
  sec.hidden=false;
  body.innerHTML=items.map(inc=>{
    const modo=inc.modo_meta||(inc.usar_meta===true?'individual':'sem_meta'),cats=(inc.team||[]).map(x=>({item_id:x.item_id,nome:x.nome,tipo_regra:x.tipo_regra}));
    const people=filter==='TEAM_ONLY'?[]:individualRoute?(inc.individual||[]).filter(x=>String(x.rota)===individualRoute):(inc.individual||[]);
    const cell=(r,showMeta,isTotal=false)=>{const real=n(r?.realizado),meta=n(r?.meta),falta=n(r?.falta),fmt=v=>r?.tipo_regra==='volume'?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6}).format(v)+' cx':v,color=isTotal?'#b40000':'#17324d';return '<td style="text-align:center;color:'+color+';min-width:112px">'+(showMeta?'<div style="font-size:11px;color:#526579">Meta: <b>' +fmt(meta)+'</b></div>':'')+'<b style="font-size:16px">'+(showMeta?'Real: ':'') +fmt(real)+'</b>'+(showMeta?'<div style="font-size:11px;color:'+(falta?'#b40000':'#087249')+'">Falta: <b>' +fmt(falta)+'</b></div>':'')+'</td>'};
    const rows=people.map(p=>'<tr><td><b>'+E(p.nome||'Consultor')+'</b><br><small>'+E(p.rota||'')+'</small></td>'+cats.map(c=>cell((p.categorias||[]).find(x=>String(x.item_id)===String(c.item_id)),modo==='individual')).join('')+'</tr>').join('');
    const total=(filter==='ALL'||filter==='TEAM_ONLY')?'<tr style="background:#fff3f3"><td><b>TOTAL DA EQUIPE</b>'+(modo==='equipe'?'<br><small>Meta coletiva</small>':'')+'</td>'+cats.map(c=>cell((inc.team||[]).find(x=>String(x.item_id)===String(c.item_id)),modo!=='sem_meta',true)).join('')+'</tr>':'';
    return '<div style="margin-top:12px;border:1px solid #dce3e9;border-radius:14px;overflow:hidden"><div style="background:linear-gradient(135deg,#e30613,#8c0007);color:#fff;padding:12px 14px"><b style="font-size:17px">'+E(inc.nome)+'</b><small style="display:block;margin-top:3px">Período considerado: '+E(inc.data_inicio)+' até '+E(inc.data_fim)+' • '+({individual:'Meta individual',equipe:'Meta da equipe',sem_meta:'Sem meta'}[modo]||'Sem meta')+'</small></div><div class="acvTableWrap" style="margin:0;border:0;border-radius:0;overflow:auto"><table class="acvTable" style="min-width:'+(Math.max(560,220+cats.length*120))+'px"><thead><tr><th>Consultor / Rota</th>'+cats.map(c=>'<th style="text-align:center">'+E(c.nome)+'<br><small>'+(c.tipo_regra==='volume'?'Volume (cx)':'Cobertura')+'</small></th>').join('')+'</tr></thead><tbody>'+rows+total+'</tbody></table></div></div>'
  }).join('')
 }catch(e){sec.hidden=false;body.innerHTML='<div class="acvDetailEmpty">Não foi possível carregar os incentivos rápidos: '+E(e?.message||'Erro')+'</div>'}
}
function renderView(cat){
 const v=ensureView();if(v.hidden)return;
 const sel=$('#acvRoute');if(!sel.options.length)sel.innerHTML=options();
 const route=sel.value||'TEAM',rows=rowsFor(route),team=getTeam();
 const rsel=d.getElementById('acvResultRoute');if(rsel){const current=rsel.value;rsel.innerHTML=options();rsel.value=[...rsel.options].some(o=>o.value===route)?route:(current||'TEAM')}
 const person=route==='TEAM'?null:team.find(x=>String(x.rota)===route);
 const sp=getDash()?.sales_period||{},spEl=d.getElementById('acvSalesPeriod');
 if(spEl){const f=v=>{const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(v||'')};spEl.textContent=sp.inicio&&sp.fim?'Vendas atualizadas: '+f(sp.inicio)+' a '+f(sp.fim):'Vendas atualizadas: sem período'}

 $('#acvCats').innerHTML=topRows(route).map(x=>{const pm=productMeta(x);if(x._kind==='principal')return '<button class="acvCat acvTheme-'+pm.theme+'"'+(pm.theme==='custom'?' style="--acv-custom:'+E(pm.color)+'"':'')+' type="button" data-group-id="'+E(x.id)+'"><span class="acvProd">'+(pm.img?'<img loading="eager" decoding="async" referrerpolicy="no-referrer" data-fit="'+(pm.fit||'logo')+'" src="'+pm.img+'" alt="">':'<span class="acvFallback">'+icon(x.nome)+'</span>')+'</span><b>'+E(x.nome)+'</b><small>'+(x.subcategorias||[]).length+' categoria(s)</small><span class="acvArrow">›</span></button>';const p=x.meta?Math.min(100,Math.round(x.realizado/x.meta*100)):0;return '<button class="acvCat acvTheme-'+pm.theme+'"'+(pm.theme==='custom'?' style="--acv-custom:'+E(pm.color)+'"':'')+' type="button" data-cat="'+E(x.nome)+'"><span class="acvProd">'+(pm.img?'<img loading="eager" decoding="async" referrerpolicy="no-referrer" data-fit="'+(pm.fit||'logo')+'" src="'+pm.img+'" alt="">':'<span class="acvFallback">'+icon(x.nome)+'</span>')+'</span><b>'+E(x.nome)+'</b><small class="'+(x.tipo_regra==='faturamento'?'acvMoneyCard':'')+'"><strong>Meta:</strong> '+metric(x,x.meta)+' <span class="acvMetricSep">|</span> <strong>Real:</strong> '+((x.volume_pendencias||[]).length?'Pendente':metric(x,x.realizado))+'</small><span class="acvProgress"><i style="width:'+p+'%"></i></span><span class="acvArrow">›</span></button>'}).join('');
 $('#acvResultTitle').textContent=route==='TEAM'?'Resultado da Equipe por incentivo':'Resultado de '+(person?.nome||route)+' por incentivo';
 $('#acvResultHint').textContent=route==='TEAM'?'Selecione um incentivo para visualizar os resultados de toda a equipe.':'Visualizando '+route+' - '+(person?.nome||'Consultor')+'.';
 renderResult(cat||'');
 renderRevenue();renderVolume();
 loadQuickResults(route,false);
}
function resultRows(route){
 const team=getTeam(),cats=getCats();
 if(route==='TEAM')return cats.map(x=>({nome:x.nome,meta:n(x.meta),realizado:n(x.realizado),falta:n(x.falta),percentual:n(x.percentual),tipo_regra:String(x.tipo_regra||''),volume_pendencias:x.volume_pendencias||[]}));
 const p=team.find(x=>String(x.rota)===route);
 return (p?.resultados||[]).map(x=>({nome:x.nome,meta:n(x.meta),realizado:n(x.realizado),falta:n(x.falta),percentual:n(x.percentual),tipo_regra:String(x.tipo_regra||''),volume_pendencias:x.volume_pendencias||[]}));
}
function renderResult(cat){
 const route=$('#acvRoute')?.value||'TEAM',body=$('#acvResultBody');if(!body)return;
 const rows=resultRows(route).filter(x=>x.tipo_regra!=='faturamento'&&!converted(x)).filter(x=>!cat||x.nome===cat);
 body.innerHTML=rows.length?'<div class="acvTableWrap"><table class="acvTable"><thead><tr><th>Incentivo</th><th>Meta</th><th>Realizado</th><th>Falta</th><th>%</th></tr></thead><tbody>'+rows.map(x=>{const ok=n(x.meta)>0&&n(x.realizado)>=n(x.meta),cls=ok?'good':'bad';return '<tr><td>'+E(x.nome)+'</td><td>'+metric(x,x.meta)+'</td><td class="'+cls+'">'+((x.volume_pendencias||[]).length?'Pendente':metric(x,x.realizado))+'</td><td class="'+cls+'">'+((x.volume_pendencias||[]).length?'—':metric(x,x.falta))+'</td><td class="'+cls+'">'+n(x.percentual)+'%</td></tr>'}).join('')+'</tbody></table></div>':'<div class="acvDetailEmpty">Nenhuma cobertura encontrada.</div>';
}
function renderVolume(){
 const anchor=$('#acvRevenueSection');if(!anchor)return;let sec=$('#acvVolumeSection');if(!sec){sec=d.createElement('section');sec.id='acvVolumeSection';sec.className=anchor.className;anchor.insertAdjacentElement('afterend',sec)}
 const rows=resultRows($('#acvRoute')?.value||'TEAM').filter(converted);sec.hidden=!rows.length;
 sec.innerHTML=rows.length?'<h3>Volume — CXU / HEC</h3><div class="acvTableWrap"><table class="acvTable"><thead><tr><th>Categoria</th><th>Meta</th><th>Realizado</th><th>Falta</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+E(x.nome)+'</td><td>'+metric(x,x.meta)+'</td><td>'+((x.volume_pendencias||[]).length?'<span title="'+E(x.volume_pendencias.join('; '))+'">Embalagem pendente</span>':((x.volume_pendencias||[]).length?'Pendente':metric(x,x.realizado)))+'</td><td>'+((x.volume_pendencias||[]).length?'—':((x.volume_pendencias||[]).length?'—':metric(x,x.falta)))+'</td></tr>').join('')+'</tbody></table></div>':'';
}
function renderRevenue(){
 const route=$('#acvRoute')?.value||'TEAM',body=$('#acvRevenueBody'),section=$('#acvRevenueSection');if(!body||!section)return;
 const rows=resultRows(route).filter(x=>x.tipo_regra==='faturamento');
 section.hidden=!rows.length;if(!rows.length){body.innerHTML='';return}
 body.innerHTML='<div class="acvTableWrap"><table class="acvTable acvRevenueCompact"><thead><tr><th>Categoria de faturamento</th><th>Meta</th><th>Realizado</th><th>Falta</th></tr></thead><tbody>'+rows.map(x=>{const ok=n(x.meta)>0&&n(x.realizado)>=n(x.meta),cls=ok?'good':'bad';return '<tr><td>'+E(x.nome)+'</td><td>'+money(x.meta)+'</td><td class="'+cls+'">'+money(x.realizado)+'</td><td class="'+cls+'">'+money(x.falta)+'</td></tr>'}).join('')+'</tbody></table></div>';
}
function sweep(){
 css();d.getElementById('admQuickNav')?.remove();d.getElementById('admQuickOverlay')?.remove();patchHome();patchSidebar();
}
let tries=0;const timer=setInterval(()=>{sweep();if(++tries>90)clearInterval(timer)},500);
let liveSig='';
setInterval(()=>{
 const v=d.getElementById('admConsultorView');
 if(!v||v.hidden)return;
 const x=stabilizeB2B(getDash());
 const sig=x?JSON.stringify([(x.consultores||[]).map(a=>[a.rota,a.nome]),(x.team||[]).map(a=>[a.nome,a.meta,a.realizado,a.ordem,a.categoria_principal_id]),(x.incentivo_grupos||[]).map(g=>[g.id,g.nome,g.ordem,(g.subcategorias||[]).map(c=>c.nome)]),x.sales_period,(x.individual||[]).map(a=>[a.rota,(a.resultados||[]).map(r=>[r.nome,r.meta,r.realizado])])]):'';
 if(sig&&sig!==liveSig){
   liveSig=sig;
   const sel=d.getElementById('acvRoute'),old=sel?.value||'TEAM';
   if(sel){sel.innerHTML=options();sel.value=[...sel.options].some(o=>o.value===old)?old:'TEAM'}
   const rsel=d.getElementById('acvResultRoute');if(rsel){rsel.innerHTML=options();rsel.value=sel?.value||'TEAM'}
   renderView();
 }
},700);
w.addEventListener('iturama:quick-incentives-changed',()=>{acvQuickCache=null;const v=d.getElementById('admConsultorView');if(v&&!v.hidden)loadQuickResults(d.getElementById('acvRoute')?.value||'TEAM',true)});
w.addEventListener('pageshow',()=>setTimeout(sweep,250));
})();
;(()=>{const st=document.createElement('style');st.textContent=".acvMoneyCard{display:block!important;white-space:normal!important;overflow-wrap:anywhere!important;font-size:12px!important;line-height:1.45!important;padding-right:34px!important}.acvMoneyCard .acvMetricSep{display:block;font-size:0;line-height:0}";document.head.appendChild(st)})();
;(()=>{const st=document.createElement('style');st.textContent='.acvRevenueCompact{width:100%!important;min-width:0!important;table-layout:fixed!important}.acvRevenueCompact th:first-child,.acvRevenueCompact td:first-child{width:28%!important;white-space:normal!important;overflow-wrap:anywhere!important}.acvRevenueCompact th:not(:first-child),.acvRevenueCompact td:not(:first-child){width:24%!important;white-space:nowrap!important;overflow-wrap:normal!important;word-break:normal!important;padding:8px 2px!important;font-size:clamp(9px,2.7vw,14px)!important;font-variant-numeric:tabular-nums}';document.head.appendChild(st)})();
;(()=>{const st=document.createElement('style');st.textContent='.acvRevenueCompact th:first-child,.acvRevenueCompact td:first-child{width:25%!important}.acvRevenueCompact th:not(:first-child),.acvRevenueCompact td:not(:first-child){width:25%!important;font-size:clamp(8px,2.35vw,13px)!important;letter-spacing:-.25px;padding:8px 1px!important;white-space:nowrap!important}.acvRevenueCompact{font-variant-numeric:tabular-nums}';document.head.appendChild(st)})();