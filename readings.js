/* سجل القراءات الفنية + الخزانات والمياه + الغازات والأسطوانات */
const RD_KINDS=['فولت','تردد','ضغط','ساعات','سولار','أمبير','حرارة','تحليل مياه'];
let rdF={asset:'',kind:''};
const rdOut=r=>{const v=+r.value,mn=+r.min,mx=+r.max;return (mn&&v<mn)||(mx&&v>mx)};
function rdAssetList(){return [...new Set([...assets.map(a=>a.code),...readings.map(r=>r.assetCode)].filter(Boolean))].sort()}
function vReadings(){
  const list=readings.filter(r=>(!rdF.asset||r.assetCode===rdF.asset)&&(!rdF.kind||r.kind===rdF.kind));
  const out=list.filter(rdOut).length;
  const assetsSel=rdAssetList();
  const chart=rdChart(list);
  return `<div class="card"><b>تسجيل قراءة فنية</b><div class="row" style="margin-top:6px">
  <label>التاريخ<input type="date" id="rd_at" value="${pmToday()}"></label>
  <label>الأصل (الكود)<input id="rd_asset" list="rdal" data-keep="1"><datalist id="rdal">${assetsSel.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>
  <label>النوع<select id="rd_kind">${RD_KINDS.map(k=>`<option>${k}</option>`).join('')}</select></label>
  <label>القيمة<input id="rd_val" type="number" step="0.1" style="width:110px"></label>
  <label>الوحدة<input id="rd_unit" style="width:80px" placeholder="V / Hz / bar"></label>
  <label>الحد الأدنى<input id="rd_min" type="number" step="0.1" style="width:100px"></label>
  <label>الحد الأعلى<input id="rd_max" type="number" step="0.1" style="width:100px"></label>
  <label>ملاحظات<input id="rd_note" data-keep="1"></label>
  <button class="btn" onclick="rdAdd()">تسجيل</button></div>
  <div class="msg">القراءة اللي بره الحدود بتتعلّم بالأحمر تلقائياً، وبتتحول لتنبيه في لوحة المؤشرات.</div></div>
  <div class="card"><div class="fbar"><label>الأصل<select onchange="liveFilter(this,rdF,'asset')"><option value="">الكل</option>${assetsSel.map(c=>`<option ${rdF.asset===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
  <label>النوع<select onchange="liveFilter(this,rdF,'kind')"><option value="">الكل</option>${RD_KINDS.map(k=>`<option ${rdF.kind===k?'selected':''}>${k}</option>`).join('')}</select></label>
  <button class="btn sm alt" onclick="rdF={asset:'',kind:''};render()">مسح</button><button class="btn sm alt" onclick="rdExport()">تصدير Excel</button><span class="msg">${list.length} قراءة${out?' · '+out+' خارج الحدود':''}</span></div></div>
  ${chart}
  <div class="card wrap"><table><tr>${['التاريخ','الأصل','النوع','القيمة','الوحدة','الحدود','المنفّذ','ملاحظات'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${list.slice(0,200).map(r=>`<tr class="${rdOut(r)?'s-bad':''}"><td>${fd(r.at)}</td><td>${esc(r.assetCode||'')}</td><td>${esc(r.kind||'')}</td><td><b>${esc(r.value)}</b></td><td>${esc(r.unit||'')}</td><td class="msg">${+r.min||+r.max?(+r.min||'—')+' → '+(+r.max||'—'):''}</td><td>${esc(r.by||'')}</td><td class="l">${esc(r.note||'')}</td></tr>`).join('')||'<tr><td colspan="8">لا توجد قراءات مسجلة</td></tr>'}</table></div>`;
}
function rdChart(list){
  const rows=list.filter(r=>!isNaN(+r.value)&&r.kind!=='تحليل مياه').slice(0,30).reverse();
  if(rows.length<2)return '';
  const W=680,H=140,vals=rows.map(r=>+r.value),mn=Math.min(...vals),mx=Math.max(...vals),sp=mx-mn||1;
  const pts=rows.map((r,i)=>[20+i*(W-40)/(rows.length-1),H-20-((+r.value-mn)/sp)*(H-40)]);
  return `<div class="card"><b>آخر ${rows.length} قراءة</b><div class="msg">${esc(rows[0].kind||'')}${rdF.asset?' · '+esc(rdF.asset):''} · من ${esc(mn)} إلى ${esc(mx)}</div>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr"><polyline fill="none" stroke="#1f4e79" stroke-width="2" points="${pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="#1f4e79"><title>${esc(rows[i].value)} – ${fd(rows[i].at)}</title></circle>`).join('')}</svg></div>`;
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
