/* نماذج الطباعة الرسمية للمهام الوقائية — نسخة مطابقة لورق المستشفى */
const EBT_ISSUE='15/8/2025',EBT_VER='1';
const MONTH_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const EBT_CAD={'يومي':'اليومي','أسبوعي':'الأسبوعي','شهري':'الشهري','ربع سنوي':'الربع سنوي','نصف سنوي':'النصف سنوي','سنوي':'السنوي'};
/* كود النموذج: متسلسل لكل نظام/دورية — ثابت مع نفس ترتيب الأنظمة */
/* أكواد النماذج الرسمية كما هي في ورق المستشفى (مش متسلسلة — ما تستنتجش نمط) */
const EBT_CODE_MAP={
  'تلاجات':{d:'01',w:'02',dual:'03'},
  'كهرباء':{d:'04',w:'05',y:'06'},
  'سنترال':{d:'09',w:'08',m:'07'},
  'تمريض':{d:'011',m:'001'},
  'سباكة':{d:'041',w:'013',m:'021'},
  'تكييف':{d:'043',w:'033',dual:'023'},
  'غازات':{d:'071',w:'061',m:'015'},
  'مغاسل':{d:'024',m:'023'},
  'مولد':{w:'026'}
};
function ebtCads(f){
  let s=String(f||'');const known=['نصف سنوي','ربع سنوي','أسبوعي','شهري','سنوي','يومي'],out=[];
  known.forEach(k=>{if(s.indexOf(k)>=0){out.push(k);s=s.split(k).join('|');}});
  return out;
}
function ebtTrade(sys){
  const k=String(sys||'');
  if(/كهرب|سنترال|مولد/.test(k))return 'فني كهرباء';
  if(/تكييف|تلاج|ثلاج|تبريد|مغاسل|مخفف/.test(k))return 'فني تكييف';
  if(/سباك|مياه|صرف/.test(k))return 'فني سباكة';
  if(/غاز/.test(k))return 'فني غازات';
  if(/حريق|اطفاء|إطفاء/.test(k))return 'فني حريق';
  if(/مصاعد|مصعد/.test(k))return 'فني مصاعد';
  if(/كاميرا|كاميرات/.test(k))return 'فني كاميرات';
  if(/مصاعد|مصعد/.test(k))return 'فني مصاعد';
  if(/معلومات|شبكات/.test(k))return 'فني IT';
  return 'فني صيانة';
}
function ebtFamily(sys){
  const k=String(sys||'');
  if(/تلاج|ثلاج|تبريد/.test(k))return 'تلاجات';
  if(/كهرب/.test(k))return 'كهرباء';
  if(/سنترال/.test(k))return 'سنترال';
  if(/تمريض/.test(k))return 'تمريض';
  if(/حريق|اطفاء|إطفاء/.test(k))return 'حريق';
  if(/سباك|مياه|صرف/.test(k))return 'سباكة';
  if(/تكييف/.test(k))return 'تكييف';
  if(/غاز/.test(k))return 'غازات';
  if(/مغاسل|مخفف/.test(k))return 'مغاسل';
  if(/مولد|ديزل/.test(k))return 'مولد';
  if(/حريق|اطفاء|إطفاء/.test(k))return 'حريق';
  if(/مصاعد|مصعد/.test(k))return 'مصاعد';
  if(/كاميرا|كاميرات/.test(k))return 'كاميرات';
  if(/معلومات|نظم|شبكات/.test(k))return 'معلومات';
  return '';
}
function pmFormCode(t){
  const fam=ebtFamily(t.system);
  let f=null;
  try{f=pmfFormFor(fam,t.freq);if(!f&&fam==='حريق')f=pmfFormFire(t.freq)}catch(e){f=null}
  return (f&&f.code)?String(f.code):'';
}
/* تقسيم النص لأسطر قصيرة (بعض محركات الطباعة ما بتلفّش العربي جوه الخلايا) */
function ebtWrap(txt,max){
  max=max||18;
  const w=String(txt||'').trim().split(/\s+/).flatMap(x=>{
    if(x.length<=max)return[x];
    const p=[];for(let i=0;i<x.length;i+=max)p.push(x.slice(i,i+max));return p;
  }),out=[];
  let line='';
  w.forEach(x=>{
    if(!line){line=x;return}
    if((line+' '+x).length<=max)line+=' '+x;
    else{out.push(line);line=x}
  });
  if(line)out.push(line);
  return out.map(esc).join('<br>');
}
const ebtLines=(txt,max)=>(ebtWrap(txt,max).match(/<br>/g)||[]).length+1;
function pmCss(){
  if(document.getElementById('ebtcss'))return;
  const s=document.createElement('style');s.id='ebtcss';
  s.textContent=`
  .prpage.ebt{direction:rtl;font-family:"Segoe UI",Tahoma,Arial,sans-serif;background:#fff;color:#000;padding:0;font-size:10px}
  .ebt-doc{border:2px solid #000;padding:0;display:block}
  .ebt-strip{text-align:right;padding:2px 8px 3px;line-height:1.15}
  .ebt-strip img{height:34px;width:34px;vertical-align:middle;border-radius:50%}
  .ebt-strip .hn{display:inline-block;vertical-align:middle;margin-inline-end:6px;text-align:right}
  .ebt-strip .hn b{font-size:11px;display:block}
  .ebt-strip .hn span{font-size:8.5px;display:block;letter-spacing:.2px}
  table.ebt-t{border-collapse:collapse;width:100%}
  table.ebt-t th,table.ebt-t td{border:1px solid #1f4e79;padding:1px 2px;text-align:center;vertical-align:middle;font-size:9px;line-height:1.3;word-wrap:break-word}
  table.ebt-t th{background:#dbe5f1;font-size:9px;font-weight:700}
  table.ebt-t th.ih{font-weight:700;line-height:1.55;padding:5px 4px;vertical-align:middle;text-align:center;white-space:normal;word-break:normal;overflow-wrap:break-word}
  table.ebt-t th.unit{font-size:10.5px;padding:3px 4px;text-align:center}
  table.ebt-t td.it{text-align:right;font-size:10.5px;line-height:1.6;padding:4px 5px;vertical-align:middle;white-space:normal;overflow-wrap:break-word}
  table.ebt-t td.dt{font-size:10px;font-weight:700;white-space:nowrap;text-align:center}
  table.ebt-t td.dnum{font-size:10px;font-weight:700}
  table.ebt-t td.box{padding:0;text-align:center;vertical-align:middle}
  table.ebt-t td.lab{font-size:8px;padding:1px 0;white-space:nowrap;background:#f2f6fa;text-align:center}
  table.ebt-t td.sgn{text-align:center;font-size:8.5px;line-height:1.7;padding:3px 2px;white-space:nowrap}
  table.ebt-t th.mxh{font-size:8.5px;padding:2px 1px;text-align:center;vertical-align:middle}
  table.ebt-t td.mxi{text-align:right;font-size:8px;line-height:1.3;padding:0 3px;vertical-align:middle;white-space:normal;overflow-wrap:break-word}
  table.ebt-t td.mxb{height:auto;min-height:0;padding:0;font-size:9px;line-height:1}
  table.ebt-t tr.mxfr td.mxf{background:#e8eef5;font-weight:700;font-size:8px;padding:0 4px;text-align:right;height:11px;line-height:1.1}
  table.ebt-t tr.mxr td{height:10px;padding:0 2px;line-height:1.05}
  table.ebt-t tr.mxr td.mxi{font-size:8px}
  table.ebt-t tr.mxr td.mxb{font-size:7px;line-height:10px;vertical-align:middle}
  table.ebt-t td.pbox{height:24px;min-height:24px}
  table.ebt-t td.sg{font-size:8.5px;line-height:1.25;white-space:normal;overflow-wrap:break-word;padding:0 1px}
  table.ebt-t td.sgm{font-size:7.5px;line-height:1.15}
  .ebt-note{border-top:1px solid #1f4e79;padding:2px 6px;font-size:8.5px;text-align:center;line-height:1.4}
  /* النموذج الشهري المقسم على صفحتين: صفوف أنحف عشان البنود كلها تدخل بحجم مقروء */
  .prpage.ebt.pmsplit table.ebt-t td.pbox{height:18px;min-height:18px}
  .ebt-notes{border:1px solid #1f4e79;border-top:0;display:table;width:100%}
  .ebt-notes span{display:table-cell;width:50%;padding:3px 6px;font-size:9px;text-align:center}
  .ebt-notes span:first-child{border-inline-end:1px solid #1f4e79}
  .ebt-mgr{border:1px solid #1f4e79;border-top:0;padding:3px 6px;font-size:9px;text-align:center}
  .ebt-mgr b{display:block;margin-bottom:2px}
  .ebt-mgr table{border-collapse:collapse;width:100%}
  .ebt-mgr td{border:0;padding:1px 4px;font-size:9px;text-align:center}
  .ebt-cardt{text-align:center;line-height:1.5;margin:2px 0 3px}
  .ebt-cardt div{background:#dbe5f1;padding:2px 4px;margin-top:2px}
  .ebt-cardt .l1{font-size:12px;font-weight:700}
  .ebt-cardt .l2,.ebt-cardt .l3{font-size:11px;font-weight:700}
  .ebt-bot{display:flex;border:1px solid #1f4e79;border-top:0}
  .ebt-bot>div{flex:1;padding:3px 6px;font-size:8.5px}
  .ebt-bot .ebt-mid{flex:2;border-inline-start:1px solid #1f4e79;border-inline-end:1px solid #1f4e79}
  .ebt-tech b{font-size:9px}
  .ebt-tech.ebt-wide{border:1px solid #1f4e79;border-top:0;padding:3px 6px;text-align:center}
  .ebt-tech.ebt-wide b{display:block;margin-bottom:2px}
  .ebt-tech.ebt-wide table{width:100%}
  .ebt-tech.ebt-wide td{padding:6px 2px 2px}
  .ebt-tech table{border-collapse:collapse;width:100%;margin-top:6px}
  .ebt-tech td{border:0;padding:6px 2px 1px;font-size:8.5px;text-align:center}
  .ebt-f{border-top:1px solid #1f4e79;padding:2px 6px;font-size:8px;display:flex;justify-content:space-between;direction:ltr}
  .prpage.ebt.pmA4{display:flex;flex-direction:column;box-sizing:border-box;margin:0 auto}
  .prpage.ebt.pmA4.pmP{width:748px;height:1077px}
  .prpage.ebt.pmA4.pmL{width:1077px;height:748px}
  .prpage.ebt.pmA4 .ebt-doc{display:flex;flex-direction:column;flex:1;min-height:0;box-sizing:border-box}
  .prpage.ebt.pmA4:not(.rd) .ebt-doc>table.ebt-t{flex:1 1 auto;height:auto}
  `;
  document.head.appendChild(s);
}
/* ورقة نموذج واحدة */
function pmSheet(t){
  pmCss();
  const vals=pmValFields(t),items=vals.length?vals.map(f=>f[1]):['تنفيذ المهمة كما هي موصوفة'];
  const code=pmFormCode(t),cad=EBT_CAD[t.freq]||t.freq||'';
  const cads=ebtCads(t.freq),dual=cads.length>1,cardMode=dual||t.freq==='سنوي';
  const unit=(t.system||'')+(t.assetCode?' – '+t.assetCode:'');
  const now=new Date(),y=now.getFullYear(),m=now.getMonth();
  const cols=['م','الأيام'].concat(items).concat(['التوقيع']);
  let body='',unitSpan=4,padSpan=0;
  if(t.freq==='يومي'){
    const days=new Date(y,m+1,0).getDate();
    body=Array.from({length:days},(_,i)=>`<tr><td>${i+1}</td><td class="dt">${String(i+1).padStart(2,'0')}/${String(m+1).padStart(2,'0')}/${y}</td>${items.map(()=>'<td class="box">&nbsp;</td>').join('')}<td class="box">&nbsp;</td></tr>`).join('');
    unitSpan=4;padSpan=cols.length-4;
  }else{
    const many=t.freq==='شهري';
    const colsL=t.freq==='أسبوعي'
      ?['الأسبوع الأول','الأسبوع الثاني','الأسبوع الثالث','الأسبوع الرابع','الأسبوع الخامس']
      :MONTH_AR.map(x=>x+' '+y);
    const pw=Math.max(4,Math.round((100-3-9-18-6-9)/colsL.length));
    const period=colsL.length<=5?'الشهر: .........':'السنة: '+y;
    body=`<tr><th style="width:3%">م</th><th style="width:9%">${esc(period)}</th><th style="width:18%">بند الفحص</th><th style="width:6%">&nbsp;</th>${colsL.map(c=>`<th style="width:${pw}%">${esc(c)}</th>`).join('')}<th style="width:9%">${esc(ebtTrade(t.system))}</th></tr>
    ${(()=>{const cw=cardMode?32:22,budget=cardMode?455:99999;
      const base=items.map(l=>Math.max(30,ebtLines(l,cw)*12+8)),tot=base.reduce((a,b)=>a+b*2.8,0),k=tot>budget?budget/tot:1;
      return items.map((l,i)=>{const rl=Math.max(14,Math.round(base[i]*k));
      return `<tr style="height:${rl}px"><td rowspan="3">${i+1}</td><td rowspan="3" class="dt">&nbsp;</td><td rowspan="3" class="it">${esc(l)}</td><td class="lab">التاريخ</td>${colsL.map(()=>'<td class="box">&nbsp;</td>').join('')}<td rowspan="3" class="sgn">التوقيع: ..................<br>التاريخ: ..................</td></tr>
      <tr style="height:${Math.round(rl*0.9)}px"><td class="lab">التوقيع</td>${colsL.map(()=>'<td class="box">&nbsp;</td>').join('')}</tr>
      <tr style="height:${Math.round(rl*0.9)}px"><td class="lab">ملاحظات</td>${colsL.map(()=>'<td>&nbsp;</td>').join('')}</tr>`}).join('')})()}`;
    unitSpan=4;padSpan=0;
  }
  const tstyle=t.freq==='يومي'?' style="table-layout:fixed;width:100%"':'';
  const head=`<table class="ebt-t"${tstyle}>
    <thead>
      ${cardMode?'':`<tr><th class="unit" colspan="${unitSpan}">الوحدة: ${esc(unit)}</th><th class="unit" colspan="${cols.length-unitSpan}">معدل الصيانة / ${esc(cad)}</th></tr>`}
      ${t.freq==='يومي'?(()=>{const wmax=items.length>=6?11:items.length>=5?13:16;const fs=items.length>=6?10:items.length>=5?10.5:0;const hl=Math.max.apply(null,items.map(l=>ebtLines(l,wmax)).concat([2]));return `<tr style="height:${hl*(fs?12:14)+10}px"><th style="width:4%">م</th><th style="width:9%">الأيام</th>${items.map(l=>`<th class="ih" style="width:${((100-4-9-7)/items.length).toFixed(1)}%;${fs?'font-size:'+fs+'px':''}">${ebtWrap(l,wmax)}</th>`).join('')}<th style="width:7%">التوقيع</th></tr>`})():''}
    </thead>
    <tbody>${body}</tbody>
  </table>`;
  const strip=`<div class="ebt-strip" style="${t.freq==='يومي'?'':'text-align:center'}"><img src="logo.png" alt=""><span class="hn"><b>مستشفى الابتسامة</b><span>al ebtesama hospital</span></span></div>`;
  const sigRow='';
  const techSig=`<div class="ebt-tech"><b>${esc(ebtTrade(t.system))}</b><table><tr><td>التوقيع/</td><td>التاريخ/</td></tr></table></div>`;
  const notes=`<div class="ebt-notes"><span>توضع علامة (√) في خانة الملاحظات في حالة تم التنفيذ</span><span>توضع علامة (×) في حالة عدم التنفيذ</span></div>`;
  const mgr=`<div class="ebt-mgr"><b>مدير الصيانة:</b><table><tr><td>التوقيع/</td><td>التاريخ/</td><td>الوقت/</td></tr></table></div>`;
  const bot= t.freq==='يومي'? `<div class="ebt-bot">${techSig}<div class="ebt-mid">${notes}${mgr}</div></div>` : `${notes}${mgr}`;
  const foot=`<div class="ebt-f"><span>${esc(code)}/ ISSUE DATE ${EBT_ISSUE} VERSION NO.${EBT_VER}</span><span>1</span></div>`;
  const cardT=cardMode?`<div class="ebt-cardt"><div class="l1">${/كهرب/.test(t.system||'')?'كارت متابعة صيانة النظام الكهربائي':'كارت متابعة صيانة الأنظمة الميكانيكية'}</div><div class="l2">الوحدة: ${esc(unit)}</div><div class="l3">معدل الصيانة: ${esc(t.freq)}</div></div>`:'';
  return `<div class="prpage ebt"><div class="ebt-doc">${strip}${cardT}${head}${bot}${foot}</div></div>`;
}
/* معاينة وطباعة */
function pmPrintForm(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  const fam0=ebtFamily(t.system);let ap=null;
  try{ap=pmfFormFor(fam0,t.freq);if(!ap&&fam0==='حريق')ap=pmfFormFire(t.freq)}catch(e){ap=null}
  if(ap){const n0=new Date();pmfPreview(ap.id,n0.getMonth()+1,n0.getFullYear());return}
  const old=document.getElementById('prv');if(old)old.remove();
  const land=t.freq!=='يومي';
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>نموذج ${esc(t.code||'')} – ${esc(t.task||'')}</b><div class="msg">${esc(t.system||'')} · ${esc(t.freq||'')} · ${esc(pmFormCode(t))}</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmDoPrint(${land?1:0})">طباعة</button><button class="btn alt" onclick="pmPrintPdf()">تحميل PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages">${pmSheet(t)}</div>`;
  document.body.appendChild(o);
}
function pmFillCss(land){
  return '@media print{@page{size:A4 '+(land?'landscape':'portrait')+';margin:6mm}'
   +'html,body{margin:0;padding:0;background:#fff;height:100%}'
   +'#prv{position:static!important;inset:auto!important;padding:0!important;margin:0!important;max-width:none!important;background:#fff!important;box-shadow:none!important;height:100%}'
   +'.prtools{display:none}#prpages{height:100%}'
   +'#prpages .prpage.ebt{width:100%!important;height:100%!important;margin:0!important;padding:0;box-sizing:border-box;break-after:page}'
   +'#prpages .prpage.ebt.rd{width:748px!important;height:1070px!important}'
   +'#prpages .prpage.ebt:last-child{break-after:auto}'
   +'.prpage.ebt table.ebt-t thead{display:table-header-group}}';
}
function pmDoPrint(land){
  try{pmFitPages(true)}catch(e){}
  const s=document.createElement('style');s.id='ebt_pg';
  s.textContent=pmFillCss(!!land);
  document.head.appendChild(s);window.print();setTimeout(()=>{const x=document.getElementById('ebt_pg');if(x)x.remove()},1500);
}
async function pmPrintPdf(){
  if(!window.html2canvas||!window.jspdf){alert('مكتبة PDF لسه بتتحمل، جرّب تاني بعد لحظات');return}
  const {jsPDF}=window.jspdf,el=document.querySelector('#prpages .prpage.ebt');
  const cv=await html2canvas(el,{scale:2,backgroundColor:'#ffffff'});
  const land=cv.width>cv.height;
  const doc=new jsPDF({orientation:land?'l':'p',unit:'pt',format:'a4'});
  const m=10;
  const W=doc.internal.pageSize.getWidth()-2*m,H=doc.internal.pageSize.getHeight()-2*m;
  let w=W,h=cv.height*W/cv.width;if(h>H){w=W*H/h;h=H}
  doc.addImage(cv.toDataURL('image/jpeg',.95),'JPEG',m+(W-w)/2,m+(H-h)/2,w,h);
  dl('نموذج_'+(el.dataset.code||'PM')+'.pdf',doc.output('arraybuffer'));
}

/* ================= النماذج المعتمدة (٥٣ نموذج) ================= */
function pmFormById(id){try{return PM_FORMS.find(f=>f.id===id)||null}catch(e){return null}}
/* بنود النموذج: الأصل من الورقة المعتمدة، وأي تعديل من شاشة «خطة المرافق» بياخد الأولوية */
function pmFormOv(f){
  if(!f)return null;
  const L=(typeof formRows!=='undefined'&&formRows)?formRows:[];
  return L.find(x=>x.formId===f.id)||L.find(x=>x.id===f.id)||null;
}
function pmFormFromPlan(f){
  const pi=(typeof planFormItems==='function')?planFormItems(f.id):[];
  return !!(pi&&pi.length);
}
function pmFormItems(f){
  /* الخطة هي المصدر: بنود الصفوف المرتبطة بالنموذج في خطة المرافق (بعد التعديلات) */
  const pi=(typeof planFormItems==='function')?planFormItems(f.id):[];
  if(pi&&pi.length)return pi.slice();
  const o=pmFormOv(f);
  if(o&&Array.isArray(o.items)&&o.items.length)return o.items.slice();
  return (f&&f.items)?f.items.slice():[];
}
function pmFormCad(f){
  const o=pmFormOv(f);if(o&&o.cad)return String(o.cad);
  const pc=(typeof planFormCad==='function')?planFormCad(f.id):'';
  if(pc)return pc;
  return String((f&&f.cad)||'');
}
function pmFormCode(f){
  const o=pmFormOv(f);if(o&&o.code!=null&&String(o.code).trim()!=='')return String(o.code);
  const pc=(typeof planFormCode==='function')?planFormCode(f.id):'';
  if(pc)return pc;
  return String((f&&f.code)||'');
}
function pmFormTasks(f){
  if(!f||!f.fam)return[];
  const T=(typeof tasks!=='undefined'&&tasks)?tasks:[];
  return T.filter(t=>t.active!==false&&t.read!==true&&ebtFamily(t.system)===f.fam);
}
/* الدورية المناسبة للنموذج: النموذج الشهري بيتغذى من التنفيذات الشهرية (والنصف سنوية لو النموذج شهري ونصف سنوي) */
function pmfCadOK(cad,freq){
  const c=String(cad||''),fr=String(freq||'');
  if(/يومي/.test(c)&&!/أسبوعي|شهري|سنوي/.test(c))return fr==='يومي';
  if(/أسبوعي/.test(c)&&!/شهري|سنوي/.test(c))return fr==='أسبوعي';
  if(/شهري/.test(c))return fr==='شهري'||(/نصف/.test(c)&&fr==='نصف سنوي');
  if(/نصف/.test(c))return fr==='نصف سنوي';
  if(/ربع/.test(c))return fr==='ربع سنوي';
  if(/سنوي/.test(c))return fr==='سنوي'||fr==='ربع سنوي'||fr==='نصف سنوي';
  return true;
}
/* النموذج الشهري/السنوي صفحة واحدة للسنة — فالتنفيذات بتتجمع على السنة كلها */
function pmFormRunsYear(f,y){
  const ids=pmFormTasks(f).filter(t=>pmfCadOK(pmFormCad(f),t.freq)).map(t=>t.id),pre=String(y);
  const R=(typeof taskRuns!=='undefined'&&taskRuns)?taskRuns:[];
  return R.filter(r=>ids.indexOf(r.taskId)>=0&&String(r.doneAt||'').slice(0,4)===pre)
          .sort((a,b)=>String(a.doneAt||'').localeCompare(String(b.doneAt||'')));
}
function pmFormRuns(f,m,y){
  const ids=pmFormTasks(f).filter(t=>pmfCadOK(pmFormCad(f),t.freq)).map(t=>t.id),pre=y+'-'+String(m).padStart(2,'0');
  const R=(typeof taskRuns!=='undefined'&&taskRuns)?taskRuns:[];
  return R.filter(r=>ids.indexOf(r.taskId)>=0&&String(r.doneAt||'').slice(0,7)===pre)
          .sort((a,b)=>String(a.doneAt||'').localeCompare(String(b.doneAt||'')));
}
const pmfWeek=ds=>Math.min(5,Math.ceil((+String(ds).slice(8,10))/7));
function pmfHead(f,m,y,extra,yearText){
  const strip=`<div class="ebt-strip"><img src="logo.png" alt=""><span class="hn"><b>مستشفى الابتسامة</b><span>al ebtesama hospital</span></span></div>`;
  const t=[];
  const yr=String(yearText==null?'':yearText).trim();
  (f.title||[]).forEach(x=>{let v=String(x||'').trim();if(yr&&/\.{3,}/.test(v))v=v.replace(/\.{3,}/,' '+yr);const s=esc(v);if(s&&t.indexOf(s)<0)t.push(s)});
  const lines=t.slice(0,3).map((x,i)=>`<div class="ebt-cardt"><div class="l${i+1}">${x}</div></div>`).join('');
  return strip+lines+(extra||'');
}
function pmfFoot(f,page){
  const c=pmFormCode(f);
  const code=(!c||/999/.test(c))?'':esc(c)+'/ ';
  return `<div class="ebt-f"><span>${code}ISSUE DATE ${EBT_ISSUE} VERSION NO.${EBT_VER}</span><span>${page||1}</span></div>`;
}
function pmfNotes(f){
  if(!f||!f.note)return '';
  const t=String(f.note),k=t.indexOf('توضع علامة (×)');
  if(k>0){
    const a=t.slice(0,k).trim(),b=t.slice(k).trim();
    return `<div class="ebt-notes"><span>${esc(b)}</span><span>${esc(a)}</span></div>`;
  }
  return `<div class="ebt-note">${esc(t)}</div>`;
}
function pmfMgr(){
  return `<div class="ebt-mgr"><b>مدير الصيانة:</b><table><tr><td>التوقيع/</td><td>التاريخ/</td><td>الوقت/</td></tr></table></div>`;
}
function pmfTech(f){
  const t=(f&&f.tech)?f.tech:ebtTrade(f.unit||f.name);
  const tm=(f&&f.techTime)?'<td>الوقت/</td>':'';
  return `<div class="ebt-tech"><b>${esc(t)}</b><table><tr><td>التوقيع/</td><td>التاريخ/</td>${tm}</tr></table></div>`;
}
const MX_MONTHS=['يناير','فبراير','مارس','ابرايل','مايو','يونيه','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
/* النموذج اليومي: صفوف = أيام الشهر، أعمدة = بنود الفحص (زي الورقة المعتمدة) */
function pmfDaily(f,m,y,runs,yearText){
  const days=new Date(y,m,0).getDate(),items=pmFormItems(f);
  const fs=items.length>=6?10:items.length>=5?10.5:11.5;
  const byDay={};runs.forEach(r=>{const d=+String(r.doneAt||'').slice(8,10);if(d)(byDay[d]=byDay[d]||[]).push(r)});
  const colMm=(198*(100-4-12)/100)/Math.max(1,items.length);
  const cpl=Math.max(8,Math.floor(colMm/1.35));
  const hl=Math.max.apply(null,items.map(l=>Math.ceil(String(l).length/cpl)).concat([2]));
  const hh=Math.min(190,Math.max(70,hl*16+20));
  const rh=Math.max(16,Math.min(30,Math.floor((1000-hh*1.15-160)/days)));
  const body=Array.from({length:days},(_,i)=>{
    const d=i+1,rr=byDay[d]||[];
    const cells=items.map(l=>{
      const isNotes=/ملاحظ/.test(l);
      return `<td class="box">${(!isNotes&&rr.length)?'✓':''}</td>`;
    }).join('');
    const ds=String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0')+'/'+y;
    return `<tr style="height:${rh}px"><td class="dnum">${d}</td><td class="dt">${ds}</td>${cells}</tr>`;
  }).join('');
  const w=((100-4-12)/Math.max(1,items.length)).toFixed(2);
  const head=`<tr><th style="width:4%">م</th><th style="width:12%">الايام</th>${items.map(l=>`<th class="ih" style="width:${w}%;font-size:${fs}px">${esc(l)}</th>`).join('')}</tr>`;
  return `<div class="prpage ebt"><div class="ebt-doc">${pmfHead(f,m,y,'',yearText)}
    <table class="ebt-t" style="table-layout:fixed;width:100%"><thead>${head}</thead><tbody>${body}</tbody></table>
    <div class="ebt-bot">${pmfTech(f)}<div class="ebt-mid">${pmfNotes(f)}${pmfMgr()}</div></div>
    ${pmfFoot(f)}</div></div>`;
}
/* الأسبوعي/الشهري/السنوي: صفوف = بنود، أعمدة = أسابيع أو شهور (زي الورقة المعتمدة) */
function pmfPeriods(f,m,y,runs,yearText,opt){
  const weekly=f.layout==='weekly';
  opt=opt||{};
  const cols=weekly?['الأسبوع الأول','الأسبوع الثاني','الأسبوع الثالث','الأسبوع الرابع','الأسبوع الخامس']:(opt.cols||MONTH_AR.slice());
  /* رقم الشهر الحقيقي للعمود: في الصفحة المقسمة بنبدأ من شهر معيّن */
  const mi=j=>(!weekly&&opt.mFrom!=null)?opt.mFrom+j:j;
  const items=pmFormItems(f);
  const hitOf=i=>weekly?runs.filter(r=>pmfWeek(r.doneAt)===i+1):runs.filter(r=>(+String(r.doneAt||'').slice(5,7))===mi(i)+1);
  const itemW=(+opt.pageTotal>1)?34:25;
  const pw=Math.max(4,Math.round((100-3-itemW)/cols.length));
  const per=weekly?Math.max(78,Math.floor(760/Math.max(1,items.length))):Math.max(66,Math.floor((515-24)/Math.max(1,items.length)));
  const sr=weekly?Math.max(26,Math.min(150,Math.round(760/(3*Math.max(1,items.length))))):Math.max(20,Math.round(per/3));
  const dim=new Date(y,m,0).getDate(),pad2=v=>String(v).padStart(2,'0');
  const rng=j=>{const a=j*7+1,b=Math.min(dim,(j+1)*7);return a>dim?'':pad2(a)+'/'+pad2(m)+' – '+pad2(b)+'/'+pad2(m)};
  const annualOnly=!/شهري|نصف/.test(pmFormCad(f))&&/سنوي/.test(pmFormCad(f));
  const split=(+opt.pageTotal>1);
  const corner=weekly?('<div>بنود الصيانة</div><div style="font-size:9px;font-weight:400;margin-top:2px">الشهر: '+MONTH_AR[m-1]+' '+y+'</div>')
    :(split?('<div style="font-size:8px">بنود الصيانة</div><div style="font-size:8px;font-weight:400;margin-top:1px">'+esc(MONTH_AR[mi(0)])+' – '+esc(MONTH_AR[mi(cols.length-1)])+' '+y+'</div>')
      :(annualOnly?('سنة :<br><span style="font-size:8px;font-weight:400">'+y+'</span>'):('الشهر<br><span style="font-size:8px;font-weight:400">'+y+'</span>')));
  const head=`<tr><th style="width:3%">م</th><th colspan="2" style="width:${itemW}%">${corner}</th>${cols.map(c=>`<th style="width:${pw}%">${esc(c)}</th>`).join('')}</tr>`;
  const today=(typeof pmToday==='function'?pmToday():'');
  const wEnd=j=>{const dm2=new Date(y,m,0).getDate();return y+'-'+pad2(m)+'-'+pad2(Math.min(dm2,(j+1)*7))};
  const dmOf=v=>{const t=String(v||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(t)?t.slice(8,10)+'/'+t.slice(5,7):''};
  const techAt=(d)=>{
    try{if(typeof pmTechFor==='function'){const n=pmTechFor({system:String((f.unit||f.name||''))+' '+(f.fam||''),trade:f.fam||''},d);if(n)return n}}catch(e){}
    return '';
  };
  const sigOf=(j)=>{const rs=hitOf(j);if(!rs.length)return '';const r=rs[0];const d=String(r.doneAt||'').slice(0,10);
    const n=techAt(d);if(n)return n;const by=String(r.by||'').trim();
    return (by&&by!=='داخلي'&&by!=='شركة')?by:''};
  /* الشهري زي الأسبوعي: اسم الفني في التوقيع و✓ في الملاحظات. الـ× للشهر اللي فات من غير تنفيذ
     (في النماذج الشهرية بس — النموذج السنوي مش مستحق كل شهر) */
  const cadMonthly=/شهري/.test(pmFormCad(f));
  const mEnd=j=>{const mm2=mi(j)+1,dm3=new Date(y,mm2,0).getDate();return y+'-'+pad2(mm2)+'-'+pad2(dm3)};
  const colEnd=j=>weekly?wEnd(j):mEnd(j);
  /* خانة الملاحظات: ✓ بس لو فيه تنفيذ مسجل — الشهور اللي من غير سجل بتطبع فاضية (قرار ٢٧ ديسمبر ٢٠٢٦) */
  const noteOf=(j)=>(hitOf(j).length?'✓':'');
  const body=items.map((l,i)=>{
    const dates=cols.map((c,j)=>{const rs=hitOf(j);const dv=rs.length?dmOf(rs[0].doneAt):'';return `<td class="box pbox">${dv?'<span dir="ltr" style="unicode-bidi:isolate">'+esc(dv)+'</span>':''}</td>`}).join('');
    const sigs=cols.map((c,j)=>`<td class="box pbox sg${weekly?'':' sgm'}">${esc(sigOf(j))}</td>`).join('');
    const notes=cols.map((c,j)=>`<td class="pbox sg${weekly?'':' sgm'}">${noteOf(j)}</td>`).join('');
    const numAt=(!pmFormFromPlan(f)&&f.nums&&f.nums[i])?f.nums[i]:(i+1);
    return `<tr style="height:${sr}px"><td rowspan="3">${numAt}</td><td rowspan="3" class="it">${esc(l)}</td><td class="lab">التاريخ</td>${dates}</tr>
      <tr style="height:${sr}px"><td class="lab">التوقيع</td>${sigs}</tr>
      <tr style="height:${sr}px"><td class="lab">ملاحظات</td>${notes}</tr>`;
  }).join('');
  return `<div class="prpage ebt${split?' pmsplit':''}"><div class="ebt-doc">${pmfHead(f,m,y,'',yearText)}
    <table class="ebt-t" style="table-layout:fixed;width:100%"><thead>${head}</thead><tbody>${body}</tbody></table>
    ${weekly?`<div class="ebt-tech ebt-wide">${pmfTech(f).replace(/^<div class="ebt-tech">/,'').replace(/<\/div>$/,'')}</div>${pmfNotes(f)}${pmfMgr()}`
            :`<div class="ebt-bot">${pmfTech(f)}<div class="ebt-mid">${pmfNotes(f)}${pmfMgr()}</div></div>`}
    ${pmfFoot(f,opt.pageTotal>1?(opt.pageNo+' / '+opt.pageTotal):'')}</div></div>`;
}
/* نموذج قراءات أسبوعي: صفوف = قراءات، أعمدة = أسابيع الشهر (الفني بيكتب القيمة بإيده) */
function pmfReads(f,m,y,runs,yearText){
  const items=pmFormItems(f);
  const dim=new Date(y,m,0).getDate(),pad2=v=>String(v).padStart(2,'0');
  /* أربعة أسابيع (01–07 · 08–14 · 15–21 · 22–28) + أسبوع خامس ضيق لأيام 29–31 لما الشهر يعدّي 28 يوم */
  const weeks=[0,1,2,3,4].map(j=>{const a=j*7+1,b=Math.min(dim,(j+1)*7);return a>dim?null:(pad2(a)+'/'+pad2(m)+' – '+pad2(b)+'/'+pad2(m))}).filter(x=>x!==null);
  /* صفوف قصيرة وعمود قراءة ضيق وأعمدة أسابيع واسعة — نفس كثافة باقي النماذج المعتمدة */
  const sr=Math.max(26,Math.min(46,Math.round(330/Math.max(1,items.length))));
  const nW=weeks.length,wPct=Math.round(((100-4-22-12)/nW)*10)/10;
  const wName=['الأول','الثاني','الثالث','الرابع','الخامس'];
  const head=`<tr style="height:34px"><th style="width:4%">م</th><th style="width:22%">القراءة</th>${weeks.map((w,j)=>`<th style="width:${wPct}%">الأسبوع ${wName[j]}${w?'<div style="font-size:8.5px;font-weight:400;margin-top:1px" dir="ltr">'+w+'</div>':''}</th>`).join('')}<th style="width:12%">ملاحظات</th></tr>`;
  const iso=t=>esc(t).replace(/\(([^)]*[A-Za-z][^)]*)\)/g,'(\u2066$1\u2069)');
  const body=items.map((t,i)=>`<tr style="height:${sr}px"><td>${i+1}</td><td class="it">${iso(t)}</td>${weeks.map(()=>'<td class="box"></td>').join('')}<td class="box"></td></tr>`).join('');
  return `<div class="prpage ebt rd"><div class="ebt-doc" style="display:flex;flex-direction:column;min-height:1012px">${pmfHead(f,m,y,'',yearText)}
    <table class="ebt-t" style="table-layout:fixed;width:100%"><thead>${head}</thead><tbody>${body}</tbody></table>
    <div style="flex:1;border:1px solid #1f4e79;border-top:0;padding:5px 8px;display:flex;flex-direction:column">
      <b style="font-size:10px">ملاحظات وإجراءات تصحيحية</b>
      <div style="flex:1;margin-top:4px;background:repeating-linear-gradient(#fff 0 23px,#c9d6e4 23px 24px)"></div>
    </div>
    <div class="ebt-bot">${pmfTech(f)}<div class="ebt-mid">${pmfNotes(f)}${pmfMgr()}</div></div>${pmfFoot(f)}</div></div>`;
}
/* مصفوفة الخطة/المتابعة: صفوف = أماكن، أعمدة = 12 شهر (زي الورقة المعتمدة) */
/* ===== خلايا مصفوفة المتابعة: المستخدم بيعلّم الخانة ويحدد الفني بنفسه ===== */
function pmCellId(fid,row,y,m){return String(fid)+'|'+String(row)+'|'+y+'-'+String(m).padStart(2,'0')}
function pmCellGet(fid,row,y,m){
  const L=(typeof pmCells!=='undefined'&&pmCells)?pmCells:[];
  const id=pmCellId(fid,row,y,m);
  return L.find(c=>c.id===id)||L.find(c=>c.formId===fid&&c.row===row&&+c.year===+y&&+c.month===+m)||null;
}
/* الاسم الصريح اللي المستخدم اختاره لشهر معين في مصفوفة متابعة نفس العائلة */
function pmCellTech(fam,y,m){
  const L=(typeof pmCells!=='undefined'&&pmCells)?pmCells:[];
  const hit=L.filter(c=>c.fam===fam&&+c.year===+y&&+c.month===+m&&String(c.by||'').trim())
             .sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
  return hit.length?hit[0].by:'';
}
function pmfMatrix(f,m,y,runs,yearText){
  const plan=f.group!=='متابعة';
  const mark=plan?'●':'○';
  const rows=(f.rows||[]).slice();
  const body=rows.map(r=>{
    if(r&&typeof r==='object'&&r.h)return `<tr class="mxfr"><td class="mxf" colspan="13">${esc(r.h)}</td></tr>`;
    return `<tr class="mxr"><td class="mxi">${esc(r)}</td>${MX_MONTHS.map((c,mi)=>{
      const cell=pmCellGet(f.id,String(r),y,mi+1);
      return `<td class="mxb">${cell?'✓':mark}</td>`;
    }).join('')}</tr>`;
  }).join('');
  const head=`<tr><th class="mxh" style="width:27%">المكان</th>${MX_MONTHS.map(c=>`<th class="mxh">${esc(c)}</th>`).join('')}</tr>`;
  return `<div class="prpage ebt"><div class="ebt-doc">${pmfHead(f,m,y,'',yearText)}
    <table class="ebt-t" style="table-layout:fixed;width:100%"><thead>${head}</thead><tbody>${body}</tbody></table>
    ${pmfNotes(f)}${pmfMgr()}
    ${pmfFoot(f)}</div></div>`;
}
/* النموذج الشهري اللي بنوده كتير مش بيدخل صفحة واحدة — بيتقسم صفحتين، ٦ شهور في كل صفحة،
   ونفس الترويسة وعمود البنود في الاتنين */
function pmfSplit(f){
  if(!f||f.layout!=='monthly')return false;
  const n=pmFormItems(f).length;
  if(!n)return false;
  const per=Math.max(66,Math.floor((515-24)/n)), sr=Math.max(20,Math.round(per/3));
  return n*3*sr>520;
}
function pmfPageCount(pages){return pages.reduce((a,p)=>a+(pmfSplit(p.f)?2:1),0)}
function pmfSheet(f,m,y,yearText,runsOverride){
  pmCss();
  const yearPage=(f.layout!=='daily'&&f.layout!=='weekly'&&f.layout!=='matrix'&&f.layout!=='read');
  const runs=runsOverride||(yearPage?pmFormRunsYear(f,y):pmFormRuns(f,m,y));
  if(f.layout==='daily')return pmfDaily(f,m,y,runs,yearText);
  if(f.layout==='read')return pmfReads(f,m,y,runs,yearText);
  if(f.layout==='matrix')return pmfMatrix(f,m,y,runs,yearText);
  if(pmfSplit(f))return pmfPeriods(f,m,y,runs,yearText,{cols:MONTH_AR.slice(0,6),mFrom:0,pageNo:1,pageTotal:2})
                        +pmfPeriods(f,m,y,runs,yearText,{cols:MONTH_AR.slice(6),mFrom:6,pageNo:2,pageTotal:2});
  return pmfPeriods(f,m,y,runs,yearText);
}
function pmfPreview(id,mm,yy,manualDays){
  const f=pmFormById(id);if(!f)return;
  const now=new Date();
  const ytxt=String(yy==null?'':yy).trim();
  const m=+mm||(now.getMonth()+1),y=+ytxt||now.getFullYear();
  const old=document.getElementById('prv');if(old)old.remove();
  const land=f.layout!=='daily';
  const manual=Array.isArray(manualDays);
  const manDays=manual?manualDays.slice().sort((a,b)=>a-b):[];
  if(manual&&!manDays.length){alert('علّم يوم واحد على الأقل من كارت «الشهر والأيام»، أو حوّل على «من التنفيذات المسجلة».');return}
  const runs=manual?pmfManualRuns(f,m,y,manDays):((f.layout!=='daily'&&f.layout!=='weekly'&&f.layout!=='matrix')?pmFormRunsYear(f,y):pmFormRuns(f,m,y));
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>${esc(f.name)}</b><div class="msg">${esc(f.unit||'')} · ${esc(pmFormCad(f))} · ${(!f.code||/999/.test(String(f.code)))?'بدون كود رسمي':esc(f.code)} · ${f.layout==='matrix'?('السنة: '+(ytxt||'فاضية')):('شهر '+m+'/'+y)} · ${manual?('تعبئة بأيام محددة: <span dir="ltr" style="unicode-bidi:isolate">'+manDays.join('، ')+'</span> ('+MONTH_AR[m-1]+')'):('تنفيذات مسجلة: '+runs.length)}</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmDoPrint(${land?1:0})">طباعة</button><button class="btn alt" onclick="pmPrintPdf()">تحميل PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages">${pmfSheet(f,m,y,ytxt,runs).replace(/class="prpage ebt([^"]*)"/g,function(_,x){return 'class="prpage ebt'+x+' '+(land?'pl':'pp')+'"'})}</div>`;
  document.body.appendChild(o);
  try{pmFitPages(true)}catch(e){}
}
/* ================= طباعة نماذج الأسبوع ================= */
/* اختيار النموذج المعتمد المناسب: عائلة النظام + الدورية */
function pmfFormFor(fam,freq){
  const F=(typeof PM_FORMS!=='undefined')?PM_FORMS:[];
  const cand=F.filter(f=>f.fam===fam&&f.group!=='خطة'&&f.group!=='متابعة');
  const nm=x=>String(x||'').replace(/^ال/,'');
  const byG=g=>cand.find(f=>nm(f.group)===nm(g));
  const byCad=re=>cand.find(f=>re.test(String(f.cad||'')));
  if(freq==='يومي')return byG('يومي');
  if(freq==='أسبوعي')return byG('اسبوعي');
  if(freq==='شهري')return byG('شهري')||byCad(/شهري/)||byG('سنوي');
  if(freq==='ربع سنوي')return byCad(/ربع/)||byG('سنوي');
  if(freq==='نصف سنوي')return byCad(/نصف/)||byG('سنوي');
  if(freq==='سنوي')return byG('سنوي')||byCad(/سنوي/);
  return null;
}
/* استثناء معروف: نموذج طلمبات الحريق الأسبوعي مسجّل في عائلة السباكة في النماذج */
function pmfFormFire(freq){
  const F=(typeof PM_FORMS!=='undefined')?PM_FORMS:[];
  if(freq==='أسبوعي')return F.find(f=>/الحريق/.test(String(f.name||''))&&/اسبوعي/.test(String(f.group||'')))||null;
  return null;
}
/* نماذج الأسبوع: مهام مستحقة (بنفس ترتيب الخطة بالتاريخ) — نموذج واحد لكل نظام/دورية */
function pmfWeekPlan(){
  const due=pmDue(),seen={},list=[],missing=[];
  due.forEach(x=>{
    const fam=ebtFamily(x.t.system);let f=pmfFormFor(fam,x.t.freq);
    if(!f&&fam==='حريق')f=pmfFormFire(x.t.freq);
    if(!f){missing.push(x);return}
    if(seen[f.id])return;
    seen[f.id]=1;list.push({f,due:x.due,sys:x.t.system,freq:x.t.freq});
  });
  return{list,missing,due};
}
/* ================= مركز الطباعة: أسبوع / يومي / شهري ================= */
/* اختيار الأسبوع في مركز الطباعة — السبت أول الأسبوع زي باقي البرنامج */
let pmwStart=null,pmwLate=false,pmwNoDaily=false;
function pmwWS(){if(!pmwStart)pmwStart=pmWeekStart(pmToday());return pmwStart}
function pmwNav(n){pmwStart=pmAddD(pmwWS(),7*n);render()}
function pmwNow(){pmwStart=pmWeekStart(pmToday());render()}
function pmwSet(v){if(v){pmwStart=pmWeekStart(v);render()}}
function pmwLateSet(v){pmwLate=!!v;render()}
function pmwNoDailySet(v){pmwNoDaily=!!v;render()}
/* المهام المستحقة في أسبوع معين (من السبت للجمعة) + المتأخر قبل بدايته */
function pmwDueList(ws,we,withLate){
  const all=(typeof tasks!=='undefined'?tasks:[]).filter(t=>t.active!==false&&t.status!=='موقوف').map(pmInfo);
  const inW=all.filter(x=>x.due>=ws&&x.due<=we);
  const late=all.filter(x=>x.due<ws);
  const use=withLate?inW.concat(late):inW;
  use.sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  return{inW,late,use};
}
/* النموذج المعتمد لكل مهمة مستحقة — نموذج واحد لكل نظام/دورية */
function pmwFormOf(x){
  const fam=ebtFamily(x.t.system);let f=pmfFormFor(fam,x.t.freq);
  if(!f&&fam==='حريق')f=pmfFormFire(x.t.freq);
  return f||null;
}
function pmwFormsOf(list){
  const seen={},forms=[],missing=[];
  list.forEach(x=>{
    const f=pmwFormOf(x);
    if(!f){missing.push(x);return}
    if(seen[f.id])return;seen[f.id]=1;forms.push({f,sys:x.t.system,freq:x.t.freq,due:x.due});
  });
  return{forms,missing};
}
/* الشهور اللي الأسبوع واقع فيها (أسبوع واحد ممكن يعدّي على شهرين) */
function pmwMonthsOf(ws,we){
  const out=[];let d=ws;
  while(d<=we){const y=+d.slice(0,4),m=+d.slice(5,7);if(!out.some(o=>o.m===m&&o.y===y))out.push({m,y});d=pmAddD(d,1)}
  return out;
}
/* اليومي/الأسبوعي/القراءات: صفحة لكل شهر في الأسبوع — والباقي صفحة سنة واحدة */
function pmwPagesOf(ws,we,forms){
  const out=[],months=pmwMonthsOf(ws,we);
  forms.forEach(({f})=>{
    const per=(f.layout==='daily'||f.layout==='weekly'||f.layout==='read');
    if(per)months.forEach(({m,y})=>out.push({f,m,y}));
    else out.push({f,m:months[0].m,y:months[0].y});
  });
  return out;
}
/* شريط المعاينة والطباعة المشترك */
function pmPrintOverlay(title,sub,pagesHtml,warn){
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>${title}</b><div class="msg">${sub}</div>
  ${warn?`<div class="msg s-warn">${warn}</div>`:''}
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmDoPrintAll()">طباعة الكل</button><button class="btn alt" onclick="pmPrintPdfAll()">تحميل PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages">${pagesHtml}</div>`;
  document.body.appendChild(o);
  try{pmFitPages(true)}catch(e){}
}
function pmPageHtml(f,m,y){
  return pmfSheet(f,m,y,String(y)).replace(/class="prpage ebt([^"]*)"/g,function(_,x){return 'class="prpage ebt'+x+' '+((f.layout==='daily'||f.layout==='read')?'pp':'pl')+'"'});
}
/* طباعة نماذج أسبوع واحد بس */
function pmwPrint(wsIn,withLate,noDaily){
  const ws=pmWeekStart(wsIn||pmToday()),we=pmAddD(ws,6);
  const D=pmwDueList(ws,we,withLate);
  const o0=pmwFormsOf(D.use);
  const missing=o0.missing;
  const forms=noDaily?o0.forms.filter(x=>pmfCadOf(x.f)!=='يومي'):o0.forms;
  const pages=pmwPagesOf(ws,we,forms);
  if(!pages.length){alert('مفيش مهام مستحقة في الأسبوع ده'+(missing.length?' — اللي مستحق كله ملهوش نموذج مطابق':''));return}
  const warn=missing.length?('بدون نموذج مطابق: '+missing.map(x=>esc(x.t.system)+' ('+esc(x.t.freq)+')').join(' · ')):'';
  pmPrintOverlay('نماذج الأسبوع',
    D.use.length+' مهمة مستحقة · '+forms.length+' نموذج · '+pages.length+' صفحة — من السبت '+fd(ws)+' إلى الجمعة '+fd(we),
    pages.map(({f,m,y})=>pmPageHtml(f,m,y)).join(''),warn);
}
function pmfWeekPrint(){pmwPrint(pmWeekStart(pmToday()),0)}
/* كارت الأسبوع في مركز الطباعة */
function pmwCard(){
  const ws=pmwWS(),we=pmAddD(ws,6),cur=(ws===pmWeekStart(pmToday()));
  const D=pmwDueList(ws,we,pmwLate);
  const o0=pmwFormsOf(D.use),missing=o0.missing;
  const forms=pmwNoDaily?o0.forms.filter(x=>pmfCadOf(x.f)!=='يومي'):o0.forms;
  const pages=pmwPagesOf(ws,we,forms);
  const cadN={};o0.forms.forEach(x=>{const c=pmfCadOf(x.f)||'—';cadN[c]=(cadN[c]||0)+1});
  const cadTxt=['يومي','أسبوعي','شهري','سنوي'].filter(c=>cadN[c]).map(c=>c+' '+cadN[c]).join(' · ');
  const rows=D.use.map(x=>{
    const f=pmwFormOf(x),late=(x.due<ws);
    return `<tr><td style="white-space:nowrap">${fd(x.due)}</td><td>${esc(x.t.system||'')}</td><td class="l">${esc(x.t.task||'')}</td><td>${esc(x.t.freq||'')}</td><td class="l">${f?esc(f.name):'<span class="s-bad">بدون نموذج</span>'}</td><td>${late?'<span class="s-bad">متأخر</span>':'<span class="s-ok">في الأسبوع</span>'}</td></tr>`;
  }).join('')||'<tr><td colspan="6" class="msg">مفيش مهام مستحقة في الأسبوع ده</td></tr>';
  return `<div class="card" id="pmw_card"><b>١ — المستحق هذا الأسبوع</b>
  <div class="msg">اختار الأسبوع، وهيطبع النماذج اللي عليها مهام مستحقة فيه بس — فاضية زي الورقة المعتمدة. النماذج اليومية والأسبوعية بصفحة الشهر اللي الأسبوع واقع فيه، والشهرية والسنوية صفحة واحدة.</div>
  <div class="row" style="margin-top:8px">
    <button class="btn alt" onclick="pmwNav(-1)">◀ الأسبوع السابق</button>
    <button class="btn alt" onclick="pmwNow()">الأسبوع الحالي</button>
    <button class="btn alt" onclick="pmwNav(1)">الأسبوع التالي ▶</button>
    <label>أي يوم في الأسبوع<input type="date" value="${ws}" onchange="pmwSet(this.value)"></label>
    <label style="align-self:center;flex-direction:row;align-items:center;gap:6px"><input type="checkbox" ${pmwLate?'checked':''} onchange="pmwLateSet(this.checked)"> ضم المتأخر اللي قبله (${D.late.length})</label>
    <label style="align-self:center;flex-direction:row;align-items:center;gap:6px"><input type="checkbox" ${pmwNoDaily?'checked':''} onchange="pmwNoDailySet(this.checked)"> من غير النماذج اليومية</label>
  </div>
  <div class="msg" style="margin-top:8px"><b>الأسبوع: من السبت ${fd(ws)} إلى الجمعة ${fd(we)}${cur?' (الأسبوع الحالي)':''}</b> — ${D.use.length} مهمة مستحقة · ${forms.length} نموذج · ${pages.length} صفحة${cadTxt?' ('+cadTxt+')':''}${missing.length?' · '+missing.length+' مهمة بدون نموذج مطابق':''}</div>
  <div class="msg">النماذج اليومية والأسبوعية بتتطبع بصفحة الشهر اللي الأسبوع واقع فيه — فلو طبعتهم مرة في أول الشهر مش محتاج تطبعهم تاني كل أسبوع (استخدم «من غير النماذج اليومية»).</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmwPrint('${ws}',${pmwLate?1:0},${pmwNoDaily?1:0})">طباعة نماذج الأسبوع (${pages.length} صفحة)</button></div>
  <div class="wrap" style="margin-top:8px"><table><tr><th>الاستحقاق</th><th>النظام</th><th>المهمة</th><th>التكرار</th><th>النموذج اللي هيتطبع</th><th>الحالة</th></tr>${rows}</table></div></div>`;
}
/* ---------- النماذج اليومية ---------- */
let pmdM=null,pmdY=null;
function pmdCtx(){const n=new Date(),dy=(typeof pmYearGet==='function'?pmYearGet():n.getFullYear());if(!pmdM)pmdM=n.getMonth()+1;if(!pmdY)pmdY=dy;return{m:pmdM,y:pmdY}}
function pmdSet(k,v){if(k==='m'&&+v)pmdM=+v;if(k==='y'&&+v)pmdY=+v;render()}
function pmdForms(){return pmYearForms().filter(f=>pmfCadOf(f)==='يومي')}
function pmdPrint(){
  const {m,y}=pmdCtx(),F=pmdForms();
  if(!F.length){alert('مفيش نماذج يومية معتمدة');return}
  pmPrintOverlay('النماذج اليومية','شهر '+MONTH_AR[m-1]+' '+y+' — '+F.length+' نموذج · '+F.length+' صفحة',
    F.map(f=>pmPageHtml(f,m,y)).join(''),'');
}
function pmdCard(){
  const {m,y}=pmdCtx(),F=pmdForms();
  return `<div class="card" id="pmd_card"><b>٢ — النماذج اليومية</b>
  <div class="msg">نماذج الدورية اليومية المعتمدة (${F.length} نموذج) — صفحة الشهر كاملة لكل نموذج، والخانة بتتعلّم ✓ من التنفيذ المسجل في سجل الخطة.</div>
  <div class="row" style="margin-top:8px">
  <label>الشهر<select onchange="pmdSet('m',this.value)">${MONTH_AR.map((x,i)=>`<option value="${i+1}" ${i+1===m?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
  <label>السنة<input type="number" min="2024" max="2100" value="${y}" style="width:110px" onchange="pmdSet('y',this.value)"></label>
  <button class="btn" onclick="pmdPrint()">طباعة النماذج اليومية (${F.length} صفحة)</button></div></div>`;
}
/* ---------- النماذج الشهرية ---------- */
let pmmY=null;
function pmmCtx(){if(!pmmY)pmmY=(typeof pmYearGet==='function'?pmYearGet():new Date().getFullYear());return pmmY}
function pmmSet(v){if(+v)pmmY=+v;render()}
function pmmForms(){return pmYearForms().filter(f=>pmfCadOf(f)==='شهري')}
function pmmPrint(){
  const y=pmmCtx(),F=pmmForms();
  if(!F.length){alert('مفيش نماذج شهرية معتمدة');return}
  pmPrintOverlay('النماذج الشهرية','سنة '+y+' — '+F.length+' نموذج · '+F.length+' صفحة (عمود لكل شهر)',
    F.map(f=>pmPageHtml(f,12,y)).join(''),'');
}
function pmmCard(){
  const y=pmmCtx(),F=pmmForms();
  return `<div class="card" id="pmm_card"><b>٣ — النماذج الشهرية</b>
  <div class="msg">نماذج الدورية الشهرية المعتمدة (${F.length} نموذج) — صفحة واحدة لكل نموذج فيها الـ١٢ شهر، والتوقيع بيتحط على الشهر المنفّذ.</div>
  <div class="row" style="margin-top:8px">
  <label>السنة<input type="number" min="2024" max="2100" value="${y}" style="width:110px" onchange="pmmSet(this.value)"></label>
  <button class="btn" onclick="pmmPrint()">طباعة النماذج الشهرية (${F.length} صفحة)</button></div></div>`;
}
/* ضبط كل صفحة نموذج على ورقة A4 واحدة: عرض الصفحة بعرض ورقة الطباعة بالظبط،
   وبعدين تصغير ارتفاعات الصفوف، ولو لسه فيه زيادة تصغير بسيط للصفحة كلها (من غير قص أي صف) */
function pmFitPages(fill){
  const pages=document.querySelectorAll('#prpages .prpage');
  for(const p of pages){
    const land=p.classList.contains('pl'),max=(land?192:282)*96/25.4;
    if(fill){
      const rd=p.classList.contains('rd');
      p.classList.add('pmA4');p.classList.remove('pmP','pmL');
      if(!rd)p.classList.add(land?'pmL':'pmP');
    }else{p.classList.remove('pmA4','pmP','pmL')}
    p.style.width=(land?'1077px':'748px');
    const doc=p.querySelector('.ebt-doc')||p,tb=p.querySelector('table.ebt-t');
    const rows=[...p.querySelectorAll('tr[style*="height"]')];
    rows.forEach(tr=>{const m=/height:\s*(\d+)px/.exec(tr.getAttribute('style')||'');const b=+(tr.getAttribute('data-h')||(m?m[1]:0))||0;tr.setAttribute('data-h',b);tr.style.height=b+'px'});
    p.style.zoom='';
    /* ضغط الصفوف لو المحتوى أطول من الورقة (المقاس الطبيعي = ارتفاع الجدول + اللي حواليه) */
    /* القياس بـoffsetHeight (مقاس التخطيط) مش getBoundingClientRect — عشان الـzoom م يخلط الوحدات */
    const others=()=>[...doc.children].reduce((a,c)=>a+(c===tb?0:(c.offsetHeight||0)),0);
    const natural=()=>others()+(tb?(tb.offsetHeight||0):0);
    /* التقليل بيتحسب على الارتفاع الحالي للصفوف (مش على الأساس الأصلي) عشان ما يروحش وجاي */
    const curH=()=>rows.reduce((a,tr)=>a+(parseFloat(tr.style.height)||0),0);
    if(tb&&rows.length)for(let q=0;q<4;q++){
      const over=natural()-max*0.99;
      if(over<=2)break;
      const sum=curH();
      if(!sum)break;
      const f=Math.max(0.4,(sum-over)/sum);
      rows.forEach(tr=>{const h=parseFloat(tr.style.height)||10;tr.style.height=Math.max(10,Math.round(h*f))+'px'});
    }
    /* لسه طالع عن الورقة؟ صغّر الصفحة كلها */
    let z=1;
    for(let q=0;q<3;q++){
      const need=natural();
      if(need<=max*0.995)break;
      z=Math.max(0.45,z*max/need*0.99);p.style.zoom=z;
    }
  }
}
function pmDoPrintAll(){
  let kinds=new Set();
  document.querySelectorAll('#prpages .prpage').forEach(p=>kinds.add(p.classList.contains('rd')?'rd':(p.classList.contains('pl')?'pl':'pp')));
  const one=kinds.size<=1,land=one&&[...kinds][0]==='pl';
  try{pmFitPages(true)}catch(e){}
  const s=document.createElement('style');s.id='ebt_pg';
  s.textContent=one?pmFillCss(land)
   :'@media print{@page{size:A4 portrait;margin:6mm}@page land{size:A4 landscape;margin:6mm}@page port{size:A4 portrait;margin:6mm}.prtools{display:none}'
     +'#prv{position:static!important;padding:0!important;margin:0!important;max-width:none!important;background:#fff!important;box-shadow:none!important}'
     +'#prpages .prpage.ebt{margin:0!important;padding:0;box-sizing:border-box;break-after:page}'
     +'#prpages .prpage.ebt{overflow:hidden}'
     +'#prpages .prpage.ebt.pmL{page:land;width:1074px!important;height:742px!important}'
     +'#prpages .prpage.ebt.pmP{page:port;width:745px!important;height:1074px!important}'
     +'#prpages .prpage.ebt.rd{page:port;width:745px!important;height:1066px!important}'
     +'#prpages .prpage.ebt:last-child{break-after:auto}'
     +'.prpage.ebt table.ebt-t thead{display:table-header-group}}';
  document.head.appendChild(s);window.print();setTimeout(()=>{const x=document.getElementById('ebt_pg');if(x)x.remove()},1500);
}
async function pmPrintPdfAll(){
  if(!window.html2canvas||!window.jspdf){alert('مكتبة PDF لسه بتتحمل، جرّب تاني بعد لحظات');return}
  const {jsPDF}=window.jspdf;
  const els=[].slice.call(document.querySelectorAll('#prpages .prpage.ebt'));
  if(!els.length)return;
  let doc=null;
  for(let i=0;i<els.length;i++){
    const el=els[i],land=el.className.indexOf('pl')>=0;
    const cv=await html2canvas(el,{scale:2,backgroundColor:'#ffffff'});
    if(!doc)doc=new jsPDF({orientation:land?'l':'p',unit:'pt',format:'a4'});
    else doc.addPage('a4',land?'l':'p');
    const m=10;
    const W=doc.internal.pageSize.getWidth()-2*m,H=doc.internal.pageSize.getHeight()-2*m;
    let w=W,h=cv.height*W/cv.width;if(h>H){w=W*H/h;h=H}
    doc.addImage(cv.toDataURL('image/jpeg',.95),'JPEG',m+(W-w)/2,m+(H-h)/2,w,h);
  }
  dl('نماذج_الأسبوع_'+ymd(new Date())+'.pdf',doc.output('arraybuffer'));
}
/* ================= حزمة نماذج السنة (يناير → ديسمبر) ================= */
/* النماذج اللي ليها مهام فعلية في الخطة (نماذج الخطة والمتابعة مش نماذج تنفيذ) */
/* ---------- نماذج الشهر كاملة (يومي + أسبوعي + شهري + سنوي) جاهزة للتوزيع ---------- */
let pmMonM=null,pmMonY=null;
function pmMonCtx(){
  const n=new Date();
  if(!pmMonM)pmMonM=n.getMonth()+1;
  if(!pmMonY)pmMonY=(typeof pmYearGet==='function'?pmYearGet():n.getFullYear());
  return {m:pmMonM,y:pmMonY};
}
function pmMonSet(k,v){
  if(k==='m'&&+v)pmMonM=+v;
  if(k==='y'&&+v)pmMonY=+v;
  if(typeof pmYearSeed==='function')pmYearSeed(pmMonY);
  render();
}
/* ترتيب الأوراق: اليومي، الأسبوعي، الشهري، السنوي — وجوه كل دورية بالتخصص عشان تتوزّع على الفنيين */
/* نماذج مش بتتطبع في حزمة الشهر (طلب ٣٠/١٢/٢٠٢٦): السنترال · الكاميرات · المعلومات · طلمبات الحريق والغاطس */
const PM_MON_SKIP=/السنترال|كاميرات|نظام المعلومات|طلمبات الحريق/;
const pmMonSkip=f=>PM_MON_SKIP.test(String((f&&f.name)||'')+' '+String((f&&f.unit)||''));
/* الشهري والسنوي ورقة واحدة للسنة: بيتطبعوا مرة واحدة في السنة، ومش بيرجعوا في حزمة شهر تاني
   إلا لو المستخدم علّم «أعد طباعة المطبوع» */
let pmMonForce=false,pmPkg=null;
const pmPerYearForm=f=>!(f.layout==='daily'||f.layout==='weekly'||f.layout==='read');
const pmPrintedMap=()=>(settings.pmPrinted||{});
const pmWasPrinted=(f,y)=>+pmPrintedMap()[f.id]===+y;
function pmMonForceSet(v){pmMonForce=!!v;render()}
async function pmMarkPrinted(ids,y){
  const m=Object.assign({},pmPrintedMap());ids.forEach(id=>{m[id]=+y});
  settings.pmPrinted=m;
  try{await saveSet('pmPrinted',m)}catch(e){}
}
function pmMonPrintGo(){if(pmPkg&&pmPkg.ids.length)pmMarkPrinted(pmPkg.ids,pmPkg.y);if(pmMonForce){pmMonForce=false}pmDoPrintAll()}
function pmMonPages(m,y,force){
  const ord={'يومي':0,'أسبوعي':1,'شهري':2,'سنوي':3};
  const per=f=>(f.layout==='daily'||f.layout==='weekly'||f.layout==='read');
  return pmYearForms()
    .filter(f=>!pmMonSkip(f))
    .filter(f=>ord[pmfCadOf(f)]!=null)
    .filter(f=>force||!pmPerYearForm(f)||!pmWasPrinted(f,y))
    .map(f=>({f,m:per(f)?m:12,cad:pmfCadOf(f)}))
    .sort((a,b)=>ord[a.cad]-ord[b.cad]
      ||String(a.f.fam||'').localeCompare(String(b.f.fam||''),'ar')
      ||String(a.f.name||'').localeCompare(String(b.f.name||''),'ar'));
}
function pmMonPrint(m,y){
  const ctx=pmMonCtx();m=+m||ctx.m;y=+y||ctx.y;
  const pages=pmMonPages(m,y,pmMonForce);
  pmPkg={ids:pages.filter(p=>pmPerYearForm(p.f)).map(p=>p.f.id),y:y};
  if(!pages.length){alert('مفيش نماذج معتمدة ليها مهام في الخطة');return}
  const yr=String(y);
  const allRuns=(typeof taskRuns!=='undefined'?taskRuns:[]).filter(r=>String(r.doneAt||'').slice(0,4)===yr);
  const html=pages.map(({f})=>{
    const perMonth=(f.layout==='daily'||f.layout==='weekly'||f.layout==='read');
    const ids=new Set(pmFormTasks(f).map(t=>t.id));
    const runs=perMonth?pmFormRuns(f,m,y):allRuns.filter(r=>ids.has(r.taskId));
    return pmfSheet(f,m,y,yr,runs).replace(/class="prpage ebt([^"]*)"/g,function(_,x){return 'class="prpage ebt'+x+' '+((f.layout==='daily'||f.layout==='read')?'pp':'pl')+'"'});
  }).join('');
  const cnt={};pages.forEach(p=>cnt[p.cad]=(cnt[p.cad]||0)+1);
  const cadTxt=['يومي','أسبوعي','شهري','سنوي'].filter(c=>cnt[c]).map(c=>c+' '+cnt[c]).join(' · ');
  const nF=new Set(pages.map(p=>p.f.id)).size;
  const allP=pmMonPages(m,y,true),skipP=allP.filter(p=>!pages.some(q=>q.f.id===p.f.id));
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>نماذج شهر ${MONTH_AR[m-1]} ${y} — جاهزة للتوزيع على الفنيين</b>
  <div class="msg">${(html.match(/class="prpage/g)||[]).length} صفحة · ${nF} نموذج (${cadTxt}) — اليومي والأسبوعي بصفحة الشهر، والشهري والسنوي بصفحة السنة. مرتّبة: اليومي ثم الأسبوعي ثم الشهري ثم السنوي، وجوه كل دورية بالتخصص.</div>
  ${skipP.length?`<div class="msg"><b>${skipP.length} نموذج شهري/سنوي متطبع قبل كده في ${y} ومش داخل في الطبعة دي:</b> ${skipP.map(p=>esc(p.f.name)).join(' · ')} — لو محتاجه تاني، اقفل وعلّم «أعد طباعة الشهري والسنوي المطبوعين».</div>`:''}
  <div class="msg">الصفحات زي الورقة المعتمدة بالظبط — الخانة بتتعلّم ✓ من التنفيذ المسجل في الشهر، واللي مش متسجل بيفضل فاضي والتوقيع فاضي.</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmMonPrintGo()">طباعة / حفظ PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages">${html}</div>`;
  document.body.appendChild(o);
  try{pmFitPages(true)}catch(e){}
}
function pmMonCard(){
  const {m,y}=pmMonCtx(),all=pmMonPages(m,y,true),pages=pmMonPages(m,y,pmMonForce);
  const skipped=all.filter(p=>!pages.some(q=>q.f.id===p.f.id));
  const cnt={};pages.forEach(p=>cnt[p.cad]=(cnt[p.cad]||0)+1);
  const cadTxt=['يومي','أسبوعي','شهري','سنوي'].filter(c=>cnt[c]).map(c=>c+' '+cnt[c]).join(' · ')||'—';
  return `<div class="card" id="pmmon_card"><b>نماذج الشهر كاملة (جاهزة للتوزيع على الفنيين)</b>
  <div class="msg">تطبع نماذج الشهر اللي هتتوزّع على الفنيين في ورقة واحدة لكل نموذج: النماذج اليومية والأسبوعية بصفحة الشهر، والنماذج الشهرية والسنوية بصفحة السنة. الترتيب: اليومي ثم الأسبوعي ثم الشهري ثم السنوي، وجوه كل دورية بالتخصص عشان تتوزّع بسهولة.</div>
  <div class="row" style="margin-top:8px">
  <label>الشهر<select onchange="pmMonSet('m',this.value)">${MONTH_AR.map((x,i)=>`<option value="${i+1}" ${i+1===m?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
  <label>السنة<input type="number" min="2024" max="2100" value="${y}" style="width:110px" onchange="pmMonSet('y',this.value)"></label>
  <button class="btn" onclick="pmMonPrint(${m},${y})">طباعة نماذج الشهر (${pmfPageCount(pages)} صفحة)</button></div>
  <div class="msg" style="margin-top:6px">${pmfPageCount(pages)} صفحة · ${new Set(pages.map(p=>p.f.id)).size} نموذج (${cadTxt})</div>
  ${skipped.length?`<div class="msg" style="margin-top:8px;background:#fdf6e3;border:1px solid #e6d9a8;border-radius:6px;padding:8px"><b>${skipped.length} نموذج شهري/سنوي مش هيتطبع تاني في ${y}:</b> ${skipped.map(p=>esc(p.f.name)).join(' · ')}<div style="margin-top:4px">النماذج دي ورقة واحدة للسنة كلها، واتطبعوا قبل كده في ${y}. لو محتاج تطبعها تاني علّم الخانة اللي تحت.</div></div>`:''}
  <label style="margin-top:8px;display:inline-flex;align-items:center;gap:6px"><input type="checkbox" ${pmMonForce?'checked':''} onchange="pmMonForceSet(this.checked)"> أعد طباعة الشهري والسنوي المطبوعين قبل كده</label></div>`;
}
function pmYearForms(){
  let F=[];try{F=PM_FORMS||[]}catch(e){F=[]}
  /* نموذج بيتطبع لو عنده مهمة نشطة بنفس العائلة وبنفس الدورية اللي النموذج مخصص لها */
  return F.filter(f=>{
    if(f.group==='خطة'||f.group==='متابعة'||f.layout==='matrix')return false;
    const ts=pmFormTasks(f);
    const g=String(f.group||'').replace(/^ال/,'');
    const ok=t=>{
      const fr=String(t.freq||'');
      if(g==='يومي')return fr==='يومي';
      if(g==='اسبوعي')return fr==='أسبوعي';
      if(g==='شهري')return fr==='شهري';
      if(g==='سنوي')return fr==='سنوي'||fr==='ربع سنوي'||fr==='نصف سنوي'||(/شهري/.test(pmFormCad(f))&&fr==='شهري');
      return true;
    };
    if(ts.some(ok))return true;
    /* كمان: لو للنموذج صف في خطة المرافق بيتطبع حتى قبل استيراد مهامه */
    try{return planFlat().some(r=>r.form===f.id)}catch(e){return false}
  });
}
/* اليومي والأسبوعي: صفحة لكل شهر · الشهري والسنوي: صفحة واحدة للسنة (أعمدتها ١٢ شهر) */
function pmYearPages(year,only){
  const out=[];
  pmYearForms().forEach(f=>{
    if(only&&!only.has(f.id))return;
    if(f.layout==='daily'||f.layout==='weekly'||f.layout==='read'){for(let m=1;m<=12;m++)out.push({f,m});}
    else out.push({f,m:12});
  });
  return out;
}
/* تدقيق البيانات اللي الحزمة هتطلع منها */
function pmYearAudit(year){
  const y=+year||new Date().getFullYear();
  const forms=pmYearForms(),pages=pmYearPages(y);
  const withForm=new Set();
  forms.forEach(f=>pmFormTasks(f).forEach(t=>withForm.add(t.id)));
  const act=(typeof tasks!=='undefined'?tasks:[]).filter(t=>t.active!==false&&t.status!=='موقوف');
  const noForm=act.filter(t=>!withForm.has(t.id));
  const runs=(typeof taskRuns!=='undefined'?taskRuns:[]).filter(r=>String(r.doneAt||'').slice(0,4)===String(y));
  const runsNoForm=runs.filter(r=>{const t=(tasks||[]).find(x=>x.id===r.taskId);return t&&!withForm.has(t.id)});
  const months={};runs.forEach(r=>{const m=+String(r.doneAt||'').slice(5,7);if(m)months[m]=(months[m]||0)+1});
  /* مصدر كل تنفيذ شهر بشهر: دفعة الملء الجماعي / مسجل بنفسه / معدّل يدويًا بعد كده */
  const src={};
  runs.forEach(r=>{const m=+String(r.doneAt||'').slice(5,7);if(!m)return;const o=src[m]||(src[m]={bf:0,own:0,man:0});
    if(r.man)o.man++;else if(r.bf)o.bf++;else o.own++});
  return {year:y,forms:forms.length,pages:pages.length,tasks:act.length,noForm,runs:runs.length,runsNoForm:runsNoForm.length,months,src};
}
/* جدول مصادر البيانات شهر بشهر — للمعاينة بس ومش بيتطبع */
function pmYearSrcTbl(a){
  const rows=MONTH_AR.map((nm,i)=>{
    const o=(a.src&&a.src[i+1])||{bf:0,own:0,man:0},tot=o.bf+o.own+o.man;
    const c=v=>v?v:'<span style="color:#98a2b3">—</span>';
    return `<tr><td style="border:1px solid #c5ccd6;padding:2px 6px">${esc(nm)}</td><td style="border:1px solid #c5ccd6;padding:2px 6px">${c(tot)}</td><td style="border:1px solid #c5ccd6;padding:2px 6px">${c(o.bf)}</td><td style="border:1px solid #c5ccd6;padding:2px 6px">${c(o.own)}</td><td style="border:1px solid #c5ccd6;padding:2px 6px;${o.man?'font-weight:700;color:#8a5a00':''}">${c(o.man)}</td></tr>`;
  }).join('');
  return `<div class="msg" style="margin-top:10px"><b>مصدر بيانات كل شهر</b> — ده للمراجعة بس ومش بيتطبع على النموذج. «من دفعة الملء» = اتسجلت جماعي بأثر رجعي، «مسجل بنفسه» = اتسجل من شاشة التنفيذ، «معدّل يدويًا» = تاريخه اتغيّر أو اتصحح بإيده من الورقة.</div>
  <table style="border-collapse:collapse;font-size:11px;margin-top:4px"><tr>
  ${['الشهر','إجمالي','من دفعة الملء','مسجل بنفسه','معدّل يدويًا'].map(h=>`<th style="border:1px solid #c5ccd6;padding:3px 6px;background:#eef3f8">${h}</th>`).join('')}</tr>${rows}</table>`;
}
function pmYearPrint(year,only,manual){
  const y=+year||new Date().getFullYear();
  let pages=pmYearPages(y,only);
  if(manual&&!(manual.days||[]).length){alert('علّم يوم واحد على الأقل من كارت «الشهر والأيام»، أو حوّل على «من التنفيذات المسجلة».');return}
  if(manual)pages=pages.filter(p=>(p.f.layout==='daily'||p.f.layout==='weekly'||p.f.layout==='read')?p.m===manual.m:true);
  if(!pages.length){alert('مفيش نماذج ليها مهام في الخطة');return}
  const a=pmYearAudit(y);
  const yr=String(y);
  const allRuns=(typeof taskRuns!=='undefined'?taskRuns:[]).filter(r=>String(r.doneAt||'').slice(0,4)===yr);
  const html=pages.map(({f,m})=>{
    const perMonth=(f.layout==='daily'||f.layout==='weekly'||f.layout==='read');
    const ids=new Set(pmFormTasks(f).map(t=>t.id));
    const runs=manual?pmfManualRuns(f,manual.m,y,manual.days):(perMonth?pmFormRuns(f,m,y):allRuns.filter(r=>ids.has(r.taskId)));
    return pmfSheet(f,m,y,yr,runs).replace(/class="prpage ebt([^"]*)"/g,function(_,x){return 'class="prpage ebt'+x+' '+((f.layout==='daily'||f.layout==='read')?'pp':'pl')+'"'});
  }).join('');
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  const nF=new Set(pages.map(p=>p.f.id)).size;
  o.innerHTML=`<div class="prtools"><b>نماذج الخطة الوقائية — سنة ${y} (يناير → ديسمبر)${only?' — المختار بس':''}</b>
  <div class="msg">${pages.length} صفحة · ${nF} نموذج${only?' (من '+a.forms+')':''}${manual?' · تعبئة بأيام محددة: <span dir="ltr" style="unicode-bidi:isolate">'+manual.days.slice().sort((x,z)=>x-z).join('، ')+'</span> — '+MONTH_AR[manual.m-1]+' '+y:''} · التنفيذات المسجلة في السنة: ${a.runs}${a.runsNoForm?' · منها '+a.runsNoForm+' لمهمة ملهاش نموذج مطابق (مش هتظهر في أي صفحة)':''}${a.noForm.length?' · '+a.noForm.length+' مهمة نشطة ملهاش نموذج مطابق':''}</div>
  <div class="msg">الصفحات زي الورقة المعتمدة بالظبط — مفيش صفوف ولا أعمدة ولا ملاحظات زيادة. اللي بيتحط في الخانات هو ✓ التنفيذ بس، واللي مش متسجل بيفضل فاضي.</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmDoPrintAll()">طباعة / حفظ PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div>
  ${pmYearSrcTbl(a)}</div>
  <div id="prpages">${html}</div>`;
  document.body.appendChild(o);
  try{pmFitPages(true)}catch(e){}
}
/* ---------- الشهر والأيام اللي تتملي في النماذج ---------- */
let pmfMode='auto',pmfDays={},pmfM=0,pmfY=0;
/* السنة اللي المستخدم اختارها في شاشة الخطة الوقائية بتغذي كل حقول السنة في الطباعة والملء */
function pmYearSeed(y){y=+y;if(!y)return;try{pmfY=y;pmdY=y;pmmY=y}catch(e){}}
const pmfKey=(m,y)=>String(y)+'-'+String(m);
function pmfCtx(){
  const now=new Date();
  if(!pmfM)pmfM=now.getMonth()+1;
  if(!pmfY)pmfY=(typeof pmYearGet==='function'?pmYearGet():now.getFullYear());
  const ms=document.getElementById('pmf_msel'),ys=document.getElementById('pmf_ysel');
  if(ms&&ms.value)pmfM=+ms.value||pmfM;
  if(ys&&ys.value)pmfY=+ys.value||pmfY;
  return {m:pmfM,y:pmfY};
}
function pmfDaysOf(m,y){const k=pmfKey(m,y);return (pmfDays[k]||[]).slice().sort((a,b)=>a-b)}
function pmfDaysSet(m,y,L){pmfDays[pmfKey(m,y)]=L.slice().sort((a,b)=>a-b)}
function pmfDaysTxt(m,y){
  const sel=pmfDaysOf(m,y);
  if(!sel.length)return '<span class="s-warn">مفيش أيام محددة — علّم الأيام اللي عايزها تتملي.</span>';
  return '<b>الأيام المختارة: <span dir="ltr" style="unicode-bidi:isolate">'+sel.join('، ')+'</span> — '+MONTH_AR[m-1]+' '+y+' ('+sel.length+' يوم)</b>';
}
function pmfDaysGrid(m,y){
  const dim=new Date(y,m,0).getDate(),sel=pmfDaysOf(m,y);
  return Array.from({length:dim},(_,i)=>{const d=i+1;
    return `<button id="pmfd_${d}" class="btn sm ${sel.indexOf(d)>=0?'':'alt'}" style="min-width:36px" onclick="pmfDayToggle(${d})">${d}</button>`}).join('');
}
function pmfDaysPaint(m,y){
  const dim=new Date(y,m,0).getDate(),sel=pmfDaysOf(m,y);
  for(let d=1;d<=dim;d++){
    const b=document.getElementById('pmfd_'+d);if(!b)continue;
    if(sel.indexOf(d)>=0)b.classList.remove('alt');else b.classList.add('alt');
  }
  const t=document.getElementById('pmf_days_txt');
  if(t)t.innerHTML=pmfDaysTxt(m,y);
}
function pmfDayToggle(d){
  const {m,y}=pmfCtx();const L=pmfDaysOf(m,y);const i=L.indexOf(d);
  if(i>=0)L.splice(i,1);else L.push(d);
  pmfDaysSet(m,y,L);pmfDaysPaint(m,y);
}
function pmfDaysClear(){const {m,y}=pmfCtx();pmfDaysSet(m,y,[]);pmfDaysPaint(m,y)}
function pmfMonthChange(){
  const {m,y}=pmfCtx();
  const g=document.getElementById('pmf_days_grid');if(g)g.innerHTML=pmfDaysGrid(m,y);
  pmfDaysPaint(m,y);
}
function pmfModeSet(v){
  pmfMode=(String(v)==='manual')?'manual':'auto';
  const b=document.getElementById('pmf_days_box');
  if(b)b.style.display=(pmfMode==='manual')?'':'none';
}
/* التنفيذات البديلة لأيام محددة: نفس شكل سجل التنفيذ عشان النموذج يتعبّى بنفس الكود */
function pmfManualRuns(f,m,y,days){
  const mm=String(m).padStart(2,'0');
  return (days||[]).slice().sort((a,b)=>a-b).map(d=>({id:'manual-'+mm+'-'+d,taskId:'manual',doneAt:y+'-'+mm+'-'+String(d).padStart(2,'0'),by:'',man:true}));
}
function pmfFillCard(){
  const {m,y}=pmfCtx();
  return `<div class="card"><b>الشهر والأيام اللي تتملي في النماذج</b>
  <div class="msg">اختار الشهر والسنة، وبعدين طريقة التعبئة: «من التنفيذات المسجلة» زي الأول، أو «أيام أحددها» فتعلّم الأيام اللي انت عايزها وتتكتب في النموذج وتتحط ✓ في الملاحظات — تقدر تعلّم أكتر من يوم في نفس الشهر، والملخص تحت بيوريك المختار قبل الطباعة.</div>
  <div class="row" style="margin-top:8px"><label>الشهر<select id="pmf_msel" onchange="pmfMonthChange()">${MONTH_AR.map((x,i)=>`<option value="${i+1}" ${i+1===m?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
  <label>السنة<input id="pmf_ysel" type="number" min="2024" max="2100" value="${y}" style="width:110px" onchange="pmfMonthChange()"></label>
  <label>طريقة التعبئة<select id="pmf_mode" onchange="pmfModeSet(this.value)"><option value="auto" ${pmfMode!=='manual'?'selected':''}>من التنفيذات المسجلة</option><option value="manual" ${pmfMode==='manual'?'selected':''}>أيام أحددها</option></select></label>
  <button class="btn alt" onclick="pmfDaysClear()">مسح الأيام</button></div>
  <div id="pmf_days_box" style="margin-top:8px;display:${pmfMode==='manual'?'':'none'}">
    <div class="msg">دوس على الأيام اللي عايزها:</div>
    <div class="row" id="pmf_days_grid">${pmfDaysGrid(m,y)}</div>
    <div class="msg" id="pmf_days_txt">${pmfDaysTxt(m,y)}</div></div></div>`;
}
/* ---------- اختيار نماذج للطباعة (واحد أو أكثر) ---------- */
let pmfPick=null,pmfQ='',pmfFam='all';
function pmfSel(){if(!pmfPick)pmfPick=new Set();return pmfPick}
function pmfCount(){
  const n=pmfSel().size,b=document.getElementById('pmf_go');
  if(b)b.textContent='طباعة المختار ('+n+')';
  return n;
}
function pmfToggle(id,on){const s=pmfSel();if(on)s.add(id);else s.delete(id);pmfCount()}
function pmfAll(on){
  const s=pmfSel();
  pmYearForms().forEach(f=>{if(on)s.add(f.id);else s.delete(f.id)});
  document.querySelectorAll('#pmf_tbl input[type=checkbox]').forEach(cb=>{cb.checked=!!on});
  pmfCount();
}
function pmfFamSet(v){pmfFam=String(v||'all');pmfApplyFilter()}
function pmfFilter(v){pmfQ=String(v||'').trim();pmfApplyFilter()}
function pmfApplyFilter(){
  const q=pmfQ.toLowerCase();
  document.querySelectorAll('#pmf_tbl tr[data-k]').forEach(tr=>{
    const okQ=!q||String(tr.getAttribute('data-k')||'').toLowerCase().includes(q);
    const okF=pmfFam==='all'||String(tr.getAttribute('data-fam')||'')===pmfFam;
    tr.style.display=(okQ&&okF)?'':'none';
  });
}
function pmfPrintSel(){
  const s=pmfSel();
  if(!s.size){alert('علّم نموذج واحد على الأقل من القائمة، وبعدها دوس «طباعة المختار».');return}
  const {m,y}=pmfCtx();
  if(pmfMode==='manual'){
    const days=pmfDaysOf(m,y);
    if(!days.length){alert('علّم يوم واحد على الأقل من كارت «الشهر والأيام»، أو حوّل على «من التنفيذات المسجلة».');return}
    pmYearPrint(y,s,{m,days});
    return;
  }
  pmYearPrint(y,s);
}
let pmfCadPick='';
function pmfCadOf(f){
  const g=String(f.group||'').replace(/^ال/,'').replace(/[أإآ]/g,'ا');
  if(/يومي/.test(g))return 'يومي';
  if(/اسبوعي/.test(g))return 'أسبوعي';
  if(/شهري/.test(g))return 'شهري';
  if(/سنوي/.test(g))return 'سنوي';
  return g||'';
}
function pmfByCad(cad){
  const s=pmfSel();s.clear();
  const F=pmYearForms();
  F.forEach(f=>{if(pmfCadOf(f)===cad)s.add(f.id)});
  pmfCadPick=cad;
  if(!s.size){toast('مفيش نماذج بالدورية دي');render();return}
  toast('اتحدد '+s.size+' نموذج '+cad+' — دوس «طباعة المختار»');
  render();
}
function pmfPickCard(){
  const F=pmYearForms().slice().sort((a,b)=>{
    const g=['اليومي','الاسبوعي','الشهري','السنوي'];
    const d=g.indexOf(String(a.group||'').replace(/^ال/,''))-g.indexOf(String(b.group||'').replace(/^ال/,''));
    return d||String(a.name||'').localeCompare(String(b.name||''),'ar');
  });
  const fams=[...new Set(F.map(f=>String(f.fam||'')))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ar'));
  const sel=pmfSel();
  const rows=F.map((f,i)=>`<tr data-k="${esc(f.id+' '+f.name+' '+(f.code||'')+' '+(f.fam||''))}" data-fam="${esc(f.fam||'')}">
  <td style="text-align:center"><input type="checkbox" ${sel.has(f.id)?'checked':''} onchange="pmfToggle('${esc(f.id)}',this.checked)"></td>
  <td style="text-align:center">${i+1}</td><td>${esc(f.name)}</td><td style="text-align:center">${esc(String(f.group||'').replace(/^ال/,''))}</td><td style="text-align:center">${esc(f.fam||'')}</td><td style="text-align:center;direction:ltr">${esc(f.code||'')}</td></tr>`).join('');
  return `<div class="card"><b>طباعة نماذج مختارة — علّم اللي عايزه</b>
  <div class="msg">علّم نموذج أو أكتر من القائمة (${F.length} نموذج)، وبعدها «طباعة المختار» بيطبع اللي متحدد بس بنفس شكل الورقة المعتمدة. «طباعة الكل» تحت لسه شغالة زي ما هي.</div>
  <div class="row" style="margin-top:8px"><b style="align-self:center">اطبع بدورية:</b>${['يومي','أسبوعي','شهري','سنوي'].map(c=>{const n=F.filter(f=>pmfCadOf(f)===c).length;return `<button class="btn ${pmfCadPick===c?'':'alt'}" ${n?'':'disabled'} onclick="pmfByCad('${c}')">${c} (${n})</button>`}).join('')}<span class="msg">بيحدد كل نماذج الدورية دي — وتطلع ورا بعض بالترتيب.</span></div>
  <div class="row" style="margin-top:8px"><label>بحث<input id="pmf_q" data-keep="1" value="${esc(pmfQ)}" placeholder="اسم النموذج أو الكود أو التخصص" oninput="pmfFilter(this.value)"></label>
  <label>التخصص<select id="pmf_fam" onchange="pmfFamSet(this.value)"><option value="all">كل التخصصات</option>${fams.map(x=>`<option value="${esc(x)}" ${pmfFam===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
  <button class="btn alt" onclick="pmfAll(true)">تحديد الكل</button>
  <button class="btn alt" onclick="pmfAll(false)">إلغاء الكل</button>
  <button class="btn" id="pmf_go" onclick="pmfPrintSel()">طباعة المختار (${sel.size})</button></div>
  <div class="wrap" style="margin-top:8px"><table id="pmf_tbl"><tr><th></th><th>#</th><th>النموذج</th><th>الدورية</th><th>التخصص</th><th>الكود</th></tr>${rows}</table></div></div>`;
}
function pmfPreviewCtx(){
  const f=(document.getElementById('pmf_f')||{}).value;
  if(!f){alert('اختار النموذج الأول');return}
  const {m,y}=pmfCtx();
  if(pmfMode==='manual'){
    const days=pmfDaysOf(m,y);
    if(!days.length){alert('علّم يوم واحد على الأقل من كارت «الشهر والأيام»، أو حوّل على «من التنفيذات المسجلة».');return}
    pmfPreview(f,m,y,days);return;
  }
  pmfPreview(f,m,y);
}
function vPMForms(){
  let F=[];try{F=PM_FORMS||[]}catch(e){F=[]}
  const grp=['يومي','اسبوعي','شهري','سنوي','خطة','متابعة'];
  const now=new Date();
  const opts=grp.map(g=>{
    const list=F.filter(f=>(f.group||'').replace('ال','')===g);
    if(!list.length)return '';
    return `<optgroup label="${g}">${list.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</optgroup>`;
  }).join('');
  const nowY=(typeof pmYearGet==='function'?pmYearGet():now.getFullYear()),a=pmYearAudit(nowY);
  const yearCard=`<div class="card"><b>نماذج السنة كلها — من يناير لحد ديسمبر ${nowY}</b>
  <div class="msg">بتطبع ${a.pages} صفحة لـ${a.forms} نموذج، مليانة من سجل تنفيذ الخطة (بما فيه المسجل بأثر رجعي): اليومي والأسبوعي صفحة لكل شهر، والشهري والسنوي صفحة واحدة بالسنة. الشهر اللي مفيهوش تنفيذ بيطلع فاضي زي حالته.</div>
  <div class="row" style="margin-top:8px"><label>السنة<input id="pmf_year_all" type="number" min="2024" max="2100" value="${nowY}" style="width:110px"></label><button class="btn" onclick="pmYearPrint(document.getElementById('pmf_year_all').value)">معاينة وطباعة الكل (${a.forms} نموذج · ${a.pages} صفحة)</button></div></div>`;
  return pmMonCard();
}
