/* طلبات الشراء */
/* ---------- طلبات الشراء ---------- */
/* ================= ورقة طلبات الشراء المجمعة ================= */
/* الشكل من ورقة العميل (م | التاريخ | الصنف | عدد | ملاحظات) — والبيانات من طلبات الشراء المسجلة في البرنامج.
   التجميع: كل طلب = نفس رقم PR، أو نفس تاريخ الطلب لو مفيش رقم PR. */
let prSheetView=false;
/* تنظيف مرة واحدة: مستندات طلبات الشراء التجريبية اللي اتكتبت بالغلط في إصدار 98 (المجموعة prSheet)
   بتمسح المستندات اللي خانتهم source = "ملف طلبات الشراء" بس، وأي مستند تاني في المجموعة بيتساب. */
async function prSheetCleanup(){
  try{
    if(!db)return;
    if(localStorage.getItem('prSheetClean')==='1')return;
    const snap=await db.collection('prSheet').where('source','==','ملف طلبات الشراء').get();
    const docs=(snap&&snap.docs)||[];
    for(const d of docs){await db.collection('prSheet').doc(d.id).delete()}
    localStorage.setItem('prSheetClean','1');
  }catch(e){}
}
function prNote(p){
  if(String(p.notes||'').trim())return p.notes;
  const n=(typeof notices!=='undefined'?notices:[]).find(x=>x.ref===p.ref);
  return n?String(n.dept||''):'';
}
function prGroups(){
  const src=(typeof purchases!=='undefined'&&purchases?purchases:[]).filter(p=>String(p.item||'').trim());
  const map=new Map();
  src.forEach(p=>{
    const key=String(p.prNo||'').trim()||String(p.rdate||'').trim()||'بدون تاريخ';
    if(!map.has(key))map.set(key,{key,prNo:String(p.prNo||'').trim(),date:String(p.rdate||''),items:[]});
    const g=map.get(key);g.items.push(p);
    if(!g.date&&p.rdate)g.date=String(p.rdate);
  });
  const L=Array.from(map.values()).sort((a,b)=>String(a.date||'9999-99-99').localeCompare(String(b.date||'9999-99-99'))||String(a.key).localeCompare(String(b.key)));
  L.forEach((g,i)=>{
    g.no=i+1;
    g.delivered=g.items.filter(p=>DELV(p)!=='لم يتم').length;
    g.status=(g.delivered===g.items.length)?'تم التوريد':'لم يتم';
  });
  return L;
}
function prDateTxt(d){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d||''));return m?((+m[3])+'-'+(+m[2])+'-'+m[1]):String(d||'')}
function prSheetToggle(){
  return `<div class="card"><div class="row"><b style="flex:1">طلبات الشراء</b>
  <button class="btn sm ${prSheetView?'alt':''}" onclick="prSheetView=false;render()">الطلبات المسجلة (الجدول)</button>
  <button class="btn sm ${prSheetView?'':'alt'}" onclick="prSheetView=true;render()">ورقة الطلبات المجمعة</button></div></div>`;
}
function vPRSheet(){
  const L=prGroups();
  const items=L.reduce((a,g)=>a+g.items.length,0);
  const open=L.filter(g=>g.status!=='تم التوريد').length;
  const body=L.map(g=>{
    const n=g.items.length;
    return g.items.map((p,i)=>`<tr>
      ${i===0?`<td rowspan="${n}"><b>${g.no}</b></td><td rowspan="${n}" dir="ltr">${esc(prDateTxt(g.date))}</td>`:''}
      <td class="l">${esc(p.item||'')}</td><td>${esc(p.qty??'')}</td><td class="l">${esc(prNote(p))}</td>
      ${i===0?`<td rowspan="${n}" class="${g.status==='تم التوريد'?'s-ok':'s-warn'}">${esc(g.status)}</td>
      <td rowspan="${n}" class="noprint"><button class="btn sm alt" onclick="openEdit('purchases','${p.id}')">تعديل</button></td>`:''}
    </tr>`).join('');
  }).join('');
  return `<div class="card"><div class="grid">
   <div class="k"><b>${L.length}</b>طلب</div><div class="k"><b>${items}</b>بند</div>
   <div class="k ${open?'s-warn':'s-ok'}"><b>${open}</b>طلب لسه مجاش</div>
   <div class="k s-ok"><b>${L.length-open}</b>تم توريده</div></div>
   <div class="row" style="margin-top:8px;flex-wrap:wrap">
    <button class="btn" onclick="prSheetView=false;render()">＋ إضافة صنف (من الجدول)</button>
    <button class="btn alt" onclick="prSheetPrint(false)">طباعة زي الأصل</button>
    <button class="btn alt" onclick="prSheetPrint(true)">طباعة بالحالة</button>
    <button class="btn alt" onclick="prSheetXlsx()">تصدير Excel</button>
   </div>
   <div class="msg">الورقة بتتولد من <b>طلبات الشراء المسجلة في البرنامج</b> (نفس الجدول اللي في التاب التاني، المرتبط بإخطارات الصيانة). كل طلب = أصناف بنفس رقم PR، أو بنفس تاريخ الطلب لو مفيش رقم PR. الحالة «تم التوريد» لما كل أصناف الطلب تكون اتورت.</div></div>
  <div class="card wrap"><table><tr>${['م','التاريخ','الصنف','عدد','ملاحظات','الحالة','إجراء'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${body||'<tr><td colspan="7">مفيش طلبات شراء مسجلة — سجّلها من «الطلبات المسجلة (الجدول)»</td></tr>'}</table></div>`;
}
function prSheetPrint(withStatus){
  const L=prGroups();if(!L.length){alert('مفيش طلبات شراء مسجلة');return}
  const cols=withStatus?['م','التاريخ','الصنف','عدد','ملاحظات','الحالة']:['م','التاريخ','الصنف','عدد','ملاحظات'];
  let body='';
  L.forEach(g=>{
    const n=g.items.length;
    g.items.forEach((p,i)=>{
      body+=`<tr>${i===0?`<td rowspan="${n}"><b>${g.no}</b></td><td rowspan="${n}" dir="ltr">${esc(prDateTxt(g.date))}</td>`:''}<td class="l">${esc(p.item||'')}</td><td>${esc(p.qty??'')}</td><td class="l">${esc(prNote(p))}</td>${withStatus&&i===0?`<td rowspan="${n}">${esc(g.status)}</td>`:''}</tr>`;
    });
  });
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>ورقة طلبات الشراء</b><div class="row" style="margin-top:8px"><button class="btn" onclick="window.print()">طباعة / حفظ PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages"><div class="prpage rtl" style="direction:rtl">
   <div style="text-align:center;font-size:17px;font-weight:700;margin-bottom:8px">طلبات الشراء</div>
   <table style="table-layout:fixed;width:100%"><thead><tr>${cols.map((c,i)=>`<th style="width:${i===0?'7%':i===1?'13%':i===2?'38%':i===3?'9%':i===4?'25%':'8%'}">${c}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>
  </div></div>`;
  document.body.appendChild(o);
  const s=document.createElement('style');s.id='prs_pg';s.textContent='@media print{@page{size:A4 portrait;margin:10mm}}';document.head.appendChild(s);
  setTimeout(()=>window.print(),150);
}
function prSheetXlsx(){
  const L=prGroups();if(!L.length){alert('مفيش طلبات شراء مسجلة');return}
  const aoa=[['طلبات الشراء'],[],['م','التاريخ','الصنف','عدد','ملاحظات']];
  const merges=[{s:{r:0,c:0},e:{r:0,c:4}}];
  L.forEach(g=>{
    const start=aoa.length;
    g.items.forEach(p=>aoa.push([g.no,prDateTxt(g.date),p.item||'',p.qty??'',prNote(p)]));
    if(g.items.length>1){merges.push({s:{r:start,c:0},e:{r:start+g.items.length-1,c:0}},{s:{r:start,c:1},e:{r:start+g.items.length-1,c:1}})}
  });
  const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!merges']=merges;ws['!cols']=[{wch:6},{wch:14},{wch:40},{wch:7},{wch:32}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'طلبات الشراء');
  dl('طلبات_الشراء_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
}
function vPurch(){
  if(prSheetView)return prSheetToggle()+vPRSheet();
  const need=notices.filter(n=>n.needbuy==='نعم'&&n.status!=='تم الإصلاح').sort((a,b)=>a.n-b.n);
  const undef=need.filter(n=>!purchases.some(p=>p.ref===n.ref)).length;
  const needCard=`<div class="card"><b>إخطارات الصيانة العلاجية التي تحتاج شراء (${need.length}) – غير محدد لها صنف: ${undef}</b>
  
  <div class="wrap"><table><tr>${['الإخطار','القسم','وصف العطل','حالة الإخطار','الأصناف المسجلة','صنف جديد','الكمية',''].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${need.map(n=>{const its=purchases.filter(p=>p.ref===n.ref);return `<tr><td>${n.ref}</td><td class="l">${esc(n.dept)}</td><td class="l">${esc(n.details)}</td><td class="${stCls(n.status)}">${esc(n.status)}</td>
  <td class="l ${its.length?'':'s-warn'}">${its.length?its.map(p=>esc(p.item)+' × '+(p.qty??'')+' ('+esc(p.status)+') <button class="btn sm alt" style="padding:2px 8px;min-height:26px" onclick="openEdit(\'purchases\',\''+p.id+'\')">تعديل</button> <button class="btn sm" style="padding:2px 8px;min-height:26px;background:#b42318" onclick="delItem(\'purchases\',\''+p.id+'\')">حذف</button>').join('<br>'):'لم يُحدد صنف'}</td>
  <td><input id="ni_${n.id}" data-keep="1" placeholder="اسم الصنف" style="min-width:150px"></td><td><input id="nq_${n.id}" data-keep="1" type="number" value="1" style="width:70px"></td>
  <td><button class="btn sm" onclick="addItemFor('${n.ref}','${n.id}')">إضافة</button> <button class="btn sm alt" onclick="openPR('${n.ref}')">طباعة PR</button></td></tr>`}).join('')||'<tr><td colspan="8">لا توجد إخطارات تحتاج شراء</td></tr>'}</table></div></div>`;
  let h=needCard+`<div class="card addf"><b>صنف شراء جديد</b><div class="row">
  <label>الإخطار<select id="p_ref">${notices.slice().reverse().map(n=>`<option value="${n.ref}">${n.ref} – ${esc(n.dept)}</option>`).join('')}</select></label>
  <label>تاريخ الطلب<input type="date" id="p_rdate" value="${ymd(new Date())}"></label>
  <label>الصنف<input id="p_item"></label><label>الكمية<input id="p_qty" type="number" value="1" style="width:70px"></label>
  <button class="btn" onclick="savePurch()">حفظ</button><button class="btn alt" onclick="pdf('طلبات_الشراء')">تصدير PDF</button><button class="btn alt" onclick="wordExp('طلبات_الشراء')">تصدير Word</button><button class="btn" onclick="openPR()">طباعة طلب شراء PR (للأصناف المحددة)</button>
  <button class="btn alt" onclick="exportPurchSheet()">تصدير Excel (شكل الشيت)</button><label class="btn alt" style="flex-direction:row">استيراد شيت طلبات الشراء<input type="file" accept=".xlsx" onchange="importOldPurchases(this.files[0]);this.value=''" hidden></label></div><div id="pmsg" class="msg"></div></div>
  ${pFilterBar()}${prBar()}<div class="card wrap" id="rep"><h3>طلبات الشراء – مستشفى الابتسامة</h3><table><tr><th class="noprint"><input type="checkbox" title="تحديد الكل" onchange="selAllPR(this.checked)"></th>${['م','الإخطار','القسم','الصنف','الكمية','رقم PR','تاريخ الطلب','الموافقة','الحالة','التوريد / التركيب','تاريخ التوريد','تاريخ التركيب'].map(x=>`<th>${x}</th>`).join('')}<th class="noprint">إجراءات</th></tr>`;
  purchases.slice().filter(pfOK).sort((a,b)=>(num(a.ref)||1e9)-(num(b.ref)||1e9)||a.k-b.k).forEach(p=>{const n=notices.find(x=>x.ref===p.ref)||{};
    const refSel=`<select onchange="db.collection('purchases').doc('${p.id}').update({ref:this.value})"><option value=""></option>${notices.slice().reverse().map(x=>`<option value="${x.ref}" ${x.ref===p.ref?'selected':''}>${x.ref}</option>`).join('')}</select>`;
    h+=`<tr><td class="noprint"><input type="checkbox" ${prSel.has(p.id)?'checked':''} onchange="togglePR('${p.id}',this.checked)"></td><td>${p.k}</td><td>${refSel}</td><td class="l">${esc(n.dept||p.notes)}</td><td class="l">${esc(p.item)}</td><td>${p.qty??''}</td><td>${esc(p.prNo||'')}</td><td>${fd(p.rdate)}</td>
    <td class="${aprOf(p)==='تمت الموافقة'?'s-ok':'s-bad'}"><select onchange="setApproval('${p.id}',this.value)">${APR.map(s=>`<option ${s===aprOf(p)?'selected':''}>${s}</option>`).join('')}</select></td>
    <td class="${['تم الشراء/التوريد','صرف من المخزن','تم التركيب'].includes(p.status)?'s-ok':p.status==='لم يُطلب'?'s-bad':'s-warn'}"><select onchange="setPurchStatus('${p.id}',this.value)">${PST.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></td><td class="${DELV(p)==='لم يتم'?'s-warn':'s-ok'}">${DELV(p)==='لم يتم'?'—  لم يتم':'✓ '+DELV(p)}</td><td>${fd(p.ddate)}</td><td>${fd(p.idate)}</td><td class="noprint"><div style="display:flex;gap:4px;justify-content:center"><button class="btn sm alt" onclick="openEdit('purchases','${p.id}')">تعديل</button><button class="btn sm" style="background:#b42318" onclick="delItem('purchases','${p.id}')">حذف</button></div></td></tr>`});
  return prSheetToggle()+h+'</table></div>';
}
async function addItemFor(ref,id){
  const item=$('#ni_'+id).value.trim();if(!item){alert('اكتب اسم الصنف');return}
  const k=nextK(),o={k,ref,rdate:ymd(new Date()),item,qty:+$('#nq_'+id).value||1,status:'جاري إعداد الطلب',ddate:'',idate:''};
  await stockCheck(o);
  const pid=uid('p',k);
  if(!purchases.some(x=>x.id===pid))purchases.push({id:pid,...o});
  try{await db.collection('purchases').doc(pid).set(o)}catch(e){purchases=purchases.filter(x=>x.id!==pid);alert('تعذر الحفظ: '+e.message);return}
  $('#ni_'+id).value='';$('#nq_'+id).value=1;
  toast('تمت إضافة الصنف ✓');render();
}
async function setPurchStatus(id,v){
  const p=purchases.find(x=>x.id===id);if(!p)return;
  const today=ymd(new Date());
  const o={status:v,ddate:(v==='تم الشراء/التوريد'||v==='صرف من المخزن'||v==='تم التركيب')?(p.ddate||today):'',idate:v==='تم التركيب'?today:''};
  Object.assign(p,o);await db.collection('purchases').doc(id).update(o);
  if(v!=='تم التركيب'||!p.ref)return;
  const group=purchases.filter(x=>x.ref===p.ref);
  if(!group.every(x=>x.status==='تم التركيب'))return;
  const n=notices.find(x=>x.ref===p.ref);
  if(n&&n.status!=='تم الإصلاح'){
    await upd(n.id,{status:'تم الإصلاح',fixdate:today,viaPurchase:true,notes:(n.notes?n.notes+' | ':'')+'تم الإصلاح تلقائياً بعد الشراء والتركيب'});
    toast('تم تغيير حالة '+n.ref+' إلى «تم الإصلاح» تلقائياً');
  }
}
async function savePurch(){
  const item=$('#p_item').value.trim();if(!item){alert('اكتب اسم الصنف');return}const k=nextK();
  const o={k,ref:$('#p_ref').value,rdate:$('#p_rdate').value,item,qty:+$('#p_qty').value||1,status:'جاري إعداد الطلب',ddate:'',idate:''};
  await stockCheck(o);
  await db.collection('purchases').doc(uid('p',k)).set(o);
  $('#p_item').value='';$('#p_qty').value=1;
  toast('تمت الإضافة ✓');
}
/* ---------- الموافقة على الطلب ---------- */
async function setApproval(id,v){
  const p=purchases.find(x=>x.id===id);if(!p)return;
  const o={appr:v,apprDate:v==='تمت الموافقة'?ymd(new Date()):''};
  Object.assign(p,o);await db.collection('purchases').doc(id).update(o);
}
/* ---------- استيراد شيت «طلبات الشراء» القديم (م / التاريخ / الصنف / عدد / ملاحظات) ---------- */
async function importOldPurchases(f){
  if(!f)return;const msg=$('#pmsg');
  try{
    const wb=XLSX.read(await f.arrayBuffer(),{cellDates:true});
    const ws=wb.Sheets[wb.SheetNames[0]];
    const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
    const hi=rows.findIndex(r=>r.some(c=>String(c).trim()==='الصنف'));
    if(hi<0){msg.textContent='لم أجد عمود «الصنف» في الشيت';return}
    const H=rows[hi].map(c=>String(c).trim()),col=n=>H.indexOf(n);
    const cM=col('م'),cD=col('التاريخ'),cI=col('الصنف'),cQ=col('عدد')>=0?col('عدد'):col('الكمية'),cN=col('ملاحظات');
    let req='',rd='',added=0,skipped=0;
    for(const r of rows.slice(hi+1)){
      if(String(r[cM]).trim()!=='')req=String(r[cM]).trim();
      if(String(r[cD]).trim()!=='')rd=iso(r[cD]);
      const item=String(r[cI]??'').trim();if(!item)continue;
      if(purchases.some(x=>x.src==='excel'&&String(x.req)===req&&x.item===item)){skipped++;continue}
      const k=nextK(),id=uid('p',k);
      const o={k,ref:'',req,rdate:rd,item,qty:+r[cQ]||1,status:'جاري إعداد الطلب',appr:'لم تتم الموافقة',apprDate:'',ddate:'',idate:'',notes:String(r[cN]??'').trim(),src:'excel'};
      purchases.push({id,...o});
      await db.collection('purchases').doc(id).set(o);added++;
    }
    msg.textContent=`تم استيراد ${added} صنف${skipped?' – تخطّي '+skipped+' مكرر':''}. الموافقة افتراضياً «لم تتم الموافقة» والحالة «جاري إعداد الطلب» – عدّلها من الجدول.`;
    render();
  }catch(e){msg.textContent='تعذر الاستيراد: '+e.message}
}
/* ---------- تصدير Excel بنفس شكل الشيت + الموافقة + التوريد/التركيب ---------- */
function exportPurchSheet(){
  const list=purchases.slice().filter(pfOK).sort((a,b)=>(num(a.req||a.ref)||1e9)-(num(b.req||b.ref)||1e9)||a.k-b.k);
  const head=['م','التاريخ','الصنف','عدد','ملاحظات','الموافقة','التوريد / التركيب','تاريخ التوريد','تاريخ التركيب'];
  const aoa=[['طلبات الشراء'],head],merges=[{s:{r:0,c:0},e:{r:0,c:head.length-1}}];
  let prev=null,start=0;
  const close=end=>{if(prev!==null&&end>start)[0,1].forEach(c=>merges.push({s:{r:start,c},e:{r:end,c}}))};
  list.forEach((p,i)=>{
    const g=p.req||p.ref||p.k,r=i+2,first=g!==prev;
    if(first){close(r-1);start=r;prev=g}
    const n=notices.find(x=>x.ref===p.ref)||{};
    aoa.push([first?g:'',first?fd(p.rdate):'',p.item,p.qty??'',p.notes||n.dept||'',aprOf(p),DELV(p),fd(p.ddate),fd(p.idate)]);
  });
  close(list.length+1);
  const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!merges']=merges;ws['!rtl']=true;
  ws['!cols']=[{wch:6},{wch:13},{wch:34},{wch:7},{wch:30},{wch:17},{wch:17},{wch:13},{wch:13}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'طلبات الشراء');
  XLSX.writeFile(wb,'طلبات_الشراء_'+ymd(new Date())+'.xlsx');
}
