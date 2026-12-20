/* الاستيراد الموحّد من Excel: حصر الغرف + أصول فردية ومجموعات + مخزن + أصول التكييف (ملف واحد، معاينة واحدة، تأكيد واحد) */
let uiFile='';
const uiHas=()=>!!(xi&&(xi.hasA||xi.hasS))||!!mx||!!(aci&&aci.found);
const uiCount=()=>xlCount()+mxCount()+acCount();
const UX_NOTES=[
  'النموذج الموحّد فيه الأوراق دي: «حصر الغرف» (صف لكل مكان وعمود لكل صنف بالعدد) + «الأصول» (أصول فردية ومجموعات) + «المخزن» + «أصول التكييف». املأ اللي محتاجه وسيب الباقي، وأي ورقة فاضية بتتجاهل.',
  'من البرنامج: الأصول ← سجل الأصول ← أدوات وإعدادات السجل ← «استيراد موحّد من Excel» (أو من صفحة أصول التكييف). بتشوف معاينة واحدة، ومفيش حاجة بتتحفظ غير بعد «تأكيد الاستيراد».',
  'إعادة رفع نفس الملف ما بتكررش الأصول: الفردي بيتضاف الناقص بس، والمجموعات بيتحدّث عددها، وأي كود موجود بيتحدّث بدل ما يتكرر.',
  '— ورقة «أصول التكييف»: كل سطر وحدة تكييف. الكود فاضي = كود تلقائي (AC-..)، وكود موجود = تحديث. وحدة القدرة من القايمة. السطر اللي كوده يبدأ بـ «مثال» بيتجاهله البرنامج. الأعمدة بعد «ملاحظات» للعرض فقط وبتتجاهل، ما عدا «القرار» و«سنة التنفيذ المخططة».',
  '— ورقة «الأصول»: فردي = كود لكل قطعة، مجموعة = كود واحد لعدد من القطع المتشابهة في مكان واحد. «منها يحتاج إصلاح» و«منها تالف» للمجموعات فقط. التكييف مكانه ورقته مش هنا.',
  '— ورقة «المخزن»: اللمبات والمستهلكات وقطع الغيار. لو الصنف موجود بنفس الاسم يتحدّث رصيده بالقيمة اللي في الملف.',
  '— ورقتا «القوائم» و«المواقع» للقوائم المنسدلة فقط، ما تعدّلهاش.',
  '— أوراق «سجل الأصول» (فيه الحصر الموسّع) و«أعطال الأصول» و«سجل القرارات» تقارير للعرض فقط (حالة وأعطال وقرارات كل أصل) وبتظهر في ملف التصدير الموحّد بس. البرنامج بيتجاهلها عند الاستيراد، فأي تعديل فيها مش هيتحفظ.',
  ...MX_NOTES.map(t=>'— حصر الغرف: '+t)
];
/* ---------- كتابة أوراق جدولية (نفس تنسيق الحصر: هيدر أزرق + RTL + تجميد الصف الأول) ---------- */
const uxX=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const uxL=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
function uxCell(r,c,v,s){
  if(v==null||v==='')return'';
  if(v instanceof Date)v=ymd(v);
  if(typeof v==='number'&&isFinite(v))return`<c r="${uxL(c)}${r}" s="${s}"><v>${v}</v></c>`;
  return`<c r="${uxL(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${uxX(v)}</t></is></c>`;
}
function uxSheet(head,rows,widths,dv){
  let sd=`<row r="1" ht="36" customHeight="1">${head.map((h,i)=>uxCell(1,i,h,1)).join('')}</row>`;
  rows.forEach((rw,ri)=>{sd+=`<row r="${ri+2}">${rw.map((v,i)=>uxCell(ri+2,i,v,0)).join('')}</row>`});
  const cols=head.map((h,i)=>`<col min="${i+1}" max="${i+1}" width="${(widths||[])[i]||14}" customWidth="1"/>`).join('');
  return`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${sd}</sheetData>${dv||''}</worksheet>`;
}
const uxDV=(sq,f,opt={})=>`<dataValidation type="${opt.type||'list'}" ${opt.type?'operator="'+(opt.op||'greaterThanOrEqual')+'" ':''}errorStyle="${opt.warn?'warning':'stop'}" allowBlank="1" showErrorMessage="1" errorTitle="${uxX(opt.t||'قيمة غير مقبولة')}" error="${uxX(opt.e||'اختار من القايمة')}" sqref="${sq}"><formula1>${f}</formula1></dataValidation>`;
const uxDVs=a=>`<dataValidations count="${a.length}">${a.join('')}</dataValidations>`;
const uxTypes=()=>ATY.filter(t=>t!=='تكييف');
/* ورقة الأصول: نفس عناوين المحلل (xlParse) */
const UX_ASSET_HEAD=['الكود','طريقة التسجيل','النوع','الاسم / الطراز','العدد','الدور','المكان / القسم','الماركة','الموديل','القدرة','وحدة القدرة','سنة التركيب','العمر الافتراضي (سنة)','قيمة استبدال الوحدة (ج.م)','منها يحتاج إصلاح','منها تالف','ملاحظات'];
const UX_STOCK_HEAD=['الصنف','الرصيد','الحد الأدنى','الوحدة','سعر الوحدة (ج.م)','مكان التخزين'];
function uxExtraSheets(data){
  const nT=uxTypes().length,nU=CAPU.length,lr=locRows(),uniq=[...new Set(lr.map(x=>x.r).filter(Boolean))],fls=[...new Set(lr.map(x=>x.f).filter(Boolean))];
  const flDV=sq=>fls.length?[uxDV(sq,'"'+uxX(fls.join(','))+'"',{warn:1,t:'دور غير معتمد',e:'الدور مش في قايمة المواقع. تكمل؟'})]:[];
  const lists=uxSheet(['النوع','البادئة (الكود)','الطريقة المقترحة','','وحدات القدرة'],Array.from({length:Math.max(nT,nU)},(_,i)=>{const t=uxTypes()[i];return[t||'',t?(PFX[t]||'OT'):'',t?(GRP_TYPES.includes(t)?'مجموعة':'فردي'):'','',CAPU[i]||'']}),[26,16,18,4,16]);
  /* الأصول */
  const aDV=uxDVs([uxDV('B2:B500','"فردي,مجموعة"',{t:'طريقة التسجيل',e:'فردي أو مجموعة'}),uxDV('C2:C500',"'القوائم'!$A$2:$A$"+(nT+1),{t:'نوع غير موجود',e:'النوع لازم يكون من القايمة (التكييف له ورقته)'}),uxDV('K2:K500',"'القوائم'!$E$2:$E$"+(nU+1),{t:'وحدة غير موجودة',e:'اختار وحدة من القايمة'}),uxDV('E2:E500','1',{type:'whole',t:'عدد غير صحيح',e:'اكتب عدد صحيح 1 أو أكبر'}),...flDV('F2:F500')]);
  const assetRows=(data&&data.assets)||[['مثال (يتجاهله البرنامج)','فردي','مولد','مولد ديزل 500 ك.ف.أ','','الدور الأرضي','غرفة المولدات','كاتربيلار','',500,'kVA',2018,25,0,'','','']];
  const assets=uxSheet(UX_ASSET_HEAD,assetRows,[18,14,20,32,8,14,22,14,14,10,12,12,14,16,12,10,28],aDV);
  /* المخزن */
  const stockS=uxSheet(UX_STOCK_HEAD,(data&&data.stock)||[],[30,10,12,10,16,22],uxDVs([uxDV('B2:C300','0',{type:'decimal',t:'رقم غير صحيح',e:'اكتب رقم 0 أو أكبر'})]));
  /* أصول التكييف: ٣ + القرار وسنة التنفيذ في الآخر */
  const acHead=[...AC_HEAD,'القرار','سنة التنفيذ المخططة'];
  const acRows0=(data&&data.ac)||[['مثال (يتجاهله البرنامج)','سبليت 1.5 حصان',1.5,'حصان','كاريير','',2022,12,'الدور الأول','غرفة 101',0,'سبليت – غاز R410','','','']];
  const acDV=[uxDV('D2:D500',"'القوائم'!$E$2:$E$"+(nU+1),{t:'وحدة غير موجودة',e:'اختار وحدة من القايمة'}),...flDV('I2:I500'),uxDV('N2:N500','"'+uxX(DECS.join(','))+'"',{t:'قرار غير موجود',e:'اختار من القايمة'})];
  if(lr.length)acDV.push(uxDV('J2:J500',"'المواقع'!$D$2:$D$"+(uniq.length+1),{warn:1,t:'مكان غير معتمد',e:'المكان مش في قايمة المواقع المعتمدة. تكمل؟'}));
  const ac=uxSheet(acHead,acRows0,[22,30,9,10,12,12,11,12,14,22,16,28,28,14,12],uxDVs(acDV));
  return[{name:'الأصول',xml:assets},{name:'المخزن',xml:stockS},{name:'أصول التكييف',xml:ac},{name:'القوائم',xml:lists}];
}
function uiTplDownload(){
  const cols=mxItems().map(x=>({h:x.h,txt:!!x.txt})),rows=[{f:'',p:'',cells:{}},{f:'',p:'',cells:{}},{f:'',p:'',cells:{}}];
  mxSave('نموذج_الاستيراد_الموحد.xlsx',mxXlsx(cols,rows,UX_NOTES,locRows(),uxExtraSheets()));
}
/* تصدير موحّد بنفس شكل الاستيراد: حصر الغرف + الأصول الباقية + المخزن + التكييف (ينفع تحذف وتعيد الاستيراد منه) */
function uiExport(){
  const m=mxExportModel(),ac=acExportData();
  const assetsR=m.rest.map(a=>{const g=isGrp(a);return[a.code||'',g?'مجموعة':'فردي',a.type||'',a.name||'',g?(+a.qty||1):'',a.f||'',a.r||(a.f?'':a.loc||''),a.brand||'',a.model||'',+a.cap||'',a.capu||'',yearOf(a.inst)||'',+a.life||'',+a.value||'',g?(+a.qtyFix||''):'',g?(+a.qtyDead||''):'',a.notes||'']});
  const stockR=stock.map(x=>[x.name||'',+x.qty||0,+x.min||0,x.unit||'',+x.cost||0,x.loc||'']);
  const acR=ac.rows.map(r=>[...r.slice(0,13),r[18],r[19]]);
  if(!m.rows.length&&!assetsR.length&&!stockR.length&&!acR.length){alert('مفيش بيانات تتصدّر');return}
  mxSave('سجل_الأصول_الموحّد_'+ymd(new Date())+'.xlsx',mxXlsx(m.cols,m.rows,UX_NOTES,locRows(),[...uxExtraSheets({assets:assetsR,stock:stockR,ac:acR}),...regReportSheets()]));
  toast('تم تجهيز الملف الموحّد: '+m.rows.length+' مكان · '+assetsR.length+' أصل · '+acR.length+' تكييف · '+stockR.length+' صنف مخزن');
}
/* ---------- القراءة ---------- */
async function uiLoad(f){
  if(!f)return;
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل غير محملة – تأكد من الإنترنت وجرّب تاني');return}
  let wb,a,b,c;
  try{wb=XLSX.read(await f.arrayBuffer())}catch(e){alert('تعذر قراءة الملف: '+e.message);return}
  try{a=xlParse(wb);b=mxParse(wb);c=acParse(wb)}catch(e){alert('تعذر تحليل الملف: '+e.message);return}
  xi=(a.hasA||a.hasS)?a:null;mx=b&&b.cols.length?b:null;aci=c.found?c:null;
  if(!xi&&!mx&&!aci){alert('مش لاقي أي ورقة معروفة في الملف (حصر الغرف / الأصول / المخزن / أصول التكييف). استخدم «تحميل النموذج الموحّد» ولا تغيّر العناوين.');return}
  if(mx)mxCompute();
  uiFile=f.name;aTools=true;render();
}
function uiCancel(){xi=null;mx=null;aci=null;uiFile='';render()}
function vUnified(){
  let h=`<div class="card addf"><b>استيراد موحّد من Excel (حصر الغرف + أصول فردية ومجموعات + مخزن + أصول التكييف)</b><div class="row" style="margin-top:6px"><button class="btn alt" onclick="uiTplDownload()">تحميل النموذج الموحّد</button><button class="btn alt" onclick="uiExport()">تصدير موحّد (حصر + سجل + مخزن + تكييف)</button><label class="btn" style="flex-direction:row">اختيار الملف المملوء<input type="file" accept=".xlsx" onchange="uiLoad(this.files[0]);this.value=''" hidden></label></div>`;
  if(uiHas()){
    const n=uiCount();
    h+=`<div style="margin-top:10px"><b>معاينة الملف: ${esc(uiFile)}</b> · الأوراق المقروءة: ${[mx?'حصر الغرف':'',xi&&xi.hasA?'الأصول':'',xi&&xi.hasS?'المخزن':'',aci&&aci.found?'أصول التكييف':''].filter(Boolean).join(' + ')}</div>`+vMxPreview()+vXlPreview()+vACPreview();
    h+=`<div class="row" style="margin-top:8px"><button class="btn" ${n?'':'disabled'} onclick="uiApply()">تأكيد الاستيراد (${n} عملية)</button><button class="btn alt" onclick="uiCancel()">إلغاء</button></div>`;
  }
  return h+'<div id="uimsg" class="msg"></div></div>';
}
/* الإخطارات اللي اتفك ربطها بعد «حذف كل الأصول» وكودها اتسجل صراحة في ورقة التكييف: بترجع تتربط تلقائي */
async function uiRelinkNotices(codes){
  if(!codes.size)return 0;
  const jobs=[];
  notices.forEach(n=>{
    if(n.asset||!n.assetOld)return;
    const code=String(n.assetOld).split(' – ')[0].trim().toLowerCase();
    if(!codes.has(code))return;
    const a=assetByCode(code);if(!a||!isAC(a))return;
    const p={asset:a.code,assetOld:''};Object.assign(n,p);jobs.push(()=>db.collection('notices').doc(n.id).update(p));
  });
  for(let i=0;i<jobs.length;i+=15)await Promise.all(jobs.slice(i,i+15).map(f=>f()));
  return jobs.length;
}
async function uiApply(){
  if(!uiHas())return;
  if(!navigator.onLine){alert('لازم تكون متصل بالإنترنت أثناء الاستيراد');return}
  if(!uiCount()){alert('مفيش حاجة جديدة للحفظ');return}
  const msg=document.getElementById('uimsg'),acCodes=new Set(aci?aci.rows.filter(r=>r.code&&(r.action==='create'||r.action==='update')).map(r=>r.code.toLowerCase()):[]);
  window.NOLOG=true;let A,M,X,rl=0;
  try{
    await mxSaveLocs();
    A=acBuild();M=mxBuild();X=xlBuild();
    const jobs=[...A.jobs,...M.jobs,...X.jobs];
    for(let i=0;i<jobs.length;i+=15){await Promise.all(jobs.slice(i,i+15).map(f=>f()));if(msg)msg.textContent='جاري الحفظ… '+Math.min(i+15,jobs.length)+' من '+jobs.length}
    rl=await uiRelinkNotices(acCodes);
  }catch(e){window.NOLOG=false;alert('حصل خطأ أثناء الحفظ: '+e.message+'\nأعد الاستيراد من نفس الملف (اللي اتحفظ بيتخطى تلقائياً).');return}
  window.NOLOG=false;
  xi=null;mx=null;aci=null;uiFile='';render();
  toast('تم الاستيراد ✓ – حصر: '+(M.cI+M.cG)+' جديد · تكييف: '+A.cN+' جديد · أصول: '+(X.cA+X.cG)+' · مخزن: '+(X.cS+X.uS)+(rl?' · إخطارات اتربطت: '+rl:''));
}
