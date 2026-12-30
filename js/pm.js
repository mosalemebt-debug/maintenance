/* الخطة الوقائية: المهام الدورية والتنفيذ ومطابقة الخطة */
/* ================= أساسيات ================= */
const FREQ=['يومي','أسبوعي','شهري','ربع سنوي','نصف سنوي','سنوي'];
const EXEC=['داخلي','شركة'];
const PM_SRC=['خطة 3.2.8','خطة+تأكيد ميداني','إضافة يدوية'];
const TSTAT=['نشط','موقوف','تعارض'];
/* مهام نماذج الثلاجات المزروعة قبل كده (F01–F08): اتشالت من شاشة الصيانة الوقائية بقرار العميل.
   سجلات تنفيذها (taskRuns) ما اتلمستش — بس المهمة نفسها مبقتش تظهر. */
function pmFridgeSeedTask(t){
  if(!t)return false;
  const k=String(t.planItem||'').toUpperCase();
  if(!/^F0[1-8]$/.test(k))return false;
  return /ثلاج|تلاج/.test(String(t.system||''))||String(t.source||'')==='نموذج معتمد';
}
const pmFreqDays={'يومي':1,'أسبوعي':7,'شهري':30,'ربع سنوي':91,'نصف سنوي':182,'سنوي':365};
/* الاستحقاق الجاي من تاريخ آخر تنفيذ (بالتقويم، مش بعدد أيام ثابت) */
function pmNext(d,freq,everyN){
  const n=+everyN||1;if(!d)return '';
  const x=new Date(String(d).slice(0,10)+'T12:00:00');if(isNaN(x))return '';
  if(freq==='يومي')x.setDate(x.getDate()+n);
  else if(freq==='أسبوعي')x.setDate(x.getDate()+7*n);
  else if(freq==='شهري')x.setMonth(x.getMonth()+n);
  else if(freq==='ربع سنوي')x.setMonth(x.getMonth()+3*n);
  else if(freq==='نصف سنوي')x.setMonth(x.getMonth()+6*n);
  else if(freq==='سنوي')x.setFullYear(x.getFullYear()+n);
  return ymd(x);
}
const pmToday=()=>ymd(new Date());
const pmAddD=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return ymd(x)};
/* حدود الأسبوع التقويمي: من السبت لآخر الجمعة */
function pmWeekStart(d){
  const x=new Date((d||pmToday())+'T12:00:00');
  const back=(x.getDay()+1)%7;   /* السبت = 6 → 0 خطوة، الأحد = 0 → خطوة واحدة */
  x.setDate(x.getDate()-back);
  return ymd(x);
}
const pmWeekEnd=d=>pmAddD(pmWeekStart(d),6);
const pmVend=id=>vendors.find(v=>v.id===id);
const pmSysList=()=>[...new Set([...(typeof PLAN_ITEMS!=='undefined'?PLAN_ITEMS.map(x=>x.system):[]),...tasks.map(t=>t.system).filter(Boolean)])];
/* آخر تنفيذ لكل مهمة */
function pmLastRun(taskId){
  const rs=taskRuns.filter(r=>r.taskId===taskId&&r.result!=='لم يتم');
  return rs.sort((a,b)=>String(b.doneAt||'').localeCompare(String(a.doneAt||'')))[0]||null;
}
/* حالة المهمة: مستحقة/متأخرة/قادمة */
function pmInfo(t){
  const last=pmLastRun(t.id);
  const start=(t.start||'').slice(0,10)||pmToday();
  const due=last?pmNext((last.doneAt||last.due||start).slice(0,10),t.freq,t.everyN):start;
  const d0=due<start&&!last?start:due;
  const tdy=pmToday(),ws=pmWeekStart(tdy),we=pmWeekEnd(tdy);   /* الأسبوع من السبت للجمعة */
  const late=d0<tdy,week=d0>=tdy&&d0<=we,inWeek=week;
  return{t,last,due:d0,late,week,inWeek,ws,we,off:t.active===false||t.status==='موقوف',conf:t.status==='تعارض'};
}
/* المستحق والمتأخر: كل ما استحقاقه حتى آخر الأسبوع التقويمي الحالي (الجمعة) — بما فيه المتأخر */
const pmDue=()=>{
  const we=pmWeekEnd(pmToday());
  return tasks.filter(t=>t.active!==false&&t.status!=='موقوف').map(pmInfo).filter(x=>x.due<=we).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
};
const pmBadge=()=>pmDue().filter(x=>x.late).length;
/* ---- إحصاء فترة (من – إلى) للصيانة الوقائية: استحقاقات + تنفيذات + توزيع بالأنظمة ----
   بيستخدمه التقرير الشهري والتقارير المخصصة. */
function pmPeriodStat(from,to){
  const f=String(from||'').slice(0,10), g=String(to||'').slice(0,10);
  const empty={from:f,to:g,due:0,done:0,miss:0,pct:null,runs:0,tasks:0,bySys:{},byTask:[]};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f)||!/^\d{4}-\d{2}-\d{2}$/.test(g)||f>g)return empty;
  const act=tasks.filter(t=>t.active!==false&&t.status!=='موقوف');
  const runs={},inP=[];
  taskRuns.forEach(r=>{const k=String(r.doneAt||r.due||'').slice(0,10);if(!r.taskId||!k||r.result==='لم يتم')return;
    (runs[r.taskId]=runs[r.taskId]||[]).push(k);
    if(k>=f&&k<=g)inP.push(r)});
  let due=0,done=0;
  const bySys={},byTask=[];
  act.forEach(t=>{
    const have=runs[t.id]||[],sys=String(t.system||'غير محدد');
    bySys[sys]=bySys[sys]||{runs:0,due:0,done:0};
    let d=(t.start||'').slice(0,10)||f, guard=0;
    while(d<f&&guard++<3000){const nd=pmNext(d,t.freq,t.everyN)||'';if(!nd||nd<=d)break;d=nd}
    let n=0;
    while(d&&d<=g&&guard++<6000){
      const nd=pmNext(d,t.freq,t.everyN)||'';
      due++;bySys[sys].due++;n++;
      if(!nd||nd<=d){if(have.some(x=>x>=d)){done++;bySys[sys].done++}break}
      if(have.some(x=>x>=d&&x<nd)){done++;bySys[sys].done++}
      d=nd;
    }
    const nr=inP.filter(r=>r.taskId===t.id).length;
    if(nr){bySys[sys].runs+=nr;byTask.push({code:t.code||'',task:t.task||'',sys:nr})}
  });
  byTask.sort((a,b)=>b.sys-a.sys||String(a.code).localeCompare(String(b.code)));
  return {from:f,to:g,due,done,miss:due-done,pct:due?Math.round(100*done/due):null,runs:inP.length,tasks:act.length,bySys,byTask};
}
/* ---- نسبة إنجاز الشهر ----
   بتقيس الاستحقاقات مش عدد المهام: كل بند ليه استحقاق كل فترة من تاريخ بدايته،
   والاستحقاق بيتحسب «اتنفذ» لو فيه تنفيذ مسجل من تاريخ استحقاقه لحد الاستحقاق اللي بعده. */
function pmMonthStat(y,m){
  const p2=n=>String(n).padStart(2,'0');
  const ms=y+'-'+p2(m)+'-01', dim=new Date(y,m,0).getDate(), me=y+'-'+p2(m)+'-'+p2(dim);
  const tdy=pmToday(), upTo=me<tdy?me:tdy;
  if(upTo<ms)return{from:ms,to:me,due:0,done:0,miss:0,pct:null};
  const runs={};
  taskRuns.forEach(r=>{const k=String(r.doneAt||r.due||'').slice(0,10);if(!r.taskId||!k||r.result==='لم يتم')return;(runs[r.taskId]=runs[r.taskId]||[]).push(k)});
  let due=0,done=0;
  tasks.filter(t=>t.active!==false&&t.status!=='موقوف').forEach(t=>{
    const have=runs[t.id]||[];
    let d=(t.start||'').slice(0,10)||ms, g=0;
    /* نقرّب أول استحقاق للشهر من تاريخ بداية البند */
    while(d<ms&&g++<3000){const nd=pmNext(d,t.freq,t.everyN)||'';if(!nd||nd<=d)break;d=nd}
    while(d&&d<=upTo&&g++<6000){
      const nd=pmNext(d,t.freq,t.everyN)||'';
      due++;
      if(!nd||nd<=d){if(have.some(x=>x>=d))done++;break}   /* تكرار مفتوح (مثل «عند الحاجة») */
      if(have.some(x=>x>=d&&x<nd))done++;
      d=nd;
    }
  });
  return{from:ms,to:me,due,done,miss:due-done,pct:due?Math.round(100*done/due):null};
}
/* القرار (٢٣ ديسمبر ٢٠٢٦): قراءات الغازات بس — ضغط شبكة الغازات (P15) وضغط منافذ الغازات (P38).
   أي بند مش غازات ملهوش أي حقل قياس حتى لو فيه قيم قديمة متسجلة. */
function pmValFields(t){
  if(!/غاز/.test(String(t.system||'')))return [];
  if(Array.isArray(t.vals)&&t.vals.length)return t.vals.map(v=>[v[0],v[1],v[2]||'',+v[3]||0,+v[4]||0,v[5]||'num']);
  if(t.read)return [['press','الضغط','bar',0,0,'num']];
  return [];
}
/* عرض حقل قيمة حسب نوعه */
function pmValInput(f){
  const [k,l,u,mn,mx,ty]=f,id='run_v_'+k;
  if(ty==='chk')return `<label>${esc(l)}<select id="${id}"><option value="">—</option><option>سليم</option><option>عيب</option><option>لا يوجد</option></select></label>`;
  if(ty==='txt')return `<label>${esc(l)}<input id="${id}" data-keep="1"></label>`;
  return `<label>${esc(l)}${u?' ('+esc(u)+')':''}<input id="${id}" type="number" step="0.1" ${mn?'min="'+mn+'"':''} ${mx?'max="'+mx+'"':''}></label>`;
}
/* ================= عرض الخطة الوقائية ================= */
let pmTab='week',pmF={q:'',sys:'',freq:'',st:''};

/* ================= السنة: الشاشة بتفتح بسؤال السنة الأول ================= */
let pmYear=0,pmYearPicked=false;
function pmYearGet(){
  if(!pmYear){
    let s=0;try{s=+localStorage.getItem('pm_year')||0}catch(e){}
    pmYear=(s>=2024&&s<=2100)?s:new Date().getFullYear();
  }
  return pmYear;
}
/* بينادي عليها لما المستخدم يدخل الشاشة من القائمة — مش مع كل إعادة رسم */
function pmYearAsk(){pmYearPicked=false}
function pmYearSet(y){
  y=+y;
  if(!(y>=2024&&y<=2100)){alert('اختار سنة بين 2024 و2100');return}
  pmYear=y;pmYearPicked=true;
  try{localStorage.setItem('pm_year',String(y))}catch(e){}
  if(typeof pmYearSeed==='function')pmYearSeed(y);
  render();
}
function pmYearRuns(y){
  const s=String(y)+'-';
  return taskRuns.filter(r=>String(r.doneAt||'').slice(0,5)===s&&r.result!=='لم يتم');
}
function pmYearCount(y){return pmYearRuns(y).length}
function pmYearOpts(){
  const now=new Date().getFullYear(),set=new Set([now,now+1,now-1,pmYearGet()]);
  taskRuns.forEach(r=>{const y=+String(r.doneAt||'').slice(0,4);if(y>=2024&&y<=2100)set.add(y)});
  return [...set].sort((a,b)=>b-a).slice(0,7);
}
/* شاشة اختيار السنة: الخطة والنماذج واحدة كل سنة، فالسؤال عن التنفيذ والطباعة والملء */
function pmYearCard(){
  const Y=pmYearGet(),now=new Date().getFullYear();
  const opts=pmYearOpts().map(y=>{
    const n=pmYearCount(y);
    return `<button class="btn ${y===Y?'':'alt'} ybtn${y===now?' cur':''}" onclick="pmYearSet(${y})"><b>${y}</b><span class="msg">${n?n.toLocaleString('en-US')+' تنفيذ مسجل':'لسه فاضية'}${y===now?'<br>السنة الحالية':''}</span></button>`;
  }).join('');
  return `<div class="card ycard">
  <div class="yhead"><b>الخطة الوقائية</b><span class="msg">اختار السنة اللي عايز تشتغل عليها</span></div>
  <div class="msg">الخطة ونماذجها واحدة كل سنة. السنة اللي تختارها بتحدد التنفيذ اللي بتشوفه، والطباعة، والملء. الاختيار بيتحفظ على الجهاز.</div>
  <div class="ygrid">${opts}</div>
  <div class="yfree"><label style="max-width:230px">سنة تانية<input id="pm_yfree" type="number" min="2024" max="2100" value="${Y}"></label>
  <button class="btn" onclick="pmYearSet(document.getElementById('pm_yfree').value)">فتح السنة</button></div></div>`;
}
/* شريط السنة داخل الشاشة — ثابت في كل التبويبات */
function pmYearBar(){
  const Y=pmYearGet(),now=new Date().getFullYear();
  return `<div class="card"><div class="yhead" style="margin:0">
    <b>السنة: <span dir="ltr">${Y}</span></b>
    ${Y!==now?'<span class="msg s-warn">مش السنة الحالية ('+now+')</span>':''}
    <button class="btn sm alt" onclick="pmYearPicked=false;render()">تغيير السنة</button></div>
    <div class="msg">الخطة والنماذج واحدة كل سنة — السنة بتحدد التنفيذ والطباعة والملء.</div></div>`;
}
/* كارت «تنفيذ السنة»: أرقام السنة المختارة، وفاضي بوضوح لو السنة لسه ملهاش تنفيذ */
function pmYearSummary(){
  const Y=pmYearGet(),now=new Date().getFullYear(),runs=pmYearRuns(Y);
  const active=tasks.filter(t=>t.active!==false&&t.status!=='موقوف');
  const exp=Math.round(active.reduce((n,t)=>{
    const d=pmFreqDays[t.freq]||0;
    return d?n+(365/d)/((+t.everyN)||1):n;
  },0));
  const pct=exp?Math.min(100,Math.round(100*runs.length/exp)):0;
  const bySys=new Set(runs.map(r=>{const t=tasks.find(x=>x.id===r.taskId);return t?t.system:''}).filter(Boolean)).size;
  if(!runs.length)return `<div class="card"><b>تنفيذ سنة ${Y}</b><div class="msg">مفيش تنفيذ مسجل في ${Y} لحد الآن. الخطة ونماذجها جاهزة للطباعة من تبويب «الطباعة والنماذج»، والملء بيبدأ من الشهر والأيام اللي تختارها هناك.</div></div>`;
  return `<div class="card"><b>تنفيذ سنة ${Y}</b><div class="grid">
    <div class="k s-ok"><b>${runs.length.toLocaleString('en-US')}</b>تنفيذ مسجل</div>
    <div class="k"><b>${pct}%</b>من المتوقع التقديري (${exp.toLocaleString('en-US')})</div>
    <div class="k"><b>${active.length}</b>مهمة نشطة</div>
    <div class="k"><b>${bySys}</b>نظام اتنفذ فيه</div></div>
    <div class="msg" style="margin-top:6px">المتوقع تقديري (٣٦٥ يوم ÷ دورية كل مهمة). الأرقام دي لسنة ${Y} بس.</div></div>`;
}
const pmFilter=()=>{
  const l=tasks.filter(pmOK);
  return `<div class="card"><div class="fbar"><label style="flex:2 1 200px">بحث (كود، مهمة، نظام، أصل)<input id="q_pm" data-keep="1" value="${esc(pmF.q)}" oninput="liveFilter(this,pmF,'q')"></label>
  <label>النظام<select onchange="liveFilter(this,pmF,'sys')"><option value="">الكل</option>${pmSysList().map(x=>`<option ${pmF.sys===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
  <label>التكرار<select onchange="liveFilter(this,pmF,'freq')"><option value="">الكل</option>${FREQ.map(x=>`<option ${pmF.freq===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>الحالة<select onchange="liveFilter(this,pmF,'st')"><option value="">الكل</option>${['متأخرة','هذا الأسبوع','نشطة','موقوفة','تعارض'].map(x=>`<option ${pmF.st===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <button class="btn sm alt" onclick="pmF={q:'',sys:'',freq:'',st:''};render()">مسح الفلاتر</button><span class="msg">عرض ${l.length} من ${tasks.length}</span></div></div>`;
};
function pmOK(t){
  const i=pmInfo(t);
  if(pmF.sys&&t.system!==pmF.sys)return false;
  if(pmF.freq&&t.freq!==pmF.freq)return false;
  if(pmF.st==='متأخرة'&&!i.late)return false;
  if(pmF.st==='هذا الأسبوع'&&!i.inWeek)return false;
  if(pmF.st==='نشطة'&&(t.active===false||t.status==='موقوف'))return false;
  if(pmF.st==='موقوف'&&t.status!=='موقوف')return false;
  if(pmF.st==='تعارض'&&t.status!=='تعارض')return false;
  return !pmF.q||norm([t.code,t.task,t.system,t.assetCode,t.std,t.planRef].join(' ')).includes(norm(pmF.q));
}
function pmRow(x){
  const t=x.t,last=x.last,v=pmVend(t.vendorId);
  const st=x.off?['موقوف','s-bad']:x.conf?['تعارض','s-bad']:x.late?['متأخرة','s-bad']:x.week?['مستحقة','s-warn']:['منتظمة','s-ok'];
  return `<tr><td><b>${esc(t.code||'')}</b><div class="msg">${esc(t.source||'')}</div></td><td class="l">${esc(t.task)}<div class="msg">${esc(t.system||'')}${t.assetCode?' · أصل '+esc(t.assetCode):''}${t.planRef?' · بند '+esc(t.planRef):''}${t.guideRef?' · '+esc(t.guideRef):''}</div></td>
  <td>${esc(t.freq||'')}${+t.everyN>1?' × '+t.everyN:''}</td><td>${(()=>{const tn=pmTechFor(t,x.due);return (tn?esc(tn)+'<div class="msg">'+esc(t.executor||'')+'</div>':esc(t.executor||'')+(v?'<div class="msg">'+esc(v.name)+'</div>':''))})()}</td><td>${last?fd(last.doneAt||last.due):'—'}</td><td class="${x.late?'s-bad':''}">${fd(x.due)}</td><td class="${st[1]}">${st[0]}</td>
  <td><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap"><button class="btn sm" onclick="pmRunDlg('${t.id}')">تم</button><button class="btn sm alt" onclick="pmEdit('${t.id}')">تعديل</button><button class="btn sm alt" onclick="pmHistory('${t.id}')">السجل</button><button class="btn sm alt" onclick="pmToggle('${t.id}')">${t.active===false?'تفعيل':'إيقاف'}</button></div></td></tr>`;
}
function vPM(){
  if(!pmYearPicked)return pmYearCard();
  const due=pmDue(),late=due.filter(x=>x.late),inWeek=due.filter(x=>x.inWeek),ws=pmWeekStart(pmToday()),we=pmWeekEnd(pmToday());
  const wkTo=we>pmToday()?pmToday():we;
  const done7=taskRuns.filter(r=>{const k=(r.doneAt||'').slice(0,10);return k>=ws&&k<=wkTo&&r.result!=='لم يتم'}).length;
  const conf=tasks.filter(t=>t.status==='تعارض'&&!(typeof PM_DECISIONS!=='undefined'&&PM_DECISIONS.some(d=>d.k===t.planItem))).length;
  const tabs=[['week','هذا الأسبوع'],['forms','الطباعة والنماذج'],['fill','ملء تلقائي لنماذج مختارة'],['filled','النماذج الممتلئة'],['techs','الفنيون في النماذج'],['cover','مطابقة الخطة'],['gas','الغازات والأسطوانات']];
  let h=pmYearBar()+`<div class="card"><div class="row">${tabs.map(([k,l])=>`<button class="btn sm ${pmTab===k?'':'alt'}" onclick="pmTab='${k}';render()">${l}</button>`).join('')}</div></div>`;
  if(pmTab==='week'){
    h+=pmYearSummary();
    if(pmYearGet()!==new Date().getFullYear())h+=`<div class="card s-warn"><b>تبويب «هذا الأسبوع» بيحسب أسبوع اليوم الحقيقي، من السبت للجمعة (${fd(ws)} → ${fd(we)})</b><div class="msg">السنة المختارة ${pmYearGet()} بتخص التنفيذ والطباعة والملء. لو عايز تشوف استحقاقات سنة ${pmYearGet()} نفسها، استخدم «الطباعة والنماذج».</div></div>`;
    h+=`<div class="card"><div class="grid"><div class="k ${late.length?'s-bad':'s-ok'}"><b>${late.length}</b>مهام متأخرة</div><div class="k ${inWeek.length?'s-warn':''}"><b>${inWeek.length}</b>استحقاقها هذا الأسبوع</div><div class="k"><b>${done7}</b>تم تنفيذها هذا الأسبوع</div><div class="k ${conf?'s-bad':''}"><b>${conf}</b>بنود متعارضة بين الوثيقتين</div><div class="k"><b>${tasks.filter(t=>t.active!==false).length}</b>مهمة نشطة</div></div>
    <div class="row" style="margin-top:8px"><button class="btn" onclick="pmAddDlg()">إضافة مهمة</button><button class="btn alt" onclick="pmSeed()">استيراد مهام الخطة</button><button class="btn alt" onclick="pmExport()">تصدير المهام Excel</button><button class="btn alt" style="background:#b42318" onclick="pmDeleteAll()">حذف كل المهام</button><label class="btn alt" style="flex-direction:row">استيراد مهام من Excel<input type="file" accept=".xlsx" onchange="pmImportXlsx(this.files[0])" hidden></label></div></div>`;
    const nm=new Date(),ms=pmMonthStat(nm.getFullYear(),nm.getMonth()+1);
    const mLabel=MONTH_AR[nm.getMonth()]+' '+nm.getFullYear();
    const pct=ms.pct===null?0:ms.pct,upTo=ms.to>pmToday()?pmToday():ms.to;
    h+=`<div class="card"><b>نسبة إنجاز شهر ${mLabel}: ${ms.pct===null?'—':pct+'%'}</b>
    <div class="msg">${ms.due?`${ms.done} استحقاق اتنفذ من ${ms.due} استحقاق مستحق لحد ${fd(upTo)}${ms.miss?' — '+ms.miss+' استحقاق لسه':''}`:'لسه مفيش استحقاق مستحق في الشهر ده'}</div>
    <div style="background:#e9edf2;border-radius:8px;height:14px;margin-top:6px;overflow:hidden"><div style="width:${pct}%;height:100%;background:${pct>=90?'#1e7d43':pct>=70?'#b7791f':'#b42318'}"></div></div>
    <div class="msg" style="margin-top:6px">المؤشر بيعدّ الاستحقاقات (كل بند كل فترة) مش عدد المهام، والاستحقاق بيتحسب منفّذ لو فيه تنفيذ مسجل من تاريخه لحد الاستحقاق اللي بعده. التفصيل في «مؤشرات الأداء الشهرية».</div></div>`;
    h+=`<div class="card"><b>المستحق والمتأخر</b><div class="msg">خطة الأسبوع (السبت → الجمعة): ${fd(ws)} → ${fd(we)} — مرتبة بتاريخ التنفيذ (الأقرب أولًا)، والمتأخر قبل كده بيظهر برضه لحد ما يتنفذ.</div><div class="wrap" style="margin-top:6px"><table><tr>${['الكود','المهمة','التكرار','المنفّذ','آخر تنفيذ','الاستحقاق','الحالة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>${due.map(pmRow).join('')||'<tr><td colspan="8">لا يوجد مستحق هذا الأسبوع ولا متأخر</td></tr>'}</table></div></div>`;
  }
  if(pmTab==='forms')h+=vPMForms();
  if(pmTab==='fill')h+=vPMAutoFill();
  if(pmTab==='filled')h+=vPMFilled();
  if(pmTab==='techs')h+=vPMTechs();
      if(pmTab==='cover')h+=vPMCoverage();
    if(pmTab==='gas')h+=vGas();
  return h;
}
function pmForm(t,pfx){
  t=t||{};pfx=pfx||'';
  return `<div class="row">
  <label>الكود<input id="${pfx}pm_code" data-keep="1" value="${esc(t.code||'')}" placeholder="تلقائي"></label>
  <label>النظام<input id="${pfx}pm_sys" data-keep="1" list="pmsys" value="${esc(t.system||'')}"><datalist id="pmsys">${pmSysList().map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
  <label>الأصل (كود)<input id="${pfx}pm_asset" data-keep="1" list="assetlist" value="${esc(t.assetCode||'')}"></label>
  <label style="flex:2 1 280px">المهمة (بند الفحص)<input id="${pfx}pm_task" data-keep="1" value="${esc(t.task||'')}" placeholder="مثال: مناورة بدون حمل وقراءة الفولت والتردد"></label>
  <label>التكرار<select id="${pfx}pm_freq">${FREQ.map(f=>`<option ${t.freq===f?'selected':''}>${f}</option>`).join('')}</select></label>
  <label>كل كم مرة<input id="${pfx}pm_n" type="number" min="1" value="${t.everyN||1}" style="width:80px"></label>
  <label>المعيار / القيمة المطلوبة<input id="${pfx}pm_std" data-keep="1" value="${esc(t.std||'')}" placeholder="مثال: 400 فولت ±5% / 50 هرتز"></label>
  <label>المنفّذ<select id="${pfx}pm_exec">${EXEC.map(e=>`<option ${t.executor===e?'selected':''}>${e}</option>`).join('')}</select></label>
  <label>الشركة<select id="${pfx}pm_vendor"><option value="">—</option>${vendors.map(v=>`<option value="${v.id}" ${t.vendorId===v.id?'selected':''}>${esc(v.name)}</option>`).join('')}</select></label>
  <label>الزمن المقدّر (دقيقة)<input id="${pfx}pm_est" type="number" min="1" value="${t.estMin||''}" style="width:90px"></label>
  <label>بند الخطة<input id="${pfx}pm_ref" data-keep="1" value="${esc(t.planRef||'')}" placeholder="3.2.8"></label>
  <label>المصدر<select id="${pfx}pm_src">${PM_SRC.map(s=>`<option ${t.source===s?'selected':''}>${s}</option>`).join('')}</select></label>
  <label>أول استحقاق<input id="${pfx}pm_start" type="date" value="${iso(t.start||pmToday())}"></label>
  <button class="btn" onclick="pmSave('${t.id||''}','${pfx}')">${t.id?'حفظ التعديل':'إضافة المهمة'}</button></div>`;
}
function pmCodeFor(sys){
  const p=(PLAN_ITEMS.find(x=>x.system===sys)||{}).pfx||'GEN';
  const n=tasks.filter(t=>String(t.code||'').startsWith('PM-'+p+'-')).length+1;
  return 'PM-'+p+'-'+String(n).padStart(2,'0');
}
async function pmSave(id,pfx){
  pfx=pfx||'';
  const g=k=>{const e=document.getElementById(pfx+k);return e?e.value:''};
  const task=g('pm_task').trim();if(!task){alert('اكتب المهمة');return}
  const sys=g('pm_sys').trim();
  const o={system:sys,assetCode:g('pm_asset').trim(),task,freq:g('pm_freq'),everyN:+g('pm_n').value||1,std:g('pm_std').trim(),executor:g('pm_exec'),vendorId:g('pm_vendor'),estMin:+g('pm_est').value||0,planRef:g('pm_ref').trim(),source:g('pm_src'),start:g('pm_start')||pmToday()};
  if(id){await db.collection('tasks').doc(id).update(o);toast('تم حفظ المهمة ✓');render();return}
  o.code=g('pm_code').trim()||pmCodeFor(sys);o.active=true;o.status='نشط';o.created=new Date().toISOString();
  const nid='pm'+Date.now()+'-'+DEV;tasks.push({id:nid,...o});
  await db.collection('tasks').doc(nid).set(o);toast('تمت إضافة المهمة ✓');document.body.classList.remove('showf');render();
}
async function pmToggle(id){const t=tasks.find(x=>x.id===id);if(!t)return;
  const o={active:!(t.active!==false)};await db.collection('tasks').doc(id).update(o);toast(o.active?'تم تفعيل المهمة':'تم إيقاف المهمة');render()}
/* إضافة مهمة وقائية من غير تبويب «كل المهام» */
function pmAddDlg(){
  const old=document.getElementById('mad');if(old)old.remove();
  const d=document.createElement('div');d.id='mad';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:820px;margin:16px auto"><b>مهمة وقائية جديدة</b>${pmForm()}<div class="row" style="margin-top:8px"><button class="btn alt" onclick="document.getElementById('mad').remove()">إلغاء</button></div></div>`;
  document.body.appendChild(d);
}
function pmEdit(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:820px;margin:16px auto"><b>تعديل المهمة ${esc(t.code||'')}</b>${pmForm(t,'m_')}<div class="row" style="margin-top:8px"><button class="btn alt" onclick="closeEdit()">إلغاء</button></div></div>`;
  document.body.appendChild(d);
}
/* ================= تنفيذ مهمة ================= */
const isTankTask=t=>/تطهير|تحليل مياه|خزان/.test((t.system||'')+' '+(t.task||''));
function pmRunDlg(id,due){
  const t=tasks.find(x=>x.id===id);if(!t)return;closeEdit();window.pmRunT=t;
  const i=pmInfo(t),vf=pmValFields(t),tank=isTankTask(t);
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:720px;margin:16px auto"><b>تنفيذ ${esc(t.code||'')} – ${esc(t.task)}</b>
  <div class="msg">${esc(t.system||'')}${t.assetCode?' · أصل '+esc(t.assetCode):''} · ${esc(t.freq||'')}${t.std?' · المعيار: '+esc(t.std):''} · الاستحقاق ${fd(due||i.due)}</div>
  <div class="grid" style="margin-top:8px">
  <label>تاريخ التنفيذ<input type="date" id="run_date" value="${pmToday()}" onchange="pmRunByChg()"></label>
  <label>النتيجة<select id="run_res"><option>تم</option><option>تم بملاحظة</option><option>لم يتم</option></select></label>
  <label>المنفّذ<select id="run_sel" onchange="pmRunByChg()">${(()=>{const P=pmTechPickList(t,due||i.due);const opts=[];if(!P.mine.length&&!P.rest.length)return '<option value="__other" selected>اسم تاني…</option>';opts.push('<option value="">— اختر —</option>');if(P.mine.length)opts.push('<optgroup label="'+esc(pmTradeName(pmTrade(t)))+'">'+P.mine.map(n=>`<option ${n===P.sug?'selected':''}>${esc(n)}</option>`).join('')+'</optgroup>');if(P.rest.length)opts.push('<optgroup label="باقي الفنيين">'+P.rest.map(n=>`<option ${n===P.sug?'selected':''}>${esc(n)}</option>`).join('')+'</optgroup>');opts.push('<option value="__other">اسم تاني…</option>');return opts.join('')})()}</select></label>
  <label id="run_by_wrap" style="display:${pmTechNames().length?'none':'block'}">اسم المنفّذ (مش في القايمة)<input id="run_by" data-keep="1" value=""></label>
  ${vf.map(pmValInput).join('')}
  ${tank?`<label>نتيجة تحليل المياه<select id="run_test"><option value="">— لم يُرفع بعد —</option><option>مطابق</option><option>غير مطابق</option></select></label><label>المعمل<input id="run_lab"></label>`:''}
  </div>
  <label style="margin-top:8px">ملاحظات<textarea id="run_note" rows="2" style="min-width:0"></textarea></label>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmRunSave('${t.id}','${due||i.due}')">حفظ التنفيذ</button><button class="btn alt" onclick="attPick('${t.id}','taskRun')">📎 إرفاق صورة/ملف</button><button class="btn alt" onclick="closeEdit()">إلغاء</button></div>
  <div id="run_att" class="msg">${attList(t.id)}</div></div>`;
  document.body.appendChild(d);
}
/* اختيار المنفّذ: من القايمة، أو كتابة اسم مش مسجل */
function pmRunByChg(){
  const sel=document.getElementById('run_sel'),w=document.getElementById('run_by_wrap'),inp=document.getElementById('run_by');
  if(!sel||!w)return;
  if(sel.value==='__other'){w.style.display='block';if(inp)inp.focus();return}
  w.style.display='none';
  const d=(document.getElementById('run_date')||{}).value;
  const t=(typeof pmRunT!=='undefined')?pmRunT:null;
  if(t&&d){const n=pmTechFor(t,d);if(n&&sel.value!==n){const o=[...sel.options].find(x=>x.value===n);if(o)sel.value=n}}
}
async function pmRunSave(id,due){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const result=g('run_res'),note=g('run_note').trim();
  const values={};const vf=pmValFields(t);
  vf.forEach(([k,,u,mn,mx,ty])=>{const v=g('run_v_'+k);if(v==='')return;values[k]=(ty==='num')?+v:v});
  const bad=vf.filter(([k,,u,mn,mx,ty])=>{const v=values[k];return ty==='num'&&typeof v==='number'&&((mn&&v<mn)||(mx&&v>mx))});
  if(bad.length&&!confirm('فيه قراءات بره الحدود ('+bad.map(f=>f[1]).join('، ')+'). أسجلها وأعلّمها كتحذير؟'))return;
  const tank=isTankTask(t),test=g('run_test'),lab=g('run_lab').trim();
  if(tank&&result!=='لم يتم'&&!test){alert('مهمة تطهير/تحليل خزان: لازم تسجل نتيجة تحليل المياه (مطابق أو غير مطابق) قبل إغلاق المهمة.');return}
  const doneAt=g('run_date')||pmToday();
  const rid='tr'+Date.now()+'-'+DEV;
  const selV=(document.getElementById('run_sel')||{}).value||'';
  const byName=(selV&&selV!=='__other')?selV:String(g('run_by')||'').trim();
  const o={taskId:id,due:due||pmInfo(t).due,doneAt,by:byName,result,values,note,attachments:attOf(id).map(a=>a.id),at:new Date().toISOString()};
  if(tank&&test)o.water={test,lab};
  taskRuns.unshift({id:rid,...o});
  await db.collection('taskRuns').doc(rid).set(o);
  /* كل قيمة مقاسة بتتسجل كقراءة فنية كمان (P1-2) */
  for(const [k,v] of Object.entries(values)){
    const f=vf.find(x=>x[0]===k)||[k,k,'',0,0,'txt'];
    if(f[5]!=='num')continue;   /* القراءات الفنية أرقام فقط */
    const r2={at:doneAt,assetCode:t.assetCode||'',kind:f[1],value:v,unit:f[2]||'',min:+f[3]||0,max:+f[4]||0,by:g('run_by'),note:'من مهمة '+t.code,taskRunId:rid};
    const id2='rd'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);
    readings.unshift({id:id2,...r2});await db.collection('readings').doc(id2).set(r2);
  }
  if(tank&&test){
    const r2={at:doneAt,assetCode:t.assetCode||'',kind:'تحليل مياه',value:test,unit:'',min:0,max:0,by:g('run_by'),note:'معمل: '+(lab||'—'),taskRunId:rid};
    const id2='rd'+Date.now()+'-'+DEV+'w';readings.unshift({id:id2,...r2});await db.collection('readings').doc(id2).set(r2);
  }
  closeEdit();toast('تم تسجيل تنفيذ المهمة ✓');render();
  if(result!=='تم'&&confirm('النتيجة «'+result+'». تسجل إخطار صيانة علاجية للأصل ده؟'))goForm('notices');
}
/* ================= ملء الخطة كمنفّذة (بأثر رجعي) ================= */
/* ================= ملء الخطة كمنفّذة (بأثر رجعي) ================= */
const PM_BF_FROM=y=>String(+y||new Date().getFullYear())+'-01-01';   /* بداية السنة المختارة — الملء بيبدأ منها دايماً */
const pmBfInfo=()=>(settings&&settings.pmBackfill)||null;
/* حالة شاشة الملء: التاريخين + النماذج + النتيجة + المنفّذ */
let pmBf={year:new Date().getFullYear(),from:'',to:'',formsMode:'all',forms:{},res:'تم',tech:'auto',techName:'',note:'',scroll:0};
function pmBfDefaults(reset){
  const y=+pmBf.year||new Date().getFullYear(),cur=new Date().getFullYear();
  /* «من تاريخ» بقى بيحدده المستخدم — مايتغيّرش غير لو فاضي أو مطلوب تصفير */
  if(reset||!pmBf.from)pmBf.from=PM_BF_FROM(y);
  /* النهاية الافتراضية: النهاردة لو السنة الحالية، وإلا آخر السنة المختارة */
  if(reset||!pmBf.to||String(pmBf.to).slice(0,4)!==String(y))pmBf.to=(y===cur?pmToday():y+'-12-31');
}
/* اختيار السنة قبل الملء: شاشة صغيرة، الافتراضي السنة الحالية */
function pmBfYearDlg(){
  if(!(window.isAdminEmail&&window.isAdminEmail(window.USER_EMAIL))){alert('الملء الجماعي متاح لحساب مدير الصيانة بس');return}
  const cur=new Date().getFullYear(),y0=+pmBf.year||cur;
  const years=[];for(let y=cur-2;y<=cur+2;y++)years.push(y);
  if(!years.includes(y0))years.push(y0);
  const d=document.createElement('div');d.id='mdb';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:70;overflow:auto;padding:14px';
  d.innerHTML=`<div class="card" style="max-width:420px;margin:40px auto">
  <b>ملء كل الخطط — اختار السنة</b>
  <div class="msg" style="margin:6px 0">الملء بيبدأ من ١ يناير من السنة اللي تختارها (وتقدر تغيّر التاريخين من جوه الشاشة)، وبيسجل التنفيذ عند كل استحقاق جوه الفترة.</div>
  <label style="margin-top:8px">السنة<select id="bfy" onchange="pmBf.year=+this.value">${years.map(y=>`<option value="${y}" ${y===y0?'selected':''}>${y}</option>`).join('')}</select></label>
  <div class="row" style="margin-top:12px;justify-content:flex-end">
    <button class="btn" onclick="pmBfYearGo()">متابعة</button>
    <button class="btn alt" onclick="document.getElementById('mdb').remove()">إلغاء</button>
  </div></div>`;
  document.body.appendChild(d);
}
function pmBfYearGo(){
  const el=document.getElementById('bfy');
  pmBf.year=+((el&&el.value)||pmBf.year)||new Date().getFullYear();
  pmBfDefaults(true);
  const d=document.getElementById('mdb');if(d)d.remove();
  pmBfDlg();
}
/* تغيير السنة من جوه شاشة الملء */
function pmBfSetYear(v){
  pmBfRead();
  pmBf.year=+v||new Date().getFullYear();
  pmBfDefaults(true);
  const d=document.getElementById('mdb');if(d)d.remove();
  pmBfDlg();
}
/* كل دفعات الملء المسجلة — الأحدث آخر القايمة */
function pmBfBatches(){
  const s=(typeof settings!=='undefined'&&settings)?settings.pmBackfills:null;
  if(s&&Array.isArray(s.list))return s.list.slice();
  const b=pmBfInfo();
  return b&&b.batch?[{batch:b.batch,from:b.from,to:b.to,count:b.count,tasks:b.tasks,at:b.at,by:b.by,result:b.result}]:[];
}
/* ====== فنيّو النماذج حسب التخصص والفترة ======
   الأسماء بقت بيانات بيعدّلها المستخدم من تاب «الفنيون» وبتتخزن في settings/pmTechs.list.
   اللي تحت ده الافتراضي لو المستخدم لسه معملش أي تعديل.
   الفترة مفتوحة لو to فاضي. «كل» = اسم لكل النماذج، والاسم الخاص بالتخصص بيغلبه. */
const PM_TECHS_ON=true;
const PM_TECHS_DEFAULT=[
  {trade:'تكييف', from:'2026-01-01', to:'2026-06-30', name:'شادي'},
  {trade:'تكييف', from:'2026-07-01', to:'',          name:'أحمد أحمد'},
  {trade:'كهرباء', from:'2026-01-01', to:'',          name:'سعيد صالح'},
  {trade:'سباكة',  from:'2026-01-01', to:'',          name:'أحمد عبد العليم'},
  {trade:'غازات',  from:'2026-01-01', to:'2026-04-30', name:'أبانوب'},
  {trade:'غازات',  from:'2026-05-01', to:'',          name:'محمد رجب'}
];
/* أي نظام في الخطة بيتبع أي تخصص — اللي مش في القايمة بيفضل على منفّذه في الخطة أو فاضي */
const PM_SYS_TRADE=[
  [/تكييف|تكيف|تبريد|ثلاج|تلاج/, 'تكييف'],
  [/اللوحات الكهربائية|المولد|كهرب/, 'كهرباء'],
  [/السباكة|الخزانات والمياه|طلمبات المياه|صرف|خزان/, 'سباكة'],
  [/الغازات/, 'غازات'],
  [/مصاعد|مصعد/, 'مصاعد'],
  [/مغاسل|مخفف/, 'مغاسل'],
  [/سنترال/, 'سنترال'],
  [/كاميرا/, 'كاميرات'],
  [/حريق|اطفاء|إطفاء/, 'حريق'],
  [/معلومات|نظم|شبكات/, 'معلومات']
];
/* النطاقات اللي المستخدم بيختار منها في شاشة الفنيين */
/* أنظمة/تخصصات الفنيين: أسماء قابلة للتعديل والإضافة من تاب «الفنيون»، وبتتخزن في settings/pmTrades.list.
   المفتاح k ثابت — عشان أسماء الفنيين المسجلة والتنفيذات القديمة ما تتأثرش بالاسم الجديد.
   الأسماء الافتراضية مأخوذة من صياغة خطة المرافق نفسها. */
const PM_TRADES_DEFAULT=[
  {k:'تكييف', name:'التكيف', kw:'تكييف|تكيف|تبريد|ثلاج|تلاج'},
  {k:'كهرباء', name:'الكهرباء', kw:'اللوحات الكهربائية|المولد|كهرب'},
  {k:'سباكة', name:'السباكة', kw:'السباكة|الخزانات والمياه|طلمبات المياه|صرف|خزان'},
  {k:'غازات', name:'الغازات الطبية', kw:'الغازات'},
  {k:'مصاعد', name:'المصاعد', kw:'مصاعد|مصعد'},
  {k:'مغاسل', name:'المغاسل والمجففات', kw:'مغاسل|مخفف'},
  {k:'سنترال', name:'السنترال', kw:'سنترال'},
  {k:'كاميرات', name:'كاميرات المراقبة', kw:'كاميرا'},
  {k:'حريق', name:'طلمبات الحريق والمياه الغاطس', kw:'حريق|اطفاء|إطفاء'},
  {k:'معلومات', name:'نظم المعلومات', kw:'معلومات|نظم|شبكات'}
];
function pmTradeDefs(){
  const st=(typeof settings!=='undefined'&&settings)?settings.pmTrades:null;
  const L=(st&&Array.isArray(st.list)&&st.list.length)?st.list:PM_TRADES_DEFAULT;
  return L.map(x=>({k:String(x.k||''),name:String(x.name||x.k||''),kw:String(x.kw||'')})).filter(x=>x.k);
}
function pmTradeOpts(){return [['كل','كل النماذج']].concat(pmTradeDefs().map(x=>[x.k,x.name]))}
const pmTradeName=k=>{if(k==='كل')return 'كل النماذج';const h=pmTradeDefs().find(x=>x.k===k);return h?h.name:String(k||'')};
function pmTechList(){
  const st=(typeof settings!=='undefined'&&settings)?settings.pmTechs:null;
  if(st&&Array.isArray(st.list))return st.list;
  return PM_TECHS_DEFAULT;
}
/* أسماء الفنيين المسجلين — اللي بتطبع في النماذج، واللي بتختار منها في شاشة التنفيذ */
function pmTechNames(){
  const out=[];
  pmTechList().forEach(x=>{const n=String(x.name||'').trim();if(n&&out.indexOf(n)<0)out.push(n)});
  return out;
}
/* الأسماء المرشحة لمهمة معينة في تاريخ: تخصص البند الأول، وبعدين الباقي */
function pmTechPickList(t,d){
  const k=pmTrade(t),L=pmTechList(),day=String(d||pmToday()).slice(0,10);
  const ok=x=>x&&x.from&&day>=String(x.from).slice(0,10)&&(!x.to||day<=String(x.to).slice(0,10));
  const mine=[],rest=[];
  pmTechNames().forEach(n=>{
    const rows=L.filter(x=>String(x.name||'').trim()===n);
    const forTrade=rows.some(x=>x.trade===k);
    const live=rows.some(ok)||rows.some(x=>!x.to);
    (forTrade?mine:rest).push({n,live});
  });
  return {mine:mine.map(x=>x.n),rest:rest.map(x=>x.n),sug:pmTechFor(t,day)||''};
}
function pmTrade(t){
  const s=String(t.system||'')+' '+String(t.trade||'');
  for(const d of pmTradeDefs()){
    if(!d.kw)continue;
    try{if(new RegExp(d.kw).test(s))return d.k}catch(e){}
  }
  return '';
}
function pmTechFor(t,d){
  const day=String(d||'').slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return '';
  const L=pmTechList(),k=pmTrade(t);
  const ok=x=>x&&x.from&&day>=String(x.from).slice(0,10)&&(!x.to||day<=String(x.to).slice(0,10))&&String(x.name||'').trim();
  if(k){const h=L.find(x=>x.trade===k&&ok(x));if(h)return h.name}
  const a=L.find(x=>x.trade==='كل'&&ok(x));if(a)return a.name;
  return '';
}
/* منفّذ التنفيذ: الاسم المختار للدفعة، أو فني التخصص حسب تاريخ التنفيذ، وإلا منفّذ البند في الخطة */
const pmBfBy=(t,d)=>{
  if(pmBf.tech==='name'){const n=String(pmBf.techName||'').trim();if(n)return n}
  if(PM_TECHS_ON){const n=pmTechFor(t,d);if(n)return n}
  if(t.executor==='شركة')return (pmVend(t.vendorId)||{}).name||'';
  return String(t.executor||'').trim();
};
/* تطبيق أسماء الفنيين على الدفعة المسجلة بالفعل (بتحسب لكل سطر بتاريخه) */
async function pmTechApply(){
  if(!PM_TECHS_ON){alert('أسماء الفنيين لسه مش مفعّلة');return}
  /* بيشتغل على كل التنفيذات المسجلة بأثر رجعي (أي دفعة)، وبيتخطى اللي اتعدّل بإيده */
  const rs=taskRuns.filter(r=>r.bf&&!r.byMan);
  if(!rs.length){alert('مفيش تنفيذات مسجلة بأثر رجعي — مفيش حاجة تتغيّر');return}
  if(!confirm('تطبيق أسماء الفنيين على '+rs.length+' تنفيذ مسجل بأثر رجعي؟ (بيتحدد لكل تنفيذ حسب تخصصه وتاريخه، والأسماء اللي كتبتها بإيدك مش هتتغيّر)'))return;
  let n=0,skip=0;
  window.NOLOG=true;
  for(let i=0;i<rs.length;i+=15){
    await Promise.all(rs.slice(i,i+15).map(r=>{
      const t=tasks.find(x=>x.id===r.taskId);
      const nm=t?pmTechFor(t,r.doneAt||r.due):'';
      if(!nm||r.by===nm){skip++;return Promise.resolve()}
      return db.collection('taskRuns').doc(r.id).update({by:nm}).then(()=>{r.by=nm;n++}).catch(()=>{});
    }));
  }
  window.NOLOG=false;
  pmBfAudit('تطبيق أسماء الفنيين','تحديث منفّذ '+n+' تنفيذ مسجل بأثر رجعي حسب التخصص والفترة'+(skip?' — اتخطى '+skip:''));
  toast('تم تحديث '+n+' تنفيذ بأسماء الفنيين ✓');render();
}
/* بنود الخطة النشطة اللي عليها الملء */
function pmBfTasks(){return tasks.filter(t=>t.active!==false&&t.status!=='موقوف')}
/* النموذج اللي البند بيتطبع فيه — بنفس قاعدة الطباعة (عائلة النظام + الدورية) */
function pmBfFormOf(t){
  try{
    const fam=ebtFamily(t.system);let f=pmfFormFor(fam,t.freq);
    if(!f&&fam==='حريق')f=pmfFormFire(t.freq);
    return f||null;
  }catch(e){return null}
}
/* كل النماذج اللي ليها بنود نشطة، بعدد بنودها */
function pmBfFormsList(){
  const m={},out=[];
  pmBfTasks().forEach(t=>{
    const f=pmBfFormOf(t),id=f?String(f.id):'';
    if(!m[id]){m[id]={id,name:f?String(f.name):'بدون نموذج',cad:f?String(pmFormCad(f)||f.cad||''):String(t.freq||''),code:f?String(pmFormCode(f)||f.code||''):'',n:0};out.push(m[id])}
    m[id].n++;
  });
  const rk=c=>{const i=FREQ.indexOf(String(c||''));return i<0?9:i};
  return out.sort((a,b)=>rk(a.cad)-rk(b.cad)||String(a.name).localeCompare(String(b.name),'ar'));
}
/* النطاق: كل النماذج، أو النماذج اللي علّم عليها بس */
function pmBfScope(){
  const all=pmBfTasks();
  if(pmBf.formsMode!=='pick')return all;
  const ch=Object.keys(pmBf.forms||{}).filter(k=>pmBf.forms[k]);
  if(!ch.length)return [];
  return all.filter(t=>{const f=pmBfFormOf(t);return ch.indexOf(f?String(f.id):'')>=0});
}
/* استحقاقات كل بند في الفترة من/إلى — بنفس دورية البند، ومتخطي اللي عنده تنفيذ مسجل في نفس الدورة */
function pmBfPlan(from,to,list){
  const f=String(from||pmBf.from||'').slice(0,10),g=String(to||pmBf.to||'').slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f)||!/^\d{4}-\d{2}-\d{2}$/.test(g)||f>g)return[];
  const done={};
  taskRuns.forEach(r=>{if(!r.taskId)return;const k=String(r.doneAt||r.due||'').slice(0,10);if(!k)return;(done[r.taskId]=done[r.taskId]||[]).push(k)});
  const out=[];
  (list||pmBfScope()).forEach(t=>{
    /* الملء بيبدأ دايماً من أول السنة (أو من تاريخ البداية المحدد) لكل بند */
    let d=f;
    const have=done[t.id]||[];
    let guard=0;
    while(d&&d<=g&&guard++<2000){
      const nd=pmNext(d,t.freq,t.everyN)||'';
      if(!have.some(x=>x>=d&&(!nd||x<nd)))out.push({t,d});
      d=nd;
    }
  });
  return out.sort((a,b)=>a.d.localeCompare(b.d)||String(a.t.code||'').localeCompare(String(b.t.code||'')));
}
/* ملخص الأرقام: تنفيذات، بنود، ولكل نظام */
function pmBfStats(plan){
  const sys={};
  plan.forEach(({t,d})=>{const k=String(t.system||'—');const s=sys[k]=sys[k]||{n:0,items:{},first:d,last:d};s.n++;s.items[t.id]=1;if(d<s.first)s.first=d;if(d>s.last)s.last=d});
  return{count:plan.length,items:new Set(plan.map(x=>x.t.id)).size,
    sys:Object.entries(sys).map(([k,v])=>({system:k,n:v.n,items:Object.keys(v.items).length,first:v.first,last:v.last})).sort((a,b)=>b.n-a.n)};
}
function pmBfAudit(action,label,ch){
  try{db.collection('auditLog').doc('a'+Date.now()+Math.random().toString(36).slice(2,6)).set({at:new Date().toISOString(),by:window.USER_EMAIL||'',col:'taskRuns',id:'',label:label,action:action,ch:ch||null})}catch(e){}
}
/* ================= النماذج الممتلئة — اللي اتنفذ فعلاً وجاهز للطباعة ================= */
let pmFl={m:0,y:0};
function pmFlCtx(){
  const n=new Date();
  if(!pmFl.m)pmFl.m=n.getMonth()+1;
  if(!pmFl.y)pmFl.y=(typeof pmYearGet==='function'?pmYearGet():n.getFullYear());
  return {m:pmFl.m,y:pmFl.y};
}
function pmFlSet(k,v){
  if(k==='m'&&+v)pmFl.m=+v;
  if(k==='y'&&+v){pmFl.y=+v;if(typeof pmYearSeed==='function')pmYearSeed(+v)}
  render();
}
/* كل نموذج وعدد تنفيذاته في الشهر المختار — النموذج «ممتلئ» لو عليه تنفيذ واحد على الأقل */
function pmFlRows(m,y){
  const ord={'يومي':0,'أسبوعي':1,'شهري':2,'سنوي':3};
  const pre=String(y)+'-'+String(m).padStart(2,'0');
  const R=(typeof taskRuns!=='undefined'&&taskRuns)?taskRuns:[];
  return pmYearForms().map(f=>{
    const ids=new Set(pmFormTasks(f).map(t=>t.id));
    const rs=R.filter(r=>ids.has(r.taskId)&&String(r.doneAt||'').slice(0,7)===pre);
    return {f,n:rs.length,last:rs.length?rs.map(r=>String(r.doneAt||'').slice(0,10)).sort().pop():'',cad:pmfCadOf(f)};
  }).sort((a,b)=>(ord[a.cad]==null?9:ord[a.cad])-(ord[b.cad]==null?9:ord[b.cad])
    ||String(a.f.fam||'').localeCompare(String(b.f.fam||''),'ar')
    ||String(a.f.name||'').localeCompare(String(b.f.name||''),'ar'));
}
function pmFlPrintOne(fid,m,y){pmfPreview(fid,m,y)}
function pmFlPrintMonth(m,y){
  const filled=pmFlRows(m,y).filter(x=>x.n>0);
  if(!filled.length){alert('مفيش نماذج ممتلئة في الشهر ده — سجل تنفيذ الأول.');return}
  const yr=String(y);
  const allRuns=(typeof taskRuns!=='undefined'&&taskRuns)?taskRuns.filter(r=>String(r.doneAt||'').slice(0,4)===yr):[];
  const html=filled.map(({f})=>{
    const perMonth=(f.layout==='daily'||f.layout==='weekly'||f.layout==='read');
    const ids=new Set(pmFormTasks(f).map(t=>t.id));
    const runs=perMonth?pmFormRuns(f,m,y):allRuns.filter(r=>ids.has(r.taskId));
    return pmfSheet(f,m,y,yr,runs).replace('class="prpage ebt"','class="prpage ebt '+((f.layout==='daily'||f.layout==='read')?'pp':'pl')+'"');
  }).join('');
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>النماذج الممتلئة — شهر ${MONTH_AR[m-1]} ${y}</b>
  <div class="msg">${filled.length} نموذج ممتلئ · ${(html.match(/class="prpage/g)||[]).length} صفحة — النماذج اللي عليها تنفيذ مسجل في الشهر ده بس، والخانات متعلّمة ✓ من التنفيذ.</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmDoPrintAll()">طباعة / حفظ PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages">${html}</div>`;
  document.body.appendChild(o);
  try{pmFitPages(true)}catch(e){}
}
function vPMFilled(){
  const {m,y}=pmFlCtx();
  const rows=pmFlRows(m,y),filled=rows.filter(x=>x.n>0);
  const body=rows.map(x=>`<tr>
    <td class="l">${esc(x.f.name)}</td>
    <td style="font-size:12px">${esc(x.cad||'')}</td>
    <td style="font-size:12px">${esc(x.f.fam||'')}</td>
    <td dir="ltr" style="font-size:11px">${esc(pmFormCode(x.f)||x.f.code||'')}</td>
    <td>${x.n?('<b>'+x.n+'</b>'):'<span class="msg">—</span>'}</td>
    <td dir="ltr" style="font-size:12px">${x.last?esc(x.last):'—'}</td>
    <td>${x.n?'<span class="s-ok">ممتلئ</span>':'<span class="msg">لسه فاضي</span>'}</td>
    <td>${x.n?`<button class="btn sm alt" onclick="pmFlPrintOne('${esc(x.f.id)}',${m},${y})">طباعة</button>`:''}</td></tr>`).join('');
  return `<div class="card"><b>النماذج الممتلئة — جاهزة للطباعة</b>
  <div class="msg">كل نموذج اتسجل عليه تنفيذ بيظهر هنا أوتوماتيك بعد ما تدوس «تم» في صفحة «هذا الأسبوع» — مفيش خطوة ترحيل. تختار الشهر والسنة، وتطبع نموذج واحد أو الشهر كله بالخانات المتعلّمة ✓.</div>
  <div class="row" style="margin-top:8px">
    <label>الشهر<select onchange="pmFlSet('m',this.value)">${MONTH_AR.map((x,i)=>`<option value="${i+1}" ${i+1===m?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
    <label>السنة<input type="number" min="2024" max="2100" value="${y}" style="width:110px" onchange="pmFlSet('y',this.value)"></label>
    <button class="btn" ${filled.length?'':'disabled'} onclick="pmFlPrintMonth(${m},${y})">طباعة نماذج الشهر الممتلئة (${pmfPageCount(filled)} صفحة)</button>
  </div>
  <div class="msg" style="margin-top:6px"><b>${filled.length}</b> نموذج ممتلئ من ${rows.length} في ${MONTH_AR[m-1]} ${y}${filled.some(x=>pmfSplit(x.f))?' · منهم '+filled.filter(x=>pmfSplit(x.f)).length+' نموذج بيتطبع على صفحتين':''}</div></div>
  <div class="card wrap"><table><tr>${['النموذج','الدورية','التخصص','الكود','تنفيذات الشهر','آخر تنفيذ','الحالة',''].map(h=>`<th>${h}</th>`).join('')}</tr>${body||'<tr><td colspan="8">مفيش نماذج معتمدة ليها بنود في الخطة</td></tr>'}</table></div>`;
}
/* ================= ملء تلقائي لنماذج مختارة (سنة كاملة بنموذج واحد) ================= */
let pmAf={form:'',year:0,res:'تم',tech:'auto',techName:''};
function pmAfForms(){return pmBfFormsList()}
function pmAfCtx(){
  const L=pmAfForms();
  const id=pmAf.form||((L[0]||{}).id||'');
  const f=L.find(x=>x.id===id)||L[0]||null;
  const y=+pmAf.year||(typeof pmYearGet==='function'?pmYearGet():new Date().getFullYear());
  return {f,y,L};
}
/* بنود النموذج = المهام النشطة اللي بتتطبع فيه (نفس قاعدة الطباعة) */
function pmAfTasks(fid){
  return pmBfTasks().filter(t=>{const f=pmBfFormOf(t);return !!(f&&String(f.id)===String(fid))});
}
/* التنفيذات الناقصة في السنة كلها: من ١ يناير لـ٣١ ديسمبر، وبس الاستحقاقات اللي ملهاش تنفيذ */
function pmAfPlan(){
  const {f,y}=pmAfCtx();
  if(!f)return [];
  return pmBfPlan(String(y)+'-01-01',String(y)+'-12-31',pmAfTasks(f.id));
}
const pmAfBy=(t,d)=>{
  if(pmAf.tech==='name'){const n=String(pmAf.techName||'').trim();if(n)return n}
  if(typeof PM_TECHS_ON!=='undefined'&&PM_TECHS_ON){const n=pmTechFor(t,d);if(n)return n}
  if(t.executor==='شركة')return (pmVend(t.vendorId)||{}).name||'';
  return String(t.executor||'').trim();
};
/* ---- التراجع عن الملء التلقائي: بيحذف تنفيذات الدفعة بالظبط، ويسيب أي تنفيذ اتعدل بإيده بعد الملء ---- */
function pmAfUndoInfo(){
  const u=settings.pmAfUndo||{};
  if(!u.batch||u.undoneAt)return null;
  const rs=taskRuns.filter(r=>r.bf===u.batch);
  if(!rs.length)return null;
  const edited=rs.filter(r=>r.man);
  return {u,rs,edited,del:rs.filter(r=>!r.man)};
}
async function pmAfUndo(){
  const x=pmAfUndoInfo();
  if(!x){alert('مفيش ملء تلقائي لسه ما اترجعش');return}
  const {u,del,edited}=x;
  if(!del.length){alert('كل تنفيذات الدفعة اتعدلت بإيدك بعد الملء، فمفيش حاجة تتحذف. لو عايز تشيلها احذفها من سجل التنفيذ.');return}
  const ok=confirm('تراجع عن الملء التلقائي؟\n\nهيتم حذف '+del.length+' تنفيذ اتسجلوا أوتوماتيك في نموذج «'+u.formName+'» لسنة '+u.y+' (الدفعة '+u.batch+').'
    +(edited.length?'\n\n'+edited.length+' تنفيذ من نفس الدفعة اتعدلوا بإيدك بعد الملء، وهيفضلوا زي ما هم.':'')
    +'\n\nالملء ده كان الوحيد اللي بيتشال؛ مفيش أي حاجة تانية بتتأثر. تكمل؟');
  if(!ok)return;
  window.NOLOG=true;
  for(let i=0;i<del.length;i+=15){
    await Promise.all(del.slice(i,i+15).map(r=>db.collection('taskRuns').doc(r.id).delete().catch(()=>{})));
  }
  window.NOLOG=false;
  const ids=new Set(del.map(r=>r.id));
  taskRuns=taskRuns.filter(r=>!ids.has(r.id));
  await saveSet('pmAfUndo',{...u,undoneAt:new Date().toISOString(),undoneBy:window.USER_EMAIL||'',undoneCount:del.length,keptCount:edited.length});
  pmBfAudit('تراجع عن ملء تلقائي','حذف '+del.length+' تنفيذ اتسجلوا بالملء التلقائي لنموذج «'+u.formName+'» سنة '+u.y+(edited.length?' — واتساب '+edited.length+' تنفيذ اتعدلوا بإيده':'')+' (الدفعة '+u.batch+')');
  toast('تم التراجع وحذف '+del.length+' تنفيذ');
  render();
}
function pmAfUndoCard(){
  const x=pmAfUndoInfo();
  if(!x)return '';
  const {u,del,edited}=x;
  return `<div class="card s-warn" style="margin-top:10px"><b>تراجع عن الملء التلقائي</b>
  <div class="msg">آخر ملء تلقائي: نموذج «${esc(u.formName)}» لسنة ${u.y} — ${u.count} تنفيذ${u.at?' بتاريخ '+fd(String(u.at).slice(0,10)):''}${u.by?' بواسطة '+esc(u.by):''}. لسه متسجل ${del.length} تنفيذ من الدفعة${edited.length?' + '+edited.length+' تنفيذ اتعدلوا بإيدك بعد الملء (هيفضلوا)':''}.</div>
  <div class="row" style="margin-top:8px"><button class="btn alt" style="background:#b42318;color:#fff" onclick="pmAfUndo()">تراجع عن الملء التلقائي (حذف ${del.length} تنفيذ)</button></div></div>`;
}
function vPMAutoFill(){
  const {f,y,L}=pmAfCtx();
  if(!f)return '<div class="card">مفيش نماذج ليها بنود نشطة في الخطة — استورد مهام الخطة الأول.</div>';
  const plan=pmAfPlan();
  const nT=new Set(plan.map(x=>x.t.id)).size;
  const items=pmAfTasks(f.id);
  const prev=plan.slice(0,120).map(({t,d})=>`<tr><td dir="ltr" style="white-space:nowrap;font-size:12px">${esc(d)}</td><td style="font-size:12px;white-space:nowrap">${esc(t.code||'')}</td><td class="l" style="font-size:12px">${esc(t.task||'')}</td><td style="font-size:11px">${esc(t.system||'')}</td><td style="font-size:12px">${esc(pmAfBy(t,d)||'—')}</td><td style="font-size:12px">${esc(pmAf.res)}</td></tr>`).join('');
  const techBox=pmAf.tech==='name'?`<label>اسم المنفّذ<input id="af_name" data-keep="1" value="${esc(pmAf.techName)}" onchange="pmAf.techName=this.value;render()"></label>`:'';
  return `<div class="card"><b>ملء تلقائي لنموذج — سنة كاملة</b>
  <div class="msg">اختار النموذج والسنة، والبرنامج بيسجل التنفيذ عند <b>كل استحقاق</b> في السنة دي مرة واحدة: من ١ يناير لـ٣١ ديسمبر، كل بند بدوريته (يومي أو أسبوعي أو شهري). اللي متسجل قبل كده مش بيتكرر، فلو دُست تاني مش هيكتب حاجة.</div>
  <div class="grid" style="margin-top:8px">
    <label style="flex:2 1 280px">النموذج<select onchange="pmAf.form=this.value;render()">${L.map(x=>`<option value="${esc(x.id)}" ${x.id===f.id?'selected':''}>${esc(x.name)} — ${esc(x.cad||'')}${x.code?' · '+esc(x.code):''}</option>`).join('')}</select></label>
    <label>السنة<input type="number" min="2024" max="2100" value="${y}" style="width:110px" onchange="pmAf.year=+this.value;if(typeof pmYearSeed==='function')pmYearSeed(+this.value);render()"></label>
    <label>النتيجة<select onchange="pmAf.res=this.value;render()">${['تم','تم بملاحظة'].map(x=>`<option ${pmAf.res===x?'selected':''}>${x}</option>`).join('')}</select></label>
    <label>المنفّذ<select onchange="pmAf.tech=this.value;render()"><option value="auto" ${pmAf.tech==='auto'?'selected':''}>حسب تخصص البند وتاريخه</option><option value="name" ${pmAf.tech==='name'?'selected':''}>اسم واحد لكل التنفيذات</option></select></label>
    ${techBox}
  </div>
  <div class="grid" style="margin-top:10px">
    <div class="k ${plan.length?'s-warn':'s-ok'}"><b>${plan.length}</b>تنفيذ هيتسجل</div>
    <div class="k"><b>${items.length}</b>بند في النموذج</div>
    <div class="k"><b>${nT}</b>بند ناقص</div>
    <div class="k"><b>${plan.length?fd(plan[0].d):'—'}</b>أول تاريخ</div>
    <div class="k"><b>${plan.length?fd(plan[plan.length-1].d):'—'}</b>آخر تاريخ</div>
  </div>
  ${plan.length?'':`<div class="card s-ok" style="margin-top:8px;padding:8px"><b>النموذج مليان بالفعل في ${y}</b><div class="msg">كل استحقاقات النموذج في السنة دي ليها تنفيذ مسجل — مفيش حاجة هتتكتب.</div></div>`}
  <div class="s-warn" style="padding:8px;border-radius:8px;margin-top:10px;font-size:13px">قبل أي كتابة بتتنزل نسخة احتياطية كاملة، وكل تنفيذ بيتسجل بتاريخ استحقاقه ومتعلم في السجل إنه <b>ملء تلقائي — دفعة واحدة</b>. النماذج اللي ملهاش بنود في الخطة مش بتظهر هنا، ونماذج «متابعة الخطة» بتتملي من تبويبها.</div>
  ${pmAfUndoCard()}
  <div class="row" style="margin-top:10px;justify-content:flex-end"><span class="msg" id="afp"></span><button class="btn" ${plan.length?'':'disabled'} onclick="pmAfRun()">${plan.length?'املا النموذج للسنة ('+plan.length+' تنفيذ)':'مفيش حاجة تتملي'}</button></div></div>
  ${plan.length?`<div class="card"><b>معاينة اللي هيتكتب</b><div class="msg">أول ${Math.min(120,plan.length)} سطر من ${plan.length} — تاريخ التنفيذ = تاريخ استحقاق البند.</div>
  <div class="wrap" style="max-height:300px;overflow:auto;border:1px solid var(--bd);border-radius:8px;margin-top:6px"><table><tr><th>تاريخ التنفيذ</th><th>الكود</th><th>البند</th><th>النظام</th><th>المنفّذ</th><th>النتيجة</th></tr>${prev}</table></div></div>`:''}`;
}
async function pmAfRun(){
  const {f,y}=pmAfCtx();
  if(!f){alert('اختار النموذج');return}
  const plan=pmAfPlan();
  if(!plan.length){alert('مفيش حاجة تتملي — النموذج مليان بالفعل في '+y);return}
  const res=pmAf.res||'تم';
  if(!confirm('هيتم تسجيل '+plan.length+' تنفيذ في نموذج «'+f.name+'» لسنة '+y+' كاملة ('+new Set(plan.map(x=>x.t.id)).size+' بند).\nهتنزل نسخة احتياطية الأول. تكمل؟'))return;
  try{
    const bd=bkData();
    dl('نسخة_احتياطية_قبل_ملء_تلقائي_'+ymd(new Date())+'.json',new Blob([JSON.stringify(bd)],{type:'application/json'}));
    try{localStorage.setItem('lastBackup',ymd(new Date()))}catch(e){}
  }catch(e){alert('مش هينفع نكمل من غير نسخة احتياطية: '+(e&&e.message||e));return}
  const batch='af'+Date.now();
  const note='⏪ ملء تلقائي — نموذج «'+f.name+'» لسنة '+y+' — دفعة واحدة';
  window.NOLOG=true;
  let done=0;
  for(let i=0;i<plan.length;i+=15){
    const part=plan.slice(i,i+15);
    await Promise.all(part.map(({t,d})=>{
      const rid='tr'+Date.now()+'-'+DEV+'-'+Math.random().toString(36).slice(2,6);
      const o={taskId:t.id,due:d,doneAt:d,by:pmAfBy(t,d),result:res,values:{},note,bf:batch,at:new Date().toISOString()};
      taskRuns.unshift({id:rid,...o});
      return db.collection('taskRuns').doc(rid).set(o).catch(()=>{});
    }));
    done+=part.length;
    const p=document.getElementById('afp');if(p)p.textContent='جاري التسجيل… '+done+' / '+plan.length;
  }
  window.NOLOG=false;
  pmBfAudit('ملء تلقائي لنموذج','ملء تلقائي: '+f.name+' لسنة '+y+' — '+plan.length+' تنفيذ ('+new Set(plan.map(x=>x.t.id)).size+' بند، نتيجة '+res+') — الدفعة '+batch);
  /* بنسجل الدفعة عشان يبقى فيه تراجع عنها بعد كده */
  await saveSet('pmAfUndo',{batch,formId:f.id,formName:f.name,y,count:plan.length,at:new Date().toISOString(),by:window.USER_EMAIL||'',undoneAt:''});
  toast('اتسجل '+plan.length+' تنفيذ في «'+f.name+'» ✓ — تقدر تتراجع من زرار «تراجع عن الملء التلقائي»');
  render();
}
/* ============ شاشة الفنيين: مين بيتكتب اسمه في النماذج وإمتى ============ */
function vPMTechs(){
  const L=pmTechList();
  const rows=L.map((x,i)=>`<tr><td class="l">${esc(pmTradeName(x.trade))}</td><td><b>${esc(x.name)}</b></td><td dir="ltr">${esc(String(x.from||'').slice(0,10)||'—')}</td><td dir="ltr">${esc(String(x.to||'').slice(0,10)||'مفتوح')}</td>
  <td><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap"><button class="btn sm alt" onclick="pmTechDlg(${i})">تعديل</button><button class="btn sm" style="background:#b42318" onclick="pmTechDel(${i})">حذف</button></div></td></tr>`).join('');
  return `<div class="card"><b>أسماء الفنيين في النماذج</b>
  <div class="msg">الاسم اللي بيتكتب في خانة «التوقيع» جوه النماذج، والفترة اللي بيتكتب فيها. الاسم بيتحدد <b>بتاريخ التنفيذ</b> مش بتاريخ الطباعة — يعني نموذج فيه تنفيذ يوم ١٠ مارس بيتطبع باسم الفني الساري في ١٠ مارس.</div>
  <div class="msg">«كل النماذج» بيشتغل لأي نموذج ملوش اسم خاص بتخصصه؛ والاسم الخاص بالتخصص بيغلبه. لو مفيش اسم ساري في التاريخ، الخانة بتطلع فاضية.</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmTechDlg(-1)">إضافة اسم فني</button><button class="btn alt" onclick="pmTab='week';render()">رجوع</button></div>
  <div class="wrap" style="margin-top:8px"><table><tr>${['النطاق','الاسم','من تاريخ','إلى تاريخ','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>${rows||'<tr><td colspan="5">مفيش أسماء مسجلة — النماذج هتطبع من غير اسم فني</td></tr>'}</table></div></div>`+pmSysCard();
}
/* ====== أنظمة الفنيين: عرض/تعديل/إضافة ====== */
function pmSysCard(){
  const L=pmTradeDefs();
  const cnt=k=>{try{return tasks.filter(t=>pmTrade(t)===k).length}catch(e){return 0}};
  const used=k=>{try{return pmTechList().filter(x=>x.trade===k).length}catch(e){return 0}};
  const rows=L.map((x,i)=>`<tr><td class="l"><b>${esc(x.name)}</b></td><td class="l" dir="ltr" style="font-size:11px;color:#555">${esc(x.kw||'—')}</td>
  <td>${cnt(x.k)}</td><td>${used(x.k)}</td>
  <td><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap"><button class="btn sm alt" onclick="pmSysDlg(${i})">تعديل</button><button class="btn sm" style="background:#b42318" onclick="pmSysDel(${i})">حذف</button></div></td></tr>`).join('');
  return `<div class="card" style="margin-top:8px"><b>أنظمة الفنيين</b>
  <div class="msg">دي الأسماء اللي بتظهر في «النطاق» وقت إضافة اسم فني. تقدر تعدّل الاسم أو الكلمات المفتاحية أو تضيف نظام جديد. تعديل الاسم بيغيّر اللي بيتعرض بس — أسماء الفنيين المسجلة والتنفيذات القديمة ما بتتأثرش.</div>
  <div class="msg">«الكلمات المفتاحية» هي اللي بتحدد أي مهمة تتبع النظام ده (بتتقارن باسم نظام المهمة). افصل بينها بـ <code>|</code>.</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmSysDlg(-1)">إضافة نظام</button><button class="btn alt" onclick="pmSysReset()">رجوع للأسماء الافتراضية</button></div>
  <div class="wrap" style="margin-top:8px"><table><tr>${['النظام','الكلمات المفتاحية','مهام تابعة','أسماء فنيين','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>${rows||'<tr><td colspan="5">مفيش أنظمة — دوس «إضافة نظام»</td></tr>'}</table></div></div>`;
}
function pmSysDlg(i){
  const L=pmTradeDefs();
  const e=(i>=0&&L[i])?L[i]:{k:'',name:'',kw:''};
  const old=document.getElementById('tsd');if(old)old.remove();
  const d=document.createElement('div');d.id='tsd';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:70;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card" style="max-width:560px;width:100%">
  <b>${i>=0?'تعديل نظام':'إضافة نظام'}</b>
  <div class="msg" style="margin:8px 0">اسم النظام زي ما هو في خطة المرافق، وكلمات مفتاحية تفصله بـ | (مثال: تكييف|تكيف|تبريد).</div>
  <div class="row" style="flex-wrap:wrap;gap:8px">
  <label>الاسم<input id="ts_n" value="${esc(e.name||'')}" data-keep="1"></label>
  <label>الكلمات المفتاحية<input id="ts_k" value="${esc(e.kw||'')}" data-keep="1" dir="ltr" style="min-width:240px"></label></div>
  <div class="row" style="margin-top:10px;justify-content:flex-end">
  <button class="btn" onclick="pmSysSave(${i})">حفظ</button>
  <button class="btn alt" onclick="document.getElementById('tsd').remove()">إلغاء</button></div></div>`;
  document.body.appendChild(d);
}
async function pmSysSave(i){
  const L=pmTradeDefs().slice();
  const name=document.getElementById('ts_n').value.trim();
  const kw=document.getElementById('ts_k').value.trim();
  if(!name){alert('اكتب اسم النظام');return}
  if(i>=0){
    L[i]=Object.assign({},L[i],{name:name,kw:kw});
  }else{
    const base='sys'+Date.now().toString(36);
    L.push({k:base,name:name,kw:kw});
  }
  await saveSet('pmTrades',{list:L});
  const d=document.getElementById('tsd');if(d)d.remove();
  toast('اتحفظ ✓');render();
}
async function pmSysDel(i){
  const L=pmTradeDefs().slice();
  const e=L[i];if(!e)return;
  const used=pmTechList().filter(x=>x.trade===e.k).length;
  if(used&&!confirm('النظام «'+e.name+'» مستخدم في '+used+' اسم فني. لو حذفته الأسماء دي هتفضل موجودة بس مش هتتربط بمهام. أكمل؟'))return;
  if(!used&&!confirm('حذف نظام «'+e.name+'»؟'))return;
  L.splice(i,1);
  await saveSet('pmTrades',{list:L});
  toast('اتحذف ✓');render();
}
async function pmSysReset(){
  if(!confirm('رجوع أسماء الأنظمة الافتراضية؟ (أي تعديل أو إضافة عملتها هيتشال)'))return;
  await saveSet('pmTrades',{list:[]});
  toast('رجعت للأسماء الافتراضية ✓');render();
}
function pmTechDlg(i){
  const L=pmTechList();
  const e=(i>=0&&L[i])?L[i]:{trade:'كل',name:'',from:pmToday(),to:''};
  const old=document.getElementById('tcd');if(old)old.remove();
  const d=document.createElement('div');d.id='tcd';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:70;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card" style="max-width:560px;width:100%">
  <b>${i>=0?'تعديل اسم فني':'إضافة اسم فني'}</b>
  <div class="msg" style="margin:8px 0">الاسم بيتكتب في خانة التوقيع في الفترة من/إلى. سيب «إلى» فاضي لو لسه شغال.</div>
  <div class="row" style="flex-wrap:wrap;gap:8px">
  <label>النطاق<select id="tc_t">${pmTradeOpts().map(o=>`<option value="${o[0]}" ${e.trade===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label>
  <label>الاسم<input id="tc_n" value="${esc(e.name||'')}" data-keep="1"></label>
  <label>من تاريخ<input id="tc_f" type="date" value="${esc(String(e.from||'').slice(0,10))}"></label>
  <label>إلى تاريخ<input id="tc_o" type="date" value="${esc(String(e.to||'').slice(0,10))}"></label></div>
  <div class="row" style="margin-top:10px;justify-content:flex-end">
  <button class="btn" onclick="pmTechSave(${i})">حفظ</button>
  ${i>=0?`<button class="btn alt" style="background:#b42318;color:#fff" onclick="pmTechDel(${i})">حذف</button>`:''}
  <button class="btn alt" onclick="document.getElementById('tcd').remove()">إلغاء</button></div></div>`;
  document.body.appendChild(d);
}
async function pmTechSave(i){
  const L=pmTechList().slice();
  const o={trade:document.getElementById('tc_t').value,name:document.getElementById('tc_n').value.trim(),from:document.getElementById('tc_f').value||pmToday(),to:document.getElementById('tc_o').value||''};
  if(!o.name){alert('اكتب اسم الفني');return}
  if(o.to&&o.to<o.from){alert('تاريخ النهاية قبل تاريخ البداية');return}
  if(i>=0)L[i]=o;else L.push(o);
  await saveSet('pmTechs',{list:L});
  const d=document.getElementById('tcd');if(d)d.remove();
  toast('اتحفظ ✓');render();
}
async function pmTechDel(i){
  const L=pmTechList().slice();
  if(!L[i])return;
  if(!confirm('حذف «'+L[i].name+'» من أسماء الفنيين؟'))return;
  L.splice(i,1);
  await saveSet('pmTechs',{list:L});
  const d=document.getElementById('tcd');if(d)d.remove();
  toast('اتحذف ✓');render();
}
/* ============ متابعة الخطة: تعليم الخانة واختيار الفني ============ */
let pmcF={form:'',year:''},pmcPick={},pmcScope='all';
function pmcForms(){
  let F=[];try{F=PM_FORMS||[]}catch(e){F=[]}
  return F.filter(f=>f.layout==='matrix'&&(f.group==='متابعة'||f.group==='خطة'));
}
function pmcForm(fid){return pmcForms().find(x=>x.id===fid)||null}
function pmcCur(){
  const L=pmcForms();
  const id=pmcF.form||((L.find(f=>f.group==='متابعة')||L[0]||{}).id||'');
  const f=pmcForm(id)||L[0]||null;
  return {f,y:+pmcF.year||new Date().getFullYear(),L};
}
function vPMCells(){
  const {f,y,L}=pmcCur();
  if(!f)return '<div class="card">مفيش نماذج متابعة مسجلة</div>';
  const rows=(f.rows||[]);
  const body=rows.map((r,ri)=>{
    if(r&&typeof r==='object'&&r.h)return `<tr><td colspan="13" style="background:#eef2f6;font-weight:700;text-align:right;padding:5px 8px">${esc(r.h)}</td></tr>`;
    return `<tr><td class="l" style="font-size:12px">${esc(r)}</td>${MX_MONTHS.map((c,mi)=>{
      const cell=pmCellGet(f.id,String(r),y,mi+1);
      return `<td style="padding:2px"><button class="btn sm ${cell?'':'alt'}" style="min-width:36px;padding:5px 2px;font-size:11px" onclick="pmCellDlg(${ri},${mi+1})">${cell?'✓':(f.group==='متابعة'?'○':'●')}</button></td>`;
    }).join('')}</tr>`;
  }).join('');
  const cnt=((typeof pmCells!=='undefined'&&pmCells)?pmCells:[]).filter(c=>c.formId===f.id&&+c.year===y).length;
  return `<div class="card"><b>متابعة الخطة — علّم الخانة</b>
  <div class="msg">دوس على أي خانة (بند × شهر) وعلّمها منفّذة ✓ — من غير اسم فني. ونفس الخانة تقدر تشيل منها العلامة.</div>
  <div class="grid" style="margin-top:8px">
   <label>النموذج<select onchange="pmcF.form=this.value;render()">${L.map(x=>`<option value="${esc(x.id)}" ${x.id===f.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
   <label>السنة<input type="number" min="2024" max="2100" value="${y}" onchange="pmcF.year=this.value;render()"></label>
   <div class="k"><b>${cnt}</b>خانة معلّمة</div></div>
  <div class="row" style="margin-top:8px"><button class="btn alt" onclick="pmcPrint()">معاينة وطباعة المصفوفة</button></div>
  ${pmcBulkCard(f,y)}
  <div class="wrap" style="margin-top:8px;overflow-x:auto"><table style="min-width:920px"><tr><th style="width:24%">البند / المكان</th>${MX_MONTHS.map(c=>`<th style="font-size:10px">${esc(c)}</th>`).join('')}</tr>${body}</table></div></div>`;
}
function pmcBulkCard(f,y){
  const mOpts=(sel)=>Array.from({length:12},(_,i)=>`<option value="${i+1}" ${sel===i+1?'selected':''}>${MX_MONTHS[i]}</option>`).join('');
  const dataRows=(f.rows||[]).map((r,i)=>({r,i})).filter(x=>!(x.r&&typeof x.r==='object'&&x.r.h));
  const list=pmcScope==='pick'?`<div class="wrap" style="max-height:220px;overflow:auto;border:1px solid var(--bd);border-radius:8px;margin-top:6px"><table><tr><th>الصف</th><th>يتعلّم</th></tr>${dataRows.map(x=>`<tr><td class="l">${esc(String(x.r))}</td><td><input type="checkbox" ${pmcPick[x.i]?'checked':''} onchange="pmcPick[${x.i}]=this.checked"></td></tr>`).join('')}</table></div>`:'';
  const hasBatch=((typeof pmCells!=='undefined'&&pmCells)?pmCells:[]).some(c=>c.formId===f.id&&+c.year===y&&c.batch);
  return `<div class="card" style="margin-top:8px"><b>تعبئة دفعة واحدة</b>
  <div class="msg">تعلّم كل الخانات في نطاق تحدده من غير ما تدوس خانة خانة. التعليم اليدوي زي ما هو.</div>
  <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:6px">
   <label>من شهر<select id="pbc_f">${mOpts(1)}</select></label>
   <label>إلى شهر<select id="pbc_t">${mOpts(12)}</select></label>
   <label>الصفوف<select id="pbc_s" onchange="pmcScope=this.value;render()"><option value="all" ${pmcScope==='all'?'selected':''}>كل البنود</option><option value="pick" ${pmcScope==='pick'?'selected':''}>صفوف محددة</option></select></label>
  </div>${list}
  <div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn" onclick="pmcBulk()">علّم الخانات</button>
  ${hasBatch?`<button class="btn alt" style="background:#b42318;color:#fff" onclick="pmcBulkUndo()">تراجع عن آخر تعبئة</button>`:''}</div></div>`;
}
async function pmcBulk(){
  const {f,y}=pmcCur();if(!f)return;
  const g=id=>{const e=document.getElementById(id);return e?e.value:''};
  let a=+g('pbc_f')||1,b=+g('pbc_t')||12;if(a>b){const t=a;a=b;b=t}
  const scope=g('pbc_s')||'all';
  const rows=(f.rows||[]).map((r,i)=>({r,i})).filter(x=>!(x.r&&typeof x.r==='object'&&x.r.h));
  const sel=scope==='all'?rows:rows.filter(x=>pmcPick[x.i]);
  if(!sel.length){alert('اختار صف واحد على الأقل');return}
  const todo=[];
  sel.forEach(x=>{for(let m=a;m<=b;m++){const id=pmCellId(f.id,String(x.r),y,m);if(!pmCells.some(c=>c.id===id))todo.push({id,row:String(x.r),m})}});
  if(!todo.length){alert('كل الخانات في النطاق معلّمة بالفعل');return}
  if(!confirm('تعلّم '+todo.length+' خانة في «'+f.name+'» من '+MX_MONTHS[a-1]+' لـ'+MX_MONTHS[b-1]+' '+y+'؟'))return;
  if(typeof pmCells==='undefined')pmCells=[];
  const batch='b'+Date.now();
  for(let i=0;i<todo.length;i+=15){
    await Promise.all(todo.slice(i,i+15).map(c=>{
      const o={formId:f.id,fam:f.fam||'',row:c.row,year:+y,month:c.m,at:new Date().toISOString(),bulk:true,batch};
      return db.collection('pmCells').doc(c.id).set(o).then(()=>{const k=pmCells.findIndex(z=>z.id===c.id);if(k>=0)pmCells[k]={id:c.id,...o};else pmCells.push({id:c.id,...o})}).catch(()=>{});
    }));
  }
  toast('اتعلّمت '+todo.length+' خانة ✓');render();
}
async function pmcBulkUndo(){
  const {f,y}=pmcCur();if(!f)return;
  const mine=pmCells.filter(c=>c.formId===f.id&&+c.year===y&&c.batch);
  if(!mine.length){alert('مفيش تعبئة جماعية في النموذج والسنة دول');return}
  const last=mine.map(c=>c.batch).sort().pop();
  const del=mine.filter(c=>c.batch===last);
  if(!confirm('تراجع عن تعبئة '+del.length+' خانة (آخر دفعة)؟'))return;
  for(let i=0;i<del.length;i+=15){await Promise.all(del.slice(i,i+15).map(c=>db.collection('pmCells').doc(c.id).delete().catch(()=>{})))}
  for(const c of del){const k=pmCells.findIndex(z=>z.id===c.id);if(k>=0)pmCells.splice(k,1)}
  toast('اترجع عن '+del.length+' خانة ✓');render();
}
function pmcPrint(){const {f,y}=pmcCur();if(f)pmfPreview(f.id,12,y)}
function pmCellDlg(ri,month){
  const {f,y}=pmcCur();if(!f)return;
  const row=(f.rows||[])[ri];if(row==null)return;
  const cell=pmCellGet(f.id,String(row),y,month);
  const old=document.getElementById('pcd');if(old)old.remove();
  const d=document.createElement('div');d.id='pcd';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:72;display:flex;align-items:center;justify-content:center;padding:14px';
  d.innerHTML=`<div class="card" style="max-width:470px;width:100%">
   <b>${esc(String(row))} — ${esc(MX_MONTHS[month-1])} ${y}</b>
   <div class="msg" style="margin:8px 0">الخانة بتتعلّم ✓ من غير اسم فني.</div>
   <div class="row" style="margin-top:10px;justify-content:flex-end;flex-wrap:wrap">
    <button class="btn" onclick="pmCellSave(${ri},${month})">تم التنفيذ ✓</button>
    ${cell?`<button class="btn alt" style="background:#b42318;color:#fff" onclick="pmCellDel(${ri},${month})">إزالة العلامة</button>`:''}
    <button class="btn alt" onclick="document.getElementById('pcd').remove()">إلغاء</button></div></div>`;
  document.body.appendChild(d);
}
async function pmCellSave(ri,month){
  const {f,y}=pmcCur();if(!f)return;
  const row=(f.rows||[])[ri];if(row==null)return;
  const id=pmCellId(f.id,String(row),y,month);
  const o={formId:f.id,fam:f.fam||'',row:String(row),year:+y,month:+month,at:new Date().toISOString(),byUser:true};
  await db.collection('pmCells').doc(id).set(o);
  if(typeof pmCells==='undefined')pmCells=[];
  const i=pmCells.findIndex(c=>c.id===id);if(i>=0)pmCells[i]={id,...o};else pmCells.push({id,...o});
  const d=document.getElementById('pcd');if(d)d.remove();toast('اتعلّمت ✓');render();
}
async function pmCellDel(ri,month){
  const {f,y}=pmcCur();if(!f)return;
  const row=(f.rows||[])[ri];if(row==null)return;
  const id=pmCellId(f.id,String(row),y,month);
  await db.collection('pmCells').doc(id).delete();
  if(typeof pmCells!=='undefined'){const i=pmCells.findIndex(c=>c.id===id);if(i>=0)pmCells.splice(i,1)}
  const d=document.getElementById('pcd');if(d)d.remove();toast('اتشالت ✓');render();
}
/* ====== شاشة الملء: الفترة + النطاق + النتيجة + المنفّذ + معاينة قبل أي كتابة ====== */
function pmBfRead(){
  const g=id=>{const e=document.getElementById(id);return e?e.value:null};
  const f=g('bf_from');if(f!==null)pmBf.from=f;
  const t=g('bf_to');if(t!==null)pmBf.to=t;
  const r=g('bf_res');if(r)pmBf.res=r;
  const h=g('bf_tech');if(h)pmBf.tech=h;
  const n=g('bf_name');if(n!==null)pmBf.techName=n;
  const no=g('bf_note');if(no!==null)pmBf.note=no;
  const l=document.getElementById('bf_list');if(l)pmBf.scroll=l.scrollTop;
}
function pmBfRedraw(){pmBfRead();const d=document.getElementById('mdb');if(d)d.remove();pmBfDlg()}
function pmBfQuick(k){
  pmBfRead();
  const t=pmToday(),y=+pmBf.year||new Date().getFullYear();
  if(k==='yearStart')pmBf.from=PM_BF_FROM(y);
  else if(k==='monthStart')pmBf.from=t.slice(0,8)+'01';
  else if(k==='today')pmBf.to=t;
  else if(k==='yearEnd')pmBf.to=y+'-12-31';
  const d=document.getElementById('mdb');if(d)d.remove();pmBfDlg();
}
function pmBfSetMode(m){
  pmBfRead();pmBf.formsMode=(m==='pick'?'pick':'all');
  const d=document.getElementById('mdb');if(d)d.remove();pmBfDlg();
}
function pmBfAllForms(on){
  pmBfRead();pmBf.formsMode='pick';
  pmBfFormsList().forEach(x=>{pmBf.forms[x.id]=!!on});
  const d=document.getElementById('mdb');if(d)d.remove();pmBfDlg();
}
function pmBfDlg(){
  if(!(window.isAdminEmail&&window.isAdminEmail(window.USER_EMAIL))){alert('الملء الجماعي متاح لحساب مدير الصيانة بس');return}
  pmBfDefaults();
  const plan=pmBfPlan(),st=pmBfStats(plan);
  const planAll=pmBfPlan(pmBf.from,pmBf.to,pmBfTasks());
  const okD=/^\d{4}-\d{2}-\d{2}$/.test(pmBf.from)&&/^\d{4}-\d{2}-\d{2}$/.test(pmBf.to)&&pmBf.from<=pmBf.to;
  const pick=pmBf.formsMode==='pick';
  const picked=Object.keys(pmBf.forms||{}).filter(k=>pmBf.forms[k]);
  const FL=pmBfFormsList();
  const fcnt={};planAll.forEach(x=>{const f=pmBfFormOf(x.t),k=f?String(f.id):'';fcnt[k]=(fcnt[k]||0)+1});
  const frows=FL.map(x=>`<tr><td class="l" style="font-size:12px">${esc(x.name)}</td><td style="font-size:11px">${esc(x.cad||'—')}</td><td dir="ltr" style="font-size:11px">${esc(x.code||'—')}</td><td>${x.n}</td><td><b>${fcnt[x.id]||0}</b></td><td>${pick?`<input type="checkbox" data-f="${esc(x.id)}" ${pmBf.forms[x.id]?'checked':''} onchange="pmBf.forms[this.dataset.f]=this.checked;pmBfRedraw()">`:'<span class="msg">—</span>'}</td></tr>`).join('');
  const nForms=new Set(plan.map(x=>{const f=pmBfFormOf(x.t);return f?String(f.id):''})).size;
  const prev=plan.slice(0,200).map(({t,d})=>{const f=pmBfFormOf(t);return `<tr><td dir="ltr" style="white-space:nowrap;font-size:12px">${esc(d)}</td><td style="font-size:12px;white-space:nowrap">${esc(t.code||'')}</td><td class="l" style="font-size:12px">${esc(t.task||'')}</td><td style="font-size:12px">${esc(t.system||'')}</td><td style="font-size:11px">${esc(f?String(f.name):'—')}</td><td style="font-size:12px">${esc(pmBfBy(t,d)||'—')}</td><td style="font-size:12px">${esc(pmBf.res)}</td></tr>`}).join('');
  const techSel=pmBf.tech==='name'
    ? `<label>اسم المنفّذ<input id="bf_name" data-keep="1" value="${esc(pmBf.techName)}" placeholder="اكتب اسم الفني" onchange="pmBf.techName=this.value"></label>`
    : '';
  const years=(()=>{const cur=new Date().getFullYear(),y0=+pmBf.year||cur,L=[];for(let y=cur-2;y<=cur+2;y++)L.push(y);if(!L.includes(y0))L.push(y0);return L})();
  const scopeTxt=pick?(picked.length?('نماذج مختارة: '+picked.map(k=>{const f=FL.find(x=>x.id===k);return f?String(f.name):k}).join('، ')):'مفيش نماذج مختارة'):'كل النماذج';
  const d=document.createElement('div');d.id='mdb';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:70;overflow:auto;padding:14px';
  d.innerHTML=`<div class="card" style="max-width:940px;margin:10px auto">
  <b>ملء الخطة كمنفّذة (بأثر رجعي)</b>
  <div class="msg" style="margin:6px 0">حدّد <b>تاريخ الملء</b> اللي انت عايزه (من تاريخ → إلى تاريخ)، واختار <b>كل النماذج</b> أو <b>نماذج معيّنة</b> من الجدول. كل بند بيتسجل عند استحقاقه بدورية نفسه جوه الفترة، والاستحقاق اللي عنده تنفيذ مسجل في نفس الدورة بيتخطى.</div>

  <b style="display:block;margin-top:10px">تاريخ الملء</b>
  <div class="grid" style="margin-top:6px">
    <label>من تاريخ<input id="bf_from" type="date" value="${esc(pmBf.from)}" onchange="pmBf.from=this.value;pmBfRedraw()"></label>
    <label>إلى تاريخ<input id="bf_to" type="date" value="${esc(pmBf.to)}" onchange="pmBf.to=this.value;pmBfRedraw()"></label>
    <label>السنة<select id="bf_year" onchange="pmBfSetYear(this.value)">${years.map(y=>`<option value="${y}" ${y===+pmBf.year?'selected':''}>${y}</option>`).join('')}</select></label>
  </div>
  <div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">
    <button class="btn sm alt" onclick="pmBfQuick('yearStart')">من أول السنة</button>
    <button class="btn sm alt" onclick="pmBfQuick('monthStart')">من أول الشهر</button>
    <button class="btn sm alt" onclick="pmBfQuick('today')">لحد النهاردة</button>
    <button class="btn sm alt" onclick="pmBfQuick('yearEnd')">لحد آخر السنة</button>
  </div>
  ${okD?'':`<div class="s-bad" style="padding:8px;border-radius:8px;margin-top:8px;font-size:13px">تاريخ النهاية لازم يكون بعد تاريخ البداية.</div>`}

  <b style="display:block;margin-top:12px">النماذج اللي هتتملي</b>
  <div class="row" style="gap:6px;margin-top:4px;flex-wrap:wrap">
    <button class="btn sm ${pick?'alt':''}" onclick="pmBfSetMode('all')">كل النماذج</button>
    <button class="btn sm ${pick?'':'alt'}" onclick="pmBfSetMode('pick')">نماذج معيّنة</button>
    ${pick?`<button class="btn sm alt" onclick="pmBfAllForms(true)">تحديد الكل</button><button class="btn sm alt" onclick="pmBfAllForms(false)">مسح التحديد</button>`:''}
  </div>
  <div class="msg" style="margin-top:4px">النطاق الحالي: <b>${esc(scopeTxt)}</b></div>
  ${pick&&!picked.length?`<div class="s-warn" style="padding:8px;border-radius:8px;margin-top:6px;font-size:13px">علّم على نموذج واحد على الأقل من الجدول تحت.</div>`:''}
  <div class="wrap" style="margin-top:6px;max-height:230px;overflow:auto"><table><tr><th>النموذج</th><th>الدورية</th><th>الكود</th><th>بنود</th><th>تنفيذات في الفترة</th><th>اختيار</th></tr>${frows||'<tr><td colspan="6">مفيش بنود نشطة</td></tr>'}</table></div>

  <div class="grid" style="margin-top:10px">
    <label>النتيجة<select id="bf_res" onchange="pmBf.res=this.value;pmBfRedraw()">
      <option ${pmBf.res==='تم'?'selected':''}>تم</option>
      <option ${pmBf.res==='تم بملاحظة'?'selected':''}>تم بملاحظة</option>
      <option ${pmBf.res==='لم يتم'?'selected':''}>لم يتم</option>
    </select></label>
    <label>المنفّذ<select id="bf_tech" onchange="pmBf.tech=this.value;pmBfRedraw()">
      <option value="auto" ${pmBf.tech==='auto'?'selected':''}>حسب تخصص البند وتاريخه</option>
      <option value="name" ${pmBf.tech==='name'?'selected':''}>اسم واحد لكل التنفيذات</option>
    </select></label>
    ${techSel}
  </div>
  <label style="margin-top:10px">ملاحظة تتحط على كل تنفيذ (اختياري)<input style="width:100%" id="bf_note" data-keep="1" value="${esc(pmBf.note)}" onchange="pmBf.note=this.value"></label>

  <div class="grid" style="margin-top:10px">
    <div class="k"><b>${st.count}</b>تنفيذ هيتسجل</div>
    <div class="k"><b>${st.items}</b>بند داخل الملء</div>
    <div class="k"><b>${nForms}</b>نموذج</div>
    <div class="k"><b>${plan.length?fd(plan[0].d):'—'}</b>أول تاريخ</div>
    <div class="k"><b>${plan.length?fd(plan[plan.length-1].d):'—'}</b>آخر تاريخ</div>
  </div>
  ${pmBf.res==='لم يتم'?`<div class="s-warn" style="padding:8px;border-radius:8px;margin-top:8px;font-size:13px">النتيجة «لم يتم» مش بتتحسب كإنجاز، فالبند هيفضل مستحق.</div>`:''}
  ${st.count>3000?`<div class="s-warn" style="padding:8px;border-radius:8px;margin-top:8px;font-size:13px">العدد كبير (${st.count}). التسجيل بيمشي على دفعات والنسخة الاحتياطية بتتنزل الأول.</div>`:''}

  <b style="display:block;margin-top:12px">معاينة اللي هيتكتب</b>
  <div class="msg">أول ${Math.min(200,plan.length)} سطر من ${st.count} — تاريخ التنفيذ = تاريخ استحقاق البند.</div>
  <div class="wrap" style="max-height:260px;overflow:auto;border:1px solid var(--bd);border-radius:8px;margin-top:6px">
  <table><tr><th>تاريخ التنفيذ</th><th>الكود</th><th>البند</th><th>النظام</th><th>النموذج</th><th>المنفّذ</th><th>النتيجة</th></tr>${prev||'<tr><td colspan="7">مفيش تنفيذات في الفترة أو النطاق المختار</td></tr>'}</table></div>

  <div class="s-warn" style="padding:8px;border-radius:8px;margin-top:10px;font-size:13px">كل تنفيذ هيترقّم في السجل بأنه <b>تسجيل بأثر رجعي — دفعة واحدة</b>، وقبل أي كتابة بتتنزل نسخة احتياطية كاملة، وتقدر تتراجع عن الدفعة كلها.</div>
  <div class="row" style="margin-top:10px;justify-content:flex-end;flex-wrap:wrap">
    <button class="btn" ${st.count?'':'disabled'} onclick="pmBfRun()">${st.count?'تسجيل '+st.count+' تنفيذ':'مفيش حاجة تتسجل'}</button>
    <button class="btn alt" onclick="document.getElementById('mdb').remove()">إلغاء</button>
  </div></div>`;
  document.body.appendChild(d);
}

async function pmBfRun(){
  pmBfRead();
  const plan=pmBfPlan();
  if(!plan.length){alert('مفيش تنفيذات ناقصة في الفترة دي');return}
  /* ١) نسخة احتياطية قبل أي كتابة */
  try{
    const bd=bkData();
    dl('نسخة_احتياطية_قبل_ملء_الخطة_'+ymd(new Date())+'.json',new Blob([JSON.stringify(bd)],{type:'application/json'}));
    try{localStorage.setItem('lastBackup',ymd(new Date()))}catch(e){}
  }catch(e){alert('مش هينفع نكمل من غير نسخة احتياطية: '+(e&&e.message||e));return}
  const batch='bf'+Date.now();
  const res=pmBf.res||'تم';
  const pickNow=pmBf.formsMode==='pick';
  const pickNames=Object.keys(pmBf.forms||{}).filter(k=>pmBf.forms[k]).map(k=>{const f=pmBfFormsList().find(x=>x.id===k);return f?String(f.name):k});
  const scopeTxt=pickNow?('نماذج مختارة ('+pickNames.length+'): '+pickNames.slice(0,4).join('، ')+(pickNames.length>4?' وغيرها':'')):'كل النماذج';
  const note='⏪ تسجيل بأثر رجعي — دفعة واحدة (ملء الخطة من '+pmBf.from+' إلى '+pmBf.to+' — '+scopeTxt+')'+(String(pmBf.note||'').trim()?' — '+String(pmBf.note).trim():'');
  const box=document.getElementById('mdb');
  if(box){const r=box.querySelector('.row:last-of-type');if(r)r.innerHTML='<span class="msg" id="bfp">جاري التسجيل… 0 / '+plan.length+'</span>'}
  let done=0;
  const CH=15;
  window.NOLOG=true;   /* سطر واحد في سجل التعديلات للدفعة كلها بدل مئات السطور */
  for(let i=0;i<plan.length;i+=CH){
    const part=plan.slice(i,i+CH);
    await Promise.all(part.map(({t,d})=>{
      const rid='tr'+Date.now()+'-'+DEV+'-'+Math.random().toString(36).slice(2,6);
      const o={taskId:t.id,due:d,doneAt:d,by:pmBfBy(t,d),result:res,values:{},note,bf:batch,at:new Date().toISOString()};
      taskRuns.unshift({id:rid,...o});
      return db.collection('taskRuns').doc(rid).set(o).catch(()=>{});
    }));
    done+=part.length;
    const p=document.getElementById('bfp');if(p)p.textContent='جاري التسجيل… '+done+' / '+plan.length;
  }
  window.NOLOG=false;
  const rec={batch,from:pmBf.from,to:pmBf.to,count:plan.length,tasks:new Set(plan.map(x=>x.t.id)).size,result:res,tech:pmBf.tech==='name'?String(pmBf.techName||'').trim():'auto',formsMode:pmBf.formsMode,forms:pickNow?pickNames:[],at:new Date().toISOString(),by:window.USER_EMAIL||''};
  await saveSet('pmBackfill',rec);
  const hist=pmBfBatches();hist.push(rec);
  await saveSet('pmBackfills',{list:hist.slice(-40)});
  pmBfAudit('ملء بأثر رجعي','ملء الخطة كمنفّذة: '+plan.length+' تنفيذ من '+pmBf.from+' إلى '+pmBf.to+' ('+rec.tasks+' بند، '+scopeTxt+'، نتيجة '+res+') — الدفعة '+batch);
  const b=document.getElementById('mdb');if(b)b.remove();
  toast('تم تسجيل '+plan.length+' تنفيذ ✓');render();
}
async function pmBfUndo(){
  const L=pmBfBatches();
  const bf=L[L.length-1]||null;
  if(!bf||!bf.batch){alert('مفيش ملء مسجل');return}
  const rs=taskRuns.filter(r=>r.bf===bf.batch);
  if(!confirm('تراجع عن آخر دفعة ملء: هيتم حذف '+rs.length+' تنفيذ اتسجلوا ('+fd(bf.from)+' → '+fd(bf.to)+')؟\nالتنفيذات اللي كانت مسجلة قبل كده مش هتتأثر.'))return;
  window.NOLOG=true;
  for(let i=0;i<rs.length;i+=15){
    await Promise.all(rs.slice(i,i+15).map(r=>db.collection('taskRuns').doc(r.id).delete().catch(()=>{})));
  }
  window.NOLOG=false;
  const ids=new Set(rs.map(r=>r.id));
  taskRuns=taskRuns.filter(r=>!ids.has(r.id));
  L.pop();
  await saveSet('pmBackfills',{list:L});
  const last=L[L.length-1]||{batch:'',from:'',to:'',count:0,tasks:0};
  await saveSet('pmBackfill',{...last,undoneAt:new Date().toISOString(),undoneBy:window.USER_EMAIL||''});
  pmBfAudit('تراجع عن ملء بأثر رجعي','حذف '+rs.length+' تنفيذ اتسجلوا بأثر رجعي للفترة '+bf.from+' → '+bf.to+' (الدفعة '+bf.batch+')');
  toast('تم التراجع وحذف '+rs.length+' تنفيذ');render();
}
function pmBfCard(){
  if(!(window.isAdminEmail&&window.isAdminEmail(window.USER_EMAIL)))return '';
  const L=pmBfBatches(),bf=L[L.length-1]||null;
  const live=bf&&bf.batch;
  if(live){
    const n=taskRuns.filter(r=>r.bf===bf.batch).length;
    return `<div class="card"><b>ملء الخطة كمنفّذة — مسجل</b><div class="msg">آخر دفعة: ${n} تنفيذ بأثر رجعي للفترة ${fd(bf.from)} → ${fd(bf.to)} بتاريخ ${fd(String(bf.at||'').slice(0,10))}${bf.by?' بواسطة '+esc(bf.by):''}${bf.result?' · النتيجة '+esc(bf.result):''}${bf.forms&&bf.forms.length?' · النماذج: '+esc(bf.forms.slice(0,3).join('، '))+(bf.forms.length>3?' وغيرها':''):' · كل النماذج'}. كل تنفيذ منها متعلم في السجل إنه «تسجيل بأثر رجعي — دفعة واحدة».</div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn alt" onclick="pmBfYearDlg()">ملء فترة تانية</button>${PM_TECHS_ON?'<button class="btn alt" onclick="pmTechApply()">تطبيق أسماء الفنيين على التنفيذات دي</button>':''}<button class="btn alt" style="background:#b42318;color:#fff" onclick="pmBfUndo()">تراجع عن آخر دفعة (حذف ${n} تنفيذ)</button></div></div>`;
  }
  return `<div class="card"><b>ملء الخطة كمنفّذة (بأثر رجعي)</b><div class="msg">تسجيل بنود الخطة كمنفّذة في تاريخ تختاره أنت (من تاريخ → إلى تاريخ)، مع اختيار كل النماذج أو نماذج معيّنة، والنتيجة والمنفّذ. بتاخد نسخة احتياطية الأول وبتوريك معاينة كل سطر قبل أي كتابة، وتقدر تتراجع عن الدفعة كلها.</div>
  <div class="row" style="margin-top:8px"><button class="btn alt" onclick="pmBfYearDlg()">فتح شاشة الملء</button></div></div>`;
}
function pmHistory(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const rs=taskRuns.filter(r=>r.taskId===id).sort((a,b)=>String(b.doneAt||'').localeCompare(String(a.doneAt||'')));
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:820px;margin:16px auto"><b>سجل تنفيذ ${esc(t.code||'')} – ${esc(t.task)}</b>
  <div class="wrap" style="margin-top:8px"><table><tr>${['الاستحقاق','التاريخ','المنفّذ','النتيجة','القيم','ملاحظات','مرفقات','المصدر','تصحيح'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${rs.map(r=>`<tr><td>${fd(r.due)}</td><td>${fd(r.doneAt)}</td><td>${esc(r.by||'')}</td><td class="${r.result==='تم'?'s-ok':r.result==='لم يتم'?'s-bad':'s-warn'}">${esc(r.result||'')}</td><td class="l">${Object.entries(r.values||{}).map(([k,v])=>esc(k)+': '+esc(v)).join(' · ')}</td><td class="l">${esc(r.note||'')}${r.water?'<div class="msg">تحليل: '+esc(r.water.test)+' – '+esc(r.water.lab||'')+'</div>':''}</td><td>${(r.attachments||[]).length||''}</td><td>${r.man?'<span class="s-warn">معدّل يدويًا</span>':r.bf?'من دفعة الملء':'مسجل بنفسه'}</td><td><button class="btn alt" style="padding:2px 6px;font-size:11px" onclick="pmRunFix('${r.id}')">تعديل التاريخ</button></td></tr>`).join('')||'<tr><td colspan="9">لا يوجد تنفيذ مسجل</td></tr>'}</table></div>
  <div class="row" style="margin-top:8px"><button class="btn alt" onclick="closeEdit()">إغلاق</button></div></div>`;
  document.body.appendChild(d);
}
/* ================= تصحيح تنفيذ واحد بإيده (تاريخ من الورقة) ================= */
function pmRunFix(rid){
  const r=taskRuns.find(x=>x.id===rid);if(!r)return;
  const t=tasks.find(x=>x.id===r.taskId)||{};
  const old=document.getElementById('mdf');if(old)old.remove();
  const d=document.createElement('div');d.id='mdf';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:80;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card" style="max-width:540px;width:100%">
   <b>تصحيح تنفيذ – ${esc(t.code||'')} ${esc(t.task||'')}</b>
   <div class="msg">الاستحقاق: ${fd(r.due)} · المسجّل حاليًا: ${fd(r.doneAt)} · ${esc(r.by||'')}${r.bf?' · من دفعة الملء الجماعي':''}${r.man?' · معدّل يدويًا قبل كده':''}</div>
   <div class="grid" style="margin-top:8px">
    <label>تاريخ التنفيذ (زي الورقة)<input type="date" id="fx_date" value="${String(r.doneAt||'').slice(0,10)}"></label>
    <label>المنفّذ<input id="fx_by" value="${esc(r.by||'')}"></label>
   </div>
   <div class="msg">التاريخ بيتغيّر للتنفيذ ده لوحده من غير ما تلمس باقي الدفعة، وبيتعلّم «معدّل يدويًا» علشان يبان في معاينة نماذج السنة.</div>
   <div class="row" style="margin-top:8px"><button class="btn" onclick="pmRunFixSave('${r.id}')">حفظ التصحيح</button><button class="btn alt" onclick="document.getElementById('mdf').remove()">إلغاء</button></div>
  </div>`;
  document.body.appendChild(d);
}
async function pmRunFixSave(rid){
  const r=taskRuns.find(x=>x.id===rid);if(!r)return;
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const nd=String(g('fx_date')||'').slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(nd)){alert('اكتب تاريخ صحيح');return}
  const nb=String(g('fx_by')||'').trim();
  const patch={doneAt:nd,man:true,manAt:new Date().toISOString(),manBy:window.USER_EMAIL||''};
  if(nb&&nb!==r.by){patch.by=nb;patch.byMan=true}
  try{await db.collection('taskRuns').doc(r.id).update(patch)}catch(e){alert('مش قادر أحفظ على السيرفر — التصحيح هيفضل على الجهاز بس')}
  Object.assign(r,patch);
  const box=document.getElementById('mdf');if(box)box.remove();
  const t=tasks.find(x=>x.id===r.taskId)||{};
  pmBfAudit('تصحيح تاريخ تنفيذ','تنفيذ '+String(t.code||'')+' من '+(r.due||'')+' لـ '+nd);
  toast('تم تصحيح التاريخ ✓');
  const h=document.getElementById('md');if(h)h.remove();
  pmHistory(r.taskId);render();
}
/* ================= مطابقة الخطة (P1-5 / P2-14) ================= */
function pmCoverage(){
  const act=tasks;
  const plan=PLAN_ITEMS.map(it=>{
    const hit=act.find(t=>t.planItem===it.k)||act.find(t=>t.planRef===it.ref&&t.system===it.system&&t.freq===it.freq);
    return{...it,task:hit};
  });
  return{plan,planPct:Math.round(100*plan.filter(x=>x.task).length/plan.length)};
}
function vPMCoverage(){
  const c=pmCoverage(),miss=c.plan.filter(x=>!x.task),conf=tasks.filter(t=>t.status==='تعارض'&&!(typeof PM_DECISIONS!=='undefined'&&PM_DECISIONS.some(d=>d.k===t.planItem)));
  const dec=(typeof PM_DECISIONS!=='undefined')?PM_DECISIONS:[];
  const tbl=(rows,f)=>`<div class="wrap" style="margin-top:6px"><table><tr>${['البند','النظام','المهمة','التكرار','الحالة'].map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(it=>`<tr><td>${esc(it.k)}</td><td class="l">${esc(it.system)}</td><td class="l">${esc(it.task)}</td><td>${esc(it.freq)}</td><td class="${it.task?'s-ok':'s-bad'}">${it.task?'مغطى بمهمة '+(it.task.code||''):'بلا مهمة'}</td></tr>`).join('')}</table></div>`;
  return `<div class="card"><b>مطابقة البرنامج لخطة المرافق</b>
  <div class="grid" style="margin:8px 0"><div class="k ${c.planPct===100?'s-ok':'s-warn'}"><b>${c.planPct}%</b>تغطية بنود خطة 3.2.8 (${c.plan.length-c.plan.filter(x=>x.task).length} بند بلا مهمة)</div>
  <div class="k s-ok"><b>${tasks.filter(t=>t.active!==false).length}</b>مهمة نشطة في البرنامج</div>
  <div class="k ${conf.length?'s-bad':'s-ok'}"><b>${conf.length}</b>بند متعارض لسه محتاج قرار</div></div>
  <div class="row"><button class="btn" onclick="pmSeed()">استيراد مهام الخطة</button><button class="btn alt" onclick="pmCoverXlsx()">تصدير تقرير التغطية Excel</button><button class="btn alt" style="background:#b42318" onclick="pmPurgeGuide()">حذف بيانات الدليل نهائيًا</button></div>
  <div class="msg">الحذف النهائي بيشيل أي مهمة مصدرها دليل الصيانة القديم مع تنفيذاتها وقراءاتها — لازم نسخة احتياطية الأول.</div>
  <div class="msg">البنود الناقصة في الخطة (${miss.length}):</div>${miss.length?tbl(miss):'<div class="msg s-ok" style="padding:6px">كل بنود الخطة مغطاة ✔</div>'}
  ${dec.length?`<div class="msg" style="margin-top:8px">قرارات محسومة في بنود كانت متعارضة:</div><div class="wrap"><table><tr>${['الكود','النظام','البند','التكرار المعتمد','القرار'].map(x=>`<th>${x}</th>`).join('')}</tr>${dec.map(d=>`<tr><td>${esc(d.code||'')}</td><td class="l">${esc(d.system||'')}</td><td class="l">${esc(d.task||'')}</td><td class="s-ok">${esc(d.freq||'')}</td><td class="l">${esc(d.decision||'')}</td></tr>`).join('')}</table></div>`:''}
  ${conf.length?`<div class="msg" style="margin-top:8px">بنود متعارضة لسه مفتوحة (لازم قرارك):</div><div class="wrap"><table><tr>${['الكود','النظام','البند','التكرار','الملاحظة'].map(x=>`<th>${x}</th>`).join('')}</tr>${conf.map(t=>`<tr><td>${esc(t.code||'')}</td><td class="l">${esc(t.system||'')}</td><td class="l">${esc(t.task||'')}</td><td>${esc(t.freq||'')}</td><td class="l">${esc(t.note||'')}</td></tr>`).join('')}</table></div>`:''}
  </div>`;
}
/* ================= استيراد واستخراج ================= */
async function pmSeed(){
  if(!confirm('هيتم إنشاء المهام الوقائية من بنود خطة المرافق (3.2.8) بس، ووسم كل مهمة ببندها. المهام الموجودة مش هتتكرر. تكمل؟'))return;
  let add=0,link=0,cf=0,upd=0,fix=0;
  const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
  for(const it of PLAN_ITEMS){
    if(tasks.some(t=>t.planItem===it.k))continue;
    /* بند قديم مسجل بنفس النظام والتكرار والنص (من إصدار سابق) بيتحوّل لبند الخطة بدل إنشاء نسخة مكررة */
    const legacy=tasks.find(t=>!t.planItem&&t.active!==false&&t.system===it.system&&t.freq===it.freq&&norm(t.task)===norm(it.task));
    if(legacy){
      const patch={planItem:it.k,planRef:it.ref};
      if(it.vals)patch.vals=it.vals;
      if(it.read)patch.read=true;
      await db.collection('tasks').doc(legacy.id).update(patch);Object.assign(legacy,patch);link++;continue;
    }
    const nid='pm'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);
    const o={code:pmCodeFor(it.system),system:it.system,assetCode:it.asset||'',task:it.task,freq:it.freq,everyN:1,std:it.std||'',executor:it.exec||'داخلي',vendorId:it.vendor?((vendors.find(v=>v.name.includes(it.vendor))||{}).id||''):'',estMin:it.est||15,planRef:it.ref,planItem:it.k,source:'خطة 3.2.8',active:true,status:'نشط',start:pmToday(),created:new Date().toISOString()};
    if(it.vals)o.vals=it.vals;
    if(it.read)o.read=true;
    tasks.push({id:nid,...o});await db.collection('tasks').doc(nid).set(o);add++;
  }
  /* نماذج الثلاجات اتشالت بقرار العميل — مفيش زرع لمهامها */
  /* ضبط نقاط القراءة: الغازات بس (P15 ضغط الشبكة، P38 ضغط المنافذ)، وأي بند تاني قيمه بتتشال */
  for(const t of tasks){
    if(!t.planItem)continue;
    const it=PLAN_ITEMS.find(p=>p.k===t.planItem);
    const want=(/غاز/.test(String(t.system||''))&&it&&it.vals)?it.vals:[];
    if(JSON.stringify(t.vals||[])===JSON.stringify(want))continue;
    await db.collection('tasks').doc(t.id).update({vals:want});t.vals=want;upd++;
  }
  /* تصحيح معيار بنود الطلمبات: رقم ضغط الحريق القديم اللي كان في المعيار مش في خطة المرافق (الخطة بتقول 12 بار) — بيتشال من المهام الموجودة */
  for(const t of tasks){
    const sv=String(t.std||'');
    if(!/6\s*[–-]\s*8/.test(sv))continue;
    const ns=sv.replace(/ضغط الحريق\s*6\s*[–-]\s*8\s*بار\s*·?\s*/,'').replace(/^\s*·\s*/,'').trim();
    await db.collection('tasks').doc(t.id).update({std:ns});t.std=ns;fix++;
  }
  for(const d of PM_DECISIONS){
    const ex=tasks.find(t=>t.planItem===d.k);
    if(ex){
      await db.collection('tasks').doc(ex.id).update({status:'موقوف',active:false,freq:d.freq,note:d.decision});
      ex.status='موقوف';ex.active=false;ex.freq=d.freq;ex.note=d.decision;cf++;
    }
  }
  toast('تمت إضافة '+add+' مهمة'+(upd?'، وشيل نقاط القراءة من '+upd+' بند':'')+(fix?'، وصحّح معيار '+fix+' بند':'')+(link?'، وربط '+link+' بند قديم':'')+'، وتطبيق '+cf+' قرار');
  pmTab='cover';render();
}
function pmExport(){
  const wb=XLSX.utils.book_new();
  const ws=XLSX.utils.json_to_sheet(tasks.map(t=>{const i=pmInfo(t);return{الكود:t.code,النظام:t.system,الأصل:t.assetCode,المهمة:t.task,التكرار:t.freq,كل:t.everyN,المعيار:t.std,'الفني (حسب التخصص والتاريخ)':pmTechFor(t,i.due)||'',المنفّذ:t.executor,الشركة:(pmVend(t.vendorId)||{}).name||'',الزمن:t.estMin,'بند الخطة':t.planRef,المصدر:t.source,الحالة:t.status||'نشط','آخر تنفيذ':i.last?i.last.doneAt:'',الاستحقاق:i.due}}));
  XLSX.utils.book_append_sheet(wb,ws,'المهام الوقائية');
  const ws2=XLSX.utils.json_to_sheet(taskRuns.map(r=>{const t=tasks.find(x=>x.id===r.taskId)||{};return{الكود:t.code||'',المهمة:t.task||'',الاستحقاق:r.due,التاريخ:r.doneAt,المنفّذ:r.by,النتيجة:r.result,ملاحظات:r.note}}));
  XLSX.utils.book_append_sheet(wb,ws2,'سجل التنفيذ');
  dl('الخطة_الوقائية_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
/* حذف نهائي لأي بيانات جاية من دليل الصيانة القديم — بعد نسخة احتياطية */
async function pmPurgeGuide(){
  const g=tasks.filter(t=>t.guideItem&&!t.planItem);
  const ids=g.map(t=>t.id);
  const runs=taskRuns.filter(r=>ids.indexOf(r.taskId)>=0);
  const rds=readings.filter(r=>r.taskId&&ids.indexOf(r.taskId)>=0);
  if(!g.length){toast('مفيش أي بيانات من الدليل — كل حاجة من خطة المرافق');return}
  if(!localStorage.getItem('lastBackup')){alert('خد نسخة احتياطية الأول من تاب «النسخ الاحتياطي» — الحذف نهائي.');return}
  if(!confirm('هيتم حذف نهائي:\n• '+g.length+' مهمة من الدليل\n• '+runs.length+' تنفيذ مسجل عليها\n• '+rds.length+' قراءة\n\nالنسخة الاحتياطية موجودة على الجهاز. تكمل؟'))return;
  if(!confirm('تأكيد أخير: الحذف نهائي ومش هينفع يترجع غير من النسخة الاحتياطية. تكمل؟'))return;
  let d1=0,d2=0,d3=0;
  for(const r of runs){try{await db.collection('taskRuns').doc(r.id).delete();d2++}catch(e){}}
  for(const r of rds){try{await db.collection('readings').doc(r.id).delete();d3++}catch(e){}}
  for(const t of g){try{await db.collection('tasks').doc(t.id).delete();d1++}catch(e){}}
  for(let i=taskRuns.length-1;i>=0;i--)if(ids.indexOf(taskRuns[i].taskId)>=0)taskRuns.splice(i,1);
  for(let i=readings.length-1;i>=0;i--)if(readings[i].taskId&&ids.indexOf(readings[i].taskId)>=0)readings.splice(i,1);
  for(let i=tasks.length-1;i>=0;i--)if(ids.indexOf(tasks[i].id)>=0)tasks.splice(i,1);
  try{db.collection('auditLog').doc('a'+Date.now()+Math.random().toString(36).slice(2,6)).set({at:new Date().toISOString(),by:window.USER_EMAIL||'',col:'tasks',id:'',label:'حذف بيانات دليل الصيانة القديم',action:'حذف نهائي',ch:{'مهام من الدليل':[d1,0],'تنفيذات':[d2,0],'قراءات':[d3,0]}})}catch(e){}
  toast('اتحذف '+d1+' مهمة و'+d2+' تنفيذ و'+d3+' قراءة');
  pmTab='cover';render();
}
function pmCoverXlsx(){
  const c=pmCoverage(),wb=XLSX.utils.book_new();
  const rows=c.plan.map(x=>({الوثيقة:'خطة 3.2.8',البند:x.k,النظام:x.system,المهمة:x.task,التكرار:x.freq,الحالة:x.task?'مغطى':'بلا مهمة'}));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'تغطية الخطة');
  dl('تغطية_الخطة_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
async function pmImportXlsx(f){
  if(!f)return;const wb=XLSX.read(await f.arrayBuffer(),{cellDates:true}),ws=wb.Sheets[wb.SheetNames[0]];
  const rows=XLSX.utils.sheet_to_json(ws,{defval:'',raw:true});let c=0;
  for(const r of rows){
    const task=String(r['المهمة']||r.task||'').trim();if(!task)continue;
    const sys=String(r['النظام']||r.system||'').trim(),freq=String(r['التكرار']||r.freq||'شهري').trim();
    if(tasks.some(t=>t.task===task&&t.system===sys))continue;
    const o={code:String(r['الكود']||'').trim()||pmCodeFor(sys),system:sys,assetCode:String(r['الأصل']||'').trim(),task,freq:FREQ.includes(freq)?freq:'شهري',everyN:+r['كل']||1,std:String(r['المعيار']||'').trim(),executor:String(r['المنفّذ']||'داخلي'),vendorId:'',estMin:+r['الزمن']||15,planRef:String(r['بند الخطة']||'').trim(),source:String(r['المصدر']||'إضافة يدوية'),active:true,status:'نشط',start:pmToday(),created:new Date().toISOString()};
    const nid='pm'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);tasks.push({id:nid,...o});await db.collection('tasks').doc(nid).set(o);c++;
  }
  toast('تم استيراد '+c+' مهمة');render();
}
/* تحويل خلية «القيم» إلى مصفوفة حقول: كل سطر «العنوان|النوع|الوحدة|أدنى|أعلى» */
function pmParseVals(raw){
  const txt=String(raw||'').trim();if(!txt)return [];
  let arr=null;
  if(/^\s*\[/.test(txt)){try{arr=JSON.parse(txt)}catch(e){arr=null}}
  if(Array.isArray(arr))return arr.map((v,i)=>[String(v[0]||('c'+(i+1))),String(v[1]||''),String(v[2]||''),+v[3]||0,+v[4]||0,String(v[5]||'num')]).filter(v=>v[1]);
  const out=[];
  txt.split(/\r?\n|;;/).forEach(line=>{
    const p=String(line).split('|').map(x=>x.trim());if(!p[0])return;
    const ty=['num','chk','txt'].includes(p[1])?p[1]:'chk';
    out.push(['c'+(out.length+1),p[0],p[2]||'',+p[3]||0,+p[4]||0,ty]);
  });
  return out;
}
/* حذف كل المهام الوقائية (لتجهيز استيراد جديد) */
async function pmDeleteAll(){
  if(window.ROLE!=='admin'){alert('حذف المهام من صلاحية مدير الصيانة فقط');return}
  if(!tasks.length){alert('مفيش مهام');return}
  if(!confirm('هيتم حذف كل المهام الوقائية ('+tasks.length+' مهمة). تكمل؟'))return;
  if(!confirm('تأكيد أخير: حذف '+tasks.length+' مهمة نهائياً؟ سجل التنفيذ (taskRuns) بيتحذف معاها كمان لو اخترت كده في الخطوة الجاية.'))return;
  const runs=confirm('تحذف سجل التنفيذ والقراءات المرتبطة بالمهام دي كمان؟\n(موافق = حذف الكل، إلغاء = تسييب السجل)');
  let n=0;
  for(const t of [...tasks]){await db.collection('tasks').doc(t.id).delete();n++}
  if(runs){for(const r of [...taskRuns])await db.collection('taskRuns').doc(r.id).delete()}
  tasks=[];if(runs)taskRuns=[];
  toast('تم حذف '+n+' مهمة'+(runs?' وسجل التنفيذ':''));render();
}
/* كل عروض الوحدات الجديدة (بتتنادى من app.js) */
function pmViews(){return{pm:vPM,vendors:vVendors,emerg:vEmerg,kpi:vKPI,pdocs:vDocs}}
