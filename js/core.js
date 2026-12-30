/* الثوابت والحالة العامة والدوال المساعدة */
const CATS=['كهرباء','سباكة','نجارة','نقاشة','ألومنيوم','شاشة','التكييف'];
const AREAS=[["الدور الثاني",["غرفة 201","غرفة 202","غرفة 203","غرفة 204","غرفة 205","غرفة 206","غرفة 207","غرفة 208","غرفة 209","غرفة 210","الحضانة","غرفة النفايات – الدور الثاني","الكافتيريا","العمليات","مخزن أدوية فرعي – الدور الثاني"]],
["الدور الأول",["عيادة 1","عيادة 2","عيادة 3","السجلات الطبية","عيادة 5","غرفة الدعم الطبي","حمام رجالي – الدور الأول","حمام حريمي – الدور الأول","غرفة 100 (حسابات المرضى)","غرفة 101","غرفة 102","غرفة 103","غرفة 104","غرفة 105","غرفة 106","غرفة 107","غرفة 108","غرفة نواب 1","غرفة نواب 2","مكتب مديرة الفندقة","مخزن أدوية رئيسي"]],
["الدور الأرضي",["الريسيبشن","مكتب مدير المستشفى","الخزن","غرفة طوارئ","غرفة IT","معمل التحليل","معمل الذكورة","التعقيم","الصيدلية","المطبخ","المغسلة","حمام رجالي – الأرضي","حمام حريمي – الأرضي"]]];
const ALL=AREAS.flatMap(([f,l])=>l.map(a=>({f,a})));
/* ---- قائمة أماكن المرور اليومي ----
   مفاتيح المرور المحفوظة مبنية على ترتيب القائمة، فمن 16/11/2026 بنستخدم القائمة الجديدة (ALL)
   والمرورات قبل التاريخ ده بتفضل على القائمة القديمة (ALL_OLD). مرور القائمة الجديدة بيتحفظ بعلامة v:2 */
const RCUT='2026-11-16';
const AREAS_OLD=[["الدور الثاني",["غرفة 201","غرفة 202","غرفة 203","غرفة 204","غرفة 205","غرفة 206","غرفة 207","غرفة 208","غرفة 209","غرفة 210","الحضانة","غرفة النفايات – الدور الثاني","الكافتيريا","العمليات","مخزن أدوية فرعي – الدور الثاني"]],
["الدور الأول",["عيادة 1","عيادة 2","عيادة 3","عيادة 4","عيادة 5","غرفة الدعم الطبي","حمام رجالي – الدور الأول","حمام حريمي – الدور الأول","غرفة 100 (حسابات المرضى)","غرفة 101 (استراحة د. الأطفال)","غرفة 102","غرفة 103","غرفة 104 (نائب د. النساء)","غرفة 105","غرفة 106","غرفة 107 (مخزن)","غرفة 108 (مخزن الفندقة)","مكتب مديرة الفندقة","مخزن أدوية رئيسي"]],
["الدور الأرضي",["الريسيبشن","مكتب مدير المستشفى","الخزن","غرفة طوارئ","غرفة IT","معمل التحليل","معمل الذكورة","التعقيم","الصيدلية","المطبخ","المغسلة","حمام رجالي – الأرضي","حمام حريمي – الأرضي"]]];
const ALL_OLD=AREAS_OLD.flatMap(([f,l])=>l.map(a=>({f,a})));
/* قائمة أماكن المرور: من إعدادات المواقع لو موجودة (مع استبعاد الأماكن المعلَّمة «لا تحتاج مرور»)، وإلا القائمة الثابتة */
/* حمامات الغرف برّه المرور اليومي، وحمام رجالي/حريمي/سيدات بيفضلوا (قرار ٣٠ ديسمبر ٢٠٢٦) */
const rBathOK=a=>/رجالي|حريمي|سيدات/.test(String(a||''));
const rSkip=a=>/حمام/.test(String(a||''))&&!rBathOK(a);
/* «عام» مكان عام مش داخل في المرور اليومي (طلب ٣٠/١٢/٢٠٢٦) */
const rGen=a=>/^(عام|العام)$/.test(String(a||'').trim());
const rOut=a=>rSkip(a)||rGen(a);
function roundAreas(){
  const rows=(settings.locations||{}).rows;
  if(!rows||!rows.length)return ALL.filter(x=>!rOut(x.a));
  const g=[],ix={};
  rows.forEach(x=>{
    if(!x||x.nr)return;
    const f=x.f||'بدون دور';if(rGen(f))return;
    if(ix[f]===undefined){ix[f]=g.length;g.push([f,[]])}
    const lab=String(x.r||x.d||'').trim();if(lab&&!rOut(lab)&&!g[ix[f]][1].includes(lab))g[ix[f]][1].push(lab);
  });
  const out=g.flatMap(([f,l])=>l.map(a=>({f,a})));
  return out.length?out:ALL.filter(x=>!rOut(x.a));
}
const AL=d=>d<RCUT?ALL_OLD:roundAreas();
const REN={'عيادة 4':'السجلات الطبية','غرفة 101 (استراحة د. الأطفال)':'غرفة 101','غرفة 104 (نائب د. النساء)':'غرفة 104','غرفة 107 (مخزن)':'غرفة 107','غرفة 108 (مخزن الفندقة)':'غرفة 108'};
/* «لا يوجد» زي نسخة v41 اللي المستخدم رفعها (25/12/2026): الأماكن دي مفيهاش شاشة/تكييف،
   فخانتها بتيجي «لا يوجد» افتراضي. أي مكان تاني خاناته بتبدأ «صح». */
const NOSCR=['عيادة 1','عيادة 2','عيادة 3','السجلات الطبية','غرفة نواب 1','غرفة نواب 2','الخزن','غرفة طوارئ','معمل التحليل','معمل الذكورة','التعقيم','الصيدلية','المطبخ','المغسلة','حمام رجالي – الدور الأول','حمام حريمي – الدور الأول','حمام رجالي – الأرضي','حمام حريمي – الأرضي','مخزن أدوية رئيسي','مكتب مديرة الفندقة','غرفة 100 (حسابات المرضى)','غرفة الدعم الطبي','مخزن أدوية فرعي – الدور الثاني','الكافتيريا','غرفة النفايات – الدور الثاني','الحضانة'];
const NOAC=['غرفة النفايات – الدور الثاني','الكافتيريا','غرفة الدعم الطبي','حمام رجالي – الدور الأول','حمام حريمي – الدور الأول','حمام رجالي – الأرضي','حمام حريمي – الأرضي','مكتب مديرة الفندقة','الخزن','المطبخ','المغسلة'];
const rNone=(a,j)=>(CATS[j]==='شاشة'&&NOSCR.includes(a))||(CATS[j]==='التكييف'&&NOAC.includes(a));
/* افتراضي الخانة: «صح» — إلا المكان اللي مفيهوش البند (شاشة/تكييف) فبيبقى «لا يوجد» */
const rDef=(d,i,j)=>{const row=AL(d)[i];return (row&&rNone(row.a,j))?'لا يوجد':'✓';};
/* نقل علامات مرور من قائمة لقائمة (بالاسم) */
function mapRound(marks,notes,fromL,toL){
  const cn=a=>REN[a]||a,m={},n={};
  fromL.forEach((x,fi)=>{const ti=toL.findIndex(y=>cn(y.a)===cn(x.a));if(ti<0)return;
    CATS.forEach((c,j)=>{const v=(marks||{})[fi+'_'+j];if(v!==undefined)m[ti+'_'+j]=v});
    if((notes||{})[fi]!==undefined)n[ti]=notes[fi]});
  return{marks:m,notes:n};
}
const noneFix=(x,to)=>{if(to>=RCUT)Object.keys(x.marks).forEach(k=>{if(x.marks[k]==='✓'){const [i,j]=k.split('_');if(rNone(ALL[i].a,+j))x.marks[k]='لا يوجد'}});return x};
/* مفاتيح القائمة: الدور + المكان، وبها بننقل العلامات لو القائمة اتغيّرت */
const rKeys=L=>L.map(x=>x.f+'|'+x.a);
/* علامات مرور تاريخ معيّن بترتيب قائمة النهارده:
   r.keys موجودة (v:3) → نقل بالمفتاح؛ وإلا مرور قديم قبل 16/11 → ALL_OLD؛ وإلا (v:2) → ALL */
function rnd(date,r){
  r=r||{};
  if(!r.marks&&!r.notes)return{marks:{},notes:{}};
  const cur=rKeys(AL(date));
  let src=null;
  if(Array.isArray(r.keys)&&r.keys.length)src=r.keys;
  else if(date<RCUT)src=rKeys(ALL_OLD);
  else if(r.v===2)src=rKeys(ALL);
  if(!src||src.join('~')===cur.join('~'))return{marks:{...r.marks||{}},notes:{...r.notes||{}}};
  const m={},n={};
  src.forEach((k,si)=>{const ti=cur.indexOf(k);if(ti<0)return;
    CATS.forEach((c,j)=>{const v=(r.marks||{})[si+'_'+j];if(v!==undefined)m[ti+'_'+j]=v});
    if((r.notes||{})[si]!==undefined)n[ti]=r.notes[si]});
  return{marks:m,notes:n};
}
/* نقل مرور من تاريخ لتاريخ تاني (بالمفتاح لو القائمة اتغيّرت) */
function carry(marks,notes,from,to){
  const a=rKeys(AL(from)),b=rKeys(AL(to));
  if(a.join('~')===b.join('~'))return{marks:{...marks},notes:{...notes}};
  const m={},n={};
  a.forEach((k,i)=>{const j=b.indexOf(k);if(j<0)return;
    CATS.forEach((c,x)=>{const v=marks[i+'_'+x];if(v!==undefined)m[j+'_'+x]=v});
    if(notes[i]!==undefined)n[j]=notes[i]});
  return{marks:m,notes:n};
}
const ST=['تم الإصلاح','غير قابل للإصلاح','بانتظار شركة خارجية','بانتظار قطع غيار'];const LEGST=['تم جزئياً','إصلاح مؤقت','جاري التنفيذ','لم يتم الإصلاح'];const normN=o=>(LEGST.includes(o.status)?{...o,status:''}:o);
const PST=['لم يُطلب','جاري إعداد الطلب','تم الطلب','تم الشراء/التوريد','صرف من المخزن','تم التركيب'];
const APR=['لم تتم الموافقة','تمت الموافقة'];
const aprOf=p=>p.appr==='تمت الموافقة'?'تمت الموافقة':'لم تتم الموافقة';
const DELV=p=>p.status==='تم التركيب'?'تم التركيب':['تم الشراء/التوريد','صرف من المخزن'].includes(p.status)?'تم التوريد':'لم يتم';
const stCls=s=>s==='تم الإصلاح'?'s-ok':s==='غير قابل للإصلاح'?'s-bad':s?'s-warn':'';
let db=null,notices=[],purchases=[],rounds={},tab='daily',assetLog=[],jobsheets=[],assets=[],stock=[],settings={},auditLog=[],rdate=ymd(new Date());
/* وحدات الصيانة الوقائية والقراءات والشركات والمرفقات (تُملأ من الاشتراكات في app.js) */
let tasks=[],taskRuns=[],readings=[],vendors=[],pmDocs=[],attachments=[],gasLog=[],kpiSnap=[],pmCells=[],formRows=[],planRows=[];
const $=s=>document.querySelector(s);
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function goDay(v){const d=getDraft();if(d.dirty&&!confirm('فيه تعديلات غير محفوظة في المرور الحالي. تتجاهلها؟'))return render();draft=null;rdate=v;render()}
function shiftDay(n){const d=new Date(rdate+'T12:00:00');d.setDate(d.getDate()+n);goDay(ymd(d))}
/* منع تسجيل سجل التعديلات في عمليات الاستيراد/الاستعادة (معرّفة هنا لأن stock.js بيستخدمها قبل jobsheets.js) */
function noLog(fn){return async function(...a){window.NOLOG=true;try{return await fn.apply(this,a)}finally{window.NOLOG=false}}}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=r=>parseInt(String(r).replace(/\D/g,''))||0;
const ref=n=>'ع-'+String(n).padStart(2,'0');
/* لوجو المستشفى في أي مستند بيتصدّر */
const LOGO_URL='logo.png';
const logoImg=(h)=>`<img src="${LOGO_URL}" alt="" style="height:${h||40}px;width:${h||40}px;object-fit:contain;vertical-align:middle">`;
const fd=v=>{if(!v)return'';const d=new Date(v);return isNaN(d)?String(v):d.toLocaleDateString('en-GB')};
const toD=v=>{if(!v)return'';if(v instanceof Date)return v;const sv=String(v).trim().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));const m=sv.match(/^(\d{1,2})\D(\d{1,2})\D(\d{4})$/);if(m)return new Date(Date.UTC(+m[3],m[2]-1,+m[1]));const d=new Date(v);return isNaN(d)?String(v):d};
const iso=v=>{const d=toD(v);return d instanceof Date?d.toISOString().slice(0,10):d};

