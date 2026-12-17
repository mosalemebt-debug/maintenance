/* طباعة إخطار صيانة */
/* ---------- طباعة إخطار صيانة ---------- */
const ntSel=new Set();
function ntCount(){const e=document.getElementById('nsel_c');if(e)e.textContent=notices.filter(n=>ntSel.has(n.id)).length}
function ntToggle(id,on){on?ntSel.add(id):ntSel.delete(id);ntCount()}
function ntSelect(ids){ntSel.clear();ids.forEach(i=>ntSel.add(i));window.forceR=true;render();window.forceR=false}
const ntShown=()=>notices.slice().reverse().filter(nfOK).map(n=>n.id);
function ntSelectLast(){
  const c=parseInt(document.getElementById('ni_cnt').value,10);
  if(!(c>0)){alert('اكتب عدد الإخطارات المطلوب تحديدها');return}
  ntSelect(ntShown().slice(0,c));
}
function ntBar(){
  return `<div class="card"><div class="fbar"><b>طباعة الإخطارات (المحدد: <span id="nsel_c">${notices.filter(n=>ntSel.has(n.id)).length}</span>)</b>
  <label>عدد أحدث الإخطارات<input id="ni_cnt" type="number" min="1" style="width:130px"></label><button class="btn sm alt" onclick="ntSelectLast()">تحديد العدد</button>
  <button class="btn sm alt" onclick="ntSelect(ntShown())">تحديد كل المعروض</button><button class="btn sm alt" onclick="ntSelect([])">إلغاء التحديد</button>
  <button class="btn sm" onclick="ntPrintSel()">طباعة المحدد</button></div></div>`;
}
function ntPrintSel(){
  const list=notices.filter(n=>ntSel.has(n.id)).sort((a,b)=>a.n-b.n);
  if(!list.length){alert('حدّد إخطار واحد على الأقل');return}
  ntPreview(list);
}
function openNT(id){const n=notices.find(x=>x.id===id);if(n)ntPreview([n])}
function ntPage(n){
  const its=purchases.filter(p=>p.ref===n.ref),si=slaInfo(n),a=n.asset?assetByCode(n.asset):null;
  const ckb=(v)=>v?'☒':'☐',cell=(l,v,cs)=>`<td${cs?` colspan="${cs}"`:''} class="l"><div class="g">${l}</div><div style="min-height:18px;font-weight:700">${esc(v||'')}</div></td>`;
  const sts=['','تم الإصلاح','غير قابل للإصلاح'];
  return `<div class="prpage rtl">
  <table><tr><td style="width:22%;border:0"></td><td style="border:0"><div class="t">إخطار صيانة</div><div>Maintenance Notice</div></td><td style="width:26%;border:0"><b>مستشفى الابتسامة</b><br>Al Ebtesama Hospital<br>قسم الصيانة</td></tr></table>
  <table style="margin-top:4px"><tr>${cell('رقم الإخطار',n.ref)}${cell('التاريخ',fd(n.date))}${cell('وقت البدء',n.time)}${cell('الأولوية',si.pr)}</tr>
  <tr>${cell('القسم',n.dept)}${cell('الدور / المكان',[nFloor(n),nLoc(n)].filter(Boolean).join(' – '))}${cell('مسؤول الإخطار',n.reporter)}${cell('توقيع مسؤول الإخطار','')}</tr>
  <tr>${cell('التخصص',tradeOf(n))}${cell('الأصل / الجهاز',[n.asset,a&&a.name].filter(Boolean).join(' – '))}${cell('المهلة المستهدفة',SLA_H[si.pr]+' ساعة')}${cell('موقف المهلة',si.txt)}</tr>
  <tr>${cell('التصنيف الأصلي للعطل',n.cls,2)}${cell('العدد المتأثر',n.aff||'')}${cell('يحتاج شراء؟',n.needbuy)}</tr></table>
  <table style="margin-top:4px"><tr><td class="l" style="height:90px;vertical-align:top"><div class="g">وصف العطل</div><div style="font-weight:700">${esc(n.details)}</div></td></tr></table>
  <div style="margin:6px 0;font-weight:700;text-align:right">يُستكمل بمعرفة قسم الصيانة</div>
  <table><tr><td class="l" style="height:70px;vertical-align:top"><div class="g">الإجراء المتخذ</div><div>${esc(n.action)}</div></td></tr>
  <tr><td class="l" style="height:50px;vertical-align:top"><div class="g">القطع / المواد المستخدمة</div><div>${its.map(p=>esc(p.item)+' × '+(p.qty??'')+(p.status==='صرف من المخزن'?' (من المخزن)':'')).join('، ')}</div></td></tr></table>
  ${its.length?`<table style="margin-top:4px"><tr><th>الصنف</th><th>الكمية</th><th>حالة الشراء</th><th>تاريخ الطلب</th><th>تاريخ التوريد</th></tr>${its.map(p=>`<tr><td>${esc(p.item)}${p.spec?' – '+esc(p.spec):''}</td><td>${esc(p.qty)}</td><td>${esc(p.status)}</td><td>${fd(p.rdate)}</td><td>${fd(p.ddate)}</td></tr>`).join('')}</table>`:''}
  <table style="margin-top:4px"><tr><td class="l" style="height:40px;vertical-align:top"><div class="g">ملاحظات</div><div>${esc(n.notes)}</div></td></tr></table>
  <table style="margin-top:4px"><tr>${cell('ممثل الصيانة',n.rep)}${cell('تاريخ الإصلاح',fd(n.fixdate))}${cell('وقت الانتهاء',n.endtime)}${cell('التكلفة (ج.م)',noticeCost(n)?money(noticeCost(n)):'')}</tr>
  <tr><td colspan="4" class="l"><div class="g">الحالة</div><div>${sts.map(s=>ckb((n.status||'')===s)+' '+(s||'مفتوح')).join(' &nbsp;&nbsp; ')} &nbsp;&nbsp; ${ckb(n.needbuy==='نعم')} يحتاج شراء</div></td></tr></table>
  <table style="margin-top:8px"><tr><td class="l" style="height:60px;width:33%"><div class="g">توقيع ممثل الصيانة</div></td><td class="l" style="width:33%"><div class="g">اعتماد مدير الصيانة</div></td><td class="l"><div class="g">استلام القسم بعد الإصلاح (الاسم / التوقيع / التاريخ)</div></td></tr></table></div>`;
}
/* الشكل الثاني: أقسام بعناوين ملونة */
function ntPage2(n){
  const its=purchases.filter(p=>p.ref===n.ref),si=slaInfo(n),a=n.asset?assetByCode(n.asset):null,cost=noticeCost(n);
  const v=x=>esc(x??''),st=n.status||'مفتوح';
  const pairs=r=>'<table class="f2">'+r.map(x=>'<tr>'+(x.length===2?`<th>${x[0]}</th><td colspan="3">${v(x[1])}</td>`:`<th>${x[0]}</th><td>${v(x[1])}</td><th>${x[2]}</th><td>${v(x[3])}</td>`)+'</tr>').join('')+'</table>';
  const sec=(t,body)=>`<div class="s2">${t}</div>${body}`;
  const area=(t,x,h)=>`<div class="a2" style="min-height:${h}px"><span>${t}</span>${v(x)}</div>`;
  return `<div class="prpage rtl nt2">
  <div class="h2"><div><b>مستشفى الابتسامة</b><br>Al Ebtesama Hospital<br>قسم الصيانة</div><div class="h2t"><b>إخطار صيانة</b><br>Maintenance Notice</div><div class="h2n">رقم الإخطار<br><b>${v(n.ref)}</b></div></div>
  <div class="k2">${[['التاريخ',fd(n.date)],['وقت البدء',n.time],['الأولوية',si.pr],['الحالة',st]].map(x=>`<div><span>${x[0]}</span><b>${v(x[1])}</b></div>`).join('')}</div>
  ${sec('بيانات البلاغ',pairs([['القسم',n.dept,'الدور / المكان',[nFloor(n),nLoc(n)].filter(Boolean).join(' – ')],['مسؤول الإخطار',n.reporter,'التخصص',tradeOf(n)],['الأصل / الجهاز',[n.asset,a&&a.name].filter(Boolean).join(' – '),'العدد المتأثر',n.aff||''],['التصنيف الأصلي',n.cls,'يحتاج شراء؟',n.needbuy],['المهلة المستهدفة',SLA_H[si.pr]+' ساعة','موقف المهلة',si.txt],['أمر العمل الداخلي',n.woNo||'','زمن التوقف (ساعة)',downtimeOf(n)]]))}
  ${sec('وصف العطل',area('',n.details,70))}
  ${sec('أعمال الصيانة',area('الإجراء المتخذ',n.action,70)+pairs([['ممثل الصيانة',n.rep,'تاريخ الإصلاح',fd(n.fixdate)],['وقت الانتهاء',n.endtime,'التكلفة (ج.م)',cost?money(cost):''],['الفني المنفّذ',n.tech||'','اعتماد مسئول القسم',(n.deptApprove||'')+(n.deptApproveDate?' – '+fd(n.deptApproveDate):'')]]))}
  ${sec('السبب الجذري ومنع التكرار',area('السبب الجذري',n.cause,40)+area('الإجراء لمنع التكرار',n.prevent,40))}
  ${its.length?sec('القطع والمشتريات',`<table class="f2 c"><tr><th>الصنف</th><th>الكمية</th><th>حالة الشراء</th><th>تاريخ الطلب</th><th>تاريخ التوريد</th></tr>${its.map(p=>`<tr><td>${v(p.item)}${p.spec?' – '+v(p.spec):''}</td><td>${v(p.qty)}</td><td>${v(p.status)}</td><td>${fd(p.rdate)}</td><td>${fd(p.ddate)}</td></tr>`).join('')}</table>`):''}
  ${sec('ملاحظات',area('',n.notes,40))}
  ${sec('التوقيعات',`<table class="f2 c g2"><tr><th>مسؤول الإخطار</th><th>ممثل الصيانة</th><th>مدير الصيانة</th><th>استلام القسم بعد الإصلاح</th></tr><tr>${'<td></td>'.repeat(4)}</tr></table>`)}
  </div>`;
}
/* معاينة إخطار أو أكتر: كل إخطار في صفحة */
function ntStyle(v){localStorage.setItem('nt_style_v2',v);document.getElementById('prpages').innerHTML=ntList.map(v==='2'?ntPage2:ntPage).join('')}
let ntList=[];
function ntPreview(list){
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  const title=list.length===1?'إخطار صيانة '+esc(list[0].ref):'إخطارات الصيانة ('+list.length+')';
  const name=(list.length===1?'إخطار_'+list[0].ref:'إخطارات_'+list.length)+'_'+ymd(new Date())+'.pdf';
  o.innerHTML=`<div class="prtools"><b>${title} – معاينة قبل الطباعة</b><div class="row" style="margin-top:8px"><label>شكل التقرير<select id="nt_st" onchange="ntStyle(this.value)"><option value="2">المعتمد (أقسام ملونة)</option><option value="1">الكلاسيكي</option></select></label><button class="btn" onclick="window.print()">طباعة</button><button class="btn alt" id="nt_pdf">تحميل PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div><div id="prpages"></div>`;
  document.body.appendChild(o);
  ntList=list;const sv=localStorage.getItem('nt_style_v2')==='1'?'1':'2';o.querySelector('#nt_st').value=sv;ntStyle(sv);
  o.querySelector('#nt_pdf').onclick=()=>ntPdf(name);
}
async function ntPdf(name){
  if(!window.html2canvas||!window.jspdf){alert('مكتبة PDF لسه بتتحمل، جرّب تاني بعد لحظات');return}
  const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'p',unit:'pt',format:'a4'}),W=doc.internal.pageSize.getWidth()-30,H=doc.internal.pageSize.getHeight()-30;
  const els=[...document.querySelectorAll('#prpages .prpage')];
  for(let i=0;i<els.length;i++){const cv=await html2canvas(els[i],{scale:2,backgroundColor:'#ffffff'});let w=W,h=cv.height*W/cv.width;if(h>H){w=W*H/h;h=H}if(i)doc.addPage();doc.addImage(cv.toDataURL('image/jpeg',.92),'JPEG',15,15,w,h)}
  dl(name,doc.output('arraybuffer'));
}
