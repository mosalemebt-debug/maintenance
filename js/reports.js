/* التقارير الأسبوعية والشهرية */
/* ---------- التقارير الأسبوعية والشهرية ---------- */
const REP_START='2026-11-07'; // السبت: بداية العمل بالتقارير
let repType='w',repSel='',repFrom='',repTo='';
const repLbl=()=>repType==='w'?'أسبوعي':repType==='m'?'شهري':'فترة';
function repPreset(k){const t=new Date(),f=new Date(t);let a,b=ymd(t);
  if(k==='7'){f.setDate(f.getDate()-6);a=ymd(f)}else if(k==='30'){f.setDate(f.getDate()-29);a=ymd(f)}
  else if(k==='mc'){a=ymd(new Date(t.getFullYear(),t.getMonth(),1))}
  else{a=ymd(new Date(t.getFullYear(),t.getMonth()-1,1));b=ymd(new Date(t.getFullYear(),t.getMonth(),0))}
  repFrom=a;repTo=b;render()}
const lastThu=(y,m)=>{const d=new Date(y,m+1,0);while(d.getDay()!==4)d.setDate(d.getDate()-1);return ymd(d)};
const dFmt=v=>{const [y,m,d]=v.split('-');return d+'/'+m+'/'+y};
function weekOptions(){const o=[],t=ymd(new Date());let d=new Date(REP_START+'T12:00:00');
  while(ymd(d)<=t){const e=new Date(d);e.setDate(e.getDate()+6);o.push({v:ymd(d),from:ymd(d),to:ymd(e)});d.setDate(d.getDate()+7)}return o.reverse()}
function monthOptions(){const o=[],s0=new Date(REP_START+'T12:00:00'),t=new Date();let y=s0.getFullYear(),m=s0.getMonth();
  while(y<t.getFullYear()||(y===t.getFullYear()&&m<=t.getMonth())){const f=ymd(new Date(y,m,1)),e=ymd(new Date(y,m+1,0));o.push({v:y+'-'+(m+1),from:f<REP_START?REP_START:f,to:e});m++;if(m>11){m=0;y++}}return o.reverse()}
function repData(from,to){
  const inR=v=>{const x=iso(v);return typeof x==='string'&&x>=from&&x<=to};
  const today=ymd(new Date());
  const nNew=notices.filter(n=>inR(n.date)),nClosed=notices.filter(n=>n.status==='تم الإصلاح'&&inR(n.fixdate));
  const dd=nClosed.map(n=>(new Date(iso(n.fixdate))-new Date(iso(n.date)))/864e5).filter(x=>!isNaN(x)&&x>=0);
  const avg=dd.length?dd.reduce((a,b)=>a+b,0)/dd.length:null;
  const rs=Object.entries(rounds).filter(([d])=>d>=from&&d<=to);
  const byA={},byC={},rec={};let bad=0;
  rs.forEach(([d,r])=>Object.entries(rnd(d,r).marks).forEach(([k,v])=>{if(v!=='✗')return;const [i,j]=k.split('_');const a=AL(d)[i].a,c=CATS[j];bad++;byA[a]=(byA[a]||0)+1;byC[c]=(byC[c]||0)+1;rec[a+' – '+c]=(rec[a+' – '+c]||0)+1}));
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const lastDay=to<today?to:today,span=Math.max(0,Math.round((new Date(lastDay)-new Date(from))/864e5)+1);
  const open=notices.filter(n=>n.status!=='تم الإصلاح').map(n=>({...n,age:Math.round((new Date(today)-new Date(iso(n.date)))/864e5)})).filter(n=>!isNaN(n.age)).sort((a,b)=>b.age-a.age).slice(0,5);
  const pa=purchases.filter(p=>inR(p.rdate)).length,pd=purchases.filter(p=>['تم الشراء/التوريد','صرف من المخزن','تم التركيب'].includes(p.status)&&inR(p.ddate)).length,pi=purchases.filter(p=>inR(p.idate)).length,pp=purchases.filter(p=>p.status!=='تم التركيب').length;
  const slaOk=nClosed.filter(n=>slaInfo(n).txt==='ضمن المهلة').length;
  return{slaOk,nNew,nClosed,avg,days:rs.length,span,bad,byA:top(byA),byC:top(byC),rec:top(rec).filter(x=>x[1]>=2),open,pa,pd,pi,pp,openNow:notices.filter(n=>n.status!=='تم الإصلاح').length};
}
function repSave(key){try{localStorage.setItem(key,document.getElementById('narx').innerHTML)}catch(e){}}
function repReset(key){if(confirm('سيتم مسح تعديلاتك على هذا التقرير وإعادة كتابته من بيانات البرنامج. متابعة؟')){try{localStorage.removeItem(key)}catch(e){}render()}}
function repStory(from,to,type,d){
  const inR=v=>{const x=iso(v);return typeof x==='string'&&x>=from&&x<=to};
  const per=type==='w'?'الأسبوع':type==='m'?'الشهر':'الفترة',today=ymd(new Date());
  const li=a=>a.length?'<ul>'+a.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<p>لا يوجد خلال '+per+'.</p>';
  const fx=n=>{const f=iso(n.fixdate);return typeof f==='string'&&f?dFmt(f):''};
  const line=n=>'<b>'+esc(n.ref||'')+'</b> – '+esc(n.dept||'')+': '+esc(n.details||'');
  const pit=p=>esc(p.item||'')+(p.qty?' ('+esc(p.qty)+')':'')+(p.ref?' – '+esc(p.ref):'');
  const pl=(t,a)=>'<p><b>'+t+' ('+a.length+'):</b> '+(a.length?a.map(pit).join('، '):'لا يوجد')+'</p>';
  const DEL=['تم الشراء/التوريد','صرف من المخزن','تم التركيب'];
  const req=purchases.filter(p=>inR(p.rdate)),del=purchases.filter(p=>DEL.includes(p.status)&&inR(p.ddate)),ins=purchases.filter(p=>inR(p.idate));
  const js=jobsheets.filter(j=>inR(j.date)||inR(j.end));
  const open=notices.filter(n=>n.status!=='تم الإصلاح').map(n=>({n,age:Math.round((new Date(today)-new Date(iso(n.date)))/864e5),si:slaInfo(n)}))
    .sort((a,b)=>(b.si.pr==='حرج')-(a.si.pr==='حرج')||(b.age||0)-(a.age||0));
  const pend=purchases.filter(p=>p.status!=='تم التركيب');
  const sec=[];
  sec.push(['ملخص '+per,
    '<p>سُجّل خلال '+per+' عدد <b>'+d.nNew.length+'</b> إخطار صيانة جديد، وتم إصلاح <b>'+d.nClosed.length+'</b> إخطار'
    +(d.avg===null?'':' بمتوسط زمن إصلاح '+d.avg.toFixed(1)+' يوم')
    +(d.nClosed.length?'، منها '+d.slaOk+' ضمن المهلة المستهدفة':'')+'. '
    +'وتم تنفيذ المرور اليومي في '+d.days+' يوم من أصل '+d.span+'، وسُجّلت '+d.bad+' خانة بها ملاحظة. '
    +'ويبلغ عدد الإخطارات المفتوحة حالياً <b>'+d.openNow+'</b> إخطار'+(notices.filter(n=>n.status==='غير قابل للإصلاح').length?'، منها <b>'+notices.filter(n=>n.status==='غير قابل للإصلاح').length+'</b> غير قابل للإصلاح بانتظار قرار الاستبدال':'')+'.</p>']);
  /* ---- الصيانة الوقائية: الأعمال المنفذة في الفترة ونسبة الالتزام بالاستحقاقات ---- */
  if(type!=='w'&&typeof pmPeriodStat==='function'){
    const ps=pmPeriodStat(from,to);
    if(ps.tasks||ps.runs){
      const sysRows=Object.entries(ps.bySys).filter(([,v])=>v.runs||v.due)
        .sort((a,b)=>b[1].runs-a[1].runs||b[1].due-a[1].due)
        .map(([k,v])=>[k,v.runs,v.due,v.due?Math.round(100*v.done/v.due)+'%':'—']);
      const tblP=(hd,rows)=>'<table><tr>'+hd.map(x=>'<th>'+x+'</th>').join('')+'</tr>'+(rows.length?rows.map(r=>'<tr>'+r.map((c,i)=>'<td'+(i===0?' class="l"':'')+'>'+esc(c)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+hd.length+'">لا يوجد</td></tr>')+'</table>';
      const works=ps.byTask.slice(0,14);
      sec.push(['الصيانة الوقائية',
        '<p>خلال الفترة من '+dFmt(from)+' إلى '+dFmt(to)+' اتنفذ <b>'+ps.runs+'</b> عمل صيانة وقائية على <b>'+ps.tasks+'</b> مهمة نشطة، '
        +(ps.pct===null?'':(ps.due?'بنسبة التزام <b>'+ps.pct+'%</b> من الاستحقاقات المستحقة (<b>'+ps.done+'</b> من <b>'+ps.due+'</b>)'
          +(ps.miss?'، وفاضل <b>'+ps.miss+'</b> استحقاق لم يُنفذ':'، ومفيش استحقاق متأخر'):''))+' .</p>'
        +(sysRows.length?'<p><b>حسب النظام:</b></p>'+tblP(['النظام','أعمال منفذة','استحقاقات','نسبة الالتزام'],sysRows):'')
        +(works.length?'<p><b>أبرز الأعمال المنفذة:</b></p><ul>'+works.map(w=>'<li>'+(w.code?'<b>'+esc(w.code)+'</b> – ':'')+esc(w.task)+' ('+w.sys+')</li>').join('')+'</ul>'
          +(ps.byTask.length>works.length?'<p class="msg">وغيرها '+(ps.byTask.length-works.length)+' بند آخر — التفصيل الكامل في ملف الإكسل «الوقائية (شيت لكل صيانة)».</p>':''):'')]);
    }
  }
  sec.push(['المعاينة وتحديد الأعطال',li(d.nNew.map(n=>line(n)+(n.action?' – الإجراء/السبب: '+esc(n.action):'')+' ['+esc(n.status||'مفتوح')+']'))]);
  sec.push(['الإصلاحات التي نفذها القسم',li(d.nClosed.map(n=>line(n)+(n.action?' – '+esc(n.action):'')+(fx(n)?' (بتاريخ '+fx(n)+')':'')))]);
  sec.push(['المشتريات والتوريد',pl('طُلبت',req)+pl('تم توريدها',del)+pl('تم تركيبها',ins)]);
  if(js.length)sec.push(['أعمال الشركات الخارجية',li(js.map(j=>'<b>'+esc(j.no||'')+'</b> – '+esc(j.contractor||'')+': '+esc(j.scope||'')+(j.status?' ['+esc(j.status)+']':'')))]);
  sec.push(['ما سيتابعه القسم خلال الفترة القادمة',
    (open.length?'<p><b>إخطارات مفتوحة (الأهم أولاً):</b></p>'+li(open.slice(0,10).map(o=>line(o.n)+' ['+esc(o.n.status||'مفتوح')+' – عمره '+(isNaN(o.age)?'—':o.age)+' يوم'+(o.si.over?' – متأخر عن المهلة':'')+']'))+(open.length>10?'<p>وعدد '+(open.length-10)+' إخطارات أخرى مفتوحة.</p>':''):'<p>لا توجد إخطارات مفتوحة.</p>')
    +(pend.length?'<p><b>أصناف شراء لم يكتمل تركيبها ('+pend.length+'):</b> '+pend.slice(0,10).map(pit).join('، ')+(pend.length>10?' وغيرها':'')+'</p>':'')]);
  const OR=['أولاً','ثانياً','ثالثاً','رابعاً','خامساً','سادساً','سابعاً','ثامناً','تاسعاً','عاشراً'];
  sec.push(['ملاحظات وتوصيات مدير الصيانة','<p>&nbsp;</p>']);
  const gen='<p><b>السيد الدكتور / مدير المستشفى</b></p><p>تحية طيبة وبعد،</p>'
    +'<p>أتشرف بأن أرفع لسيادتكم ملخصاً بما نفذه قسم الصيانة خلال الفترة من '+dFmt(from)+' إلى '+dFmt(to)+'.</p>'
    +sec.map((x,i)=>'<h4>'+OR[i]+': '+x[0]+'</h4>'+x[1]).join('')
    +'<p style="margin-top:12px">وتفضلوا بقبول فائق الاحترام والتقدير،</p><p><b>م/ محمد خالد المحمدي</b><br>مدير الصيانة<br>مستشفى الابتسامة – مصر الجديدة</p>';
  const key='repdoc_'+type+'_'+from+'_'+to;let saved=null;try{saved=localStorage.getItem(key)}catch(e){}
  return '<div class="msg noprint">'
    +'<button class="btn sm alt" onclick="repReset(\''+key+'\')">إعادة كتابته من بيانات البرنامج</button></div>'
    +'<div class="nar" id="narx" contenteditable="true" oninput="repSave(\''+key+'\')">'+(saved||gen)+'</div>';
}
/* ---------- تصدير إكسل من التقرير ---------- */
const repIn=v=>{const x=iso(v);return typeof x==='string'&&x?x:''};
function repSafeName(n,i){const x=String(n||('PM-'+(i+1))).replace(/[\\\/\?\*\[\]:]/g,'-').trim().slice(0,31);return x||('PM-'+(i+1))}
/* (١) الصيانة العلاجية اللي تمت في الفترة */
function repExcelCorrective(from,to){
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل غير محملة – تأكد من الإنترنت وجرّب تاني');return}
  const done=notices.filter(n=>n.status==='تم الإصلاح'&&repIn(n.fixdate)&&repIn(n.fixdate)>=from&&repIn(n.fixdate)<=to)
    .sort((a,b)=>String(repIn(a.fixdate)).localeCompare(String(repIn(b.fixdate)))||String(a.ref).localeCompare(String(b.ref)));
  const head=['م','المرجع','تاريخ الإخطار','القسم','المكان','الأصل','وصف العطل','الإجراء المتخذ','السبب الجذري','منع التكرار','الفني المنفّذ','التخصص','تاريخ الإصلاح','زمن الإصلاح (يوم)','زمن التوقف (ساعة)','أمر العمل','اعتماد القسم','تاريخ الاعتماد','قطع الغيار','ملاحظات'];
  const rows=done.map((n,i)=>{
    const parts=purchases.filter(p=>p.ref===n.ref).map(p=>p.item+(p.qty?' × '+p.qty:'')).join('، ');
    const a=repIn(n.date),b=repIn(n.fixdate);
    const dd=(a&&b)?Math.max(0,Math.round((new Date(b)-new Date(a))/864e5)):'';
    return [i+1,n.ref||'',toD(n.date),n.dept||'',nLoc(n)||'',n.asset||'',n.details||'',n.action||'',n.cause||'',n.prevent||'',
      n.tech||n.rep||'',tradeOf(n)||'',n.fixdate?toD(n.fixdate):'',dd,downtimeOf(n)?+downtimeOf(n):'',n.woNo||'',n.deptApprove||'',n.deptApproveDate?toD(n.deptApproveDate):'',parts,n.notes||''];
  });
  const ws=XLSX.utils.aoa_to_sheet([['الصيانة العلاجية المنفذة – مستشفى الابتسامة'],[],['الفترة: من '+dFmt(from)+' إلى '+dFmt(to)+' — العدد: '+done.length],[],head,...rows],{cellDates:true});
  ws['!cols']=[5,11,12,22,24,12,40,32,28,28,16,14,12,10,12,12,14,12,26,26].map(w=>({wch:w}));
  ws['!views']=[{RTL:true}];
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};
  XLSX.utils.book_append_sheet(wb,ws,'العلاجية المنفذة');
  /* ملخص بالمكان والتخصص */
  const bt={},bp={};
  done.forEach(n=>{const t=tradeOf(n)||'غير محدد';bt[t]=(bt[t]||0)+1;const p=n.dept||'—';bp[p]=(bp[p]||0)+1});
  const dds=rows.map(r=>r[13]).filter(x=>typeof x==='number');
  const sm=[['ملخص الصيانة العلاجية'],[],['الفترة',dFmt(from)+' → '+dFmt(to)],['عدد الإخطارات المنفذة',done.length],
    ['متوسط زمن الإصلاح (يوم)',dds.length?(dds.reduce((a,b)=>a+b,0)/dds.length).toFixed(1):'—'],
    ['ضمن المهلة',done.filter(n=>slaInfo(n).txt==='ضمن المهلة').length],
    ['أوامر عمل مسجلة',done.filter(n=>n.woNo).length],
    ['معتمدة من القسم',done.filter(n=>n.deptApprove==='معتمد').length],[],['حسب التخصص','العدد'],...Object.entries(bt).sort((a,b)=>b[1]-a[1]),[ ],['حسب القسم/المكان','العدد'],...Object.entries(bp).sort((a,b)=>b[1]-a[1])];
  const ws2=XLSX.utils.aoa_to_sheet(sm,{cellDates:true});ws2['!cols']=[{wch:34},{wch:16}];ws2['!views']=[{RTL:true}];
  XLSX.utils.book_append_sheet(wb,ws2,'ملخص');
  dl('الصيانة_العلاجية_'+from+'_'+to+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx',cellDates:true}));
}
/* (٢) الصيانة الوقائية — كلها في شيت واحد + شيت ملخص */
function repExcelPreventive(from,to){
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل غير محملة – تأكد من الإنترنت وجرّب تاني');return}
  if(!tasks.length){alert('مفيش مهام وقائية مسجّلة');return}
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};
  const list=tasks.slice().sort((a,b)=>String(a.code||'').localeCompare(String(b.code||'')));
  const head=['الكود','النظام','الأصل','المهمة','التكرار','المعيار','الفني المسؤول','تاريخ الاستحقاق','تاريخ التنفيذ','المنفّذ','النتيجة','القيم المقاسة','ملاحظات','حالة البند'];
  const rows=[];const sm=[['الصيانة الوقائية – ملخص الفترة'],[],['الفترة',dFmt(from)+' → '+dFmt(to)],[],['الكود','النظام','المهمة','التكرار','الفني','عدد التنفيذات','آخر تنفيذ','آخر نتيجة','حالة البند']];
  let tot=0;
  list.forEach(t=>{
    const info=pmInfo(t),tech=pmTechFor(t,info.due)||t.executor||'';
    const st=(t.active===false||t.status==='موقوف')?'موقوف':(t.status==='تعارض'?'تعارض':'نشط');
    const runs=taskRuns.filter(r=>r.taskId===t.id&&repIn(r.doneAt)&&repIn(r.doneAt)>=from&&repIn(r.doneAt)<=to)
      .sort((a,b)=>String(a.doneAt).localeCompare(String(b.doneAt)));
    tot+=runs.length;
    const base=[t.code||'',t.system||'',t.assetCode||'',t.task||'',(t.freq||'')+(t.everyN&&t.everyN>1?' كل '+t.everyN:''),t.std||'',tech];
    if(!runs.length)rows.push([...base,'','','','','لا يوجد تنفيذ في الفترة',st]);
    runs.forEach(r=>rows.push([...base,
      r.due?dFmt(iso(r.due)):'',r.doneAt?dFmt(iso(r.doneAt)):'',r.by||'',r.result||'',
      Object.entries(r.values||{}).map(([k,v])=>k+': '+v).join(' · '),
      (r.note||'')+(r.man?' (تاريخ معدّل يدويًا)':'')+(r.bf?' (دفعة ملء)':''),st]));
    sm.push([t.code||'',t.system||'',t.task||'',(t.freq||'')+(t.everyN&&t.everyN>1?' كل '+t.everyN:''),tech,
      runs.length,runs.length?dFmt(iso(runs[runs.length-1].doneAt)):'',runs.length?(runs[runs.length-1].result||''):'',st]);
  });
  const ws=XLSX.utils.aoa_to_sheet([['الصيانة الوقائية – مستشفى الابتسامة'],[],['الفترة: من '+dFmt(from)+' إلى '+dFmt(to)+' — عدد البنود: '+list.length+' — عدد التنفيذات: '+tot],[],head,...rows],{cellDates:true});
  ws['!cols']=[13,20,12,38,12,18,16,13,13,16,11,44,34,10].map(w=>({wch:w}));
  ws['!views']=[{RTL:true}];
  XLSX.utils.book_append_sheet(wb,ws,'الصيانة الوقائية');
  sm.splice(3,0,['إجمالي التنفيذات في الفترة',tot],['عدد بنود الصيانة الوقائية',list.length]);
  const w0=XLSX.utils.aoa_to_sheet(sm,{cellDates:true});w0['!cols']=[{wch:14},{wch:20},{wch:40},{wch:12},{wch:18},{wch:12},{wch:12},{wch:10},{wch:9}];w0['!views']=[{RTL:true}];
  XLSX.utils.book_append_sheet(wb,w0,'ملخص الوقائية');
  dl('الصيانة_الوقائية_'+from+'_'+to+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx',cellDates:true}));
}
function vReports(){
  const custom=repType==='c',opts=custom?[]:(repType==='w'?weekOptions():monthOptions());
  let h=`<div class="card"><div class="row"><button class="btn ${repType==='w'?'':'alt'}" onclick="repType='w';repSel='';render()">تقرير أسبوعي (السبت – الجمعة)</button><button class="btn ${repType==='m'?'':'alt'}" onclick="repType='m';repSel='';render()">تقرير شهري (من أول الشهر لآخر الشهر)</button><button class="btn ${repType==='c'?'':'alt'}" onclick="repType='c';render()">فترة مخصصة (من – إلى)</button></div>`;
  if(!custom&&!opts.length)return h+`<div class="msg">التقارير تبدأ من السبت ${dFmt(REP_START)}، وستظهر هنا تلقائياً.</div></div>`;
  let cur;
  if(custom){const t=ymd(new Date());let f=repFrom||(t.slice(0,8)+'01'),e=repTo||t;if(f>e){const x=f;f=e;e=x;repFrom=f;repTo=e}cur={v:'c',from:f,to:e}}
  else cur=opts.find(x=>x.v===repSel)||opts[0];
  h+=`<div class="row" style="margin-top:8px">${custom?`<label>من تاريخ<input type="date" value="${cur.from}" onchange="repFrom=this.value;render()"></label><label>إلى تاريخ<input type="date" value="${cur.to}" onchange="repTo=this.value;render()"></label><button class="btn sm alt" onclick="repPreset('7')">آخر 7 أيام</button><button class="btn sm alt" onclick="repPreset('30')">آخر 30 يوم</button><button class="btn sm alt" onclick="repPreset('mc')">هذا الشهر</button><button class="btn sm alt" onclick="repPreset('mp')">الشهر الماضي</button>`:`<label>الفترة<select onchange="repSel=this.value;render()">${opts.map(o=>`<option value="${o.v}" ${o.v===cur.v?'selected':''}>${dFmt(o.from)} → ${dFmt(o.to)}${o.to>ymd(new Date())?' (جارية)':''}</option>`).join('')}</select></label>`}<button class="btn" onclick="pdf('تقرير_'+repLbl()+'_'+'${cur.from}_${cur.to}')">تصدير PDF</button><button class="btn alt" onclick="wordExp('تقرير_'+repLbl()+'_'+'${cur.from}_${cur.to}')">تصدير Word</button><button class="btn alt" onclick="repExcelCorrective('${cur.from}','${cur.to}')">إكسل — العلاجية المنفذة</button><button class="btn alt" onclick="repExcelPreventive('${cur.from}','${cur.to}')">إكسل — الوقائية (شيت لكل صيانة)</button></div></div>`;
  const d=repData(cur.from,cur.to);
  const tbl=(hd,rows)=>`<table><tr>${hd.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.length?rows.map(r=>`<tr>${r.map((c,i)=>`<td${i===0?' class="l"':''}>${esc(c)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${hd.length}">لا يوجد</td></tr>`}</table>`;
  h+=`<div class="card" id="rep"><div style="text-align:center;margin-bottom:6px">${logoImg(46)}</div><h3>تقرير ${repType==='c'?'':repLbl()+' '}عن أعمال الصيانة – مستشفى الابتسامة</h3><div class="msg">الفترة: من ${dFmt(cur.from)} إلى ${dFmt(cur.to)}</div>
  ${repStory(cur.from,cur.to,repType,d)}
  <h4 style="margin-top:18px">ملحق: الأرقام والإحصائيات</h4>
  <div class="grid" style="margin:8px 0"><div class="k"><b>${d.days}/${d.span}</b>أيام مرور محفوظة</div><div class="k"><b>${d.bad}</b>خانات ✗ في المرور</div><div class="k"><b>${d.nNew.length}</b>إخطارات جديدة</div><div class="k"><b>${d.nClosed.length}</b>إخطارات تم إصلاحها</div><div class="k"><b>${d.avg===null?'—':d.avg.toFixed(1)}</b>متوسط زمن الإصلاح (يوم)</div><div class="k"><b>${d.openNow}</b>مفتوحة حالياً</div><div class="k"><b>${d.nClosed.length?Math.round(100*d.slaOk/d.nClosed.length)+'%':'—'}</b>إغلاق ضمن المهلة</div></div>
  <h4>أكثر الأماكن أعطالاً (من المرور)</h4>${tbl(['المكان','عدد ✗'],d.byA)}
  <h4>أكثر التخصصات أعطالاً</h4>${tbl(['التخصص','عدد ✗'],d.byC)}
  <h4>أعطال متكررة (نفس المكان والتخصص أكثر من مرة)</h4>${tbl(['المكان – التخصص','مرات التكرار'],d.rec)}
  <h4>أقدم الأعطال المفتوحة</h4>${tbl(['القسم','العطل','الحالة','العمر (يوم)'],d.open.map(n=>[n.dept,n.details,n.status,n.age]))}
  <h4>طلبات الشراء</h4>${tbl(['البند','العدد'],[['طُلبت في الفترة',d.pa],['تم توريدها',d.pd],['تم تركيبها',d.pi],['غير مكتملة حالياً',d.pp]])}`;
  const rsRows=Object.entries(rounds).filter(([d])=>d>=cur.from&&d<=cur.to).sort((a,b)=>a[0].localeCompare(b[0])).map(([d,r])=>{
    const st=roundStatus(d,r),tm=v=>v?new Date(v).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'';
    return [dFmt(d),r.sup||'',st.txt,String(st.blank||0),tm(r.startedAt),tm(r.finishedAt),r.device||''];
  });
  h+=`<h4>حالة المرور اليومي (إثبات الفحص)</h4>${tbl(['التاريخ','المشرف','الحالة','خانات لم تُفحص','البداية','النهاية','الجهاز'],rsRows)}`;
  if(repType==='m'||(repType==='c'&&Math.round((new Date(cur.to)-new Date(cur.from))/864e5)>7)){
    const rows=[];let x=new Date(cur.from+'T12:00:00');
    while(ymd(x)<=cur.to){const e=new Date(x);e.setDate(e.getDate()+((5-e.getDay()+7)%7));const end=ymd(e)>cur.to?cur.to:ymd(e);const w=repData(ymd(x),end);rows.push([dFmt(ymd(x))+' → '+dFmt(end),w.nNew.length,w.nClosed.length,w.bad]);x=new Date(e);x.setDate(x.getDate()+1)}
    h+=`<h4>التوزيع الأسبوعي</h4>${tbl(['الأسبوع','جديدة','تم إصلاحها','✗ في المرور'],rows)}`;
  }
  return h+'</div>';
}
