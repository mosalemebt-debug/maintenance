/* سجل القراءات الفنية + الخزانات والمياه + الغازات والأسطوانات */
const RD_KINDS=['فولت','تردد','ضغط','ساعات','سولار','أمبير','حرارة','تحليل مياه'];
let rdF={asset:'',kind:''};
const rdOut=r=>{const v=+r.value,mn=+r.min,mx=+r.max;return (mn&&v<mn)||(mx&&v>mx)};
function rdAssetList(){return [...new Set([...assets.map(a=>a.code),...readings.map(r=>r.assetCode)].filter(Boolean))].sort()}
/* ===== نقاط القراءة المستخلصة من بنود الخطة (اللي ليها حقول قيم) ===== */
function rdPoints(){
  const out=[];
  (typeof tasks!=='undefined'?tasks:[]).filter(t=>t.active!==false&&t.status!=='موقوف').forEach(t=>{
    const vf=pmValFields(t);
    if(!vf.length)return;
    const i=pmInfo(t);
    vf.forEach(f=>{
      const label=f[1],unit=f[2]||'',mn=+f[3]||0,mx=+f[4]||0;
      const rs=readings.filter(r=>String(r.kind||'')===label&&(!r.taskId||r.taskId===t.id))
        .sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
      const last=rs[0]||null;
      out.push({t,key:f[0],label,unit,mn,mx,due:i.due,late:i.late,week:i.inWeek,last,out:last?rdOut(last):false});
    });
  });
  return out.sort((a,b)=>String(a.due).localeCompare(String(b.due)));
}
/* آخر قراءة لنقطة معينة */
function rdPointLast(p){return p.last}
let rdNew=false,rdShow='due';
function vReadings(){
  const pts=rdPoints();
  const due=pts.filter(p=>p.late||p.week),late=pts.filter(p=>p.late);
  const shown=rdShow==='late'?late:rdShow==='all'?pts:due;
  const list=readings.filter(r=>(!rdF.asset||r.assetCode===rdF.asset)&&(!rdF.kind||r.kind===rdF.kind));
  const out=list.filter(rdOut).length;
  const assetsSel=rdAssetList();
  const chart=rdChart(list);
  const pRow=p=>{
    const st=p.late?'<span class="s-bad">متأخر</span>':p.week?'<span class="s-warn">هذا الأسبوع</span>':'<span class="msg">قادم</span>';
    const lim=(p.mn||p.mx)?((p.mn||'—')+' → '+(p.mx||'—')+' <a href="#" onclick="rdLimits(\''+p.t.id+'\',\''+p.key+'\');return false" style="font-size:10px">✎</a>'):'<span class="s-warn">بدون حدود</span> <a href="#" onclick="rdLimits(\''+p.t.id+'\',\''+p.key+'\');return false" style="font-size:10px">حدّد</a>';
    return `<tr><td><b>${esc(p.t.code||'')}</b></td><td class="l">${esc(p.t.task)}</td><td>${esc(p.t.system||'')}</td><td>${esc(p.label)}</td><td>${esc(p.unit||'—')}</td><td class="msg">${lim}</td><td>${esc(p.t.freq||'')}</td>
      <td class="${p.out?'s-bad':''}">${p.last?esc(p.last.value)+' <span class="msg">('+fd(p.last.at)+')</span>':'<span class="msg">—</span>'}</td>
      <td class="${p.late?'s-bad':''}">${fd(p.due)}</td><td>${st}</td>
      <td><button class="btn sm" onclick="rdDlg('${p.t.id}','${p.key}')">تسجيل قراءة</button></td></tr>`;
  };
  return `<div class="card"><div class="row" style="align-items:center">
    <b style="flex:1">القراءات الفنية</b>
    <button class="btn alt" onclick="rdGuide()">📘 دليل التشغيل</button>
    <button class="btn alt" onclick="rdNew=!rdNew;render()">${rdNew?'إخفاء نموذج القراءة':'＋ قراءة لأصل تاني'}</button>
  </div>
  <div class="grid" style="margin-top:8px">
    <div class="k ${late.length?'s-bad':'s-ok'}"><b>${late.length}</b>نقطة قراءة متأخرة</div>
    <div class="k ${pts.filter(p=>p.week).length?'s-warn':''}"><b>${pts.filter(p=>p.week).length}</b>مستحقة هذا الأسبوع</div>
    <div class="k"><b>${pts.length}</b>نقطة قراءة معرّفة في الخطة</div>
    <div class="k ${out?'s-bad':''}"><b>${out}</b>قراءة خارج الحدود</div>
  </div>
  <div class="msg" style="margin-top:6px">القراءات المستحقة بتتحسب من بنود الخطة اللي ليها قيمة مقاسة (فولت/تردد/أمبير/ضغط/ساعات/حرارة) — نفس استحقاق البند وتكراره.</div></div>

  ${rdNew?`<div class="card"><b>تسجيل قراءة فنية لأي أصل</b><div class="row" style="margin-top:6px">
  <label>التاريخ<input type="date" id="rd_at" value="${pmToday()}"></label>
  <label>الأصل (الكود)<input id="rd_asset" list="rdal" data-keep="1"><datalist id="rdal">${assetsSel.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>
  <label>النوع<select id="rd_kind">${RD_KINDS.map(k=>`<option>${k}</option>`).join('')}</select></label>
  <label>القيمة<input id="rd_val" type="number" step="0.1" style="width:110px"></label>
  <label>الوحدة<input id="rd_unit" style="width:80px" placeholder="V / Hz / bar"></label>
  <label>الحد الأدنى<input id="rd_min" type="number" step="0.1" style="width:100px"></label>
  <label>الحد الأعلى<input id="rd_max" type="number" step="0.1" style="width:100px"></label>
  <label>ملاحظات<input id="rd_note" data-keep="1"></label>
  <button class="btn" onclick="rdAdd()">تسجيل</button></div>
  <div class="msg">القراءة اللي بره الحدود بتتعلّم بالأحمر تلقائياً، وبتتحول لتنبيه في لوحة المؤشرات.</div></div>`:''}

  <div class="card"><div class="fbar"><label>اعرض<select onchange="rdShow=this.value;render()">
    <option value="due" ${rdShow==='due'?'selected':''}>المستحق (متأخر + هذا الأسبوع)</option>
    <option value="late" ${rdShow==='late'?'selected':''}>المتأخر بس</option>
    <option value="all" ${rdShow==='all'?'selected':''}>كل نقاط القراءة</option></select></label>
    <span class="msg">${shown.length} نقطة${pts.length?'':' — مفيش بنود في الخطة ليها قيمة مقاسة، استخدم «قراءة لأصل تاني» أو اضبط حقول القيمة في بند الخطة'}</span></div>
  <div class="wrap" style="margin-top:6px"><table><tr>${['الكود','نقطة القراءة','النظام','النوع','الوحدة','الحدود','التكرار','آخر قراءة','الاستحقاق','الحالة','إجراء'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${shown.map(pRow).join('')||'<tr><td colspan="11">مفيش نقاط قراءة مستحقة دلوقتي</td></tr>'}</table></div></div>

  <div class="card"><div class="fbar"><label>الأصل<select onchange="liveFilter(this,rdF,'asset')"><option value="">الكل</option>${assetsSel.map(c=>`<option ${rdF.asset===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
  <label>النوع<select onchange="liveFilter(this,rdF,'kind')"><option value="">الكل</option>${RD_KINDS.map(k=>`<option ${rdF.kind===k?'selected':''}>${k}</option>`).join('')}</select></label>
  <button class="btn sm alt" onclick="rdF={asset:'',kind:''};render()">مسح</button><button class="btn sm alt" onclick="rdExport()">تصدير Excel</button><span class="msg">${list.length} قراءة${out?' · '+out+' خارج الحدود':''}</span></div></div>
  ${chart}
  <div class="card wrap"><table><tr>${['التاريخ','الأصل','النوع','القيمة','الوحدة','الحدود','المنفّذ','ملاحظات'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${list.slice(0,200).map(r=>`<tr class="${rdOut(r)?'s-bad':''}"><td>${fd(r.at)}</td><td>${esc(r.assetCode||'')}</td><td>${esc(r.kind||'')}</td><td><b>${esc(r.value)}</b></td><td>${esc(r.unit||'')}</td><td class="msg">${+r.min||+r.max?(+r.min||'—')+' → '+(+r.max||'—'):''}</td><td>${esc(r.by||'')}</td><td class="l">${esc(r.note||'')}</td></tr>`).join('')||'<tr><td colspan="8">لا توجد قراءات مسجلة</td></tr>'}</table></div>`;
}
/* ===== نافذة تسجيل قراءة لنقطة من الخطة ===== */
function rdDlg(taskId,key){
  const t=tasks.find(x=>x.id===taskId);if(!t)return;
  const vf=pmValFields(t);if(!vf.length){alert('البند ده ملهاش قيمة مقاسة معرّفة');return}
  const f=vf.find(x=>x[0]===key)||vf[0];
  const i=pmInfo(t);
  const old=document.getElementById('rdd');if(old)old.remove();
  const d=document.createElement('div');d.id='rdd';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:70;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card" style="max-width:560px;width:100%">
   <b>قراءة: ${esc(t.code||'')} – ${esc(f[1])}</b>
   <div class="msg">${esc(t.task)}<br>${esc(t.system||'')} · التكرار ${esc(t.freq||'')} · الاستحقاق ${fd(i.due)} · الوحدة ${esc(f[2]||'—')} · الحدود ${(f[3]||f[4])?(f[3]||'—')+' → '+(f[4]||'—'):'مش محددة'}</div>
   <div class="grid" style="margin-top:8px">
     <label>التاريخ<input type="date" id="rdd_at" value="${pmToday()}"></label>
     <label>القيمة (${esc(f[2]||'')})<input id="rdd_val" type="number" step="0.1" autofocus></label>
   </div>
   <label style="margin-top:8px">ملاحظات<input id="rdd_note"></label>
   <label style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="rdd_run" value="1" checked style="width:auto"> سجّل تنفيذ البند في الخطة كمان</label>
   <div class="row" style="margin-top:8px"><button class="btn" onclick="rdDlgSave('${t.id}','${f[0]}')">حفظ القراءة</button><button class="btn alt" onclick="document.getElementById('rdd').remove()">إلغاء</button></div>
  </div>`;
  document.body.appendChild(d);
  setTimeout(()=>{const e=document.getElementById('rdd_val');if(e)e.focus()},80);
}
async function rdDlgSave(taskId,key){
  const t=tasks.find(x=>x.id===taskId);if(!t)return;
  const vf=pmValFields(t);const f=vf.find(x=>x[0]===key)||vf[0];
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const val=g('rdd_val');
  if(val===''){alert('اكتب القيمة');return}
  const at=g('rdd_at')||pmToday();
  const o={at,assetCode:String(t.assetCode||''),kind:f[1],value:+val,unit:f[2]||'',min:+f[3]||0,max:+f[4]||0,by:window.USER_EMAIL||'',note:g('rdd_note').trim(),taskId:t.id,point:f[0],created:new Date().toISOString()};
  const id='rd'+Date.now()+'-'+DEV;readings.unshift({id,...o});
  await db.collection('readings').doc(id).set(o);
  if(g('rdd_run')==='1')await rdSaveRun(t,at,{[f[0]]:+val});
  const box=document.getElementById('rdd');if(box)box.remove();
  toast(rdOut(o)?'⚠ القراءة خارج الحدود — اتسجلت واتعلّمت':'تم تسجيل القراءة ✓');render();
}
/* تنفيذ بند الخطة من شاشة القراءة (من غير ما يعيد تسجيل القراءة) */
async function rdSaveRun(t,date,values){
  const rid='tr'+Date.now()+'-'+DEV;
  const o={taskId:t.id,due:pmInfo(t).due,doneAt:date,by:window.USER_EMAIL||'',result:'تم',values,note:'تسجيل قراءة من صفحة القراءات',at:new Date().toISOString()};
  taskRuns.unshift({id:rid,...o});
  await db.collection('taskRuns').doc(rid).set(o);
}
/* ===== تحديد/تعديل حدود نقطة قراءة ===== */
function rdLimits(taskId,key){
  const t=tasks.find(x=>x.id===taskId);if(!t)return;
  const vf=pmValFields(t);const f=vf.find(x=>x[0]===key);if(!f)return;
  const old=document.getElementById('rdl');if(old)old.remove();
  const d=document.createElement('div');d.id='rdl';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:75;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card" style="max-width:520px;width:100%">
   <b>حدود القراءة: ${esc(f[1])} — ${esc(t.code||'')}</b>
   <div class="msg">${esc(t.task)}<br>الحدود بتتطبق على كل القراءات الجديدة لنفس النقطة، والقديم ما بيتغيّرش.</div>
   <div class="grid" style="margin-top:8px">
    <label>الوحدة<input id="rdl_unit" value="${esc(f[2]||'')}" placeholder="bar / A / h"></label>
    <label>الحد الأدنى<input id="rdl_min" type="number" step="0.1" value="${f[3]||''}"></label>
    <label>الحد الأعلى<input id="rdl_max" type="number" step="0.1" value="${f[4]||''}"></label>
   </div>
   <div class="msg">سيب الحد فاضي أو صفر لو النقطة دي مش ليها حد (زي عدّاد ساعات التشغيل).</div>
   <div class="row" style="margin-top:8px"><button class="btn" onclick="rdLimitsSave('${t.id}','${f[0]}')">حفظ الحدود</button><button class="btn alt" onclick="document.getElementById('rdl').remove()">إلغاء</button></div>
  </div>`;
  document.body.appendChild(d);
}
async function rdLimitsSave(taskId,key){
  const t=tasks.find(x=>x.id===taskId);if(!t)return;
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const vf=pmValFields(t).map(f=>[f[0],f[1],f[2]||'',+f[3]||0,+f[4]||0]);
  const i=vf.findIndex(f=>f[0]===key);if(i<0)return;
  vf[i][2]=g('rdl_unit').trim();vf[i][3]=+g('rdl_min')||0;vf[i][4]=+g('rdl_max')||0;
  await db.collection('tasks').doc(t.id).update({vals:vf});
  t.vals=vf;
  const box=document.getElementById('rdl');if(box)box.remove();
  toast('تم حفظ حدود القراءة ✓');render();
}
/* ===== دليل التشغيل ===== */
function rdGuide(){
  const pts=rdPoints();
  const noRange=pts.filter(p=>!(p.mn||p.mx));
  const noUnit=pts.filter(p=>!p.unit);
  const tankTasks=(typeof tasks!=='undefined'?tasks:[]).filter(t=>typeof isTankTask==='function'&&isTankTask(t));
  const grp={};
  pts.forEach(p=>{const k=p.t.system||'—';(grp[k]=grp[k]||[]).push(p)});
  const sec=Object.keys(grp).map(sys=>grp[sys].map((p,idx)=>`<tr>${idx===0?`<td rowspan="${grp[sys].length}"><b>${esc(sys)}</b></td>`:''}<td class="l">${esc(p.t.task)}</td><td>${esc(p.label)}</td><td>${esc(p.unit||'—')}</td><td class="msg">${(p.mn||p.mx)?(p.mn||'—')+' → '+(p.mx||'—'):'<span class="s-warn">مش محدد</span>'}</td><td>${esc(p.t.freq||'')}</td></tr>`).join('')).join('');
  const d=document.createElement('div');d.id='rdg';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:80;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:860px;margin:16px auto">
  <b>دليل تشغيل صفحة القراءات الفنية</b>
  <div class="msg" style="margin-top:6px">الصفحة دي بتسجل القيم المقاسة للأجهزة (فولت، تردد، أمبير، ضغط، ساعات تشغيل، حرارة). القراءة اللي بره الحدود بتتعلّم بالأحمر وبتظهر في لوحة المؤشرات.</div>

  <div class="card" style="margin-top:10px"><b>١) مين بياخد قراءات</b>
  ${pts.length?`<div class="msg">البنود دي جاية من خطة الصيانة نفسها — أي بند فيه قيمة مقاسة. مفيش حاجة مضافة من عندي.</div>
  <div class="wrap" style="margin-top:6px"><table><tr>${['النظام','البند','القراءة','الوحدة','الحدود','التكرار'].map(x=>`<th>${x}</th>`).join('')}</tr>${sec}</table></div>`
  :'<div class="msg s-warn">مفيش بنود في الخطة معرّف لها قراءات لحد الآن. عرّف حقول القيمة في بنود الخطة الأول (أو استخدم «قراءة لأصل تاني»).</div>'}
  ${tankTasks.length?`<div class="msg" style="margin-top:6px">ومهام الخزانات (${tankTasks.length} بند) بتسجل «تحليل مياه» نتيجته مطابق/غير مطابق — التكرار المسجل في البرنامج: كل ٣ شهور (تأكيد مدير الصيانة).</div>`:''}
  </div>

  <div class="card" style="margin-top:10px"><b>٢) إزاي تسجل قراءة (خطوة بخطوة)</b>
  <div class="msg">١. افتح «الخطة الوقائية» من القائمة، واختار تاب <b>«القراءات»</b>.<br>
  ٢. فوق هتلاقي جدول <b>النقاط المستحقة</b>: كل سطر فيه الكود والبند ونوع القراءة والوحدة والحدود وآخر قراءة والاستحقاق.<br>
  ٣. دوس <b>«تسجيل قراءة»</b> جنب السطر.<br>
  ٤. اكتب القيمة اللي قريتها من الجهاز، والتاريخ (افتراضيًا النهاردة)، وأي ملاحظة.<br>
  ٥. سيب علامة <b>«سجّل تنفيذ البند في الخطة كمان»</b> لو القراءة دي هي تنفيذ البند فعلاً — البند هيتقفل ويدخل سجل التنفيذ.<br>
  ٦. دوس <b>«حفظ القراءة»</b>. لو القيمة بره الحدود هتظهر رسالة تحذير والقراءة بتتسجل ومتعلّمة بالأحمر.<br>
  — لأي جهاز مش في القائمة: زرار <b>«＋ قراءة لأصل تاني»</b> فوق، وفيه تكتب الأصل والنوع والوحدة والحدود بنفسك.</div>
  </div>

  <div class="card" style="margin-top:10px"><b>٣) محتاج تأكيدك (ناقص في البيانات)</b>
  ${(noRange.length||noUnit.length)?`<div class="msg">النقاط دي معرّف لها قراءة بس مفيهاش حد أدنى/أعلى (أو مفيهاش وحدة) في الخطة — محتاج تحددها علشان التحذير يشتغل:</div>
  <div class="wrap" style="margin-top:6px"><table><tr><th>النظام</th><th>البند</th><th>القراءة</th><th>الناقص</th></tr>
  ${[...noRange,...noUnit.filter(p=>!noRange.includes(p))].map(p=>`<tr><td>${esc(p.t.system||'')}</td><td class="l">${esc(p.t.task)}</td><td>${esc(p.label)}</td><td class="s-warn">${!p.unit?'الوحدة ':''}${!(p.mn||p.mx)?'الحد الأدنى/الأعلى':''}</td></tr>`).join('')}</table></div>`
  :'<div class="msg">كل نقاط القراءة المعرّفة ليها حدود ووحدة.</div>'}
  </div>
  <div class="row" style="margin-top:10px"><button class="btn alt" onclick="document.getElementById('rdg').remove()">إغلاق</button></div>
  </div>`;
  document.body.appendChild(d);
}
function rdChart(list){
  const rows=list.filter(r=>!isNaN(+r.value)&&r.kind!=='تحليل مياه').slice(0,30).reverse();
  if(rows.length<2)return '';
  const W=680,H=140,vals=rows.map(r=>+r.value),mn=Math.min(...vals),mx=Math.max(...vals),sp=mx-mn||1;
  const pts=rows.map((r,i)=>[20+i*(W-40)/(rows.length-1),H-20-((+r.value-mn)/sp)*(H-40)]);
  return `<div class="card"><b>آخر ${rows.length} قراءة</b><div class="msg">${esc(rows[0].kind||'')}${rdF.asset?' · '+esc(rdF.asset):''} · من ${esc(mn)} إلى ${esc(mx)}</div>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;max-height:170px;direction:ltr"><polyline fill="none" stroke="#1f4e79" stroke-width="2" points="${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="#1f4e79"><title>${esc(rows[i].value)} – ${fd(rows[i].at)}</title></circle>`).join('')}</svg></div>`;
}
async function rdAdd(){
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const asset=g('rd_asset').trim(),kind=g('rd_kind'),v=g('rd_val');
  if(!asset){alert('اكتب كود الأصل');return}
  if(v===''){alert('اكتب القيمة');return}
  const o={at:g('rd_at')||pmToday(),assetCode:asset,kind,value:(kind==='تحليل مياه'?v:+v),unit:g('rd_unit'),min:+g('rd_min')||0,max:+g('rd_max')||0,by:window.USER_EMAIL||'',note:g('rd_note').trim(),created:new Date().toISOString()};
  const id='rd'+Date.now()+'-'+DEV;readings.unshift({id,...o});
  await db.collection('readings').doc(id).set(o);
  const f=document.getElementById('rd_val');if(f)f.value='';
  toast(rdOut(o)?'⚠ القراءة خارج الحدود المسموحة — اتسجلت واتعلّمت':'تم تسجيل القراءة ✓');render();
}
/* إدخال قراءة سريع من كارت الأصل */
function rdQuick(code){
  rdF={asset:code,kind:''};pmTab='read';go('pm');
  setTimeout(()=>{const e=document.getElementById('rd_asset');if(e){e.value=code;e.focus()}},150);
}
function rdExport(){
  const rows=readings.map(r=>({التاريخ:r.at,الأصل:r.assetCode,النوع:r.kind,القيمة:r.value,الوحدة:r.unit,'الحد الأدنى':r.min,'الحد الأعلى':r.max,'خارج الحدود':rdOut(r)?'نعم':'لا',المنفّذ:r.by,ملاحظات:r.note}));
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{}]),'القراءات الفنية');
  dl('القراءات_الفنية_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
/* ================= الخزانات والمياه (P2-10) ================= */
function vWater(){
  const tanks=assets.filter(a=>a.type==='خزان مياه');
  const tankTasks=tasks.filter(t=>isTankTask(t)||t.system==='الخزانات والمياه');
  const rows=tanks.map(a=>{
    const ts=tankTasks.filter(t=>!t.assetCode||sameCode(t.assetCode,a.code));
    const clean=ts.filter(t=>/تطهير/.test(t.task)).map(t=>pmLastRun(t.id)).filter(Boolean).sort((x,y)=>String(y.doneAt).localeCompare(String(x.doneAt)))[0];
    const test=readings.filter(r=>r.kind==='تحليل مياه'&&(!r.assetCode||sameCode(r.assetCode,a.code))).sort((x,y)=>String(y.at).localeCompare(String(x.at)))[0];
    const next=clean?pmNext(clean.doneAt,'ربع سنوي',1):'';
    return{a,clean,test,next};
  });
  return `<div class="card"><b>الخزانات وجودة المياه</b><div class="msg">التطهير كل ٣ شهور وتحليل مياه معتمد كل ٣ شهور (تأكيد مدير الصيانة). مهمة التطهير مش بتتقفل من غير تسجيل نتيجة التحليل.</div>
  <div class="row" style="margin-top:6px"><button class="btn" onclick="pmSeed()">استيراد مهام الخزانات</button><button class="btn alt" onclick="rdExport()">تصدير القراءات</button></div></div>
  <div class="card wrap"><table><tr>${['الكود','الخزان','السعة','آخر تطهير','التطهير القادم','آخر تحليل','النتيجة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${rows.map(x=>`<tr><td><b>${esc(x.a.code)}</b></td><td class="l">${esc(x.a.name)}</td><td>${esc(x.a.tankCap||x.a.cap||'')} م³</td><td>${x.clean?fd(x.clean.doneAt):'—'}</td><td class="${x.next&&x.next<pmToday()?'s-bad':''}">${x.next?fd(x.next):'—'}</td><td>${x.test?fd(x.test.at):'—'}</td><td class="${x.test?(x.test.value==='مطابق'?'s-ok':'s-bad'):''}">${x.test?esc(x.test.value):'—'}</td><td><button class="btn sm alt" onclick="go('assets')">كارت الأصل</button></td></tr>`).join('')||'<tr><td colspan="8">مفيش خزانات مسجلة — سجّل الخزانات من سجل الأصول بنوع «خزان مياه» (TK-01، TK-02، TK-03)</td></tr>'}</table></div>
  <div class="card"><b>مهام الخزانات</b><div class="wrap" style="margin-top:6px"><table><tr>${['الكود','المهمة','التكرار','آخر تنفيذ','الاستحقاق','إجراء'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${tankTasks.map(pmInfo).map(i=>`<tr><td>${esc(i.t.code||'')}</td><td class="l">${esc(i.t.task)}</td><td>${esc(i.t.freq)}</td><td>${i.last?fd(i.last.doneAt):'—'}</td><td class="${i.late?'s-bad':''}">${fd(i.due)}</td><td><button class="btn sm" onclick="pmRunDlg('${i.t.id}')">تنفيذ</button></td></tr>`).join('')||'<tr><td colspan="6">لا توجد مهام خزانات</td></tr>'}</table></div></div>`;
}
/* ================= الغازات الطبية (P2-11) ================= */
const GASES=['أكسجين','نيتروجين','ثاني أكسيد كربون','هواء طبي'];
function vGas(){
  const gasAssets=assets.filter(a=>/غاز|أكسجين|نيتروجين|CO2|كومبريسور هواء/.test(a.type||''));
  const rows=gasLog.slice(0,100);
  return `<div class="card"><b>سجل تغيير الأسطوانات</b><div class="msg">الغازات الطبية بنوع أصل مستقل لكل شبكة، وقراءة ضغط يومية في «القراءات». لا توجد أجهزة إنذار غازات في الموقع (تأكيد مدير الصيانة) فمفيش مهام لها.</div>
  <div class="row" style="margin-top:6px"><label>التاريخ<input type="date" id="gl_at" value="${pmToday()}"></label><label>الغاز<select id="gl_gas">${GASES.map(g=>`<option>${g}</option>`).join('')}</select></label>
  <label>عدد الفارغ<input id="gl_e" type="number" min="0" value="0" style="width:90px"></label><label>عدد الممتلئ<input id="gl_f" type="number" min="0" value="0" style="width:90px"></label>
  <label>الضغط (bar)<input id="gl_p" type="number" step="0.1" style="width:100px"></label><label>المنفّذ<input id="gl_by" value="${esc(window.USER_EMAIL||'')}"></label><button class="btn" onclick="gasAdd()">تسجيل</button></div></div>
  <div class="card wrap"><table><tr>${['التاريخ','الغاز','فارغ','ممتلئ','الضغط','المنفّذ'].map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr><td>${fd(r.at)}</td><td>${esc(r.gas)}</td><td>${esc(r.empty)}</td><td>${esc(r.full)}</td><td>${esc(r.pressure||'')}</td><td>${esc(r.by||'')}</td></tr>`).join('')||'<tr><td colspan="6">لا يوجد سجل أسطوانات بعد</td></tr>'}</table></div>
  <div class="card"><b>أصول الغازات المسجلة (${gasAssets.length})</b><div class="msg">${gasAssets.map(a=>esc(a.code)+' – '+esc(a.type)).join(' · ')||'مفيش أصول غازات مسجلة — سجّلها من سجل الأصول (راك أكسجين/نيتروجين/CO2/كومبريسور هواء طبي/مخفض).'}</div></div>`;
}
async function gasAdd(){
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const o={at:g('gl_at')||pmToday(),gas:g('gl_gas'),empty:+g('gl_e')||0,full:+g('gl_f')||0,pressure:+g('gl_p')||0,by:g('gl_by'),created:new Date().toISOString()};
  const id='gl'+Date.now()+'-'+DEV;gasLog.unshift({id,...o});await db.collection('gasLog').doc(id).set(o);toast('تم تسجيل حركة الأسطوانات ✓');render();
}
