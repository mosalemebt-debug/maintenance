/* شاشة «مؤشرات»: مؤشرات القسم + مؤشرات الفنيين لشهر مختار — كل رقم بيتحسب من البيانات المسجلة فعلًا */
let metM='';
function metMonths(){
  const o=[],t=new Date();for(let i=0;i<12;i++){const d=new Date(t.getFullYear(),t.getMonth()-i,1);o.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}return o;
}
const metLabel=m=>{try{const [y,mm]=String(m).split('-').map(Number);return new Date(y,mm-1,1).toLocaleDateString('ar-EG',{month:'long',year:'numeric'})}catch(e){return m}};
function metRange(m){const [y,mm]=String(m).split('-').map(Number);return{from:m+'-01',to:ymd(new Date(y,mm,0))}}
const metD=v=>{const s=iso(v);return (typeof s==='string'&&s.length>=10)?s.slice(0,10):''};
function metMs(d,t){
  const s=metD(d);if(!s)return null;
  const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);
  const x=new Date(s+'T'+(m?String(+m[1]).padStart(2,'0')+':'+m[2]:'00:00')+':00').getTime();
  return isNaN(x)?null:x;
}
const metNum=v=>v===null||v===undefined||isNaN(v)?'—':String(v);
const metTech=n=>String(n.tech||n.rep||'').trim();
/* ===== الحساب ===== */
function metData(m){
  const {from,to}=metRange(m),inR=v=>{const d=metD(v);return !!d&&d>=from&&d<=to};
  /* الوقائية: المستحق من pmPeriodStat، والمنفذ في الميعاد من سجل التنفيذ */
  const ps=(typeof pmPeriodStat==='function')?pmPeriodStat(from,to):{due:0,done:0,pct:null};
  const runs=taskRuns.filter(r=>r.result!=='لم يتم'&&inR(r.doneAt));
  const runAsset=r=>{const t=tasks.find(x=>x.id===r.taskId);return String((t&&t.assetCode)||'').trim()};
  const onTime=runs.filter(r=>{const d=metD(r.doneAt),u=metD(r.due);return d&&u&&d<=u});
  const pmOnTimePct=ps.due?Math.round(100*onTime.length/ps.due):null;
  const pmDonePct=ps.due?Math.round(100*ps.done/ps.due):null;
  /* البلاغات */
  const nMon=notices.filter(n=>inR(n.date));
  const closed=notices.filter(n=>n.status==='تم الإصلاح'&&inR(n.fixdate));
  /* ٢) أعطال متكررة لنفس الجهاز (٣ مرات أو أكتر في الشهر) */
  const byAsset={};
  nMon.forEach(n=>{const k=String(n.asset||'').trim();if(!k)return;(byAsset[k]=byAsset[k]||[]).push(n)});
  const rep=Object.entries(byAsset).filter(([,a])=>a.length>=3)
    .map(([k,a])=>({asset:k,n:a.length,place:[a[0].floor||'',a[0].loc||''].filter(Boolean).join(' – ')}))
    .sort((x,y)=>y.n-x.n||x.asset.localeCompare(y.asset,'en',{numeric:true}));
  /* ٣) متوسط زمن الإصلاح بالساعات (من البلاغ لحد «تم») */
  const hrs=closed.map(n=>{const a=metMs(n.date,n.time),b=metMs(n.fixdate,n.endtime||n.time);return (a&&b&&b>=a)?(b-a)/36e5:null}).filter(x=>x!==null);
  const mttr=hrs.length?hrs.reduce((a,b)=>a+b,0)/hrs.length:null;
  /* ٤) نسبة الطارئ للمخطط */
  const emg=nMon.length,planned=runs.length,emgPct=(emg+planned)?Math.round(100*emg/(emg+planned)):null;
  /* ٥) الأعطال لكل مكان — أعلى ٥ */
  const byPlace={};
  nMon.forEach(n=>{const k=[n.floor||'',n.loc||''].filter(Boolean).join(' – ')||'غير محدد';byPlace[k]=(byPlace[k]||0)+1});
  const places=Object.entries(byPlace).map(([k,v])=>({place:k,n:v})).sort((a,b)=>b.n-a.n||a.place.localeCompare(b.place,'ar')).slice(0,5);
  /* ===== الفنيين ===== */
  const rows={};
  const row=n=>rows[n]||(rows[n]={name:n,runs:0,onTime:0,doneSum:0,doneCnt:0,notices:0,rework:0,open:0,openLate:0,items:[]});
  runs.forEach(r=>{const nm=String(r.by||'').trim()||'غير محدد',x=row(nm);x.runs++;
    const d=metD(r.doneAt),u=metD(r.due);if(d&&u){if(d<=u)x.onTime++;x.doneSum+=(new Date(d)-new Date(u))/864e5;x.doneCnt++}
    x.items.push({asset:runAsset(r),t:metMs(r.doneAt)});
  });
  closed.forEach(n=>{const nm=metTech(n)||'غير محدد',x=row(nm);x.notices++;x.items.push({asset:String(n.asset||'').trim(),t:metMs(n.fixdate,n.endtime)})});
  notices.filter(n=>n.status!=='تم الإصلاح').forEach(n=>{
    const nm=metTech(n);if(!nm)return;
    const x=rows[nm];if(!x)return;   /* بنحسب المتأخر على الفنيين اللي ليهم نشاط في الشهر بس */
    x.open++;if(typeof slaInfo==='function'&&slaInfo(n).over)x.openLate++;
  });
  Object.values(rows).forEach(x=>{
    x.items=x.items.filter(i=>i.asset&&i.t).sort((a,b)=>a.t-b.t);
    for(let i=1;i<x.items.length;i++){const a=x.items[i-1],b=x.items[i];if(a.asset===b.asset&&(b.t-a.t)<=7*864e5)x.rework++}
    x.total=x.runs+x.notices;
    x.onTimePct=x.runs?Math.round(100*x.onTime/x.runs):null;
    x.avgDays=x.doneCnt?x.doneSum/x.doneCnt:null;
    delete x.items;delete x.doneSum;delete x.doneCnt;
  });
  const tech=Object.values(rows).sort((a,b)=>b.total-a.total||String(a.name).localeCompare(String(b.name),'ar'));
  const openNoTech=notices.filter(n=>n.status!=='تم الإصلاح'&&!metTech(n)).length;
  /* مؤشرات الشاشة القديمة اللي اتنقلت هنا: الإغلاق والمهلة والتكلفة والمرور اليومي */
  const slaOk=closed.filter(n=>(typeof slaInfo==='function')&&slaInfo(n).txt==='ضمن المهلة').length;
  const parts=purchases.filter(p=>inR(p.ddate)||inR(p.rdate)).reduce((t,p)=>t+(+p.price||0)*(+p.qty||0),0);
  const vend=jobsheets.filter(j=>inR(j.end)||inR(j.date)).reduce((t,j)=>t+(+j.cost||0),0);
  const rMon=Object.entries(rounds||{}).filter(([d])=>d>=from&&d<=to);
  const rFull=rMon.filter(([d,r])=>{try{return roundStatus(d,r).blank===0}catch(e){return false}}).length;
  return{from,to,ps,pmOnTimePct,pmDonePct,runs:runs.length,onTime:onTime.length,
    nNew:nMon.length,nClosed:closed.length,rep,mttr,mttrN:hrs.length,emg,planned,emgPct,places,tech,openNoTech,
    closeRate:nMon.length?Math.round(100*closed.length/nMon.length):null,
    slaPct:closed.length?Math.round(100*slaOk/closed.length):null,
    parts:parts,vend:vend,cost:parts+vend,roundDays:rMon.length,roundFull:rFull,
    openNow:notices.filter(n=>n.status!=='تم الإصلاح').length};
}
/* ===== العرض ===== */
function vMetrics(){
  const m=metM&&metMonths().includes(metM)?metM:metMonths()[0];
  const d=metData(m),snap=(typeof kpiSnap!=='undefined'?kpiSnap:[]).find(x=>x.id===m);
  const box=(v,l,sub,cls)=>`<div class="k ${cls||''}"><b>${v}</b>${l}${sub?`<div class="msg" style="font-size:11px;margin-top:2px">${sub}</div>`:''}</div>`;
  const pctCls=v=>v===null?'':v>=85?'s-ok':v>=60?'s-warn':'s-bad';
  const hrsTxt=h=>h===null?'—':(h<48?h.toFixed(1)+' ساعة':(h/24).toFixed(1)+' يوم');
  const daysTxt=v=>v===null?'—':(Math.abs(v)<1?(v*24).toFixed(1)+' ساعة':(v>0?'+':'')+v.toFixed(1)+' يوم');
  return `<div class="card"><div class="row">
  <label>الشهر<select onchange="metM=this.value;render()">${metMonths().map(x=>`<option value="${x}" ${x===m?'selected':''}>${metLabel(x)}</option>`).join('')}</select></label>
  <button class="btn" onclick="pdf('مؤشرات_${m}')">تصدير PDF</button>
  <button class="btn alt" onclick="wordExp('مؤشرات_${m}')">تصدير Word</button>
  <button class="btn alt" onclick="metSave('${m}')">حفظ نسخة الشهر</button>
  <span class="msg">كل رقم بيتحسب من البيانات المسجلة في البرنامج لحظة العرض — مفيش أرقام مقدّرة.${snap?' · فيه نسخة محفوظة للشهر ده بتاريخ '+fd(String(snap.at).slice(0,10)):''}</span></div></div>

  <div class="card" id="rep">
  <h3 style="text-align:center;margin:0 0 2px">مؤشرات الصيانة – ${m}</h3>
  <div class="msg" style="text-align:center;margin-bottom:8px">من ${fd(d.from)} إلى ${fd(d.to)} · قسم الصيانة · مستشفى الابتسامة</div>

  <h4>١) مؤشرات القسم</h4>
  <div class="grid">
    ${box(d.pmOnTimePct===null?'—':d.pmOnTimePct+'%','تنفيذ الخطة في ميعادها',`${d.onTime} من ${d.ps.due} استحقاق · إجمالي المنفذ ${d.ps.done} (${d.pmDonePct===null?'—':d.pmDonePct+'%'})`,pctCls(d.pmOnTimePct))}
    ${box(d.rep.length,'أعطال متكررة (٣ مرات أو أكتر)',`${d.nNew} بلاغ في الشهر`,d.rep.length?'s-warn':'s-ok')}
    ${box(hrsTxt(d.mttr),'متوسط زمن الإصلاح',`من ${d.mttrN} بلاغ مغلق`,d.mttr===null?'':d.mttr<=24?'s-ok':d.mttr<=72?'s-warn':'s-bad')}
    ${box(d.emgPct===null?'—':d.emgPct+'%','نسبة الطارئ للمخطط',`${d.emg} بلاغ مقابل ${d.planned} تنفيذ وقائي`,d.emgPct===null?'':d.emgPct<=30?'s-ok':d.emgPct<=50?'s-warn':'s-bad')}
    ${box(d.places.length,'أماكن فيها أعطال','أعلى ٥ أماكن تحت')}
  </div>

  <h4>الأعطال لكل مكان — أعلى ٥</h4>
  <div class="wrap" style="max-height:none"><table><tr><th>#</th><th>المكان</th><th>عدد البلاغات</th></tr>
  ${d.places.map((p,i)=>`<tr><td>${i+1}</td><td class="l">${esc(p.place)}</td><td>${p.n}</td></tr>`).join('')||'<tr><td colspan="3">مفيش بلاغات في الشهر ده</td></tr>'}</table></div>

  <h4>الأعطال المتكررة لنفس الجهاز</h4>
  <div class="wrap" style="max-height:none"><table><tr><th>كود الأصل</th><th>المكان</th><th>عدد البلاغات</th></tr>
  ${d.rep.map(r=>`<tr><td dir="ltr">${esc(r.asset)}</td><td class="l">${esc(r.place||'—')}</td><td>${r.n}</td></tr>`).join('')||'<tr><td colspan="3">مفيش جهاز اتكرر ٣ مرات أو أكتر في الشهر ده</td></tr>'}</table></div>

  <h4>٢) مؤشرات الفنيين</h4>
  <div class="wrap" style="max-height:none"><table style="table-layout:fixed"><colgroup><col style="width:4%"><col style="width:24%"><col style="width:12%"><col style="width:12%"><col style="width:14%"><col style="width:14%"><col style="width:20%"></colgroup><tr><th>#</th><th>الفني</th><th>خلّصها<br><small>وقائي + بلاغ</small></th><th>في ميعادها</th><th>متوسط الإنجاز<br><small>من الاستحقاق</small></th><th>إعادة عمل<br><small>نفس الجهاز خلال ٧ أيام</small></th><th>مفتوح عليه<br><small>منها متأخر</small></th></tr>
  ${d.tech.map((t,i)=>`<tr><td>${i+1}</td><td class="l">${esc(t.name)}</td>
    <td><b>${t.total}</b><div class="msg" style="font-size:11px">${t.runs} + ${t.notices}</div></td>
    <td class="${t.onTimePct===null?'':t.onTimePct>=85?'s-ok':t.onTimePct>=60?'s-warn':'s-bad'}">${t.onTimePct===null?'—':t.onTimePct+'%'}<div class="msg" style="font-size:11px">${t.onTime} من ${t.runs}</div></td>
    <td>${daysTxt(t.avgDays)}</td>
    <td class="${t.rework?'s-warn':'s-ok'}">${t.rework||0}</td>
    <td class="${t.openLate?'s-bad':''}">${t.open}${t.openLate?` <span class="msg" style="font-size:11px">(${t.openLate} متأخر)</span>`:''}</td></tr>`).join('')||'<tr><td colspan="7">مفيش تنفيذ مسجل في الشهر ده</td></tr>'}
  </table></div>
  <div class="msg" style="margin-top:6px">مرتّب بالأعلى إنجازًا. «خلّصها» = تنفيذات الوقائية + البلاغات المغلقة. «في ميعادها» و«متوسط الإنجاز» بيتحسبوا على تنفيذات الوقائية (من تاريخ الاستحقاق لتاريخ التنفيذ، والسالب يعني اتعمل قبل الاستحقاق). «إعادة عمل» = نفس كود الأصل رجع لنفس الفني خلال ٧ أيام من إغلاقه. «مفتوح عليه» = بلاغات لسه متمتعتش ومسندة له${d.openNoTech?` · وفيه ${d.openNoTech} بلاغ مفتوح مش مسند لحد`:''}.</div>
  <div class="msg" style="margin-top:4px">اللي مش مسجل باسمه بيتجمع في صف «غير محدد» بدل ما يتشال من الحساب.</div>

  <h4>٣) تفاصيل الشهر</h4>
  <div class="grid">
    ${box(d.nNew,'أعطال مسجلة','في الشهر')}
    ${box(d.nClosed,'أعطال مغلقة','منها',d.closeRate!==null&&d.closeRate>=80?'s-ok':d.closeRate!==null&&d.closeRate>=60?'s-warn':'s-bad')}
    ${box(d.closeRate===null?'—':d.closeRate+'%','نسبة الإغلاق','',d.closeRate!==null&&d.closeRate>=80?'s-ok':d.closeRate!==null&&d.closeRate>=60?'s-warn':'s-bad')}
    ${box(d.slaPct===null?'—':d.slaPct+'%','الالتزام بالمهلة','من البلاغات المغلقة',d.slaPct!==null&&d.slaPct>=85?'s-ok':d.slaPct!==null&&d.slaPct>=60?'s-warn':'s-bad')}
    ${box(money(d.cost),'تكلفة الشهر (ج.م)','قطع غيار + شركات')}
  </div>
  <div class="wrap" style="max-height:none"><table><tr><th>بند التكلفة</th><th>القيمة (ج.م)</th></tr>
    <tr><td class="l">قطع الغيار والمشتريات</td><td>${money(d.parts)}</td></tr>
    <tr><td class="l">أعمال الشركات (JobSheet)</td><td>${money(d.vend)}</td></tr>
    <tr><td class="l"><b>الإجمالي</b></td><td><b>${money(d.cost)}</b></td></tr></table></div>
  <div class="wrap" style="max-height:none"><table><tr><th>أيام مرور محفوظة</th><th>منها مكتمل</th><th>بلاغات مفتوحة حالياً</th></tr>
    <tr><td>${d.roundDays}</td><td>${d.roundFull}</td><td>${d.openNow}</td></tr></table></div>

  <div class="wrap" style="max-height:none"><table><tr><th>أعدّه</th><th>اعتماد مدير الصيانة</th><th>اعتماد إدارة الجودة</th></tr>
    <tr><td style="height:40px">قسم الصيانة</td><td></td><td></td></tr></table></div>
  </div>`;
}

/* حفظ نسخة الشهر — نفس جدول kpiSnap اللي كان في الشاشة القديمة، عشان التقارير القديمة ما تتأثرش */
async function metSave(m){
  const d=metData(m);
  const o={m:m,at:new Date().toISOString(),by:window.USER_EMAIL||'',from:d.from,to:d.to,
    nNew:d.nNew,nClosed:d.nClosed,rate:d.closeRate,sla:d.slaPct,avg:d.mttr,pmRate:d.pmOnTimePct,pmDone:d.pmDonePct,
    parts:d.parts,vend:d.vend,cost:d.cost,roundDays:d.roundDays,roundFull:d.roundFull,openNow:d.openNow,
    rep:d.rep.map(r=>({code:r.asset,n:r.n})),tech:d.tech.map(t=>({name:t.name,total:t.total,runs:t.runs,notices:t.notices,onTimePct:t.onTimePct,rework:t.rework,open:t.open,openLate:t.openLate}))};
  try{await db.collection('kpiSnap').doc(m).set(o);toast('تم حفظ نسخة شهر '+m+' ✓');render()}
  catch(e){toast('مش قادر أحفظ النسخة: '+e.message)}
}
