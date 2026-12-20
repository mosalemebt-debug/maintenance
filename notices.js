/* الصيانة العلاجية (الإخطارات) */
/* ---------- الصيانة العلاجية ---------- */
const FLD=['date','time','endtime','dept','floor','loc','reporter','details','action','status','fixdate','rep','needbuy','notes','cls','cause','prevent','tech','deptApprove','deptApproveDate','sentToVendor','vendorReturn','woNo','assignedAt','closedAt','closedBy','archived','attachments'];
function vNotices(){
  let h=`<div class="card addf"><b>إخطار جديد</b><div class="row">
  <label>التاريخ<input type="date" id="f_date" value="${ymd(new Date())}"></label>
  <label>وقت البدء (اكتشاف العطل)<input type="time" id="f_time"></label>
  <label>وقت الانتهاء<input type="time" id="f_endtime"></label>
  <label>القسم<input id="f_dept"></label><label>الدور<select id="f_floor"><option value="">—</option>${nFloors().map(x=>`<option>${esc(x)}</option>`).join('')}</select></label><label>المكان<input id="f_loc" placeholder="مثال: حمام 201" oninput="nAssetSuggest()"></label><label>مسؤول الإخطار<input id="f_reporter"></label>
  <label>تفاصيل العطل<input id="f_details" style="width:220px" oninput="nAssetSuggest()"></label><label>الإجراء المتخذ<input id="f_action" style="width:200px"></label>
  <label>الحالة<select id="f_status"><option value="" selected>مفتوح</option>${ST.map(s=>`<option>${s}</option>`).join('')}</select></label>
  <label>ممثل الصيانة<input id="f_rep"></label>
  <label>يحتاج شراء؟<select id="f_needbuy"><option>لا</option><option>نعم</option></select></label>
  <label>السبب الجذري<input id="f_cause" style="width:200px" placeholder="ليه حصل العطل؟"></label>
  <label>الإجراء لمنع التكرار<input id="f_prevent" style="width:200px"></label>
  <label>الفني المنفّذ<input id="f_tech" style="width:130px"></label>
  <label>الأولوية<select id="f_prio"><option value="">تلقائي</option>${PR.map(p=>`<option>${p}</option>`).join('')}</select></label>
  <label>التخصص<select id="f_trade"><option value="">تلقائي</option>${TRD.map(t=>`<option>${t}</option>`).join('')}</select></label><label style="flex:2 1 260px;position:relative">الأصل – اكتب كود أو نوع أو مكان<input id="f_asset" autocomplete="off" placeholder="مثال: WH-03 أو سخان 107" oninput="nAssetSuggest()" onfocus="nAssetSuggest()"><div id="as_sug" class="asug"></div></label><label>التكلفة (ج.م)<input id="f_cost" type="number" min="0"></label><label>العدد المتأثر (لو الأصل مجموعة)<input id="f_aff" type="number" min="1" style="width:110px"></label>
  <button class="btn" onclick="saveNotice()">حفظ</button></div></div>
  <div class="card"><div class="row"><button class="btn" onclick="exportXlsx()">تصدير Excel</button><button class="btn alt" onclick="exportFaultRegister()">تصدير سجل الأعطال والإصلاحات (7.2)</button><button class="btn alt" onclick="archiveMonth()">أرشفة الشهر (JSON + طباعة)</button>
  <label class="btn alt" style="flex-direction:row">استيراد من ملف الإكسل<input type="file" accept=".xlsx" onchange="importXlsx(this.files[0])" hidden></label></div><div id="imsg" class="msg"></div></div>
  ${nFilterBar()}${ntBar()}<div class="card wrap"><table class="ntbl ${nAll?'':'compact'}"><tr>${['م','المرجع','التاريخ','الوقت','القسم','الدور','المكان','الأصل','المبلّغ','العطل','الإجراء','الحالة','تاريخ الإصلاح','ممثل الصيانة','شراء؟','ملاحظات','الأولوية','المهلة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>`;
  notices.slice().reverse().filter(nfOK).forEach(n=>{const si=slaInfo(n);
    h+=`<tr><td>${n.n}</td><td><label class="nsel"><input type="checkbox" ${ntSel.has(n.id)?'checked':''} onchange="ntToggle('${n.id}',this.checked)">${n.ref}</label></td><td>${fd(n.date)}</td><td>${esc(n.time)}</td><td class="l">${esc(n.dept)}</td><td class="l">${esc(nFloor(n))}</td><td class="l">${esc(nLoc(n))}</td><td>${n.asset?`<a href="#" onclick="assetDetailByCode('${esc(n.asset)}');return false">${esc(n.asset)}</a>`:''}</td><td>${esc(n.reporter)}</td><td class="l">${esc(n.details)}</td>
    <td class="l"><textarea rows="1" data-keep="1" oninput="fit(this)" onchange="upd('${n.id}',{action:this.value})">${esc(n.action)}</textarea></td>
    <td class="${stCls(n.status)}"><select onchange="setStatus('${n.id}',this.value)"><option value="" ${!n.status?'selected':''}>مفتوح</option>${ST.map(s=>`<option ${s===n.status?'selected':''}>${s}</option>`).join('')}</select></td>
    <td><input type="date" value="${iso(n.fixdate)}" onchange="upd('${n.id}',{fixdate:this.value})"></td>
    <td><textarea rows="1" data-keep="1" oninput="fit(this)" onchange="upd('${n.id}',{rep:this.value})" style="min-width:110px">${esc(n.rep)}</textarea></td>
    <td><select onchange="upd('${n.id}',{needbuy:this.value})">${['','نعم','لا'].map(s=>`<option ${s===(n.needbuy||'')?'selected':''}>${s}</option>`).join('')}</select></td>
    <td class="l">${esc(n.notes)}</td><td class="${prCls(si.pr)}">${si.pr}</td><td class="${si.cls}">${si.txt}</td><td>${n.woNo?esc(n.woNo):''}${n.archived?' 🔒':''}</td><td>${downtimeOf(n)||''}</td><td><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap">${n.asset?'':`<button class="btn sm" onclick="nLink('${n.id}')">ربط أصل</button>`}<button class="btn sm alt" onclick="openEdit('notices','${n.id}')">تعديل</button><button class="btn sm alt" onclick="openNT('${n.id}')">طباعة</button><button class="btn sm alt" onclick="createJS('${n.id}')">JobSheet</button>${n.woNo?'':'<button class="btn sm alt" onclick="woAssign(\''+n.id+'\')">أمر عمل</button>'}${n.archived?'':'<button class="btn sm alt" onclick="closeArchive(\''+n.id+'\')">إغلاق وأرشفة</button>'}<button class="btn sm alt" onclick="attPick('${n.id}','notice')">📎</button><button class="btn sm" style="background:#b42318" onclick="delItem('notices','${n.id}')">حذف</button></div></td></tr>`});
  return h+'</table></div>';
}
const upd=(id,o)=>db.collection('notices').doc(id).update(o);
function setStatus(id,s){const o={status:s};if(s==='تم الإصلاح')o.fixdate=ymd(new Date());upd(id,o)}
async function saveNotice(){
  const o={};['date','time','endtime','dept','floor','loc','reporter','details','action','status','rep','needbuy','prio','cause','prevent','tech'].forEach(k=>o[k]=$('#f_'+k).value);
  ['trade','asset','cost','aff'].forEach(k=>{const e=$('#f_'+k);if(e)o[k]=(k==='cost'||k==='aff')?(+e.value||0):e.value});
  if(o.asset){o.asset=o.asset.trim();const _a=assetByCode(o.asset);if(!_a&&!confirm('الكود «'+o.asset+'» غير موجود في سجل الأصول. تكمل التسجيل بدون ربط؟'))return;if(_a&&_a.stat==='مُكهّن'&&!confirm('الأصل «'+_a.code+'» مُكهّن (خارج الخدمة). تكمل؟'))return}
  if(!o.dept||!o.details){alert('اكتب القسم وتفاصيل العطل');return}
  if(o.status==='تم الإصلاح')o.fixdate=o.date;
  await addNotice(o);
  toast('تم تسجيل الإخطار ✓');
}
function dl(name,data){return claude.use('downloads').then(d=>d?d.save({filename:name,data}):alert('التنزيل غير متاح'))}
async function exportXlsx(){
  const head=['م','الرقم المرجعي','التاريخ','الوقت','القسم','مسؤول الإخطار','تفاصيل العطل','الإجراء المتخذ','الحالة','تاريخ الإصلاح','ممثل الصيانة','يحتاج شراء؟','عدد أصناف الشراء','حالة الشراء','ملاحظات','التصنيف الأصلي للعطل','الدور','وقت الانتهاء'];
  const rows=notices.map(n=>{const ps=purchases.filter(p=>p.ref===n.ref);const done=ps.filter(p=>p.status==='تم الشراء/التوريد').length;
    const bs=!ps.length?(n.needbuy==='نعم'?'لم يُسجل صنف':''):done===ps.length?'تم الشراء كاملاً':done>0?'جزئي':'معلق';
    return [n.n,n.ref,toD(n.date),n.time||'',n.dept,n.reporter||'',n.details,n.action||'',n.status,toD(n.fixdate),n.rep||'',n.needbuy||'',ps.length,bs,n.notes||'',n.cls||'',nFloor(n),n.endtime||'']});
  const ws=XLSX.utils.aoa_to_sheet([['سجل الصيانة العلاجية (إخطارات الصيانة) – مستشفى الابتسامة'],[],head,...rows],{cellDates:true});
  ws['!cols']=[5,11,12,9,22,14,40,35,15,12,16,10,11,17,30,24,14,12].map(w=>({wch:w}));ws['!views']=[{RTL:true}];
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,'الصيانة العلاجية');
  dl('الصيانة_العلاجية_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx',cellDates:true}));
}
async function importXlsx(f){
  if(!f)return;const wb=XLSX.read(await f.arrayBuffer(),{cellDates:true});
  let c=0,p=0;
  const ws=wb.Sheets['الصيانة العلاجية'];
  if(ws){const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true}).slice(3);
    for(const r of rows){if(!r[1])continue;const n=num(r[1]);if(notices.find(x=>x.n===n))continue;
      await db.collection('notices').doc(uid('n',n)).set({n,ref:r[1],date:iso(r[2]),time:r[3] instanceof Date?r[3].toTimeString().slice(0,5):String(r[3]),dept:String(r[4]),reporter:String(r[5]),details:String(r[6]),action:String(r[7]),status:String(r[8]),fixdate:iso(r[9]),rep:String(r[10]),needbuy:String(r[11]),notes:String(r[14]??''),cls:String(r[15]??''),floor:String(r[16]??''),endtime:r[17] instanceof Date?r[17].toTimeString().slice(0,5):String(r[17]??'')});c++}}
  const wp=wb.Sheets['طلبات الشراء'];
  if(wp&&!purchases.length){const rows=XLSX.utils.sheet_to_json(wp,{header:1,defval:'',raw:true}).slice(4);let k=1;
    for(const r of rows){if(!r[1]||!r[6])continue;await db.collection('purchases').doc(uid('p',k)).set({k,ref:String(r[1]),rdate:iso(r[5]),item:String(r[6]),qty:r[7],status:String(r[8]),ddate:iso(r[9]),notes:String(r[10]??'')});k++;p++}}
  $('#imsg').textContent=`تم استيراد ${c} إخطار و${p} صنف شراء`;
}

/* اختيار الأصل في الإخطار: بحث بالكود/النوع/الاسم/المكان، وترشيح تلقائي من «المكان» و«تفاصيل العطل» */
function nAssetPick(code){
  const a=assetByCode(code);if(!a)return;const g=id=>document.getElementById(id);
  g('f_asset').value=a.code;const fe=g('f_floor');if(fe&&!fe.value)fe.value=aFloor(a);const l=g('f_loc');if(l&&!l.value)l.value=a.loc||'';
  const t=g('f_trade');if(t&&!t.value&&TYPE_TRADE[a.type])t.value=TYPE_TRADE[a.type];
  nAssetSuggest();
}
function nAssetClear(){const e=document.getElementById('f_asset');if(e){e.value='';e.focus()}nAssetSuggest()}
function nAssetFind(q,locT,detT){
  const tk=s=>String(s||'').split(/[\s+\-_\/()،,]+/).map(nk).map(t=>t.length>3?t.replace(/^ال/,'').replace(/ات$/,''):t).filter(Boolean),hit=(hay,t)=>/^\d+$/.test(t)?new RegExp('(?<!\\d)'+t+'(?!\\d)').test(hay):hay.includes(t);
  const qt=tk(q),lt=tk(locT),dt=tk(detT).filter(t=>t.length>=3);
  if(!qt.length&&!lt.length)return null;
  return assets.filter(a=>a.stat!=='مُكهّن').map(a=>{
    const hay=nk([a.code,a.name,a.type,a.loc,a.brand,a.model].join(' ')),ty=nk([a.type,a.name].join(' '));
    if(!((q&&nk(a.code).startsWith(nk(q)))||qt.every(t=>hit(hay,t)))||!lt.every(t=>hit(hay,t)))return null;
    return{a,s:(qt.length&&nk(a.code).startsWith(qt[0])?5:0)+dt.filter(t=>ty.includes(t)).length*2}
  }).filter(Boolean).sort((x,y)=>y.s-x.s||String(x.a.code).localeCompare(String(y.a.code),'en',{numeric:true}));
}
function nAssetSuggest(){
  const box=document.getElementById('as_sug'),inp=document.getElementById('f_asset');if(!box||!inp)return;
  const v=id=>(document.getElementById(id)||{}).value||'',q=inp.value.trim(),cur=q?assetByCode(q):null;
  if(cur){box.className='asug on';box.innerHTML=`<div class="msg" style="padding:6px">✔ ${esc(cur.name)} · ${esc(cur.type||'')} · ${esc(cur.loc||'—')}${isGrp(cur)?' · مجموعة ('+(+cur.qty||1)+')':''} <a href="#" onmousedown="nAssetClear();return false">تغيير</a></div>`;return}
  const res=nAssetFind(q,v('f_loc'),v('f_details'));
  if(!res){box.className='asug';box.innerHTML='';return}
  box.className='asug on';
  box.innerHTML=res.length?res.slice(0,8).map(({a})=>`<div class="asug-i" onmousedown="nAssetPick('${esc(a.code)}');return false"><b>${esc(a.code)}</b> ${esc(a.name)}<span class="msg"> · ${esc(a.loc||'—')}${isGrp(a)?' · مجموعة':''}</span></div>`).join('')+(res.length>8?'<div class="msg" style="padding:4px 8px">… زوّد كلمات البحث لتضييق النتائج</div>':''):'<div class="msg" style="padding:6px">مفيش أصل مطابق – لو الأصل مش مسجل سيب الخانة فاضية</div>';
}
/* ربط إخطار قديم بأصل: نافذة بحث مملية مسبقاً من مكان الإخطار وتفاصيله */
function nLink(id){
  const n=notices.find(x=>x.id===id);if(!n)return;
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:640px;margin:30px auto"><b>ربط ${esc(n.ref)} بأصل</b><div class="msg hint">${esc(n.dept||'')} – ${esc(n.details||'')}${n.assetOld?' · كان مربوط بـ: '+esc(n.assetOld):''}</div><div class="row" style="margin-top:6px"><label>المكان<input id="nl_l" value="${esc(nLoc(n)||'')}" oninput="nLinkList('${id}')"></label><label>بحث (كود / نوع / اسم)<input id="nl_q" placeholder="مثال: سخان" oninput="nLinkList('${id}')"></label></div><div id="nl_r" style="margin-top:6px"></div><div class="row" style="margin-top:8px"><button class="btn alt" onclick="closeEdit()">إغلاق</button></div></div>`;
  document.body.appendChild(d);nLinkList(id);
}
function nLinkList(id){
  const n=notices.find(x=>x.id===id),r=document.getElementById('nl_r');if(!n||!r)return;
  const res=nAssetFind(document.getElementById('nl_q').value,document.getElementById('nl_l').value,n.details);
  r.innerHTML=!res?'<div class="msg">اكتب المكان أو اسم/نوع الأصل علشان تظهر الاقتراحات.</div>':res.length?res.slice(0,12).map(({a})=>`<div class="asug-i" onclick="nLinkDo('${id}','${esc(a.code)}')"><b>${esc(a.code)}</b> ${esc(a.name)}<span class="msg"> · ${esc(a.loc||'—')}${isGrp(a)?' · مجموعة':''}</span></div>`).join('')+(res.length>12?'<div class="msg">… زوّد كلمات البحث لتضييق النتائج</div>':''):'<div class="msg">مفيش أصل مطابق – جرّب تمسح المكان أو تغيّر كلمة البحث.</div>';
}
async function nLinkDo(id,code){
  const n=notices.find(x=>x.id===id),a=assetByCode(code);if(!n||!a)return;
  const p={asset:code};if(!n.floor&&aFloor(a))p.floor=aFloor(a);if(!n.loc&&a.loc)p.loc=String(a.loc).split(' – ').pop();
  await upd(id,p);closeEdit();toast('تم ربط '+n.ref+' بالأصل '+code+' ✓');
}
document.addEventListener('click',e=>{if(!e.target.closest||e.target.closest('#f_asset')||e.target.closest('#as_sug'))return;const b=document.getElementById('as_sug');if(b)b.className='asug'});

/* الدور في الإخطار: المسجّل، وإلا دور الأصل المربوط */
const nFloors=()=>[...new Set(locRows().map(r=>r.f))];
const aFloor=a=>!a?'':(a.f||nFloors().find(f=>String(a.loc||'').startsWith(f))||'');
const nFloor=n=>n.floor||(n.asset?aFloor(assetByCode(n.asset)):'');
const nLoc=n=>n.loc||(n.asset?String((assetByCode(n.asset)||{}).loc||'').split(' – ').pop():'');

/* ---------- توثيق الأعطال: زمن التوقف وأمر العمل الداخلي والإغلاق والأرشفة (P1-4 / P1-7) ---------- */
function downtimeOf(n){
  const d=iso(n.date),t=String(n.time||''),f=iso(n.fixdate),e=String(n.endtime||'');
  if(!d||!f||!/^\d{2}:\d{2}/.test(t)||!/^\d{2}:\d{2}/.test(e))return '';
  const a=new Date(d+'T'+t+':00'),b=new Date(f+'T'+e+':00');
  if(isNaN(a)||isNaN(b)||b<a)return '';
  return (Math.round((b-a)/36e5*10)/10).toString();
}
const nextWO=()=>{const m=Math.max(0,...notices.map(n=>num(n.woNo)));return 'أع-'+String(m+1).padStart(3,'0')};
async function woAssign(id){
  const n=notices.find(x=>x.id===id);if(!n)return;
  const tech=prompt('اسم الفني المكلّف بأمر العمل '+nextWO(),n.tech||'');
  if(tech===null)return;
  const o={woNo:nextWO(),tech:String(tech||'').trim(),assignedAt:ymd(new Date())};
  await upd(id,o);toast('تم إنشاء '+o.woNo+' وتكليف '+o.tech);render();
}
async function closeArchive(id){
  const n=notices.find(x=>x.id===id);if(!n)return;
  if(n.archived){toast('الإخطار مؤرشف بالفعل');return}
  const cause=prompt('السبب الجذري (مطلوب للتوثيق الرسمي)',n.cause||'');
  if(cause===null)return;
  if(!String(cause).trim()){alert('السبب الجذري مطلوب — الإغلاق والأرشفة بيسجلوا سبب العطل والإجراء المتبع.');return}
  const prevent=prompt('الإجراء المتخذ لمنع التكرار',n.prevent||'');
  if(prevent===null)return;
  if(!String(prevent).trim()){alert('الإجراء لمنع التكرار مطلوب');return}
  const o={status:'تم الإصلاح',fixdate:n.fixdate||ymd(new Date()),cause:String(cause).trim(),prevent:String(prevent).trim(),
    deptApprove:n.deptApprove||'بانتظار الاعتماد',deptApproveDate:n.deptApproveDate||'',
    closedAt:new Date().toISOString(),closedBy:window.USER_EMAIL||'',archived:true,archivedAt:new Date().toISOString()};
  await upd(id,o);toast('تم الإغلاق والأرشفة 🔒');render();
}
/* سجل الأعطال والإصلاحات بالشكل الرسمي (مرفق 7.2) */
function exportFaultRegister(){
  const head=['م','المرجع','التاريخ','القسم','المكان','الأصل','وصف العطل','السبب الجذري','الإجراء','الفني','قطع الغيار','الشركة','تاريخ الإغلاق','الحالة','الاعتماد'];
  const rows=notices.slice().sort((a,b)=>a.n-b.n).map(n=>{
    const parts=purchases.filter(p=>p.ref===n.ref).map(p=>p.item+(p.qty?' × '+p.qty:'')).join('، ');
    const js=jobsheets.filter(j=>String(j.refs||'').includes(n.ref)).map(j=>j.contractor).filter(Boolean);
    return [n.n,n.ref,toD(n.date),n.dept||'',[nFloor(n),nLoc(n)].filter(Boolean).join(' – '),n.asset||'',n.details||'',n.cause||'',n.action||n.prevent||'',n.tech||n.rep||'',parts,js.join('، '),n.fixdate?toD(n.fixdate):'',n.status||'مفتوح',n.deptApprove?n.deptApprove+(n.deptApproveDate?' ('+toD(n.deptApproveDate)+')':''):''];
  });
  const ws=XLSX.utils.aoa_to_sheet([['سجل الأعطال والإصلاحات – مستشفى الابتسامة – قسم الصيانة'],[],head,...rows],{cellDates:true});
  ws['!cols']=[5,11,12,22,26,12,40,30,30,14,26,16,12,14,18].map(w=>({wch:w}));ws['!views']=[{RTL:true}];
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,'سجل الأعطال والإصلاحات');
  dl('سجل_الأعطال_والإصلاحات_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx',cellDates:true}));
}
/* أرشفة الشهر: ملف JSON ثابت + كشف للطباعة */
function archiveMonth(){
  const m=prompt('أرشفة أنه شهر؟ (بالشكل 2026-12)',ymd(new Date()).slice(0,7));if(!m)return;
  const list=notices.filter(n=>String(iso(n.date)).slice(0,7)===m);
  if(!list.length){alert('مفيش إخطارات في الشهر ده');return}
  const data={app:'maintenance',type:'faultArchive',month:m,at:new Date().toISOString(),by:window.USER_EMAIL||'',count:list.length,
    items:list.map(n=>({ref:n.ref,date:iso(n.date),dept:n.dept,loc:nLoc(n),asset:n.asset,details:n.details,cause:n.cause||'',action:n.action||'',prevent:n.prevent||'',tech:n.tech||n.rep||'',status:n.status||'',fixdate:n.fixdate?iso(n.fixdate):'',downtime:downtimeOf(n),approve:n.deptApprove||'',closedAt:n.closedAt||''}))};
  dl('أرشيف_الأعطال_'+m+'.json',new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>أرشيف أعطال ${esc(m)} (${list.length})</b><div class="row" style="margin-top:8px"><button class="btn" onclick="window.print()">طباعة</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages"><div class="prpage rtl"><div class="t" style="text-align:center">سجل الأعطال والإصلاحات – ${esc(m)}</div><div class="g" style="text-align:center">مستشفى الابتسامة – قسم الصيانة – ${list.length} إخطار</div>
  <table style="margin-top:6px"><tr><th>م</th><th>المرجع</th><th>التاريخ</th><th>القسم</th><th>العطل</th><th>السبب</th><th>الإجراء</th><th>الإغلاق</th></tr>
  ${list.sort((a,b)=>a.n-b.n).map(n=>`<tr><td>${n.n}</td><td>${esc(n.ref)}</td><td>${fd(n.date)}</td><td>${esc(n.dept||'')}</td><td class="l">${esc(n.details||'')}</td><td class="l">${esc(n.cause||'')}</td><td class="l">${esc(n.action||n.prevent||'')}</td><td>${n.fixdate?fd(n.fixdate):''}</td></tr>`).join('')}</table></div></div>`;
  document.body.appendChild(o);
}
