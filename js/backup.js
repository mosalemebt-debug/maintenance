/* النسخ الاحتياطي */
/* ---------- النسخ الاحتياطي ---------- */
/* تحقق: أي مجموعة من الوحدات الجديدة مش موجودة في آخر نسخة احتياطية */
function bkCheck(){
  const lb=localStorage.getItem('lastBackup');
  const counts={tasks,taskRuns,readings,vendors,pmDocs,gasLog,kpiSnap};
  const missing=BK_NEW.filter(c=>c!=='attachments'&&!(counts[c]||[]).length);
  return `<div class="card ${lb?'':'s-warn'}"><b>النسخة الاحتياطية بعد التحديث</b>
  <div class="msg">النسخة بقت تشمل: المهام الوقائية (${tasks.length})، سجل التنفيذ (${taskRuns.length})، القراءات (${readings.length})، الشركات (${vendors.length})، إصدارات الخطة (${pmDocs.length})، سجل الأسطوانات (${gasLog.length})، مؤشرات الأداء (${kpiSnap.length}).</div>
  ${lb?'':'<div class="msg">خُد نسخة جديدة بعد التحديث عشان تثبت الوحدات الجديدة.</div>'}
  ${missing.length?'<div class="msg">وحدات لسه فاضية ('+missing.map(c=>SEC[c]||c).join('، ')+') — مش مشكلة، بتتحفظ فور ما يبقى فيها بيانات.</div>':''}
  <div class="msg">ملاحظة: صور المرفقات نفسها مش بتتحط في ملف JSON (بتتحفظ في قاعدة البيانات)؛ ملفات النسخة بتشمل بياناتها الوصفية فقط.</div></div>`;
}
function vBackup(){
  const lb=localStorage.getItem('lastBackup');
  return `<div class="card"><b>النسخ الاحتياطي</b><div class="msg">آخر نسخة من هذا الجهاز: ${lb?dFmt(lb):'لا يوجد'}</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="backupJSON()">تحميل نسخة كاملة (JSON)</button><button class="btn alt" onclick="backupXlsx()">تحميل Excel (للقراءة والتحليل)</button>
  <label class="btn alt" style="flex-direction:row">استعادة من ملف JSON<input type="file" accept=".json" onchange="restoreJSON(this.files[0])" hidden></label></div>
  <div id="bkmsg" class="msg"></div></div>
  ${bkCheck()}<div class="card"></div>`;
}
/* كل المجموعات اللي بتتدخل النسخة — أي مجموعة جديدة لازم تتضاف هنا وفي restoreJSON وbackupXlsx */
const BK_COLS=['notices','purchases','rounds','settings','assets','stock','jobsheets','assetLog','attendance','audit','tasks','taskRuns','readings','vendors','pmDocs','gasLog','kpiSnap','pmCells'];
const BK_NEW=['tasks','taskRuns','readings','vendors','pmDocs','gasLog','kpiSnap','pmCells','attachments'];
const bkData=()=>({app:'maintenance',v:2,at:new Date().toISOString(),notices,purchases,rounds,settings,assets,stock,jobsheets,assetLog,attendance,audit:auditLog,tasks,taskRuns,readings,vendors,pmDocs,gasLog,kpiSnap,pmCells,
  /* المرفقات بتتحفظ كمetadata فقط لو حجمها كبير؛ الصور نفسها في مجموعة attachments ومش بتتحط في الـJSON لتقليل الحجم */
  attachmentsMeta:attachments.map(a=>({id:a.id,ref:a.ref,kind:a.kind,name:a.name,size:a.size,at:a.at}))});
function backupJSON(){const d=bkData();dl('نسخة_احتياطية_'+ymd(new Date())+'.json',new Blob([JSON.stringify(d)],{type:'application/json'}));localStorage.setItem('lastBackup',ymd(new Date()));render()}
function backupXlsx(){
  const wb=XLSX.utils.book_new(),add=(n,rows)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{}]),n);
  add('الصيانة العلاجية',notices.map(n=>({م:n.n,المرجع:n.ref,التاريخ:n.date,'وقت بدء الإصلاح':n.time,'وقت الانتهاء':n.endtime,القسم:n.dept,المكان:n.loc,المبلّغ:n.reporter,العطل:n.details,الإجراء:n.action,الحالة:n.status,'تاريخ الإصلاح':n.fixdate,'ممثل الصيانة (الفني المنفّذ)':n.rep,'يحتاج شراء':n.needbuy,الأولوية:n.prio,ملاحظات:n.notes})));
  add('طلبات الشراء',purchases.map(p=>({م:p.k,الإخطار:p.ref,الصنف:p.item,الكمية:p.qty,الحالة:p.status,'تاريخ الطلب':p.rdate,'الموافقة':aprOf(p),'تاريخ الموافقة':p.apprDate,'التوريد / التركيب':DELV(p),'اعتماد المالية':p.fin,'تاريخ قرار المالية':p.finDate,'مرجع القرار':p.finRef,'سبب الرفض':p.finWhy,'تاريخ التوريد':p.ddate,'تاريخ التركيب':p.idate,ملاحظات:p.notes})));
  const rr=[];Object.entries(rounds).forEach(([d,r])=>Object.entries(rnd(d,r).marks).forEach(([k,v])=>{const [i,j]=k.split('_');rr.push({التاريخ:d,المشرف:r.sup||'',المكان:AL(d)[i].a,التخصص:CATS[j],النتيجة:v})}));add('المرور اليومي',rr);
  add('JobSheet',jobsheets.map(j=>({الرقم:j.no,الشركة:j.contractor,التاريخ:j.date,الإخطارات:j.refs,الموقع:j.dept,'نطاق العمل':j.scope,الحالة:j.status,'التكلفة النهائية':j.cost})));
  add('الأصول',assets.map(a=>({الكود:a.code,الاسم:a.name,النوع:a.type,الموقع:a.loc,'قيمة الاستبدال':a.value,الطريقة:a.mode||'فردي',العدد:a.qty||''})));
  add('المخزن',stock.map(x=>({الصنف:x.name,الرصيد:x.qty,'الحد الأدنى':x.min,الوحدة:x.unit,'سعر الوحدة':x.cost})));
  add('الحضور والانصراف',attendance.filter(a=>a.kind!=='sched').map(a=>({'المستخدم':a.user||'—','التاريخ':a.date||a.id,النوع:a.type||'work',الحضور:a.in,الانصراف:a.out,'عدد الأذونات':a.perm||0,ملاحظات:a.note})));
  add('المهام الوقائية',tasks.map(t=>({الكود:t.code,النظام:t.system,الأصل:t.assetCode,المهمة:t.task,التكرار:t.freq,المعيار:t.std,المنفّذ:t.executor,الشركة:(vendors.find(v=>v.id===t.vendorId)||{}).name||'','بند الخطة':t.planRef,المصدر:t.source,نشطة:t.active===false?'لا':'نعم'})));
  add('تنفيذ المهام',taskRuns.map(r=>{const t=tasks.find(x=>x.id===r.taskId)||{};return{الكود:t.code||'',المهمة:t.task||'',الاستحقاق:r.due,'تاريخ التنفيذ':r.doneAt,المنفّذ:r.by,النتيجة:r.result,ملاحظات:r.note,القيم:r.values?Object.entries(r.values).map(([k,v])=>k+': '+v).join(' | '):''}}));
  add('القراءات الفنية',readings.map(r=>({التاريخ:r.at,الأصل:r.assetCode,النوع:r.kind,القيمة:r.value,الوحدة:r.unit,'الحد الأدنى':r.min,'الحد الأعلى':r.max,المنفّذ:r.by,ملاحظات:r.note})));
  add('الشركات والعقود',vendors.map(v=>({الشركة:v.name,النوع:v.type,المسئول:v.contact,الهاتف:v.phone,'العقد من':v.contractFrom,'العقد إلى':v.contractTo,'قيمة العقد':v.value,'أمر الشراء':v.poNo,'دورية الزيارة':v.visitEvery,'الزيارة القادمة':v.nextVisit,'الضمان حتى':v.warrantyTo})));
  add('سجل التعديلات',auditLog.map(a=>({الوقت:a.at,المستخدم:a.by,القسم:SEC[a.col]||a.col,البند:a.label,الإجراء:a.action,التغييرات:a.ch?Object.entries(a.ch).map(([k,v])=>(FL[k]||k)+': '+v[0]+' ← '+v[1]).join(' | '):''})));
  dl('نسخة_Excel_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));localStorage.setItem('lastBackup',ymd(new Date()));render();
}
async function restoreJSON(f){
  if(!f)return;let d;try{d=JSON.parse(await f.text())}catch(e){alert('الملف غير صالح');return}
  if(d.app!=='maintenance'||!confirm('استعادة البيانات من النسخة؟ سيتم تحديث السجلات المطابقة.'))return;
  const m=document.getElementById('bkmsg');let c=0;
  const put=async(col,arr)=>{for(const x of arr){const {id,...rest}=x;await db.collection(col).doc(id).set(rest);c++;if(m&&c%20===0)m.textContent='جاري الاستعادة... '+c}};
  await put('notices',d.notices||[]);await put('purchases',d.purchases||[]);await put('assets',d.assets||[]);await put('assetLog',d.assetLog||[]);await put('jobsheets',d.jobsheets||[]);await put('stock',d.stock||[]);await put('attendance',d.attendance||[]);
  await put('tasks',d.tasks||[]);await put('taskRuns',d.taskRuns||[]);await put('readings',d.readings||[]);await put('vendors',d.vendors||[]);await put('pmDocs',d.pmDocs||[]);await put('gasLog',d.gasLog||[]);await put('kpiSnap',d.kpiSnap||[]);await put('pmCells',d.pmCells||[]);
  for(const [id,r] of Object.entries(d.rounds||{})){await db.collection('rounds').doc(id).set(r);c++}
  if(m)m.textContent='تمت استعادة '+c+' سجل.';toast('تمت الاستعادة ✓');
}
