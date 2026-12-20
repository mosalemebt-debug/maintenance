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
  return 'فني صيانة';
}
function ebtFamily(sys){
  const k=String(sys||'');
  if(/تلاج|ثلاج|تبريد/.test(k))return 'تلاجات';
  if(/كهرب/.test(k))return 'كهرباء';
  if(/سنترال/.test(k))return 'سنترال';
  if(/تمريض/.test(k))return 'تمريض';
  if(/سباك|مياه|صرف/.test(k))return 'سباكة';
  if(/تكييف/.test(k))return 'تكييف';
  if(/غاز/.test(k))return 'غازات';
  if(/مغاسل|مخفف/.test(k))return 'مغاسل';
  if(/مولد|ديزل/.test(k))return 'مولد';
  return '';
}
function pmFormCode(t){
  const fam=ebtFamily(t.system),cads=ebtCads(t.freq);
  const key=cads.length>1?'dual':cads[0]==='يومي'?'d':cads[0]==='أسبوعي'?'w':cads[0]==='شهري'?'m':cads[0]==='سنوي'?'y':'';
  const code=fam&&EBT_CODE_MAP[fam][key];
  return 'EBT-EFS-FRM-'+(code||'999');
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
  table.ebt-t th.ih{font-size:7.5px;font-weight:700;line-height:1.25;padding:2px 2px;vertical-align:middle}
  table.ebt-t th.unit{font-size:10.5px;padding:3px 4px;text-align:center}
  table.ebt-t td.it{text-align:right;font-size:9px}
  table.ebt-t td.dt{font-size:8.5px;white-space:nowrap}
  table.ebt-t td.box{padding:5px 2px}
  table.ebt-t td.lab{font-size:7.5px;padding:1px 0;white-space:nowrap;background:#f2f6fa}
  table.ebt-t td.sgn{text-align:right;font-size:9px;line-height:1.45;padding:2px 5px}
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
  .ebt-tech table{border-collapse:collapse;width:100%;margin-top:6px}
  .ebt-tech td{border:0;padding:6px 2px 1px;font-size:8.5px;text-align:center}
  .ebt-f{border-top:1px solid #1f4e79;padding:2px 6px;font-size:8px;display:flex;justify-content:space-between;direction:ltr}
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
      return `<tr style="height:${rl}px"><td rowspan="3">${i+1}</td><td rowspan="3" class="dt">&nbsp;</td><td rowspan="3" class="it">${ebtWrap(l,cw)}</td><td class="lab">التاريخ</td>${colsL.map(()=>'<td class="box">&nbsp;</td>').join('')}<td rowspan="3" class="sgn">التوقيع: ..................<br>التاريخ: ..................</td></tr>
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
  const strip=`<div class="ebt-strip" style="${t.freq==='يومي'?'':'text-align:center'}"><img src="icon-192.png" alt=""><span class="hn"><b>مستشفى الابتسامة</b><span>al ebtesama hospital</span></span></div>`;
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
  const old=document.getElementById('prv');if(old)old.remove();
  const land=t.freq!=='يومي';
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>نموذج ${esc(t.code||'')} – ${esc(t.task||'')}</b><div class="msg">${esc(t.system||'')} · ${esc(t.freq||'')} · ${esc(pmFormCode(t))}</div>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="pmDoPrint(${land?1:0})">طباعة</button><button class="btn alt" onclick="pmPrintPdf()">تحميل PDF</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div>
  <div id="prpages">${pmSheet(t)}</div>`;
  document.body.appendChild(o);
}
function pmDoPrint(land){
  const s=document.createElement('style');s.id='ebt_pg';
  s.textContent='@media print{@page{size:A4 '+(land?'landscape':'portrait')+';margin:7mm}#prpages .prpage.ebt{width:100%;padding:0}.prpage.ebt table.ebt-t thead{display:table-header-group}}';
  document.head.appendChild(s);window.print();setTimeout(()=>{const x=document.getElementById('ebt_pg');if(x)x.remove()},1500);
}
async function pmPrintPdf(){
  if(!window.html2canvas||!window.jspdf){alert('مكتبة PDF لسه بتتحمل، جرّب تاني بعد لحظات');return}
  const {jsPDF}=window.jspdf,el=document.querySelector('#prpages .prpage.ebt');
  const cv=await html2canvas(el,{scale:2,backgroundColor:'#ffffff'});
  const land=cv.width>cv.height;
  const doc=new jsPDF({orientation:land?'l':'p',unit:'pt',format:'a4'});
  const W=doc.internal.pageSize.getWidth()-20,H=doc.internal.pageSize.getHeight()-20;
  let w=W,h=cv.height*W/cv.width;if(h>H){w=W*H/h;h=H}
  doc.addImage(cv.toDataURL('image/jpeg',.95),'JPEG',10,10,w,h);
  dl('نموذج_'+(el.dataset.code||'PM')+'.pdf',doc.output('arraybuffer'));
}
