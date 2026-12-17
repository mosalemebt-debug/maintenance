/* الخطة الوقائية: المهام الدورية والتنفيذ ومطابقة الخطة */
/* ================= أساسيات ================= */
const FREQ=['يومي','أسبوعي','شهري','ربع سنوي','نصف سنوي','سنوي'];
const EXEC=['داخلي','شركة'];
const PM_SRC=['خطة 3.2.8','دليل ص10','خطة+تأكيد ميداني','إضافة يدوية'];
const TSTAT=['نشط','موقوف','تعارض'];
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
  const tdy=pmToday(),late=d0<tdy,week=d0<=pmAddD(tdy,7);
  return{t,last,due:d0,late,week,off:t.active===false||t.status==='موقوف',conf:t.status==='تعارض'};
}
const pmDue=(days=7)=>tasks.filter(t=>t.active!==false&&t.status!=='موقوف').map(pmInfo).filter(x=>x.due<=pmAddD(pmToday(),days)).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
const pmBadge=()=>pmDue(0).length;
/* حقول القيم المقاسة المقترحة حسب نص المهمة */
function pmValFields(t){
  const s=(t.task||'')+' '+(t.std||''),out=[];
  if(/فولت|جهد/.test(s))out.push(['volt','الفولت','V',380,420]);
  if(/تردد|هرتز/.test(s))out.push(['freq','التردد','Hz',49,51]);
  if(/أمبير|امبير/.test(s))out.push(['amp','الأمبير','A',0,0]);
  if(/ضغط|مانومتر/.test(s))out.push(['press','الضغط','bar',0,0]);
  if(/ساعات|عداد/.test(s))out.push(['hours','ساعات التشغيل','h',0,0]);
  if(/حرارة|درجة/.test(s))out.push(['temp','الحرارة','°C',0,0]);
  if(!out.length&&t.vals&&t.vals.length)return t.vals;
  return out;
}
/* ================= عرض الخطة الوقائية ================= */
let pmTab='week',pmF={q:'',sys:'',freq:'',st:''};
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
  if(pmF.st==='هذا الأسبوع'&&!(i.week&&!i.late))return false;
  if(pmF.st==='نشطة'&&(t.active===false||t.status==='موقوف'))return false;
  if(pmF.st==='موقوف'&&t.status!=='موقوف')return false;
  if(pmF.st==='تعارض'&&t.status!=='تعارض')return false;
  return !pmF.q||norm([t.code,t.task,t.system,t.assetCode,t.std,t.planRef].join(' ')).includes(norm(pmF.q));
}
function pmRow(x){
  const t=x.t,last=x.last,v=pmVend(t.vendorId);
  const st=x.off?['موقوف','s-bad']:x.conf?['تعارض','s-bad']:x.late?['متأخرة','s-bad']:x.week?['مستحقة','s-warn']:['منتظمة','s-ok'];
  return `<tr><td><b>${esc(t.code||'')}</b><div class="msg">${esc(t.source||'')}</div></td><td class="l">${esc(t.task)}<div class="msg">${esc(t.system||'')}${t.assetCode?' · أصل '+esc(t.assetCode):''}${t.planRef?' · بند '+esc(t.planRef):''}${t.guideRef?' · '+esc(t.guideRef):''}</div></td>
  <td>${esc(t.freq||'')}${+t.everyN>1?' × '+t.everyN:''}</td><td>${esc(t.executor||'')}${v?'<div class="msg">'+esc(v.name)+'</div>':''}</td><td>${last?fd(last.doneAt||last.due):'—'}</td><td class="${x.late?'s-bad':''}">${fd(x.due)}</td><td class="${st[1]}">${st[0]}</td>
  <td><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap"><button class="btn sm" onclick="pmRunDlg('${t.id}')">تم</button><button class="btn sm alt" onclick="pmEdit('${t.id}')">تعديل</button><button class="btn sm alt" onclick="pmHistory('${t.id}')">السجل</button><button class="btn sm alt" onclick="pmToggle('${t.id}')">${t.active===false?'تفعيل':'إيقاف'}</button></div></td></tr>`;
}
function vPM(){
  const due=pmDue(7),late=due.filter(x=>x.late),week=due.filter(x=>!x.late);
  const done7=taskRuns.filter(r=>(r.doneAt||'').slice(0,10)>=pmAddD(pmToday(),-7)&&r.result!=='لم يتم').length;
  const conf=tasks.filter(t=>t.status==='تعارض').length;
  const tabs=[['week','هذا الأسبوع'],['all','كل المهام'],['cover','مطابقة الخطة'],['read','القراءات'],['water','الخزانات والمياه'],['gas','الغازات والأسطوانات']];
  let h=`<div class="card"><div class="row">${tabs.map(([k,l])=>`<button class="btn sm ${pmTab===k?'':'alt'}" onclick="pmTab='${k}';render()">${l}</button>`).join('')}</div></div>`;
  if(pmTab==='week'){
    h+=`<div class="card"><div class="grid"><div class="k ${late.length?'s-bad':'s-ok'}"><b>${late.length}</b>مهام متأخرة</div><div class="k ${week.length?'s-warn':''}"><b>${week.length}</b>مستحقة خلال ٧ أيام</div><div class="k"><b>${done7}</b>تم تنفيذها في ٧ أيام</div><div class="k ${conf?'s-bad':''}"><b>${conf}</b>بنود متعارضة بين الوثيقتين</div><div class="k"><b>${tasks.filter(t=>t.active!==false).length}</b>مهمة نشطة</div></div>
    <div class="row" style="margin-top:8px"><button class="btn" onclick="pmTab='all';goForm('pm')">إضافة مهمة</button><button class="btn alt" onclick="pmSeed()">استيراد مهام الخطة والدليل</button><button class="btn alt" onclick="pmExport()">تصدير المهام Excel</button><label class="btn alt" style="flex-direction:row">استيراد مهام من Excel<input type="file" accept=".xlsx" onchange="pmImportXlsx(this.files[0])" hidden></label></div></div>`;
    const mFrom=pmToday().slice(0,8)+'01',mDone=taskRuns.filter(r=>(r.doneAt||'').slice(0,10)>=mFrom&&r.result!=='لم يتم').length;
    const mDue=tasks.filter(t=>t.active!==false).length;
    const pct=mDue?Math.min(100,Math.round(100*mDone/mDue)):0;
    h+=`<div class="card"><b>نسبة إنجاز الشهر: ${pct}%</b><div class="msg">${mDone} تنفيذ مسجل من ${mDue} مهمة نشطة (المؤشر التفصيلي في «مؤشرات الأداء الشهرية»)</div>
    <div style="background:#e9edf2;border-radius:8px;height:14px;margin-top:6px;overflow:hidden"><div style="width:${pct}%;height:100%;background:${pct>=90?'#1e7d43':pct>=70?'#b7791f':'#b42318'}"></div></div></div>`;
    h+=`<div class="card"><b>المستحق والمتأخر</b><div class="wrap" style="margin-top:6px"><table><tr>${['الكود','المهمة','التكرار','المنفّذ','آخر تنفيذ','الاستحقاق','الحالة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>${due.map(pmRow).join('')||'<tr><td colspan="8">لا يوجد مستحق خلال ٧ أيام</td></tr>'}</table></div></div>`;
  }
  if(pmTab==='all'){
    h+=`<div class="card addf"><b>مهمة وقائية جديدة</b>${pmForm()}</div>`;
    h+=pmFilter();
    h+=`<div class="card wrap"><table><tr>${['الكود','المهمة','التكرار','المنفّذ','آخر تنفيذ','الاستحقاق','الحالة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>${tasks.filter(pmOK).map(pmInfo).map(pmRow).join('')||'<tr><td colspan="8">لا توجد مهام — ابدأ بـ«استيراد مهام الخطة والدليل»</td></tr>'}</table></div>`;
  }
  if(pmTab==='cover')h+=vPMCoverage();
  if(pmTab==='read')h+=vReadings();
  if(pmTab==='water')h+=vWater();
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
  <label>بند الخطة / الدليل<input id="${pfx}pm_ref" data-keep="1" value="${esc(t.planRef||'')}" placeholder="3.2.8"></label>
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
function pmEdit(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:820px;margin:16px auto"><b>تعديل المهمة ${esc(t.code||'')}</b>${pmForm(t,'m_')}<div class="row" style="margin-top:8px"><button class="btn alt" onclick="closeEdit()">إلغاء</button></div></div>`;
  document.body.appendChild(d);
}
/* ================= تنفيذ مهمة ================= */
const isTankTask=t=>/تطهير|تحليل مياه|خزان/.test((t.system||'')+' '+(t.task||''));
function pmRunDlg(id,due){
  const t=tasks.find(x=>x.id===id);if(!t)return;closeEdit();
  const i=pmInfo(t),vf=pmValFields(t),tank=isTankTask(t);
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:720px;margin:16px auto"><b>تنفيذ ${esc(t.code||'')} – ${esc(t.task)}</b>
  <div class="msg">${esc(t.system||'')}${t.assetCode?' · أصل '+esc(t.assetCode):''} · ${esc(t.freq||'')}${t.std?' · المعيار: '+esc(t.std):''} · الاستحقاق ${fd(due||i.due)}</div>
  <div class="grid" style="margin-top:8px">
  <label>تاريخ التنفيذ<input type="date" id="run_date" value="${pmToday()}"></label>
  <label>النتيجة<select id="run_res"><option>تم</option><option>تم بملاحظة</option><option>لم يتم</option></select></label>
  <label>المنفّذ<input id="run_by" value="${esc(window.USER_EMAIL||'')}"></label>
  ${vf.map(([k,l,u,mn,mx])=>`<label>${l}${u?' ('+u+')':''}<input id="run_v_${k}" type="number" step="0.1" ${mn?'min="'+mn+'"':''} ${mx?'max="'+mx+'"':''}></label>`).join('')}
  ${tank?`<label>نتيجة تحليل المياه<select id="run_test"><option value="">— لم يُرفع بعد —</option><option>مطابق</option><option>غير مطابق</option></select></label><label>المعمل<input id="run_lab"></label>`:''}
  </div>
  <label style="margin-top:8px">ملاحظات<textarea id="run_note" rows="2" style="min-width:0"></textarea></label>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmRunSave('${t.id}','${due||i.due}')">حفظ التنفيذ</button><button class="btn alt" onclick="attPick('${t.id}','taskRun')">📎 إرفاق صورة/ملف</button><button class="btn alt" onclick="closeEdit()">إلغاء</button></div>
  <div id="run_att" class="msg">${attList(t.id)}</div></div>`;
  document.body.appendChild(d);
}
async function pmRunSave(id,due){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const result=g('run_res'),note=g('run_note').trim();
  const values={};pmValFields(t).forEach(([k])=>{const v=g('run_v_'+k);if(v!=='')values[k]=+v});
  const tank=isTankTask(t),test=g('run_test'),lab=g('run_lab').trim();
  if(tank&&result!=='لم يتم'&&!test){alert('مهمة تطهير/تحليل خزان: لازم تسجل نتيجة تحليل المياه (مطابق أو غير مطابق) قبل إغلاق المهمة.');return}
  const doneAt=g('run_date')||pmToday();
  const rid='tr'+Date.now()+'-'+DEV;
  const o={taskId:id,due:due||pmInfo(t).due,doneAt,by:g('run_by'),result,values,note,attachments:attOf(id).map(a=>a.id),at:new Date().toISOString()};
  if(tank&&test)o.water={test,lab};
  taskRuns.unshift({id:rid,...o});
  await db.collection('taskRuns').doc(rid).set(o);
  /* كل قيمة مقاسة بتتسجل كقراءة فنية كمان (P1-2) */
  for(const [k,v] of Object.entries(values)){
    const f=pmValFields(t).find(x=>x[0]===k)||[k,k,'',0,0];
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
function pmHistory(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const rs=taskRuns.filter(r=>r.taskId===id).sort((a,b)=>String(b.doneAt||'').localeCompare(String(a.doneAt||'')));
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:820px;margin:16px auto"><b>سجل تنفيذ ${esc(t.code||'')} – ${esc(t.task)}</b>
  <div class="wrap" style="margin-top:8px"><table><tr>${['الاستحقاق','التاريخ','المنفّذ','النتيجة','القيم','ملاحظات','مرفقات'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${rs.map(r=>`<tr><td>${fd(r.due)}</td><td>${fd(r.doneAt)}</td><td>${esc(r.by||'')}</td><td class="${r.result==='تم'?'s-ok':r.result==='لم يتم'?'s-bad':'s-warn'}">${esc(r.result||'')}</td><td class="l">${Object.entries(r.values||{}).map(([k,v])=>esc(k)+': '+esc(v)).join(' · ')}</td><td class="l">${esc(r.note||'')}${r.water?'<div class="msg">تحليل: '+esc(r.water.test)+' – '+esc(r.water.lab||'')+'</div>':''}</td><td>${(r.attachments||[]).length||''}</td></tr>`).join('')||'<tr><td colspan="7">لا يوجد تنفيذ مسجل</td></tr>'}</table></div>
  <div class="row" style="margin-top:8px"><button class="btn alt" onclick="closeEdit()">إغلاق</button></div></div>`;
  document.body.appendChild(d);
}
/* ================= مطابقة الخطة (P1-5 / P2-14) ================= */
function pmCoverage(){
  const act=tasks;
  const plan=PLAN_ITEMS.map(it=>{
    const hit=act.find(t=>t.planItem===it.k)||act.find(t=>t.planRef===it.ref&&t.system===it.system&&t.freq===it.freq);
    return{...it,task:hit};
  });
  const guide=GUIDE_ITEMS.map(it=>{
    const hit=act.find(t=>t.guideItem===it.k)||act.find(t=>t.guideRef&&t.system===it.system&&t.freq===it.freq);
    return{...it,task:hit};
  });
  return{plan,guide,planPct:Math.round(100*plan.filter(x=>x.task).length/plan.length),guidePct:Math.round(100*guide.filter(x=>x.task).length/guide.length)};
}
function vPMCoverage(){
  const c=pmCoverage(),miss=c.plan.filter(x=>!x.task),gmiss=c.guide.filter(x=>!x.task),conf=tasks.filter(t=>t.status==='تعارض');
  const tbl=(rows,f)=>`<div class="wrap" style="margin-top:6px"><table><tr>${['البند','النظام','المهمة','التكرار','الحالة'].map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(it=>`<tr><td>${esc(it.k)}</td><td class="l">${esc(it.system)}</td><td class="l">${esc(it.task)}</td><td>${esc(it.freq)}</td><td class="${it.task?'s-ok':'s-bad'}">${it.task?'مغطى بمهمة '+(it.task.code||''):'بلا مهمة'}</td></tr>`).join('')}</table></div>`;
  return `<div class="card"><b>مطابقة البرنامج لخطة المرافق وللدليل</b>
  <div class="grid" style="margin:8px 0"><div class="k ${c.planPct===100?'s-ok':'s-warn'}"><b>${c.planPct}%</b>تغطية بنود خطة 3.2.8 (${c.plan.length-c.plan.filter(x=>x.task).length} بند بلا مهمة)</div>
  <div class="k ${c.guidePct===100?'s-ok':'s-warn'}"><b>${c.guidePct}%</b>تغطية بنود الدليل ص10 (${c.guide.length-c.guide.filter(x=>x.task).length} بند بلا مهمة)</div>
  <div class="k ${conf.length?'s-bad':''}"><b>${conf.length}</b>تعارض في التكرار بين الوثيقتين</div></div>
  <div class="row"><button class="btn" onclick="pmSeed()">استيراد/استكمال مهام الخطة والدليل</button><button class="btn alt" onclick="pmCoverXlsx()">تصدير تقرير التغطية Excel</button></div>
  <div class="msg">البنود الناقصة في الخطة (${miss.length}):</div>${miss.length?tbl(miss):'<div class="msg s-ok" style="padding:6px">كل بنود الخطة مغطاة ✔</div>'}
  <div class="msg" style="margin-top:8px">البنود الناقصة في الدليل (${gmiss.length}):</div>${gmiss.length?tbl(gmiss):'<div class="msg s-ok" style="padding:6px">كل بنود الدليل مغطاة ✔</div>'}
  ${conf.length?`<div class="msg" style="margin-top:8px">بنود متعارضة (لازم قرارك — موقوفة لحد الحسم):</div><div class="wrap"><table><tr>${['الكود','النظام','البند','التكرار','الملاحظة'].map(x=>`<th>${x}</th>`).join('')}</tr>${conf.map(t=>`<tr><td>${esc(t.code||'')}</td><td class="l">${esc(t.system||'')}</td><td class="l">${esc(t.task||'')}</td><td>${esc(t.freq||'')}</td><td class="l">${esc(t.note||'')}</td></tr>`).join('')}</table></div>`:''}
  </div>`;
}
/* ================= استيراد واستخراج ================= */
async function pmSeed(){
  if(!confirm('هيتم إنشاء المهام الوقائية من بنود خطة المرافق (3.2.8) وخريطة الدليل، ووسم كل مهمة بمصدرها. المهام الموجودة مش هتتكرر. تكمل؟'))return;
  let add=0,link=0,cf=0;
  for(const it of PLAN_ITEMS){
    if(tasks.some(t=>t.planItem===it.k))continue;
    const nid='pm'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);
    const o={code:pmCodeFor(it.system),system:it.system,assetCode:it.asset||'',task:it.task,freq:it.freq,everyN:1,std:it.std||'',executor:it.exec||'داخلي',vendorId:it.vendor?((vendors.find(v=>v.name.includes(it.vendor))||{}).id||''):'',estMin:it.est||15,planRef:it.ref,planItem:it.k,source:'خطة 3.2.8',active:true,status:'نشط',start:pmToday(),created:new Date().toISOString()};
    tasks.push({id:nid,...o});await db.collection('tasks').doc(nid).set(o);add++;
  }
  for(const it of GUIDE_ITEMS){
    if(tasks.some(t=>t.guideItem===it.k))continue;
    const same=tasks.find(t=>t.system===it.system&&t.freq===it.freq&&t.active!==false);
    if(same){await db.collection('tasks').doc(same.id).update({guideRef:'دليل ص10 – '+it.k});same.guideRef='دليل ص10 – '+it.k;link++;continue}
    const nid='pm'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);
    const o={code:pmCodeFor(it.system),system:it.system,assetCode:'',task:it.task,freq:it.freq,everyN:1,std:'',executor:'داخلي',vendorId:'',estMin:15,planRef:'دليل ص10',guideItem:it.k,source:'دليل ص10',active:true,status:'نشط',start:pmToday(),created:new Date().toISOString()};
    tasks.push({id:nid,...o});await db.collection('tasks').doc(nid).set(o);add++;
  }
  for(const it of PM_CONFLICTS){
    if(tasks.some(t=>t.planItem===it.k))continue;
    const nid='pm'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);
    const o={code:pmCodeFor(it.system),system:it.system,assetCode:'',task:it.task,freq:it.freq,everyN:1,std:'',executor:'داخلي',vendorId:'',estMin:15,planRef:it.ref,planItem:it.k,source:'دليل ص10',active:false,status:'تعارض',start:pmToday(),note:it.why,created:new Date().toISOString()};
    tasks.push({id:nid,...o});await db.collection('tasks').doc(nid).set(o);cf++;
  }
  toast('تمت إضافة '+add+' مهمة، وربط '+link+' بند من الدليل، و'+cf+' بند متعارض');
  pmTab='cover';render();
}
function pmExport(){
  const wb=XLSX.utils.book_new();
  const ws=XLSX.utils.json_to_sheet(tasks.map(t=>{const i=pmInfo(t);return{الكود:t.code,النظام:t.system,الأصل:t.assetCode,المهمة:t.task,التكرار:t.freq,كل:t.everyN,المعيار:t.std,المنفّذ:t.executor,الشركة:(pmVend(t.vendorId)||{}).name||'',الزمن:t.estMin,'بند الخطة':t.planRef,المصدر:t.source,الحالة:t.status||'نشط','آخر تنفيذ':i.last?i.last.doneAt:'',الاستحقاق:i.due}}));
  XLSX.utils.book_append_sheet(wb,ws,'المهام الوقائية');
  const ws2=XLSX.utils.json_to_sheet(taskRuns.map(r=>{const t=tasks.find(x=>x.id===r.taskId)||{};return{الكود:t.code||'',المهمة:t.task||'',الاستحقاق:r.due,التاريخ:r.doneAt,المنفّذ:r.by,النتيجة:r.result,القيم:Object.entries(r.values||{}).map(([k,v])=>k+': '+v).join(' | '),ملاحظات:r.note}}));
  XLSX.utils.book_append_sheet(wb,ws2,'سجل التنفيذ');
  dl('الخطة_الوقائية_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
function pmCoverXlsx(){
  const c=pmCoverage(),wb=XLSX.utils.book_new();
  const rows=[...c.plan.map(x=>({الوثيقة:'خطة 3.2.8',البند:x.k,النظام:x.system,المهمة:x.task,التكرار:x.freq,الحالة:x.task?'مغطى':'بلا مهمة'})),...c.guide.map(x=>({الوثيقة:'دليل ص10',البند:x.k,النظام:x.system,المهمة:x.task,التكرار:x.freq,الحالة:x.task?'مغطى':'بلا مهمة'}))];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'تغطية الخطة والدليل');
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
/* كل عروض الوحدات الجديدة (بتتنادى من app.js) */
function pmViews(){return{pm:vPM,vendors:vVendors,emerg:vEmerg,kpi:vKPI,pdocs:vDocs}}
