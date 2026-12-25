/* الحضور والانصراف — لكل مستخدم لوحده (سجل خاص + جدول عمل + أوفرتايم أسبوعي) */
/* كل مستخدم له سجلاته هو بس: مفتاح الوثيقة = إيميل المستخدم + '__' + التاريخ.
   جدول العمل لكل مستخدم بيتخزن في نفس المجموعة في وثيقة إيميله + '__sched'.
   القياسي الأسبوعي 48 ساعة افتراضيًا (قابل للتعديل لكل مستخدم)، وأي ساعة فوقه أوفرتايم بالساعات. */
const ATT={permMin:120,permMax:2,startDay:21};/* قيم افتراضية عامة — الإعداد الفعلي بقى لكل مستخدم */
const ATT_TYPES=[['work','دوام'],['leave','إجازة'],['holiday','عطلة رسمية']];
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
/* ترتيب الأسبوع المصري: السبت → الجمعة */
const WK=[6,0,1,2,3,4,5];
/* الجدول الافتراضي (قابل للتعديل لكل مستخدم): السبت→الثلاثاء 8 ساعات، الجمعة 24، الأربع والخميس إجازة */
/* الافتراضي للحسابات العادية: السبت→الثلاثاء 8 · الجمعة 24 · الأربع والخميس إجازة · الشهر من 1 */
const ATT_DEF={std:48,days:{6:{h:8},0:{h:8},1:{h:8},2:{h:8},3:{h:0,off:true},4:{h:0,off:true},5:{h:24}},startDay:1,permMax:2,permMin:120,ot:true};
/* افتراضي حساب المدير: الأحد→الخميس 8 · الجمعة والسبت إجازة · الشهر من 21 · إذنين كل واحد ساعتين */
const ATT_DEF_ADMIN={std:40,days:{0:{h:8},1:{h:8},2:{h:8},3:{h:8},4:{h:8},5:{h:0,off:true},6:{h:0,off:true}},startDay:21,permMax:2,permMin:120,ot:false};
const attDefFor=u=>(window.isAdminEmail&&window.isAdminEmail(u))?ATT_DEF_ADMIN:ATT_DEF;
/* القياسي الأسبوعي = مجموع ساعات الأيام اللي بيشتغل فيها في جدوله هو */
const attWeekSum=s=>WK.reduce((t,k)=>t+((s.days&&s.days[k]&&!s.days[k].off)?(+s.days[k].h||0):0),0);
/* نص «قواعد المستخدم» زي ما هي في جدوله */
function attRulesTxt(u){
  const s=attSchedOf(u);
  const on=WK.filter(k=>!s.days[k].off&&+s.days[k].h).map(k=>DAYS[k]+' '+(+s.days[k].h)+' س');
  const off=WK.filter(k=>s.days[k].off||!+s.days[k].h).map(k=>DAYS[k]);
  return on.join(' · ')+(off.length?' · إجازة: '+off.join(' و'):'')+' · القياسي '+attWeekSum(s)+' س/أسبوع'+(s.ot?'':' · بدون أوفرتايم')+' · '+s.permMax+' إذن × '+(s.permMin/60)+' ساعة في الشهر · الشهر من '+s.startDay;
}
const LEG='__old';
let attendance=[],attM='',attMUser=null,attUser='';
const myEmail=()=>String(window.USER_EMAIL||'local').toLowerCase();
const isAdm=()=>window.ROLE==='admin';
const attCur=()=>attUser||myEmail();
const attKey=(d,u)=>u+'__'+d;
const attSchedKey=u=>u+'__sched';
function attPer(d,u){
  const sd=attSchedOf(u||attCur()).startDay||1;
  const [y,m,dd]=d.split('-').map(Number);
  if(sd<=1)return y+'-'+String(m).padStart(2,'0');
  const t=new Date(y,m-1+(dd>=sd?1:0),1);
  return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0');
}
function attRange(p,u){
  const sd=attSchedOf(u||attCur()).startDay||1;
  const [y,m]=p.split('-').map(Number);
  if(sd<=1)return[ymd(new Date(y,m-1,1)),ymd(new Date(y,m,0))];
  return[ymd(new Date(y,m-2,sd)),ymd(new Date(y,m-1,sd-1))];
}
function attMFor(){if(attMUser!==attCur()){attMUser=attCur();attM=attPer(ymd(new Date()),attCur())}return attM}
const hm=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const t12=t=>{const n=hm(t);if(n===null)return '—';const h=Math.floor(n/60),m=n%60;return ((h%12)||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'ص':'م')};
const t12n=n=>t12(String(Math.floor((n%1440)/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'));
const attExpTxt=n=>n===null?'—':t12n(n)+(n>=1440?' (اليوم التالي)':'');
const dur=n=>{const s=n<0?'-':'';n=Math.abs(Math.round(n));return s+Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
const sdur=n=>n===null?'—':'<bdi dir="ltr">'+(n>0?'+':'')+dur(n)+'</bdi>';
const nowHM=()=>{const n=new Date();return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')};
const hhmm=n=>String(Math.floor((n%1440)/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');

/* ---------- جدول العمل ---------- */
function attSchedOf(u){
  const def=attDefFor(u),r=attendance.find(x=>x.id===attSchedKey(u));
  const d=(r&&r.days)||{},days={};
  WK.forEach(k=>{const v=d[k]||d[String(k)];days[k]=v?{h:+v.h||0,off:!!v.off}:(def.days[k]||{h:0,off:true})});
  const sum=WK.reduce((t,k)=>t+((days[k]&&!days[k].off)?(+days[k].h||0):0),0);
  return{std:sum,days,
    startDay:(r&&+r.startDay)||def.startDay,
    ot:(r&&r.ot!=null)?!!r.ot:!!def.ot,
    permMax:(r&&r.permMax!=null&&r.permMax!=='')?+r.permMax:def.permMax,
    permMin:(r&&r.permMin!=null&&r.permMin!=='')?+r.permMin:def.permMin,
    set:!!r};
}
const attDayMin=(s,dow)=>{const v=s.days[dow];return (!v||v.off)?0:(+v.h||0)*60};
const attSchedName=u=>{const r=attendance.find(x=>x.id===attSchedKey(u));return (r&&r.by)||''};

/* ---------- السجلات ---------- */
const attRecs=u=>u===LEG?attendance.filter(x=>!x.user&&!String(x.id).endsWith('__sched'))
  :attendance.filter(x=>!String(x.id).endsWith('__sched')&&(String(x.id).startsWith(u+'__')||String(x.user||'').toLowerCase()===u));
const attId=(u,d)=>{
  if(u===LEG)return d;
  const leg=attendance.find(x=>x.id===d&&String(x.user||'').toLowerCase()===u);
  return leg?d:attKey(d,u);
};
const attDateOf=x=>x.date||String(x.id||'').slice(-10);
const attRecOf=(u,d)=>attendance.find(x=>x.id===attId(u,d))||null;
const attRec=d=>attRecOf(attCur(),d);

/* حساب يوم واحد */
function attCalc(d,r,u){
  u=u||attCur();
  const sched=attSchedOf(u),dow=new Date(d+'T12:00:00').getDay(),off=attDayMin(sched,dow)===0;
  const type=(r&&r.type)||'work',perm=type==='work'?(+(r&&r.perm)||0):0;
  const a=r?hm(r.in):null,b=r?hm(r.out):null;
  const req=type==='work'&&!off?Math.max(0,attDayMin(sched,dow)-sched.permMin*perm):0;
  const exp=type==='work'&&a!==null&&!off?a+req:null;
  let worked=null,nextDay=false;
  if(type==='work'&&a!==null&&b!==null){
    worked=b-a;
    if(worked<0){worked+=1440;nextDay=true}
    else if(req>=720&&worked<req/2){worked+=1440;nextDay=true}/* وردية طويلة: الانصراف بعد نص الليل */
  }
  const today=ymd(new Date());
  let st;
  if(type==='leave')st='إجازة';
  else if(type==='holiday')st='عطلة رسمية';
  else if(worked!==null)st=off?'عمل في يوم إجازة':'مكتمل';
  else if(a!==null)st=d===today?'جاري':'انصراف ناقص';
  else if(off)st='إجازة أسبوعية';
  else st=d===today?'لم يُسجَّل بعد':'غير مسجّل';
  return{d,dow,off,type,perm,a,b,req,exp,worked,nextDay,st,diff:worked!==null&&req?worked-req:null};
}

/* ---------- الأسبوع (السبت → الجمعة) ---------- */
function attWeekStart(d){const t=new Date(d+'T12:00:00');t.setDate(t.getDate()-((t.getDay()-6+7)%7));return ymd(t)}
function attWeekDays(s0){const out=[];for(let i=0;i<7;i++){const t=new Date(s0+'T12:00:00');t.setDate(t.getDate()+i);out.push(ymd(t))}return out}
function attWeek(s0,u){
  u=u||attCur();
  const sched=attSchedOf(u),days=attWeekDays(s0),today=ymd(new Date());
  const rows=days.map(d=>({...attCalc(d,attRecOf(u,d),u),future:d>today}));
  const done=rows.filter(x=>x.worked!==null);
  const worked=done.reduce((s,x)=>s+x.worked,0);
  const std=sched.std*60,extra=Math.max(0,worked-std),ot=sched.ot?extra:0;
  return{s0,s1:days[6],rows,worked,std,extra,ot,canOt:!!sched.ot,left:Math.max(0,std-worked),done:done.length};
}
function attWeeks(n,u){
  const out=[],cur=attWeekStart(ymd(new Date()));
  for(let i=0;i<n;i++){const t=new Date(cur+'T12:00:00');t.setDate(t.getDate()-7*i);out.push(attWeek(ymd(t),u))}
  return out;
}

/* ---------- الشهر ---------- */
function attMonth(m,u){
  u=u||attCur();
  const [s0,e0]=attRange(m,u),today=ymd(new Date()),days=[];
  for(const t=new Date(s0+'T12:00:00');;t.setDate(t.getDate()+1)){const d=ymd(t);if(d>e0||d>today)break;days.push(attCalc(d,attRecOf(u,d),u))}
  const first=attRecs(u).map(attDateOf).sort()[0];
  days.forEach(x=>{if(x.st==='غير مسجّل'&&(!first||x.d<first))x.st='قبل بدء التسجيل'});
  const done=days.filter(x=>x.worked!==null);
  const worked=done.reduce((s,x)=>s+x.worked,0),req=done.reduce((s,x)=>s+x.req,0);
  const permUsed=attRecs(u).filter(x=>attPer(attDateOf(x),u)===m&&(x.type||'work')==='work').reduce((s,x)=>s+(+x.perm||0),0);
  const ot=!!attSchedOf(u).ot,net=worked-req;
  return{days,done:done.length,worked,req,net,netShown:ot?net:Math.min(0,net),canOt:ot,permUsed,
    missing:days.filter(x=>x.st==='غير مسجّل').length,incomplete:days.filter(x=>x.st==='انصراف ناقص').length};
}

/* ---------- الحفظ ---------- */
const attCanEdit=()=>isAdm()||attCur()===myEmail();
async function attSet(d,k,v){
  if(!attCanEdit()){alert('تقدر تعدّل حضورك انت بس');return}
  const u=attCur(),old=attRec(d)||{},o={type:'work',date:d,...(u===LEG?{}:{user:u}),...old};
  delete o.id;
  if(k==='perm'){
    v=+v||0;
    const sc=attSchedOf(u);
    const used=attRecs(u).filter(x=>x.id!==attId(u,d)&&attPer(attDateOf(x),u)===attPer(d,u)&&(x.type||'work')==='work').reduce((s,x)=>s+(+x.perm||0),0);
    if(used+v>sc.permMax){alert('مسموح بـ '+sc.permMax+' إذن في الشهر (من '+sc.startDay+' لـ '+(sc.startDay-1||'آخر الشهر')+') (كل إذن '+(sc.permMin/60)+' ساعة). المستخدم قبل كده '+used+'.');return render()}
  }
  o[k]=v;
  if(k==='type'&&v!=='work')o.perm=0;
  const id=attId(u,d),rec={id,...o},i=attendance.findIndex(x=>x.id===id);
  if(i>=0)attendance[i]=rec;else attendance.push(rec);
  await db.collection('attendance').doc(id).set(o);
  render();
}
async function attDel(d){
  if(!attCanEdit()){alert('تقدر تمسح تسجيلك انت بس');return}
  if(!confirm('مسح تسجيل يوم '+dFmt(d)+'؟'))return;
  const id=attId(attCur(),d);
  attendance=attendance.filter(x=>x.id!==id);
  await db.collection('attendance').doc(id).delete();render();
}
async function attNow(k){
  if(!attCanEdit()){alert('تقدر تسجّل حضورك انت بس');return}
  const d=ymd(new Date()),el=document.getElementById('ni_atime'),t=el&&el.value?el.value:nowHM(),r=attRec(d)||{};
  if(hm(t)===null){alert('الوقت غير صحيح');return}
  if(el)el.value='';
  if(r[k]&&!confirm('فيه '+(k==='in'?'حضور':'انصراف')+' مسجّل النهاردة الساعة '+t12(r[k])+'. تستبدله بـ '+t12(t)+'؟'))return;
  if(k==='out'&&!r.in&&!confirm('مفيش حضور مسجّل النهاردة. تسجل الانصراف برضه؟'))return;
  if(r.type&&r.type!=='work')await attSet(d,'type','work');
  await attSet(d,k,t);
  toast('تم تسجيل '+(k==='in'?'الحضور':'الانصراف')+' الساعة '+t12(t)+' ✓');
}
async function attSchedSave(){
  if(!attCanEdit()){alert('تقدر تعدّل جدولك انت بس');return}
  const u=attCur(),days={};
  for(const k of WK){
    const off=!!(document.getElementById('sch_off_'+k)||{}).checked;
    const h=+(document.getElementById('sch_h_'+k)||{}).value||0;
    days[k]=off?{h:0,off:true}:{h:Math.max(0,Math.min(24,h)),off:false};
  }
  const std=WK.reduce((t,k)=>t+(days[k].off?0:(+days[k].h||0)),0);
  const sd=Math.max(1,Math.min(28,+(document.getElementById('sch_sd')||{}).value||1));
  const pmax=Math.max(0,Math.min(10,+(document.getElementById('sch_pmax')||{}).value||0));
  const pmin=Math.round(Math.max(0,Math.min(8,+(document.getElementById('sch_pmin')||{}).value||2))*60);
  const ot=!!(document.getElementById('sch_ot')||{}).checked;
  const o={kind:'sched',user:u,ot,std:Math.max(0,Math.min(168,std)),startDay:sd,permMax:pmax,permMin:pmin,days,by:myEmail(),at:new Date().toISOString()};
  const id=attSchedKey(u),i=attendance.findIndex(x=>x.id===id),rec={id,...o};
  if(i>=0)attendance[i]=rec;else attendance.push(rec);
  await db.collection('attendance').doc(id).set(o);
  toast('تم حفظ جدول العمل ✓');render();
}
function attUserSel(v){attUser=v;render()}
function attGo(n){const [y,m]=attMFor().split('-').map(Number),d=new Date(y,m-1+n,1);attM=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');render()}

/* العدّاد الحي للمتبقي */
function attLeftTxt(c){
  const n=new Date(),now=n.getHours()*60+n.getMinutes(),left=c.exp-now;
  return left>0?'متبقي على الانصراف '+dur(left)+' ساعة':left===0?'خلّصت مدة الدوام – تقدر تنصرف':'خلّصت مدة الدوام (زيادة '+dur(-left)+' ساعة)';
}
function attTick(){
  const e=document.getElementById('att_left');if(!e)return;
  const d=ymd(new Date()),c=attCalc(d,attRec(d));
  if(c.exp!==null&&c.worked===null)e.textContent=attLeftTxt(c);
}
setInterval(()=>{if(tab==='att')attTick()},30000);

/* ---------- ترحيل السجلات القديمة لسجل المدير (بموافقة صريحة) ---------- */
let attMig=null,attMigBusy=false;
function attMigPlan(){
  const L=attLegacy(),me=myEmail();
  const ds=L.map(x=>String(x.id)).sort();
  const conf=ds.filter(d=>attendance.some(z=>z.id===attKey(d,me)));
  const ok=ds.filter(d=>conf.indexOf(d)<0);
  return{all:ds,ok,conf,from:ds[0]||'',to:ds[ds.length-1]||''};
}
async function attMigrateLegacy(){
  if(attMigBusy)return;
  const me=myEmail();if(!me||me==='local'){alert('مفيش إيميل مسجّل، مش هينفع الترحيل');return}
  const P=attMigPlan();
  if(!P.ok.length){alert('مفيش أيام تترحّل — كل الأيام القديمة عندها سجل جديد بالفعل، وسايبينها زي ما هي.');return}
  const msg='هيتم ترحيل '+P.ok.length+' يوم لسجلك ('+dFmt(P.from)+' → '+dFmt(P.to)+').\n'+
    'الترحيل بيضيف حقل «صاحب التسجيل» على نفس الوثيقة — مفيش حذف ولا نقل.\n'+
    (P.conf.length?('\nوفيه '+P.conf.length+' يوم متعارض مش هيترحّل وهيفضل في السجل القديم: '+P.conf.slice(0,6).map(dFmt).join(' · ')+(P.conf.length>6?' وغيرهم':'')):'')+
    '\n\nمتأكد إنك عملت نسخة احتياطية؟ تكمل؟';
  if(!confirm(msg))return;
  attMigBusy=true;
  const done=[];
  for(const d of P.ok){
    const x=attendance.find(z=>z.id===d);if(!x)continue;
    const o={...x,user:me,date:d};delete o.id;
    try{await db.collection('attendance').doc(d).set(o)}catch(e){console.error(e);continue}
    x.user=me;x.date=d;done.push(d);
  }
  attMigBusy=false;
  done.sort();
  attMig={count:done.length,from:done[0]||'',to:done[done.length-1]||'',conflicts:P.conf.slice(),skipped:P.conf.length};
  if(done.length)toast('اترحّل '+done.length+' يوم لسجلك ✓');
  render();
}
/* ---------- الواجهة ---------- */
function attUserBar(){
  const me=myEmail();
  if(!isAdm())return `<div class="msg">سجلك انت: <b>${esc(me)}</b></div>`;
  const hasLeg=attLegacy().length>0;
  const list=[...new Set([me,...(hasLeg?[LEG]:[]),...(typeof usersList!=='undefined'?usersList.map(x=>String(x.email||x.id||'').toLowerCase()):[])])].filter(Boolean);
  return `<div class="row"><label>المستخدم<select onchange="attUserSel(this.value)">${list.map(u=>`<option value="${esc(u)}" ${attCur()===u?'selected':''}>${u===LEG?'سجلي القديم (قبل الفصل)':esc(u)}${u===me?' — أنا':''}</option>`).join('')}</select></label></div>
  ${attCur()===LEG?'<div class="msg s-warn">دي السجلات القديمة المشتركة اللي اتسجلت قبل فصل الحضور. للعرض والتعديل من المدير بس.</div>':''}`;
}
/* السجلات القديمة (قبل فصل الحضور): وثائق معرّفها تاريخ بس ومفيهاش حقل user */
const attLegacy=()=>attendance.filter(x=>!x.user&&!String(x.id||'').endsWith('__sched')&&/^\d{4}-\d{2}-\d{2}$/.test(String(x.id||'')));
function attLegacyCard(){
  if(!isAdm())return '';
  const P=attMigPlan();
  if(!P.all.length)return (attMig&&attMig.count)?`<div class="card s-ok"><b>تم ترحيل سجلك القديم</b>
    <div class="msg">${attMig.count} يوم من ${dFmt(attMig.from)} إلى ${dFmt(attMig.to)} اتكتبوا باسمك وبقوا جوه سجلك الشخصي (${esc(myEmail())}). مفيش أي سجل اتحذف — الحقل «صاحب التسجيل» هو اللي اتضاف.</div>
    ${attMig.skipped?`<div class="msg s-warn" style="margin-top:6px">${attMig.skipped} يوم متعارض سايبين في السجل القديم زي ما هم: ${attMig.conflicts.slice(0,8).map(dFmt).join(' · ')}${attMig.conflicts.length>8?' وغيرهم':''} — القرار بتاعك.</div>`:''}</div>`:'';
  if(attCur()===LEG)return `<div class="card s-warn"><b>انت دلوقتي شايف: سجلك القديم (قبل الفصل)</b>
    <div class="msg">${P.all.length} يوم مسجّل · من ${dFmt(P.from)} إلى ${dFmt(P.to)}. دي السجلات اللي اتسجلت قبل فصل الحضور لكل مستخدم، ومعرّفها تاريخ بس ومفيهاش حقل صاحب.</div>
    <div class="row" style="margin-top:6px"><button class="btn alt" onclick="attUserSel('${myEmail()}')">رجّعني لسجلي الجديد</button></div></div>`;
  return `<div class="card"><b>ترحيل سجلك القديم (قبل الفصل)</b>
  <div class="grid" style="margin-top:6px">
    <div class="k">أيام قديمة<b>${P.all.length}</b></div>
    <div class="k">من<b>${P.from?dFmt(P.from):'—'}</b></div>
    <div class="k">إلى<b>${P.to?dFmt(P.to):'—'}</b></div>
    <div class="k ${P.conf.length?'s-warn':'s-ok'}">أيام متعارضة<b>${P.conf.length}</b></div>
  </div>
  ${P.conf.length?`<div class="msg s-warn" style="margin-top:6px"><b>أيام عندها سجل قديم وسجل جديد بنفس التاريخ:</b><br>${P.conf.map(dFmt).join(' · ')}<br>الأيام دي <b>مش هتترحّل</b> وهتفضل في السجل القديم لحد ما تقرر انت تعمل إيه — مش هيتحسب اليوم مرتين.</div>`:''}
  <div class="msg" style="margin-top:6px">الترحيل بيضيف حقل «صاحب التسجيل» على نفس الوثيقة — مفيش حذف ولا نقل ولا دمج.</div>
  <div class="row" style="margin-top:8px">
    <button class="btn alt" onclick="backupJSON()">نزّل نسخة احتياطية الأول</button>
    <button class="btn" onclick="attMigrateLegacy()">مراجعة وترحيل ${P.ok.length} يوم</button>
  </div>
  <div class="row" style="margin-top:6px"><button class="btn alt" onclick="attUserSel(LEG)">افتح السجل القديم</button></div></div>`;
}
function attTodayCard(){
  if(attCur()===LEG)return `<div class="card"><b>النهاردة: ${DAYS[new Date().getDay()]} ${dFmt(ymd(new Date()))}</b>
    <div class="msg">انت في وضع «سجلي القديم» — التسجيل الجديد بيتعمل من سجلك الحالي، والسجل القديم للعرض والتعديل بس.</div>
    <div class="row" style="margin-top:6px"><button class="btn" onclick="attUserSel('${myEmail()}')">افتح سجلي الحالي</button></div></div>`;
  const d=ymd(new Date()),r=attRec(d),c=attCalc(d,r),sc=attSchedOf(attCur()),mo=attMonth(attPer(d,attCur()));
  const left=sc.permMax-mo.permUsed,ed=attCanEdit();
  const tm=ed?'<label>الوقت (سيبه فاضي = الوقت الحالي)<input type="time" id="ni_atime"></label>':'';
  let body;
  if(!ed)body=`<div class="msg">${c.worked!==null?'حضور '+t12(r.in)+' · انصراف '+t12(r.out)+' · المدة <bdi dir="ltr">'+dur(c.worked)+'</bdi>':'مفيش تسجيل النهاردة'}</div>`;
  else if(c.type!=='work')body=`<div class="msg">النهاردة مسجّل «${c.st}».</div><div class="row" style="margin-top:8px">${tm}<button class="btn" onclick="attNow('in')">✅ تسجيل الحضور</button></div>`;
  else if(c.a===null)body=(c.off?`<div class="msg s-warn">النهاردة إجازة أسبوعية عندك — لو اشتغلت سجّل عادي، والساعات بتتكتب في الأسبوع.</div>`:'')+`<div class="row">${tm}<button class="btn" onclick="attNow('in')">✅ تسجيل الحضور</button></div>`;
  else if(c.b===null)body=`<div class="grid"><div class="k">حضرت الساعة<b>${t12(r.in)}</b></div><div class="k s-warn">الانصراف المتوقع<b>${attExpTxt(c.exp)}</b></div></div>
    ${c.exp!==null?`<div class="msg" style="margin:8px 0"><b id="att_left">${attLeftTxt(c)}</b></div>`:''}
    <div class="row">${tm}<button class="btn" onclick="attNow('out')">🚪 تسجيل الانصراف</button></div>`;
  else body=`<div class="grid"><div class="k">الحضور<b>${t12(r.in)}</b></div><div class="k">الانصراف<b>${t12(r.out)}</b></div><div class="k">المدة الفعلية<b dir="ltr">${dur(c.worked)}</b></div><div class="k ${c.diff>=0?'s-ok':'s-bad'}">الفرق عن المطلوب<b>${sdur(c.diff)}</b></div></div>
    <div class="row" style="margin-top:8px">${tm}<button class="btn alt" onclick="attNow('out')">تعديل الانصراف</button></div>`;
  const pvals=[...new Set([0,1,2,sc.permMax].filter(x=>x>=0))].sort((a,b)=>a-b);
  const pe=ed&&c.type==='work'?`<div class="row" style="margin-top:8px"><label>أذونات النهاردة<select onchange="attSet('${d}','perm',this.value)">${pvals.map(i=>`<option value="${i}" ${c.perm===i?'selected':''}>${i===0?'بدون إذن':(i+' إذن ('+(i*sc.permMin/60)+' ساعة)')}</option>`).join('')}</select></label></div>`:'';
  const hol=ed?`<div class="row" style="margin-top:6px"><button class="btn alt" onclick="attSet('${d}','type','holiday')">🏖️ علّم النهاردة عطلة رسمية</button>${c.type==='holiday'?`<button class="btn alt" onclick="attSet('${d}','type','work')">إلغاء العطلة</button>`:''}</div>`:'';
  return `<div class="card"><b>النهاردة: ${DAYS[new Date().getDay()]} ${dFmt(d)}</b>
    <div style="margin-top:8px">${body}</div>${pe}
    <div class="msg" style="margin-top:6px">المطلوب النهاردة: ${c.off?'إجازة':dur(attDayMin(sc,c.dow))+' ساعة'} · الأذونات: مستخدم ${mo.permUsed} من ${sc.permMax} · المتبقي ${left} · كل إذن ${sc.permMin/60} ساعة · الشهر من ${sc.startDay} لـ ${(sc.startDay-1)||'آخر الشهر'}</div>
    ${hol}
    </div>`;
}
function attDefTxt(u){
  const d=attDefFor(u),on=WK.filter(k=>{const v=d.days[k];return v&&!v.off&&+v.h}).map(k=>DAYS[k]+' '+d.days[k].h+' س');
  const off=WK.filter(k=>{const v=d.days[k];return !v||v.off||!+v.h}).map(k=>DAYS[k]);
  return on.join(' · ')+(off.length?' · إجازة: '+off.join(' و'):'')+(d.ot?'':' · بدون أوفرتايم')+' · الشهر من '+d.startDay+' · '+d.permMax+' إذن × '+(d.permMin/60)+' ساعة';
}
function attSchedCard(){
  if(attCur()===LEG)return '';
  const u=attCur(),s=attSchedOf(u),ed=attCanEdit();
  const rows=WK.map(k=>{const v=s.days[k],off=!v||v.off||!(+v.h);
    return `<div class="sch"><b>${DAYS[k]}</b>
      <label>الساعات<input type="number" id="sch_h_${k}" min="0" max="24" step="0.5" value="${off?0:(+v.h||0)}" ${ed?'':'disabled'}></label>
      <label class="ck">إجازة<input type="checkbox" id="sch_off_${k}" ${off?'checked':''} ${ed?'':'disabled'}></label></div>`}).join('');
  return `<div class="card"><b>جدول العمل الأسبوعي</b>
  <div class="msg">الجدول ده بيحدد الأيام اللي بتشتغل فيها وعدد ساعات كل يوم. أي يوم مش عليه ساعات = إجازة.</div>
  <div style="margin-top:6px">${rows}</div>
  <div class="sch" style="grid-template-columns:1fr 1fr"><label>القياسي الأسبوعي (محسوب من الجدول)<input type="number" id="sch_std" value="${attWeekSum(s)}" disabled></label>
    <label>الشهر يبدأ يوم<input type="number" id="sch_sd" min="1" max="28" step="1" value="${s.startDay}" ${ed?'':'disabled'}></label></div>
  <div class="sch" style="grid-template-columns:1fr 1fr"><label class="ck">يستحق أوفرتايم<input type="checkbox" id="sch_ot" ${s.ot?'checked':''} ${ed?'':'disabled'}></label>
    <label>عدد الأذونات في الشهر<input type="number" id="sch_pmax" min="0" max="10" step="1" value="${s.permMax}" ${ed?'':'disabled'}></label></div>
  <div class="sch" style="grid-template-columns:1fr 1fr"><label>ساعات الإذن الواحد<input type="number" id="sch_pmin" min="0" max="8" step="0.5" value="${s.permMin/60}" ${ed?'':'disabled'}></label><div></div></div>
  <div class="msg" style="margin-top:6px">القياسي الأسبوعي = مجموع ساعات أيامك في الجدول (<b>${attWeekSum(s)} ساعة</b>) — ${s.ot?'أي ساعة فوقه في الأسبوع تتحسب إضافي، ومفيش خصم.':'الساعات اللي فوقه بتظهر كزيادة بس، ومفيش أوفرتايم على حسابك.'}</div>
  <div class="row" style="margin-top:8px">${ed?`<button class="btn" onclick="attSchedSave()">حفظ الإعدادات والجدول</button>`:''}</div>
  <div class="msg">${s.set?'الإعدادات محفوظة'+(attSchedName(u)?' — آخر تعديل: '+esc(attSchedName(u)):''):'لسه على الافتراضي: '+attDefTxt(u)}</div>
  </div>`;
}

/* ---------- الأسبوع والأوفرتايم ---------- */
function attWeekCard(){
  const w=attWeek(attWeekStart(ymd(new Date()))),k=(l,v,c='')=>`<div class="k ${c}">${l}<b>${v}</b></div>`;
  const rows=attWeeks(6).map(x=>{
    const cur=x.s0===w.s0;
    return `<div class="wkr${cur?' cur':''}"><div><b>${dFmt(x.s0)} → ${dFmt(x.s1)}</b>${cur?' <span class="msg">(الحالي)</span>':''}</div>
    <div class="msg">ساعات العمل <bdi dir="ltr">${dur(x.worked)}</bdi> · القياسي <bdi dir="ltr">${dur(x.std)}</bdi>${x.canOt?` · الأوفرتايم <b class="${x.ot>0?'s-warn':''}"><bdi dir="ltr">${dur(x.ot)}</bdi></b>`:''}</div></div>`}).join('');
  return `<div class="card" id="att_week"><b>${w.canOt?'أوفرتايم الأسبوع':'ساعات الأسبوع'} (السبت → الجمعة)</b>
  <div class="grid" style="margin-top:6px">${k('ساعات الأسبوع','<bdi dir="ltr">'+dur(w.worked)+'</bdi>')}${k('القياسي الأسبوعي','<bdi dir="ltr">'+dur(w.std)+'</bdi>')}${w.canOt?k('الأوفرتايم','<bdi dir="ltr">'+dur(w.ot)+'</bdi>',w.ot>0?'s-warn':''):''}${k('المتبقي على القياسي','<bdi dir="ltr">'+dur(w.left)+'</bdi>')}</div>
  <div class="msg" style="margin-top:6px">الأسبوع من ${dFmt(w.s0)} لـ ${dFmt(w.s1)} — القياسي (${w.std/60} ساعة) مجموع ساعات جدولك${w.canOt?`، والأوفرتايم = كل ساعة فوقه في نفس الأسبوع`:`، ومفيش أوفرتايم على حسابك — الساعات الزيادة مش بتتحسب ولا بتتجمع`}. مفيش خصم أو جزاء.</div>
  <div style="margin-top:6px">${rows}</div></div>`;
}

/* تعبئة أيام سابقة دفعة واحدة — الانصراف بيتحسب من جدول المستخدم */
async function attBulk(){
  if(!attCanEdit()){alert('تقدر تسجّل حضورك انت بس');return}
  const g=i=>(document.getElementById(i)||{}).value||'';
  const f=g('ab_from'),t=g('ab_to'),tin=g('ab_in'),pd=g('ab_perm');
  if(!f||!t||f>t){alert('حدد فترة صحيحة (من / إلى)');return}
  if(hm(tin)===null){alert('اكتب وقت الحضور');return}
  const u=attCur(),sched=attSchedOf(u),days=[];
  for(const x=new Date(f+'T12:00:00');ymd(x)<=t;x.setDate(x.getDate()+1)){
    const d=ymd(x),m=attDayMin(sched,x.getDay());
    if(m>0)days.push({d,m});
  }
  if(!days.length){alert('مفيش أيام عمل في الفترة دي حسب جدول المستخدم');return}
  if(pd&&!days.some(x=>x.d===pd)){alert('يوم الإذن لازم يكون يوم عمل داخل الفترة');return}
  const exist=days.filter(x=>{const r=attRec(x.d);return r&&(r.in||r.out)});
  if(!confirm('هيتسجل '+days.length+' يوم عمل من '+dFmt(f)+' إلى '+dFmt(t)+' — الحضور '+t12(tin)+' والانصراف بيتحسب من جدول المستخدم لكل يوم'+(pd?'\nويوم '+dFmt(pd)+' إذن ساعتين':'')+(exist.length?'\n\nتنبيه: '+exist.length+' يوم فيهم تسجيل قديم هيتم استبداله.':'')+'\n\nتكمل؟'))return;
  try{
    for(const x of days){
      let out=tin2min(tin)+x.m;
      const o={type:'work',date:x.d,...(u===LEG?{}:{user:u}),in:tin,out:hhmm(out),perm:0};
      if(x.d===pd){o.perm=1;o.out=hhmm(tin2min(tin)+x.m-attSchedOf(u).permMin);o.note='إذن خروج مبكر'}
      const id=attId(u,x.d),i=attendance.findIndex(z=>z.id===id),rec={id,...o};
      await db.collection('attendance').doc(id).set(o);
      if(i>=0)attendance[i]=rec;else attendance.push(rec);
    }
  }catch(e){alert('حصل خطأ أثناء الحفظ: '+(e&&e.message||e));return}
  render();
  toast('تم تسجيل '+days.length+' يوم ✓');
}
const tin2min=t=>{const n=hm(t);return n===null?0:n};
function attBulkCard(){
  if(!attCanEdit()||attCur()===LEG)return '';
  const [rs,re]=attRange(attMFor(),attCur()),y=new Date();y.setDate(y.getDate()-1);
  const to=ymd(y)<re?ymd(y):re;
  return `<div class="card"><b>تسجيل أيام سابقة دفعة واحدة</b>
  <div class="msg">الانصراف بيتحسب تلقائي من جدول المستخدم (مثلاً الجمعة 24 ساعة).</div>
  <div class="row" style="margin-top:8px">
    <label>من<input type="date" id="ab_from" value="${rs}"></label>
    <label>إلى<input type="date" id="ab_to" value="${to>=rs?to:rs}"></label>
    <label>الحضور<input type="time" id="ab_in" value="08:30"></label>
    <label>يوم فيه إذن ساعتين (اختياري)<input type="date" id="ab_perm"></label>
    <button class="btn" onclick="attBulk()">تسجيل الأيام</button>
  </div></div>`;
}

function attTeamCard(){
  if(!isAdm()||attCur()===LEG)return '';
  const me=myEmail(),M0=attMFor(),[Y,M]=M0.split('-').map(Number);
  const list=[...new Set([me,...((typeof usersList!=='undefined'&&usersList?usersList:[]).map(x=>String(x.email||x.id||'').toLowerCase()))])].filter(Boolean);
  if(list.length<2)return '';
  const rows=list.map(x=>{
    const sc=attSchedOf(x),mo=attMonth(M0,x),cur=x===attCur();
    return `<tr${cur?' style="background:#eef3f9"':''}><td class="l">${esc(x)}${x===me?' <span class="msg">(أنا)</span>':''}</td>
    <td class="l"><span class="msg">${esc(attRulesTxt(x))}</span></td>
    <td>${mo.done}</td><td><bdi dir="ltr">${dur(mo.worked)}</bdi></td><td><bdi dir="ltr">${dur(mo.req)}</bdi></td>
    <td class="${mo.done?((mo.canOt?mo.net>=0:mo.netShown>=0)?'s-ok':'s-bad'):''}">${mo.done?sdur(mo.canOt?mo.net:mo.netShown):'—'}</td>
    <td>${mo.permUsed} من ${sc.permMax}</td>
    <td style="white-space:nowrap;min-width:84px"><button class="btn sm alt" style="white-space:nowrap" onclick="attUserSel('${esc(x)}')">افتح شاشته</button></td></tr>`}).join('');
  const [rs0,re0]=attRange(M0,attCur());
  return `<div class="card wrap"><b>شاشات المستخدمين — ${MONTHS[+rs0.slice(5,7)-1]} ${rs0.slice(0,4)}</b>
  <div class="msg">الفترة من ${dFmt(rs0)} إلى ${dFmt(re0)} · كل مستخدم له شاشته وجدوله وسجله لوحده: القياسي الأسبوعي والأوفرتايم بيتحسبوا من جدول كل واحد فيه، والأذونات بقواعده هو. دوس «افتح شاشته» تشوف سجله كامل.</div>
  <table style="margin-top:6px"><tr><th>المستخدم</th><th>قواعده</th><th>أيام مكتملة</th><th>ساعات</th><th>مطلوب</th><th>الرصيد</th><th>أذونات</th><th></th></tr>${rows}</table></div>`;
}
function vAtt(){
  const u=attCur(),M0=attMFor(),mo=attMonth(M0,u),[Y,M]=M0.split('-').map(Number),[rs,re]=attRange(M0,u),sc=attSchedOf(u);
  const k=(l,v,c='')=>`<div class="k ${c}">${l}<b>${v}</b></div>`;
  const ed=attCanEdit();
  const rows=[...mo.days].reverse().map(x=>{
    const r=attRecOf(u,x.d)||{},off=x.type!=='work',dis=(off||!ed)?'disabled':'';
    const cls=x.st==='غير مسجّل'||x.st==='انصراف ناقص'?'s-bad':x.st==='مكتمل'?(x.diff>=0?'s-ok':'s-warn'):'';
    return `<tr><td>${dFmt(x.d)}</td><td>${DAYS[x.dow]}</td>
    <td><select ${ed?'':'disabled'} onchange="attSet('${x.d}','type',this.value)">${ATT_TYPES.map(([v,l])=>`<option value="${v}" ${x.type===v?'selected':''}>${l}</option>`).join('')}</select></td>
    <td><input type="time" value="${r.in||''}" ${dis} onchange="attSet('${x.d}','in',this.value)"></td>
    <td><input type="time" value="${r.out||''}" ${dis} onchange="attSet('${x.d}','out',this.value)"></td>
    <td><select ${dis} onchange="attSet('${x.d}','perm',this.value)">${[0,1,2].map(i=>`<option value="${i}" ${x.perm===i?'selected':''}>${i||'—'}</option>`).join('')}</select></td>
    <td>${x.req?dur(x.req):'—'}</td><td>${attExpTxt(x.exp)}</td><td>${x.worked!==null?'<bdi dir="ltr">'+dur(x.worked)+'</bdi>':'—'}</td><td>${sdur(x.diff)}</td>
    <td class="${cls}">${x.st}</td>
    <td class="l"><input value="${esc(r.note||'')}" ${ed?'':'disabled'} onchange="attSet('${x.d}','note',this.value)"></td>
    <td>${ed&&attendance.some(z=>z.id===attId(u,x.d))?`<button class="btn sm alt" onclick="attDel('${x.d}')">✕</button>`:''}</td></tr>`}).join('');
  const heads=['التاريخ','اليوم','النوع','الحضور','الانصراف','عدد الأذونات','المطلوب','الانصراف المتوقع','المدة الفعلية','الفرق','الحالة','ملاحظات','مسح'];
  return `<div class="card"><b>الحضور والانصراف</b><div class="msg">كل مستخدم له شاشته وجدوله وسجله هو — مش بتشوف غير سجلك انت${isAdm()?' (والمستخدمين من «شاشات المستخدمين» تحت)':''}.</div>${attUserBar()}
  ${u===LEG?'':`<div class="msg" style="margin-top:6px"><b>قواعد ${esc(u)}:</b> ${esc(attRulesTxt(u))}</div>`}</div>`
  +attLegacyCard()+attTodayCard()+attSchedCard()+attWeekCard()+attBulkCard()
  +attTeamCard()
  +`<div class="card" id="att_month"><div class="row"><button class="btn alt" onclick="attGo(-1)">◀ الشهر اللي قبله</button><b style="align-self:center;text-align:center;flex:1 1 120px">${MONTHS[+rs.slice(5,7)-1]} ${rs.slice(0,4)}<br><span class="msg">من ${dFmt(rs)} إلى ${dFmt(re)}</span></b><button class="btn alt" onclick="attGo(1)">الشهر اللي بعده ▶</button><button class="btn alt" onclick="attExport()">تحميل Excel</button></div></div>
  <div class="card"><div class="grid">${k('أيام مكتملة',mo.done)}${k('ساعات العمل الفعلية','<bdi dir="ltr">'+dur(mo.worked)+'</bdi>')}${k('الساعات المطلوبة','<bdi dir="ltr">'+dur(mo.req)+'</bdi>')}${mo.canOt?k('الرصيد (زيادة / نقص)',sdur(mo.net),mo.done?(mo.net>=0?'s-ok':'s-bad'):''):k('النقص',sdur(mo.netShown),mo.done&&mo.netShown<0?'s-bad':'')}${k('الأذونات المستخدمة',mo.permUsed+' من '+sc.permMax,mo.permUsed>=sc.permMax?'s-warn':'')}${k('أيام غير مسجّلة',mo.missing+mo.incomplete,mo.missing+mo.incomplete?'s-bad':'')}</div>
  </div>
  <div class="card wrap"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows||'<tr><td colspan="13">لا توجد أيام في هذه الفترة لحد دلوقتي</td></tr>'}</table></div>`;
}
function attExport(){
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل غير محملة – تأكد من الإنترنت وجرّب تاني');return}
  const u=attCur(),M0=attMFor(),mo=attMonth(M0,u);
  const rows=mo.days.map(x=>{const r=attRecOf(u,x.d)||{};return{'التاريخ':dFmt(x.d),'اليوم':DAYS[x.dow],'النوع':(ATT_TYPES.find(t=>t[0]===x.type)||[])[1],'الحضور':r.in||'','الانصراف':r.out||'','عدد الأذونات':x.perm,'المطلوب':x.req?dur(x.req):'','الانصراف المتوقع':x.exp!==null?hhmm(x.exp):'','المدة الفعلية':x.worked!==null?dur(x.worked):'','الفرق (دقيقة)':x.diff!==null?x.diff:'','الحالة':x.st,'ملاحظات':r.note||''}});
  rows.push({'التاريخ':'الإجمالي','المدة الفعلية':dur(mo.worked),'الفرق (دقيقة)':mo.net,'عدد الأذونات':mo.permUsed,'ملاحظات':'المطلوب '+dur(mo.req)});
  const ws=XLSX.utils.json_to_sheet(rows);ws['!cols']=[{wch:12},{wch:10},{wch:12},{wch:10},{wch:10},{wch:12},{wch:10},{wch:16},{wch:14},{wch:14},{wch:16},{wch:28}];ws['!views']=[{rightToLeft:true}];
  const wr=attWeeks(8,u).map(x=>({'من':dFmt(x.s0),'إلى':dFmt(x.s1),'ساعات العمل':dur(x.worked),'القياسي':dur(x.std),'أوفرتايم':dur(x.ot)}));
  const w2=XLSX.utils.json_to_sheet(wr);w2['!cols']=[{wch:12},{wch:12},{wch:14},{wch:10},{wch:12}];w2['!views']=[{rightToLeft:true}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'الحضور');XLSX.utils.book_append_sheet(wb,w2,'الأوفرتايم');
  dl('الحضور_والانصراف_'+M0+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
