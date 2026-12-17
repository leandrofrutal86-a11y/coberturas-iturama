(()=>{
// A validação vem da API, usando somente os códigos vigentes.
if(!window.__impReportFetchFixed){
  window.__impReportFetchFixed=true;
  const nativeFetch=window.fetch.bind(window);
  window.fetch=async(input,init)=>{
    let isImp=false,url=input;
    try{
      if(typeof input==='string'&&input.includes('/functions/v1/imperdoaveis-api')){
        isImp=true;
        const sep=input.includes('?')?'&':'?';
        url=input+sep+'_v='+Date.now();
        init={...(init||{}),cache:'no-store'};
      }
    }catch{}
    const r=await nativeFetch(url,init);
    if(!isImp)return r;
    try{
      const clone=r.clone();
      const txt=await clone.text();
      const j=JSON.parse(txt);
      return new Response(JSON.stringify(j),{status:r.status,statusText:r.statusText,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
    }catch{return r}
  };
}
function clearForSelection(msg='Selecione os filtros e clique em GERAR RELATÓRIO.'){
  const result=document.getElementById('impReportResult');
  const summary=document.getElementById('impReportSummary');
  const status=document.getElementById('impReportStatus');
  const pdf=document.getElementById('impReportPdf');
  if(result)result.innerHTML='';
  if(summary)summary.innerHTML='';
  if(status)status.textContent=msg;
  if(pdf)pdf.disabled=true;
}
function bind(){
  const tab=document.getElementById('impTabReport');
  const btn=document.getElementById('impReportGenerate');
  if(!tab||!btn||tab.dataset.manualBound==='1')return false;
  tab.dataset.manualBound='1';
  tab.addEventListener('click',()=>setTimeout(()=>clearForSelection(),0));
  ['impReportRoute','impReportCat','impReportR1','impReportR2','impReportR3'].forEach(id=>{
    const el=document.getElementById(id);
    if(el&&el.dataset.manualBound!=='1'){
      el.dataset.manualBound='1';
      el.addEventListener('change',()=>setTimeout(()=>clearForSelection('Filtros alterados. Clique em GERAR RELATÓRIO para consultar somente esta seleção.'),0));
    }
  });
  return true;
}
let n=0;const t=setInterval(()=>{if(bind()||++n>150)clearInterval(t)},200);
})();