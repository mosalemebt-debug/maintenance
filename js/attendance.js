/* الحضور والانصراف — لكل شخص قواعده (مدير الصيانة / الفني) وكل شخص له سجلاته */
const ATT_TYPES=[['work','دوام'],['leave','إجازة'],['holiday','عطلة رسمية']];
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
/* قواعد كل شخص: أيام العمل · مدة الشفت · شفت الجمعة · بداية الشهر · الأذونات · أوفرتايم · يوم بدل شفت الجمعة */
const ATT_PEOPLE=[
 {k:'mgr',name:'مدير الصيانة',work:[0,1,2,3,4],shift:480,fri:0,startDay:21,permMax:2,permMin:120,ot:false,compDay:null,weekTarget:null},
 {k:'tech',name:'الفني',work:[6,0,1,2],shift:480,fri:1440,startDay:21,permMax:2,permMin:120,ot:true,compDay:3,weekTarget:2880}
];
let attWho='mgr';
const attSch=()=>ATT_PEOPLE.find(p=>p.k===attWho)||ATT_PEOPLE[0];
const attId=(d,w)=>((w||attWho)==='mgr'?d:(w||attWho)+'__'+d);
const attDateOf=x=>String(x.date||(String(x.id||'').includes('__')?String(x.id).split('__').pop():x.id||'')).slice(0,10);
const attRecsFor=w=>attendance.filter(x=>{const id=String(x.id||'');return w==='mgr'?!id.includes('__'):id.startsWith(w+'__')});
/* مفتاح الفترة 'YYYY-MM' = الشهر اللي بتنتهي فيه (مثلاً 2026-12 = من 21/11 إلى 20/12) */
const attPer=d=>{const sd=attSch().startDay,[y,m,dd]=d.split('-').map(Number),t=new Date(y,m-1+(dd>=sd?1:0),1);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')};
const attRange=p=>{const sd=attSch().startDay,[y,m]=p.split('-').map(Number);return[ymd(new Date(y,m-2,sd)),ymd(new Date(y,m-1,sd-1))]};
let attendance=[],attM=attPer(ymd(new Date()));
const attRec=d=>attendance.find(x=>x.id===attId(d))||null;
const hm=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const t12=t=>{const n=hm(t);if(n===null)return '—';const h=Math.floor(n/60),m=n%60;return ((h%12)||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'ص':'م')};
const t12n=n=>t12(String(Math.floor((n%1440)/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'));
const dur=n=>{const s=n<0?'-':'';n=Math.abs(Math.round(n));return s+Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
const sdur=n=>n===null?'—':'<bdi dir="ltr">'+(n>0?'+':'')+dur(n)+'</bdi>';
const nowHM=()=>{const n=new Date();return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')};
const COMP_NOTE='بدل شفت الجمعة';

/* حساب يوم واحد */
function attCalc(d,r){
  const s=attSch();
  const dow=new Date(d+'T12:00:00').getDay();
  const isFri=(dow===5&&s.fri>0);
  const wd=s.work.includes(dow)||isFri;
  const type=(r&&r.type)||'work',perm=type==='work'?(+(r&&r.perm)||0):0;
  const a=r?hm(r.in):null,b=r?hm(r.out):null;
  const req=type==='work'&&wd?(isFri?s.fri:Math.max(0,s.shift-s.permMin*perm)):0;
  const exp=type==='work'&&a!==null&&wd?a+req:null;
  let worked=null;
  if(type==='work'&&a!==null&&b!==null){worked=b-a;if(worked<0||(worked===0&&isFri))worked+=1440}
  const today=ymd(new Date());
  const comp=(s.compDay!=null&&dow===s.compDay);
  let st;
  if(type==='leave')st=comp?('إجازة — '+COMP_NOTE):'إجازة';
  else if(type==='holiday')st='عطلة رسمية';
  else if(worked!==null)st='مكتمل';
  else if(a!==null)st=d===today?'جاري':'انصراف ناقص';
  else if(!wd)st=comp?('إجازة — '+COMP_NOTE):'إجازة أسبوعية';
  else st=d===today?'لم يُسجَّل بعد':'غير مسجّل';
  /* الأوفرتايم بقى بالأسبوع (فوق ٤٨ ساعة) — مش بيتحسب على الشفت عشان مايتحسبش مرتين */
  const ot=0;
  return{d,dow,wd,type,perm,a,b,req,exp,worked,st,comp,isFri,ot,diff:worked!==null?worked-req:null};
}
/* أول يوم في أسبوع اليوم (السبت) */
function attWeekStart(d){const t=new Date(d+'T12:00:00');t.setDate(t.getDate()-((t.getDay()+1)%7));return ymd(t)}
/* حساب الشهر (لحد النهاردة) */
function attMonth(m){
  const [s0,e0]=attRange(m),today=ymd(new Date()),days=[],recs=attRecsFor(attWho);
  for(const t=new Date(s0+'T12:00:00');;t.setDate(t.getDate()+1)){const d=ymd(t);if(d>e0||d>today)break;days.push(attCalc(d,attRec(d)))}
  /* الأيام اللي قبل أول تسجيل في البرنامج مش بتتحسب «غير مسجّلة» */
  const first=recs.map(x=>attDateOf(x)).sort()[0];
  days.forEach(x=>{if((x.st==='غير مسجّل'||x.st==='لم يُسجَّل بعد')&&(!first||x.d<first))x.st='قبل بدء التسجيل'});
  const permUsed=recs.filter(x=>attPer(attDateOf(x))===m&&(x.type||'work')==='work').reduce((s,x)=>s+(+x.perm||0),0);
  const missing=days.filter(x=>x.st==='غير مسجّل').length,incomplete=days.filter(x=>x.st==='انصراف ناقص').length;
  const sch=attSch();
  if(sch.weekTarget){
    /* الفني: الأسبوع سبت → جمعة، والمطلوب ٤٨ ساعة، والزيادة عنها أوفرتايم */
    const by={};days.forEach(x=>{const w=attWeekStart(x.d);(by[w]=by[w]||[]).push(x)});
    const weeks=Object.keys(by).sort().map(w=>{
      const we=ymd(new Date(new Date(w+'T12:00:00').getTime()+6*864e5));
      const full=(w>=s0&&we<=e0&&we<=today);
      const wd=by[w].filter(x=>x.worked!==null),worked=wd.reduce((a,x)=>a+x.worked,0);
      return{w,we,full,days:wd.length,worked,req:full?sch.weekTarget:0,ot:full?Math.max(0,worked-sch.weekTarget):0,net:full?worked-sch.weekTarget:0};
    });
    const fw=weeks.filter(x=>x.full),ew=weeks.filter(x=>!x.full);
    const worked=fw.reduce((a,x)=>a+x.worked,0),req=fw.reduce((a,x)=>a+x.req,0),ot=fw.reduce((a,x)=>a+x.ot,0);
    return{days,done:fw.reduce((a,x)=>a+x.days,0),worked,req,net:worked-req,ot,permUsed,missing,incomplete,weeks,
      edgeDays:ew.reduce((a,x)=>a+x.days,0),edgeWorked:ew.reduce((a,x)=>a+x.worked,0)};
  }
  const done=days.filter(x=>x.worked!==null);
  const worked=done.reduce((s,x)=>s+x.worked,0),req=done.reduce((s,x)=>s+x.req,0);
  return{days,done:done.length,worked,req,net:worked-req,ot:0,permUsed,missing,incomplete,weeks:[]};
}
/* نص قواعد الشخص الحالي */
function attRulesTxt(){
  const s=attSch();
  const on=s.work.map(k=>DAYS[k]).join(' · ');
  const fri=s.fri>0?' · '+DAYS[5]+' شفت '+(s.fri/60)+' ساعة':'';
  const off=[0,1,2,3,4,5,6].filter(k=>!s.work.includes(k)&&!(k===5&&s.fri>0)).map(k=>DAYS[k]).join(' و');
  const week=s.weekTarget||(s.work.reduce((t,k)=>t+s.shift,0)+s.fri);
  const comp=s.compDay!=null?' · '+DAYS[s.compDay]+' '+COMP_NOTE:'';
  return on+fri+(off?' · إجازة: '+off:'')+comp+' · المطلوب '+(week/60)+' ساعة أسبوعيًا'+(s.weekTarget?' (الزيادة أوفرتايم)':'')+' · '+s.permMax+' إذن × '+(s.permMin/60)+' ساعة · الشهر من '+s.startDay;
}

/* الحفظ */
async function attSet(d,k,v){
  const id=attId(d),old=attRec(d)||{},s=attSch(),o={type:'work',...old,date:d,who:attWho};delete o.id;
  if(attWho!=='mgr'){const ue=attTechEmail();if(ue)o.user=ue}
  if(k==='perm'){
    v=+v||0;
    const used=attRecsFor(attWho).filter(x=>x.id!==id&&attPer(attDateOf(x))===attPer(d)&&(x.type||'work')==='work').reduce((t,x)=>t+(+x.perm||0),0);
    if(used+v>s.permMax){alert('مسموح بـ '+s.permMax+' إذن في الشهر (من '+s.startDay+' لـ '+(s.startDay-1)+') (كل إذن '+(s.permMin/60)+' ساعة). المستخدم قبل كده '+used+'.');return render()}
  }
  o[k]=v;
  if(k==='type'&&v!=='work')o.perm=0;
  const rec={id,...o},i=attendance.findIndex(x=>x.id===id);
  if(i>=0)attendance[i]=rec;else attendance.push(rec);
  await db.collection('attendance').doc(id).set(o);
  render();
}
async function attDayDel(d){
  if(!confirm('مسح تسجيل يوم '+dFmt(d)+'؟'))return;
  const id=attId(d);
  attendance=attendance.filter(x=>x.id!==id);
  await db.collection('attendance').doc(id).delete();render();
}
async function attNow(k){
  const d=ymd(new Date()),el=document.getElementById('ni_atime'),t=el&&el.value?el.value:nowHM(),r=attRec(d)||{};
  if(hm(t)===null){alert('الوقت غير صحيح');return}
  if(el)el.value='';
  if(r[k]&&!confirm('فيه '+(k==='in'?'حضور':'انصراف')+' مسجّل النهاردة الساعة '+t12(r[k])+'. تستبدله بـ '+t12(t)+'؟'))return;
  if(k==='out'&&!r.in&&!confirm('مفيش حضور مسجّل النهاردة. تسجل الانصراف برضه؟'))return;
  if(r.type&&r.type!=='work')await attSet(d,'type','work');
  await attSet(d,k,t);
  toast('تم تسجيل '+(k==='in'?'الحضور':'الانصراف')+' الساعة '+t12(t)+' ✓');
}
function attGo(n){const [y,m]=attM.split('-').map(Number),d=new Date(y,m-1+n,1);attM=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');render()}

/* العدّاد الحي للمتبقي */
function attLeftTxt(c){
  const n=new Date(),now=n.getHours()*60+n.getMinutes(),left=c.exp-now;
  return left>0?'متبقي على الانصراف '+dur(left)+' ساعة':left===0?'خلّصت مدة الدوام – تقدر تنصرف':'خلّصت مدة الدوام (زيادة '+dur(-left)+' ساعة)';
}
function attTick(){
  const e=document.getElementById('att_left');if(!e)return;
  const c=attCalc(ymd(new Date()),attRec(ymd(new Date())));
  if(c.exp!==null&&c.worked===null)e.textContent=attLeftTxt(c);
}
setInterval(()=>{if(tab==='att')attTick()},30000);

/* الواجهة */
/* صفحة المدير: يختار يشوف سجله أو سجل الفني — كل واحد بيتحسب بقواعده هو */
let attView='mgr';
function attViewSet(v){if(v!=='mgr'&&v!=='tech')return;attView=v;render()}
function attMini(p){
  const w=attWho;attWho=p;const m=attMonth(attM);attWho=w;
  return `<b>${p==='mgr'?'سجلي':'الفني'}</b>: ${dur(m.worked)} من ${dur(m.req)} · رصيد ${sdur(m.net)}`;
}
function attViewCard(){
  const b=(k,l)=>`<button class="btn ${attView===k?'':'alt'} sm" onclick="attViewSet('${k}')">${l}</button>`;
  return `<div class="card"><div class="row">${b('mgr','سجلي')}${b('tech','سجل الفني')}
  <span class="msg" style="flex:1 1 300px;align-self:center">${attMini('mgr')} &nbsp;·&nbsp; ${attMini('tech')}</span></div></div>`;
}
/* إيميل حساب الفني: المدير بيجيبه من شاشة المستخدمين (اللي ماخد صلاحية صفحة الفني)، والفني نفسه = إيميله */
function attTechEmail(){
  if(window.ROLE!=='admin')return String(window.USER_EMAIL||'').toLowerCase();
  const list=(typeof usersList!=='undefined'&&usersList)?usersList:[];
  const u=list.find(x=>!x.disabled&&x.role==='custom'&&String(((x.pages||{}).atttech)||'none')!=='none');
  return u?String(u.email||u.id||'').toLowerCase():'';
}
function attTechHead(){
  const ue=attTechEmail();
  const hint=(window.ROLE==='admin'&&!ue)?`<div class="msg s-warn" style="margin-top:4px">⚠ حساب الفني مش محدد. فعّل له صلاحية «حضور الفني» من شاشة المستخدمين عشان سجلاته تظهر على حسابه.</div>`:'';
  return `<div class="card"><b>حضور الفني</b>${hint}</div>`;
}
function attTodayCard(){
  const d=ymd(new Date()),r=attRec(d),c=attCalc(d,r),mo=attMonth(attPer(d)),s=attSch();
  const left=s.permMax-mo.permUsed;
  const tm='<label>الوقت (سيبه فاضي = الوقت الحالي)<input type="time" id="ni_atime"></label>';
  let body;
  if(c.type!=='work')body=`<div class="msg">النهاردة مسجّل «${c.st}».</div><div class="row" style="margin-top:8px">${tm}<button class="btn" onclick="attNow('in')">✅ تسجيل الحضور</button></div>`;
  else if(c.a===null)body=`<div class="row">${tm}<button class="btn" onclick="attNow('in')">✅ تسجيل الحضور</button></div>`;
  else if(c.b===null)body=`<div class="grid"><div class="k">حضرت الساعة<b>${t12(r.in)}</b></div><div class="k s-warn">الانصراف المتوقع<b>${c.exp!==null?t12n(c.exp):'—'}</b></div></div>
    ${c.exp!==null?`<div class="msg" style="margin:8px 0"><b id="att_left">${attLeftTxt(c)}</b></div>`:''}
    <div class="row">${tm}<button class="btn" onclick="attNow('out')">🚪 تسجيل الانصراف</button></div>`;
  else body=`<div class="grid"><div class="k">الحضور<b>${t12(r.in)}</b></div><div class="k">الانصراف<b>${t12(r.out)}</b></div><div class="k">المدة الفعلية<b dir="ltr">${dur(c.worked)}</b></div><div class="k ${c.diff>=0?'s-ok':'s-bad'}">الفرق عن المطلوب<b>${sdur(c.diff)}</b></div></div>
    <div class="row" style="margin-top:8px">${tm}<button class="btn alt" onclick="attNow('out')">تعديل الانصراف</button></div>`;
  const pe=c.type==='work'?`<div class="row" style="margin-top:8px"><label>أذونات النهاردة<select onchange="attSet('${d}','perm',this.value)">${[0,1,2].map(i=>`<option value="${i}" ${c.perm===i?'selected':''}>${i===0?'بدون إذن':i===1?'إذن واحد (ساعتين)':'إذنين (4 ساعات)'}</option>`).join('')}</select></label></div>`:'';
  return `<div class="card"><b>النهاردة: ${DAYS[new Date().getDay()]} ${dFmt(d)}${c.comp?' — '+COMP_NOTE:''}</b>
    <div style="margin-top:8px">${body}</div>${pe}
    <div class="msg" style="margin-top:6px">الأذونات المتبقية هذا الشهر (من ${s.startDay} لـ ${s.startDay-1}): ${left} من ${s.permMax}</div>
    </div>`;
}

/* تعبئة أيام سابقة دفعة واحدة (أيام العمل بس) */
async function attBulk(){
  const g=i=>(document.getElementById(i)||{}).value||'';
  const f=g('ab_from'),t=g('ab_to'),tin=g('ab_in'),tout=g('ab_out'),pd=g('ab_perm'),s=attSch();
  if(!f||!t||f>t){alert('حدد فترة صحيحة (من / إلى)');return}
  if(hm(tin)===null||hm(tout)===null){alert('اكتب وقت الحضور والانصراف');return}
  const isWork=x=>s.work.includes(x.getDay())||(x.getDay()===5&&s.fri>0);
  const days=[];
  for(const x=new Date(f+'T12:00:00');ymd(x)<=t;x.setDate(x.getDate()+1)){const d=ymd(x);if(isWork(x))days.push(d)}
  if(!days.length){alert('مفيش أيام عمل في الفترة دي');return}
  if(pd){
    if(!days.includes(pd)){alert('يوم الإذن لازم يكون يوم عمل داخل الفترة');return}
    const used=attRecsFor(attWho).filter(x=>{const dd=attDateOf(x);return dd!==pd&&attPer(dd)===attPer(pd)&&(x.type||'work')==='work'&&!days.includes(dd)}).reduce((a,x)=>a+(+x.perm||0),0);
    if(used+1>s.permMax){alert('مسموح بـ '+s.permMax+' إذن في الشهر. المستخدم قبل كده '+used+'.');return}
  }
  const exist=days.filter(d=>{const r=attRec(d);return r&&(r.in||r.out)});
  if(!confirm('هيتسجل '+days.length+' يوم عمل من '+dFmt(f)+' إلى '+dFmt(t)+' (حضور '+t12(tin)+' / انصراف '+t12(tout)+')'+(pd?'\nويوم '+dFmt(pd)+' إذن ساعتين':'')+(exist.length?'\n\nتنبيه: '+exist.length+' يوم فيهم تسجيل قديم هيتم استبداله.':'')+'\n\nتكمل؟'))return;
  try{
    for(const d of days){
      const o={type:'work',date:d,who:attWho,in:tin,out:tout,perm:0};
      if(attWho!=='mgr'){const ue=attTechEmail();if(ue)o.user=ue}
      if(d===pd){const e=hm(tin)+s.shift-s.permMin;o.perm=1;o.out=String(Math.floor((e%1440)/60)).padStart(2,'0')+':'+String(e%60).padStart(2,'0');o.note='إذن خروج مبكر ساعتين'}
      const old=attRec(d);if(old&&old.note&&d!==pd)o.note=old.note;
      const id=attId(d);
      await db.collection('attendance').doc(id).set(o);
      const i=attendance.findIndex(x=>x.id===id),rec={id,...o};if(i>=0)attendance[i]=rec;else attendance.push(rec);
    }
  }catch(e){alert('حصل خطأ أثناء الحفظ: '+(e&&e.message||e));return}
  render();
  toast('تم تسجيل '+days.length+' يوم ✓');
}
function attBulkCard(){
  const [rs,re]=attRange(attM),y=new Date();y.setDate(y.getDate()-1);
  const to=ymd(y)<re?ymd(y):re;
  return `<div class="card"><b>تسجيل أيام سابقة دفعة واحدة</b>
  <div class="row" style="margin-top:8px">
    <label>من<input type="date" id="ab_from" value="${rs}"></label>
    <label>إلى<input type="date" id="ab_to" value="${to>=rs?to:rs}"></label>
    <label>الحضور<input type="time" id="ab_in" value="08:30"></label>
    <label>الانصراف<input type="time" id="ab_out" value="16:30"></label>
    <label>يوم فيه إذن ساعتين (اختياري)<input type="date" id="ab_perm"></label>
    <button class="btn" onclick="attBulk()">تسجيل الأيام</button>
  </div></div>`;
}
function attBody(){
  const mo=attMonth(attM),[Y,M]=attM.split('-').map(Number),[rs,re]=attRange(attM);
  const k=(l,v,c='')=>`<div class="k ${c}">${l}<b>${v}</b></div>`;
  const rows=[...mo.days].reverse().map(x=>{
    const r=attRec(x.d)||{},off=x.type!=='work',dis=off?'disabled':'';
    const cls=x.st==='غير مسجّل'||x.st==='انصراف ناقص'?'s-bad':x.st==='مكتمل'?(x.diff>=0?'s-ok':'s-warn'):'';
    const note=r.note||(x.comp?COMP_NOTE:'');
    return `<tr><td style="white-space:nowrap">${dFmt(x.d)}</td><td style="white-space:nowrap">${DAYS[x.dow]}</td>
    <td><select onchange="attSet('${x.d}','type',this.value)">${ATT_TYPES.map(([v,l])=>`<option value="${v}" ${x.type===v?'selected':''}>${l}</option>`).join('')}</select></td>
    <td><input type="time" value="${r.in||''}" ${dis} onchange="attSet('${x.d}','in',this.value)"></td>
    <td><input type="time" value="${r.out||''}" ${dis} onchange="attSet('${x.d}','out',this.value)"></td>
    <td><select ${dis} onchange="attSet('${x.d}','perm',this.value)">${[0,1,2].map(i=>`<option value="${i}" ${x.perm===i?'selected':''}>${i||'—'}</option>`).join('')}</select></td>
    <td>${x.exp!==null?t12n(x.exp):'—'}</td><td>${x.worked!==null?'<bdi dir="ltr">'+dur(x.worked)+'</bdi>':'—'}</td><td style="white-space:nowrap">${sdur(x.diff)}</td>
    <td class="${cls}">${x.st}</td>
    <td class="l"><input value="${esc(note)}" onchange="attSet('${x.d}','note',this.value)"></td>
    <td>${attendance.some(z=>z.id===attId(x.d))?`<button class="btn sm alt" onclick="attDayDel('${x.d}')">✕</button>`:''}</td></tr>`}).join('');
  const heads=['التاريخ','اليوم','النوع','الحضور','الانصراف','عدد الأذونات','الانصراف المتوقع','المدة الفعلية','الفرق','الحالة','ملاحظات','مسح'];
  return attTodayCard()+attBulkCard()+`<div class="card"><div class="row"><button class="btn alt" onclick="attGo(-1)">◀ الشهر اللي قبله</button><b style="align-self:center;text-align:center;flex:1 1 120px">${MONTHS[M-1]} ${Y}<br><span class="msg">من ${dFmt(rs)} إلى ${dFmt(re)}</span></b><button class="btn alt" onclick="attGo(1)">الشهر اللي بعده ▶</button><button class="btn alt" onclick="attExport()">تحميل Excel</button></div></div>
  <div class="card"><div class="grid">${k('أيام مكتملة',mo.done)}${k('ساعات العمل الفعلية','<bdi dir="ltr">'+dur(mo.worked)+'</bdi>')}${k('الساعات المطلوبة','<bdi dir="ltr">'+dur(mo.req)+'</bdi>')}${k('الرصيد (زيادة / نقص)',sdur(mo.net),mo.done?(mo.net>=0?'s-ok':'s-bad'):'')}${attSch().ot?k('منها أوفرتايم',mo.ot?'<bdi dir="ltr">'+dur(mo.ot)+'</bdi>':'—'):''}${k('الأذونات المستخدمة',mo.permUsed+' من '+attSch().permMax,mo.permUsed>=attSch().permMax?'s-warn':'')}${k('أيام غير مسجّلة',mo.missing+mo.incomplete,mo.missing+mo.incomplete?'s-bad':'')}</div>
  </div>
  ${mo.weeks&&mo.weeks.length?attWeekCard(mo):''}
  <div class="card wrap"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows||'<tr><td colspan="12">لا توجد أيام في هذه الفترة لحد دلوقتي</td></tr>'}</table></div>`;
}
/* جدول أوفرتايم الأسابيع (للفني): المطلوب ٤٨ ساعة في الأسبوع، والزيادة أوفرتايم */
function attWeekCard(mo){
  const t=attSch().weekTarget||0;
  const heads=['الأسبوع (السبت → الجمعة)','ساعات العمل','المطلوب','الأوفرتايم','الرصيد'];
  const rows=[...mo.weeks].reverse().map(w=>`<tr><td style="white-space:nowrap">${dFmt(w.w)} → ${dFmt(w.we)}${w.full?'':' <span class="msg">(غير مكتمل)</span>'}</td>
  <td><bdi dir="ltr">${dur(w.worked)}</bdi></td><td>${w.full?'<bdi dir="ltr">'+dur(w.req)+'</bdi>':'—'}</td>
  <td class="${w.ot?'s-warn':''}">${w.full?'<bdi dir="ltr">'+dur(w.ot)+'</bdi>':'—'}</td><td>${w.full?sdur(w.net):'—'}</td></tr>`).join('');
  return `<div class="card"><b>الأوفرتايم بالأسبوع</b>
  <div class="msg" style="margin:6px 0">المطلوب ${dur(t)} ساعة في الأسبوع — أي زيادة عنها هي أوفرتايم، وهو نفس الرقم اللي الراتب بيتحسب عليه.</div>
  <div class="wrap"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows}</table></div>
  ${mo.edgeWorked?`<div class="msg" style="margin-top:6px">أيام بره الأسابيع الكاملة: ${mo.edgeDays} يوم · <bdi dir="ltr">${dur(mo.edgeWorked)}</bdi> ساعة — بتتحسب في أسبوعها لما يكتمل.</div>`:''}</div>`;
}
/* صفحة المدير: سجله زي v121 بالظبط + سطر اختيار بسيط فوق */
function vAtt(){if(window.ROLE!=='admin')return vAttTech();attWho=attView;return attViewCard()+attBody()}
/* صفحة الفني: نفس الشكل والأعمدة، بقواعده هو */
function vAttTech(){attWho='tech';return attTechHead()+attBody()}
function attExport(){
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل غير محملة – تأكد من الإنترنت وجرّب تاني');return}
  const mo=attMonth(attM),s=attSch();
  const rows=mo.days.map(x=>{const r=attRec(x.d)||{};return{'التاريخ':dFmt(x.d),'اليوم':DAYS[x.dow],'النوع':(ATT_TYPES.find(t=>t[0]===x.type)||[])[1],'الحضور':r.in||'','الانصراف':r.out||'','عدد الأذونات':x.perm,'الانصراف المتوقع':x.exp!==null?String(Math.floor((x.exp%1440)/60)).padStart(2,'0')+':'+String(x.exp%60).padStart(2,'0'):'','المدة الفعلية':x.worked!==null?dur(x.worked):'','الفرق (دقيقة)':x.diff!==null?x.diff:'','الحالة':x.st,'ملاحظات':r.note||(x.comp?COMP_NOTE:'')}});
  rows.push({'التاريخ':'الإجمالي','المدة الفعلية':dur(mo.worked),'الفرق (دقيقة)':mo.net,'عدد الأذونات':mo.permUsed,'ملاحظات':'المطلوب '+dur(mo.req)+(mo.ot?' · منها أوفرتايم '+dur(mo.ot):'')});
  const ws=XLSX.utils.json_to_sheet(rows);ws['!cols']=[{wch:12},{wch:10},{wch:12},{wch:10},{wch:10},{wch:12},{wch:16},{wch:14},{wch:14},{wch:16},{wch:28}];ws['!views']=[{rightToLeft:true}];
  const mgr=attWho==='mgr';
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,mgr?'الحضور':s.name.slice(0,28));
  if(!mgr&&mo.weeks&&mo.weeks.length){
    const wr=mo.weeks.map(w=>({'الأسبوع':dFmt(w.w)+' → '+dFmt(w.we)}));
    mo.weeks.forEach((w,i)=>{wr[i]['ساعات العمل']=dur(w.worked);wr[i]['المطلوب']=w.full?dur(w.req):'';wr[i]['الأوفرتايم']=w.full?dur(w.ot):'';wr[i]['الرصيد (دقيقة)']=w.full?w.net:''});
    const ws2=XLSX.utils.json_to_sheet(wr);ws2['!cols']=[{wch:26},{wch:14},{wch:12},{wch:14},{wch:14}];ws2['!views']=[{rightToLeft:true}];
    XLSX.utils.book_append_sheet(wb,ws2,'أوفرتايم الأسابيع');
  }
  dl('الحضور_والانصراف_'+(mgr?'':s.name.replace(/\s+/g,'-')+'_')+attM+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
