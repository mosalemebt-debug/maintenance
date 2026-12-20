/* إدارة إصدارات خطة المرافق (P3-17) */
const docCur=()=>pmDocs.find(d=>d.current)||null;
function vDocs(){
  const cur=docCur(),dleft=cur&&cur.nextReview?vDays(cur.nextReview):null;
  return `<div class="card"><div class="grid"><div class="k"><b>${pmDocs.length}</b>إصدار مسجل</div>
  <div class="k ${dleft!==null&&dleft<=30?'s-warn':''}"><b>${cur?esc(cur.version):'—'}</b>الإصدار المعتمد حالياً</div>
  <div class="k ${dleft!==null&&dleft<0?'s-bad':dleft!==null&&dleft<=30?'s-warn':''}"><b>${dleft===null?'—':(dleft<0?'متأخرة '+Math.abs(dleft)+' يوم':'باقي '+dleft+' يوم')}</b>المراجعة السنوية القادمة</div>
  <div class="k"><b>${tasks.filter(t=>t.docVer).length}</b>مهمة مربوطة بإصدار</div></div></div>
  ${dleft!==null&&dleft<=30?`<div class="card ${dleft<0?'s-bad':'s-warn'}"><b>⚠ ميعاد مراجعة خطة المرافق ${dleft<0?'فات':'قرب'}.</b> الخطة بتتراجع سنوياً (3.4.3) — سجّل الإصدار الجديد بعد المراجعة.</div>`:''}
  <div class="card addf"><b>إصدار جديد من الخطة</b><div class="row" style="margin-top:6px">
  <label>اسم الوثيقة<input id="dc_title" data-keep="1" value="خطة صيانة المرافق"></label>
  <label>الإصدار<input id="dc_ver" data-keep="1" placeholder="مثال: 1.0 / 2026"></label>
  <label>اعتمده<input id="dc_by" data-keep="1"></label>
  <label>تاريخ الاعتماد<input type="date" id="dc_at" value="${pmToday()}"></label>
  <label>المراجعة القادمة<input type="date" id="dc_nr"></label>
  <label style="flex:2 1 240px">أهم التغييرات<input id="dc_ch" data-keep="1"></label>
  <button class="btn" onclick="docAdd()">تسجيل الإصدار</button></div>
  <div class="msg">أي مهمة وقائية جديدة بتتربط تلقائياً بالإصدار المعتمد وقت إنشائها.</div></div>
  <div class="card wrap"><table><tr>${['الوثيقة','الإصدار','اعتمده','تاريخ الاعتماد','المراجعة القادمة','التغييرات','الحالة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${pmDocs.map(d=>{const l=d.nextReview?vDays(d.nextReview):null;return `<tr><td class="l">${esc(d.title||'')}</td><td><b>${esc(d.version||'')}</b></td><td>${esc(d.approvedBy||'')}</td><td>${d.approvedAt?fd(d.approvedAt):'—'}</td><td class="${l!==null&&l<0?'s-bad':l!==null&&l<=30?'s-warn':''}">${d.nextReview?fd(d.nextReview):'—'}</td><td class="l">${esc(d.changes||'')}</td><td class="${d.current?'s-ok':''}">${d.current?'المعتمد':'سابق'}</td><td><button class="btn sm alt" onclick="docSetCur('${d.id}')">اجعله المعتمد</button> <button class="btn sm alt" onclick="attPick('${d.id}','doc')">📎</button></td></tr>`}).join('')||'<tr><td colspan="8">لا توجد إصدارات مسجلة</td></tr>'}</table></div>`;
}
async function docAdd(){
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const ver=g('dc_ver').trim();if(!ver){alert('اكتب رقم الإصدار');return}
  const nr=g('dc_nr')||pmAddD(g('dc_at')||pmToday(),365);
  const o={title:g('dc_title').trim(),version:ver,approvedBy:g('dc_by').trim(),approvedAt:g('dc_at')||pmToday(),nextReview:nr,changes:g('dc_ch').trim(),current:true,at:new Date().toISOString(),by:window.USER_EMAIL||''};
  const id='dc'+Date.now()+'-'+DEV;
  for(const d of pmDocs.filter(x=>x.current))await db.collection('pmDocs').doc(d.id).update({current:false});
  pmDocs.forEach(d=>{if(d.current)d.current=false});
  pmDocs.unshift({id,...o});
  await db.collection('pmDocs').doc(id).set(o);
  await saveSet('planDoc',{id,version:ver,approvedAt:o.approvedAt});
  ['dc_ver','dc_by','dc_ch'].forEach(k=>{const e=document.getElementById(k);if(e)e.value=''});
  toast('تم تسجيل الإصدار '+ver+' ✓');document.body.classList.remove('showf');render();
}
async function docSetCur(id){
  for(const d of pmDocs.filter(x=>x.current&&x.id!==id))await db.collection('pmDocs').doc(d.id).update({current:false});
  pmDocs.forEach(d=>{if(d.id!==id)d.current=false});
  await db.collection('pmDocs').doc(id).update({current:true});
  const d=pmDocs.find(x=>x.id===id);if(d)await saveSet('planDoc',{id,version:d.version,approvedAt:d.approvedAt});
  toast('تم تعيين الإصدار المعتمد ✓');render();
}
