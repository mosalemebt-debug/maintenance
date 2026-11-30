/* الحضور والانصراف (لمدير الصيانة) */
/* ---------- الحضور والانصراف ---------- */
/* القواعد: الدوام 8 ساعات من أول حضور، أيام العمل الأحد→الخميس، وإذنين في الشهر كل إذن ساعتين */
const ATT={shift:480,permMin:120,permMax:2,work:[0,1,2,3,4]};
const ATT_TYPES=[['work','دوام'],['leave','إجازة'],['holiday','عطلة رسمية']];
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
let attendance=[],attM=ymd(new Date()).slice(0,7);
const attRec=d=>attendance.find(x=>x.id===d)||null;
const hm=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const t12=t=>{const n=hm(t);if(n===null)return '—';const h=Math.floor(n/60),m=n%60;return ((h%12)||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'ص':'م')};
const t12n=n=>t12(String(Math.floor((n%1440)/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'));
const dur=n=>{const s=n<0?'-':'';n=Math.abs(Math.round(n));return s+Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
const sdur=n=>n===null?'—':'<bdi dir="ltr">'+(n>0?'+':'')+dur(n)+'</bdi>';
const nowHM=()=>{const n=new Date();return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')};

/* حساب يوم واحد */
function attCalc(d,r){
  const dow=new Date(d+'T12:00:00').getDay(),wd=ATT.work.includes(dow);
  const type=(r&&r.type)||'work',perm=type==='work'?(+(r&&r.perm)||0):0;
  const a=r?hm(r.in):null,b=r?hm(r.out):null;
  const req=type==='work'&&wd?ATT.shift-ATT.permMin*perm:0;
  const exp=type==='work'&&a!==null&&wd?a+req:null;
  let worked=null;
  if(type==='work'&&a!==null&&b!==null){worked=b-a;if(worked<0)worked+=1440}
  const today=ymd(new Date());
  let st;
  if(type==='leave')st='إجازة';
  else if(type==='holiday')st='عطلة رسمية';
  else if(worked!==null)st='مكتمل';
  else if(a!==null)st=d===today?'جاري':'انصراف ناقص';
  else if(!wd)st='إجازة أسبوعية';
  else st=d===today?'لم يُسجَّل بعد':'غير مسجّل';
  return{d,dow,wd,type,perm,a,b,req,exp,worked,st,diff:worked!==null?worked-req:null};
}
/* حساب الشهر (لحد النهاردة) */
function attMonth(m){
  const [Y,M]=m.split('-').map(Number),n=new Date(Y,M,0).getDate(),today=ymd(new Date());
  const days=[];
  for(let i=1;i<=n;i++){const d=m+'-'+String(i).padStart(2,'0');if(d>today)break;days.push(attCalc(d,attRec(d)))}
  /* الأيام اللي قبل أول تسجيل في البرنامج مش بتتحسب «غير مسجّلة» */
  const first=attendance.map(x=>x.id).sort()[0];
  days.forEach(x=>{if(x.st==='غير مسجّل'&&(!first||x.d<first))x.st='قبل بدء التسجيل'});
  const done=days.filter(x=>x.worked!==null);
  const worked=done.reduce((s,x)=>s+x.worked,0),req=done.reduce((s,x)=>s+x.req,0);
  const permUsed=attendance.filter(x=>x.id.slice(0,7)===m&&(x.type||'work')==='work').reduce((s,x)=>s+(+x.perm||0),0);
  return{days,done:done.length,worked,req,net:worked-req,permUsed,
    missing:days.filter(x=>x.st==='غير مسجّل').length,incomplete:days.filter(x=>x.st==='انصراف ناقص').length};
}

/* الحفظ */
async function attSet(d,k,v){
  const old=attRec(d)||{},o={type:'work',...old,date:d};delete o.id;
  if(k==='perm'){
    v=+v||0;
    const used=attendance.filter(x=>x.id!==d&&x.id.slice(0,7)===d.slice(0,7)&&(x.type||'work')==='work').reduce((s,x)=>s+(+x.perm||0),0);
    if(used+v>ATT.permMax){alert('مسموح بـ '+ATT.permMax+' إذن في الشهر (كل إذن '+(ATT.permMin/60)+' ساعة). المستخدم قبل كده '+used+'.');return render()}
  }
  o[k]=v;
  if(k==='type'&&v!=='work')o.perm=0;
  const rec={id:d,...o},i=attendance.findIndex(x=>x.id===d);
  if(i>=0)attendance[i]=rec;else attendance.push(rec);
  await db.collection('attendance').doc(d).set(o);
  render();
}
async function attDel(d){
  if(!confirm('مسح تسجيل يوم '+dFmt(d)+'؟'))return;
  attendance=attendance.filter(x=>x.id!==d);
  await db.collection('attendance').doc(d).delete();render();
}
async function attNow(k){
  const d=ymd(new Date()),t=nowHM(),r=attRec(d)||{};
  if(r[k]&&!confirm('فيه '+(k==='in'?'حضور':'انصراف')+' مسجّل النهاردة الساعة '+t12(r[k])+'. تستبدله بالوقت الحالي؟'))return;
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
function attTodayCard(){
  const d=ymd(new Date()),r=attRec(d),c=attCalc(d,r),mo=attMonth(d.slice(0,7));
  const left=ATT.permMax-mo.permUsed;
  let body;
  if(c.type!=='work')body=`<div class="msg">النهاردة مسجّل «${c.st}». لو جيت الشغل اضغط تسجيل حضور وهيتحول لدوام.</div><div class="row" style="margin-top:8px"><button class="btn" onclick="attNow('in')">✅ تسجيل حضور الآن</button></div>`;
  else if(c.a===null)body=`<div class="row"><button class="btn" onclick="attNow('in')">✅ تسجيل حضور الآن</button></div>`;
  else if(c.b===null)body=`<div class="grid"><div class="k">حضرت الساعة<b>${t12(r.in)}</b></div><div class="k s-warn">الانصراف المتوقع<b>${c.exp!==null?t12n(c.exp):'—'}</b></div></div>
    ${c.exp!==null?`<div class="msg" style="margin:8px 0"><b id="att_left">${attLeftTxt(c)}</b></div>`:''}
    <div class="row"><button class="btn" onclick="attNow('out')">🚪 تسجيل انصراف الآن</button></div>`;
  else body=`<div class="grid"><div class="k">الحضور<b>${t12(r.in)}</b></div><div class="k">الانصراف<b>${t12(r.out)}</b></div><div class="k">المدة الفعلية<b dir="ltr">${dur(c.worked)}</b></div><div class="k ${c.diff>=0?'s-ok':'s-bad'}">الفرق عن المطلوب<b>${sdur(c.diff)}</b></div></div>
    <div class="row" style="margin-top:8px"><button class="btn alt" onclick="attNow('out')">تعديل الانصراف للوقت الحالي</button></div>`;
  const pe=c.type==='work'?`<div class="row" style="margin-top:8px"><label>أذونات النهاردة<select onchange="attSet('${d}','perm',this.value)">${[0,1,2].map(i=>`<option value="${i}" ${c.perm===i?'selected':''}>${i===0?'بدون إذن':i===1?'إذن واحد (ساعتين)':'إذنين (4 ساعات)'}</option>`).join('')}</select></label></div>`:'';
  return `<div class="card"><b>النهاردة: ${DAYS[new Date().getDay()]} ${dFmt(d)}</b>
    ${!c.wd?'<div class="msg">النهاردة إجازة أسبوعية (الجمعة والسبت). أي حضور بيتحسب وقت إضافي.</div>':''}
    <div style="margin-top:8px">${body}</div>${pe}
    <div class="msg" style="margin-top:6px">الأذونات المتبقية هذا الشهر: ${left} من ${ATT.permMax}</div>
    <div class="msg hint">الدوام ${ATT.shift/60} ساعات من أول حضور (ويتقلل ساعتين مع كل إذن). وقت الجهاز هو اللي بيتسجل.</div></div>`;
}
function vAtt(){
  const mo=attMonth(attM),[Y,M]=attM.split('-').map(Number);
  const k=(l,v,c='')=>`<div class="k ${c}">${l}<b>${v}</b></div>`;
  const rows=[...mo.days].reverse().map(x=>{
    const r=attRec(x.d)||{},off=x.type!=='work',dis=off?'disabled':'';
    const cls=x.st==='غير مسجّل'||x.st==='انصراف ناقص'?'s-bad':x.st==='مكتمل'?(x.diff>=0?'s-ok':'s-warn'):'';
    return `<tr><td>${dFmt(x.d)}</td><td>${DAYS[x.dow]}</td>
    <td><select onchange="attSet('${x.d}','type',this.value)">${ATT_TYPES.map(([v,l])=>`<option value="${v}" ${x.type===v?'selected':''}>${l}</option>`).join('')}</select></td>
    <td><input type="time" value="${r.in||''}" ${dis} onchange="attSet('${x.d}','in',this.value)"></td>
    <td><input type="time" value="${r.out||''}" ${dis} onchange="attSet('${x.d}','out',this.value)"></td>
    <td><select ${dis} onchange="attSet('${x.d}','perm',this.value)">${[0,1,2].map(i=>`<option value="${i}" ${x.perm===i?'selected':''}>${i||'—'}</option>`).join('')}</select></td>
    <td>${x.exp!==null?t12n(x.exp):'—'}</td><td>${x.worked!==null?'<bdi dir="ltr">'+dur(x.worked)+'</bdi>':'—'}</td><td>${sdur(x.diff)}</td>
    <td class="${cls}">${x.st}</td>
    <td class="l"><input value="${esc(r.note||'')}" onchange="attSet('${x.d}','note',this.value)"></td>
    <td>${attendance.some(z=>z.id===x.d)?`<button class="btn sm alt" onclick="attDel('${x.d}')">✕</button>`:''}</td></tr>`}).join('');
  const heads=['التاريخ','اليوم','النوع','الحضور','الانصراف','عدد الأذونات','الانصراف المتوقع','المدة الفعلية','الفرق','الحالة','ملاحظات','مسح'];
  return attTodayCard()+`<div class="card"><div class="row"><button class="btn alt" onclick="attGo(-1)">◀ الشهر اللي قبله</button><b style="align-self:center;text-align:center;flex:1 1 120px">${MONTHS[M-1]} ${Y}</b><button class="btn alt" onclick="attGo(1)">الشهر اللي بعده ▶</button><button class="btn alt" onclick="attExport()">تحميل Excel</button></div></div>
  <div class="card"><div class="grid">${k('أيام مكتملة',mo.done)}${k('ساعات العمل الفعلية','<bdi dir="ltr">'+dur(mo.worked)+'</bdi>')}${k('الساعات المطلوبة','<bdi dir="ltr">'+dur(mo.req)+'</bdi>')}${k('الرصيد (زيادة / نقص)',sdur(mo.net),mo.done?(mo.net>=0?'s-ok':'s-bad'):'')}${k('الأذونات المستخدمة',mo.permUsed+' من '+ATT.permMax,mo.permUsed>=ATT.permMax?'s-warn':'')}${k('أيام غير مسجّلة',mo.missing+mo.incomplete,mo.missing+mo.incomplete?'s-bad':'')}</div>
  <div class="msg hint">الرصيد بيتحسب من الأيام المكتملة بس (حضور وانصراف). اليوم الناقص أو غير المسجّل ما بيدخلش في الحساب لحد ما تكمله.</div></div>
  <div class="card wrap"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows||'<tr><td colspan="12">لا توجد أيام في هذا الشهر لحد دلوقتي</td></tr>'}</table></div>`;
}
function attExport(){
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل غير محملة – تأكد من الإنترنت وجرّب تاني');return}
  const mo=attMonth(attM);
  const rows=mo.days.map(x=>{const r=attRec(x.d)||{};return{'التاريخ':dFmt(x.d),'اليوم':DAYS[x.dow],'النوع':(ATT_TYPES.find(t=>t[0]===x.type)||[])[1],'الحضور':r.in||'','الانصراف':r.out||'','عدد الأذونات':x.perm,'الانصراف المتوقع':x.exp!==null?String(Math.floor((x.exp%1440)/60)).padStart(2,'0')+':'+String(x.exp%60).padStart(2,'0'):'','المدة الفعلية':x.worked!==null?dur(x.worked):'','الفرق (دقيقة)':x.diff!==null?x.diff:'','الحالة':x.st,'ملاحظات':r.note||''}});
  rows.push({'التاريخ':'الإجمالي','المدة الفعلية':dur(mo.worked),'الفرق (دقيقة)':mo.net,'عدد الأذونات':mo.permUsed,'ملاحظات':'المطلوب '+dur(mo.req)});
  const ws=XLSX.utils.json_to_sheet(rows);ws['!cols']=[{wch:12},{wch:10},{wch:12},{wch:10},{wch:10},{wch:12},{wch:16},{wch:14},{wch:14},{wch:16},{wch:28}];ws['!views']=[{rightToLeft:true}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'الحضور');
  dl('الحضور_والانصراف_'+attM+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
