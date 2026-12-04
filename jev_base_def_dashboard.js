(() => {
'use strict';
const root=document.getElementById('baseDefSection');
if(!root)return;
const $=id=>document.getElementById(id);
const variants=['TOP3_DEF','TOP4_DEF','TOP5_DEF'];
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const num=x=>Number.isFinite(x)?x.toFixed(2):'—';
const pct=x=>Number.isFinite(x)?(100*x).toFixed(2)+'%':'—';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let coupons=[];
function metrics(rows){
 const s=rows.filter(c=>['WIN','LOSS'].includes(c.status)&&Number.isFinite(c.profit_1u));
 const w=s.filter(c=>c.status==='WIN').length,l=s.length-w,p=s.reduce((a,c)=>a+c.profit_1u,0);
 const gp=s.reduce((a,c)=>a+Math.max(0,c.profit_1u),0),gl=s.reduce((a,c)=>a+Math.max(0,-c.profit_1u),0);
 const daily={};for(const c of s)daily[c.slate_date]=(daily[c.slate_date]||0)+c.profit_1u;
 let eq=0,peak=0,dd=0;const points=[0];for(const d of Object.keys(daily).sort()){eq+=daily[d];peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq);points.push(eq);}
 return {n:rows.length,s:s.length,w,l,p,wr:s.length?w/s.length:null,roi:s.length?p/s.length:null,pf:gl?num(gp/gl):gp?'INF':'—',dd,points};
}
function render(){
 const now=today(),period=$('baseDefPeriod').value,v=$('baseDefVariant').value;
 const start=new Date(now+'T00:00:00Z');if(period==='7'||period==='30')start.setUTCDate(start.getUTCDate()-Number(period)+1);
 const lo=period==='ALL'?'0000-00-00':period==='MONTH'?now.slice(0,7)+'-01':start.toISOString().slice(0,10);
 const rows=coupons.filter(c=>c.slate_date>=lo&&(period==='ALL'||c.slate_date<=now)&&(v==='ALL'||v===c.variant));
 const m=metrics(rows);
 $('baseDefMetrics').innerHTML=[['Kupony',m.n],['Rozliczone',m.s],['WIN / LOSS',`${m.w} / ${m.l}`],['PENDING',m.n-m.s],['WR',pct(m.wr)],['ROI',pct(m.roi)],['Profit',num(m.p)+'u'],['PF',m.pf],['MaxDD dzienny',num(m.dd)+'u']].map(([k,val])=>`<div class="bd-kpi"><small>${esc(k)}</small><b>${esc(val)}</b></div>`).join('');
 const min=Math.min(...m.points),max=Math.max(...m.points),span=max-min||1;
 const coords=m.points.map((p,i)=>`${10+i*580/Math.max(1,m.points.length-1)},${110-(p-min)*100/span}`).join(' ');
 $('baseDefEquity').innerHTML=m.s?`<svg viewBox="0 0 600 120" role="img" aria-label="Dzienna krzywa wyniku"><polyline points="${coords}" fill="none" stroke="#78d7ff" stroke-width="2"/></svg><small>Zakres: ${num(min)}u do ${num(max)}u</small>`:'Brak rozliczonych kuponów';
 $('baseDefCurrent').innerHTML=variants.map(variant=>{const a=coupons.filter(c=>c.variant===variant&&c.slate_date>=now&&c.status==='PENDING');return `<div class="bd-kpi"><b>${variant}</b>${a.length?a.map(c=>`<div>${esc(c.slate_date)} · ${num(c.combined_odds)} · LOCK</div>`).join(''):'<small>Brak aktywnych LOCK</small>'}</div>`}).join('');
 $('baseDefHistory').innerHTML=rows.length?rows.slice().sort((a,b)=>b.slate_date.localeCompare(a.slate_date)||a.variant.localeCompare(b.variant)).map(c=>`<details class="bd-coupon"><summary>${esc(c.slate_date)} · ${esc(c.variant)} · kurs ${num(c.combined_odds)} · ${esc(c.status)} · ${num(c.profit_1u)}u</summary><div class="table-scroll"><table><thead><tr><th>Liga</th><th>Mecz</th><th>Typ</th><th>Kurs</th><th>Model P</th><th>Market P</th><th>EDGE</th><th>DEF</th><th>Wynik</th></tr></thead><tbody>${c.legs.map(l=>`<tr><td>${esc(l.league)}</td><td>${esc(l.match)}</td><td>${esc(l.choice)}</td><td>${num(l.odds)}</td><td>${pct(l.model_probability)}</td><td>${pct(l.market_probability)}</td><td>${pct(l.edge)}</td><td>${num(l.def_value)}</td><td>${esc(l.status)} ${esc(l.final_score)}</td></tr>`).join('')}</tbody></table></div></details>`).join(''):'Brak kuponów w wybranym zakresie.';
}
$('baseDefPeriod').addEventListener('change',render);$('baseDefVariant').addEventListener('change',render);
fetch('./base_def_results.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(d=>{
 if(d.strategy_id!=='BASE_DEF_V1'||!Array.isArray(d.coupons))throw Error('Nieprawidłowy format danych DEF');
 coupons=d.coupons;$('baseDefStatus').textContent='RESEARCH · dane: '+(d.generated_utc||'—')+' · błędy źródła: '+(d.errors||[]).length;render();
}).catch(e=>{$('baseDefStatus').textContent='Dane DEF niedostępne: '+e.message;render();});
})();
