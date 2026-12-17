/* سجل الشركات والعقود والزيارات (P2-8) */
const VTYPES=['مولدات','مصاعد','تكييف','مكافحة حريق','مياه وخزانات','غازات طبية','سنترال واتصالات','كاميرات ونظم معلومات','مغسلة','نظافة','أخرى'];
const VISIT=['شهري','شهرين','3 شهور','6 شهور','سنوي'];
const VV_DAYS={'شهري':1,'شهرين':2,'3 شهور':3,'6 شهور':6,'سنوي':12};
const vNext=(d,v)=>{if(!d)return '';const n=VV_DAYS[v]||1,x=new Date(d+'T12:00:00');x.setMonth(x.getMonth()+n);return ymd(x)};
const vDays=d=>{if(!d)return null;const x=new Date(d+'T12:00:00');return Math.round((x-new Date(pmToday()+'T12:00:00'))/864e5)};
function vVendors(){
  const exp=vendors.filter(v=>v.contractTo&&vDays(v.contractTo)<=45&&vDays(v.contractTo)>=0);
  const over=vendors.filter(v=>v.contractTo&&vDays(v.contractTo)<0);
  const soon=vendors.filter(v=>v.nextVisit&&vDays(v.nextVisit)<=7);
  const thisM=vendors.filter(v=>v.nextVisit&&v.nextVisit.slice(0,7)===pmToday().slice(0,7));
  return `<div class="card"><div class="grid"><div class="k"><b>${vendors.length}</b>شركة مسجلة</div><div class="k ${exp.length?'s-warn':''}"><b>${exp.length}</b>عقد ينتهي خلال ٤٥ يوم</div><div class="k ${over.length?'s-bad':''}"><b>${over.length}</b>عقد منتهي</div><div class="k ${soon.length?'s-warn':''}"><b>${soon.length}</b>زيارة خلال ٧ أيام</div><div class="k"><b>${thisM.length}</b>زيارة هذا الشهر</div></div></div>
  <div class="card addf"><b>شركة / عقد جديد</b><div class="row" style="margin-top:6px">
  <label>الشركة<input id="v_name" data-keep="1"></label><label>النوع<select id="v_type">${VTYPES.map(t=>`<option>${t}</option>`).join('')}</select></label>
  <label>المسئول<input id="v_contact" data-keep="1"></label><label>الهاتف<input id="v_phone" dir="ltr" data-keep="1"></label>
  <label>العقد من<input type="date" id="v_cf"></label><label>العقد إلى<input type="date" id="v_ct"></label>
  <label>قيمة العقد (ج.م)<input id="v_val" type="number" min="0" style="width:120px"></label><label>أمر الشراء<input id="v_po" data-keep="1" style="width:110px"></label>
  <label>دورية الزيارة<select id="v_ve">${VISIT.map(x=>`<option ${x==='شهري'?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>الزيارة القادمة<input type="date" id="v_nv"></label><label>الضمان حتى<input type="date" id="v_wt"></label>
  <button class="btn" onclick="vAdd()">إضافة</button></div></div>
  <div class="card wrap"><table><tr>${['الشركة','النوع','المسئول','الهاتف','العقد','الحالة','دورية الزيارة','الزيارة القادمة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${vendors.map(v=>{const d=v.contractTo?vDays(v.contractTo):null;return `<tr><td class="l"><b>${esc(v.name)}</b>${v.poNo?'<div class="msg">أمر شراء '+esc(v.poNo)+'</div>':''}</td><td>${esc(v.type||'')}</td><td>${esc(v.contact||'')}</td><td dir="ltr">${esc(v.phone||'')}</td><td class="msg">${v.contractFrom?fd(v.contractFrom):'—'} → ${v.contractTo?fd(v.contractTo):'—'}</td><td class="${d===null?'':d<0?'s-bad':d<=45?'s-warn':'s-ok'}">${d===null?'—':d<0?'منتهي من '+Math.abs(d)+' يوم':'باقي '+d+' يوم'}</td><td>${esc(v.visitEvery||'')}</td><td class="${v.nextVisit&&vDays(v.nextVisit)<=7?'s-warn':''}">${v.nextVisit?fd(v.nextVisit):'—'}</td>
  <td><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap"><button class="btn sm" onclick="vVisit('${v.id}')">زيارة تمت</button><button class="btn sm alt" onclick="vEdit('${v.id}')">تعديل</button><button class="btn sm alt" onclick="attPick('${v.id}','vendor')">📎</button><button class="btn sm" style="background:#b42318" onclick="vDel('${v.id}')">حذف</button></div></td></tr>`}).join('')||'<tr><td colspan="9">لا توجد شركات مسجلة</td></tr>'}</table></div>
  <div class="card"><b>زيارات الشركات هذا الشهر</b><div class="wrap" style="margin-top:6px"><table><tr>${['الشركة','النوع','الزيارة القادمة','آخر زيارة','مهام مرتبطة'].map(x=>`<th>${x}</th>`).join('')}</tr>${thisM.map(v=>`<tr><td>${esc(v.name)}</td><td>${esc(v.type||'')}</td><td>${fd(v.nextVisit)}</td><td>${v.lastVisit?fd(v.lastVisit):'—'}</td><td>${tasks.filter(t=>t.vendorId===v.id).length}</td></tr>`).join('')||'<tr><td colspan="5">لا توجد زيارات مجدولة هذا الشهر</td></tr>'}</table></div></div>`;
}
async function vAdd(){
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const name=g('v_name').trim();if(!name){alert('اكتب اسم الشركة');return}
  const ve=g('v_ve');
  const o={name,type:g('v_type'),contact:g('v_contact').trim(),phone:g('v_phone').trim(),contractFrom:g('v_cf'),contractTo:g('v_ct'),value:+g('v_val')||0,poNo:g('v_po').trim(),visitEvery:ve,nextVisit:g('v_nv')||vNext(pmToday(),ve),warrantyTo:g('v_wt'),docs:[],created:new Date().toISOString()};
  const id='vn'+Date.now()+'-'+DEV;vendors.push({id,...o});await db.collection('vendors').doc(id).set(o);
  ['v_name','v_contact','v_phone','v_po'].forEach(k=>{const e=document.getElementById(k);if(e)e.value=''});
  toast('تمت إضافة الشركة ✓');document.body.classList.remove('showf');render();
}
function vEdit(id){
  const v=vendors.find(x=>x.id===id);if(!v)return;
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:640px;margin:16px auto"><b>تعديل ${esc(v.name)}</b><div class="grid" style="margin-top:8px">
  <label>الشركة<input id="ve_name" value="${esc(v.name)}"></label><label>النوع<select id="ve_type">${VTYPES.map(t=>`<option ${v.type===t?'selected':''}>${t}</option>`).join('')}</select></label>
  <label>المسئول<input id="ve_contact" value="${esc(v.contact||'')}"></label><label>الهاتف<input id="ve_phone" dir="ltr" value="${esc(v.phone||'')}"></label>
  <label>العقد من<input type="date" id="ve_cf" value="${iso(v.contractFrom||'')}"></label><label>العقد إلى<input type="date" id="ve_ct" value="${iso(v.contractTo||'')}"></label>
  <label>قيمة العقد<input id="ve_val" type="number" value="${+v.value||''}"></label><label>أمر الشراء<input id="ve_po" value="${esc(v.poNo||'')}"></label>
  <label>دورية الزيارة<select id="ve_ve">${VISIT.map(x=>`<option ${v.visitEvery===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>الزيارة القادمة<input type="date" id="ve_nv" value="${iso(v.nextVisit||'')}"></label><label>الضمان حتى<input type="date" id="ve_wt" value="${iso(v.warrantyTo||'')}"></label>
  <label>ملاحظات<input id="ve_nt" value="${esc(v.notes||'')}"></label></div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="vSave('${id}')">حفظ</button><button class="btn alt" onclick="closeEdit()">إلغاء</button></div>
  <div class="msg">مرفقات: ${attList(id)} <button class="btn sm alt" onclick="attPick('${id}','vendor')">📎 إضافة</button></div></div>`;
  document.body.appendChild(d);
}
async function vSave(id){
  const g=k=>{const e=document.getElementById(k);return e?e.value:''};
  const o={name:g('ve_name').trim(),type:g('ve_type'),contact:g('ve_contact').trim(),phone:g('ve_phone').trim(),contractFrom:g('ve_cf'),contractTo:g('ve_ct'),value:+g('ve_val')||0,poNo:g('ve_po').trim(),visitEvery:g('ve_ve'),nextVisit:g('ve_nv'),warrantyTo:g('ve_wt'),notes:g('ve_nt').trim()};
  if(!o.name){alert('اكتب اسم الشركة');return}
  await db.collection('vendors').doc(id).update(o);closeEdit();toast('تم الحفظ ✓');render();
}
async function vVisit(id){
  const v=vendors.find(x=>x.id===id);if(!v)return;
  const d=pmToday(),nx=vNext(d,v.visitEvery||'شهري');
  await db.collection('vendors').doc(id).update({lastVisit:d,nextVisit:nx});
  toast('تم تسجيل زيارة '+v.name+' — الزيارة القادمة '+fd(nx));
  if(confirm('تعمل JobSheet للزيارة دي؟')){go('jobsheets');document.body.classList.add('showf')}
  render();
}
async function vDel(id){
  const v=vendors.find(x=>x.id===id);if(!v||!confirm('حذف '+v.name+'؟'))return;
  await db.collection('vendors').doc(id).delete();toast('تم الحذف');render();
}
