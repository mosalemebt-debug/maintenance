/* محلل ورقتي «الأصول» و«المخزن» (الواجهة والحفظ في الاستيراد الموحّد: assets-unified.js) */
/* ---------- قراءة الأصول والمخزن من ملف Excel ---------- */
/* أوراق التقارير في الملف الموحّد (للعرض فقط) – كل المحللات بتتجاهلها */
const REPORT_SHEETS=/^(سجل الأصول|أعطال الأصول|سجل القرارات|الحصر الموسّع)$/;
function tplDownload(){uiTplDownload()}
let xi=null;
const XS=v=>String(v==null?'':v).trim();
const XN=v=>{if(typeof v==='number')return isFinite(v)?v:0;const n=parseFloat(XS(v).replace(/[^\d.\-]/g,''));return isFinite(n)?n:0};
function xlSheet(ws,needs){
  const raw=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
  for(let i=0;i<Math.min(raw.length,15);i++){const h=raw[i].map(XS);if(needs.every(n=>h.some(c=>c.startsWith(n))))return{raw,hi:i,h}}
  return null;
}
const xcol=(h,k)=>h.findIndex(c=>c.startsWith(k));
function xlParse(wb){
  const out={rows:[],err:[],stock:[],stErr:[],hasA:false,hasS:false};
  const codesSeen=new Set(),keysSeen=new Set(assets.map(a=>a.impKey).filter(Boolean));
  for(const name of wb.SheetNames){
    const ws=wb.Sheets[name];if(!ws||REPORT_SHEETS.test(String(name).trim()))continue;
    const A=!out.hasA&&xlSheet(ws,['النوع','الاسم']);
    if(A){out.hasA=true;const{raw,hi,h}=A,C={};
      [['code','الكود'],['mode','طريقة'],['type','النوع'],['name','الاسم'],['qty','العدد'],['fl','الدور'],['pl','المكان'],['brand','الماركة'],['model','الموديل'],['cap','القدرة'],['capu','وحدة'],['inst','سنة'],['life','العمر'],['value','قيمة'],['qf','منها يحتاج'],['qd','منها تالف'],['notes','ملاحظات']].forEach(([k,t])=>C[k]=xcol(h,t));
      const g=(r,k)=>C[k]>=0?r[C[k]]:'';
      for(let i=hi+1;i<raw.length;i++){
        const r=raw[i],rowNo=i+1;
        if(r.every(c=>XS(c)===''))continue;
        if(XS(g(r,'code')).startsWith('مثال'))continue;
        const er=m=>out.err.push({row:rowNo,msg:m});
        const code=XS(g(r,'code')),type=XS(g(r,'type')),nm=XS(g(r,'name'));
        if(!nm){er('الاسم ناقص');continue}
        if(type==='تكييف'){er('أصول التكييف مكانها ورقة «أصول التكييف» – انقل السطر لها');continue}
        if(!ATY.includes(type)){er(type?'النوع «'+type+'» غير موجود في القائمة':'النوع ناقص');continue}
        let mode=XS(g(r,'mode'));
        if(!mode)mode=GRP_TYPES.includes(type)?'مجموعة':'فردي';
        if(mode!=='فردي'&&mode!=='مجموعة'){er('طريقة التسجيل لازم تكون فردي أو مجموعة');continue}
        let qty=Math.floor(XN(g(r,'qty'))),qf=Math.floor(XN(g(r,'qf'))),qd=Math.floor(XN(g(r,'qd')));
        if(mode==='مجموعة'){
          if(qty<1){er('العدد مطلوب للمجموعة');continue}
          if(qf<0||qd<0||qf+qd>qty){er('«يحتاج إصلاح» + «تالف» أكبر من العدد الكلي ('+qty+')');continue}
        }else{
          if(qty<1)qty=1;
          if(qty>200){er('العدد الفردي لا يزيد عن 200 في السطر الواحد');continue}
          if(code&&qty>1){er('كود محدد مع عدد أكبر من 1: سيب الكود فاضي أو خلي العدد 1');continue}
          qf=0;qd=0;
        }
        if(code){const lc=code.toLowerCase();if(codesSeen.has(lc)){er('الكود «'+code+'» مكرر في الملف');continue}codesSeen.add(lc)}
        const fl0=XS(g(r,'fl')),pl0=XS(g(r,'pl')),sn=locSnap(fl0,pl0),fl=sn?sn.f:fl0,pl=sn?sn.r:pl0,loc=fl&&pl?fl+' – '+pl:(fl||pl);
        const rec={row:rowNo,code,type,name:nm,mode,qty,qf,qd,loc,...(sn?{f:sn.f,r:sn.r,b:sn.b||''}:{}),
          cap:XN(g(r,'cap')),capu:XS(g(r,'capu')),brand:XS(g(r,'brand')),model:XS(g(r,'model')),inst:yearOf(g(r,'inst'))||'',life:XN(g(r,'life'))||'',value:XN(g(r,'value')),notes:XS(g(r,'notes'))};
        const ex=code?assetByCode(code):null;
        if(ex&&isAC(ex)){er('الكود «'+code+'» تابع لأصل تكييف – مكانه ورقة «أصول التكييف»');continue}
        if(ex){rec.action='update';rec.id=ex.id;out.rows.push(rec);continue}
        const base=['xl',mode,type,nm,loc].join('|').toLowerCase(),n=mode==='فردي'?qty:1,keys=[];
        for(let k=0;k<n;k++)keys.push(base+(n>1?'|'+k:''));
        if(!code&&keys.every(k=>keysSeen.has(k))){rec.action='skip';rec.n=n;out.rows.push(rec);continue}
        keys.forEach(k=>keysSeen.add(k));rec.action='create';rec.n=n;rec.keys=keys;out.rows.push(rec);
      }
    }
    const S=!out.hasS&&xlSheet(ws,['الصنف','الرصيد']);
    if(S){out.hasS=true;const{raw,hi,h}=S,C={};
      [['name','الصنف'],['qty','الرصيد'],['min','الحد'],['unit','الوحدة'],['cost','سعر'],['loc','مكان']].forEach(([k,t])=>C[k]=xcol(h,t));
      const g=(r,k)=>C[k]>=0?r[C[k]]:'',seen=new Set();
      for(let i=hi+1;i<raw.length;i++){
        const r=raw[i];if(r.every(c=>XS(c)===''))continue;
        const nm=XS(g(r,'name'));if(!nm){out.stErr.push({row:i+1,msg:'اسم الصنف ناقص'});continue}
        const lc=nm.toLowerCase();if(seen.has(lc)){out.stErr.push({row:i+1,msg:'الصنف «'+nm+'» مكرر في الملف'});continue}seen.add(lc);
        const ex=stock.find(x=>XS(x.name).toLowerCase()===lc);
        out.stock.push({row:i+1,name:nm,qty:XN(g(r,'qty')),min:XN(g(r,'min')),unit:XS(g(r,'unit'))||'قطعة',cost:XN(g(r,'cost')),loc:XS(g(r,'loc')),action:ex?'update':'create',id:ex?ex.id:''});
      }
    }
  }
  return out;
}

/* معاينة الورقتين (جزء من معاينة الاستيراد الموحّد) */
function vXlPreview(){
  if(!xi||!(xi.hasA||xi.hasS))return'';
  const cr=xi.rows.filter(r=>r.action==='create'),up=xi.rows.filter(r=>r.action==='update'),sk=xi.rows.filter(r=>r.action==='skip');
  const nInd=cr.filter(r=>r.mode==='فردي').reduce((t,r)=>t+r.n,0),nGrp=cr.filter(r=>r.mode==='مجموعة').length;
  const sc=xi.stock.filter(r=>r.action==='create').length,su=xi.stock.filter(r=>r.action==='update').length;
  let h=`<div class="card" style="margin:10px 0"><b>ورقتا «الأصول» و«المخزن»</b><div class="grid" style="margin:8px 0"><div class="k s-ok"><b>${nInd}</b>أصل فردي جديد</div><div class="k s-ok"><b>${nGrp}</b>مجموعة جديدة</div><div class="k"><b>${up.length}</b>تحديث أصل موجود</div><div class="k"><b>${sk.length}</b>متخطى (مكرر)</div><div class="k ${xi.err.length?'s-bad':''}"><b>${xi.err.length}</b>سطر فيه خطأ</div><div class="k"><b>${sc}</b>صنف مخزن جديد</div><div class="k"><b>${su}</b>تحديث رصيد صنف</div><div class="k ${xi.stErr.length?'s-bad':''}"><b>${xi.stErr.length}</b>خطأ بالمخزن</div></div>`;
  if(xi.err.length||xi.stErr.length)h+=`<div class="card s-bad" style="margin-bottom:8px"><b>أخطاء (الأسطر دي مش هتتستورد):</b><br>${xi.err.slice(0,30).map(e=>'الأصول – سطر '+e.row+': '+esc(e.msg)).concat(xi.stErr.slice(0,20).map(e=>'المخزن – سطر '+e.row+': '+esc(e.msg))).join('<br>')}${xi.err.length>30?'<br>… وأخطاء أخرى':''}</div>`;
  const show=xi.rows.filter(r=>r.action!=='skip');
  if(show.length)h+=`<div class="wrap" style="max-height:260px"><table><tr>${['سطر','الإجراء','الكود','النوع','الاسم','الطريقة','العدد','الموقع'].map(x=>`<th>${x}</th>`).join('')}</tr>${show.slice(0,40).map(r=>`<tr><td>${r.row}</td><td class="${r.action==='create'?'s-ok':''}">${r.action==='create'?'جديد':'تحديث'}</td><td>${esc(r.code||'تلقائي')}</td><td>${esc(r.type)}</td><td class="l">${esc(r.name)}</td><td>${r.mode}</td><td>${r.mode==='مجموعة'?r.qty:r.n||1}</td><td class="l">${esc(r.loc)}</td></tr>`).join('')}</table></div>${show.length>40?'<div class="msg">معروض أول 40 سطر فقط.</div>':''}`;
  return h+`</div>`;
}
const xlCount=()=>xi?xi.rows.filter(r=>r.action==='create'||r.action==='update').length+xi.stock.length:0;
/* تجهيز عمليات الحفظ (من غير تنفيذها) – بتتنفذ مرة واحدة من الاستيراد الموحّد */
function xlBuild(){
  const jobs=[];let cA=0,cG=0,uA=0,cS=0,uS=0;
  if(!xi)return{jobs,cA,cG,uA,cS,uS};
  for(const r of xi.rows){
    if(r.action==='update'){
      const p={mode:r.mode,name:r.name,type:r.type};
      if(r.loc)p.loc=r.loc;if(r.cap)p.cap=r.cap;if(r.capu)p.capu=r.capu;if(r.brand)p.brand=r.brand;if(r.model)p.model=r.model;if(r.inst)p.inst=r.inst;if(r.life)p.life=r.life;if(r.value)p.value=r.value;if(r.notes)p.notes=r.notes;
      if(r.mode==='مجموعة'){p.qty=r.qty;p.qtyFix=r.qf;p.qtyDead=r.qd}else p.qty=0;
      const ex=assets.find(a=>a.id===r.id);if(ex)Object.assign(ex,p);
      jobs.push(()=>db.collection('assets').doc(r.id).update(p));uA++;
    }else if(r.action==='create'){
      for(let k=0;k<r.n;k++){
        const code=r.code||nextCodes(r.type,1)[0],id='as_'+code;
        const o={code,name:r.name+(r.mode==='فردي'&&r.n>1?' '+(k+1):''),type:r.type,loc:r.loc,...(r.f?{f:r.f}:{}),...(r.r?{r:r.r}:{}),...(r.b?{b:r.b}:{}),cap:r.cap||0,capu:r.capu||'',brand:r.brand,model:r.model,inst:r.inst,life:r.life,value:r.value||0,notes:r.notes,mode:r.mode,qty:r.mode==='مجموعة'?r.qty:0,qtyFix:r.qf||0,qtyDead:r.qd||0,impKey:r.keys[k],src:'استيراد Excel'};
        assets.push({id,...o});jobs.push(()=>db.collection('assets').doc(id).set(o));
        if(r.mode==='مجموعة')cG++;else cA++;
      }
    }
  }
  xi.stock.forEach((r,i)=>{
    const o={name:r.name,qty:r.qty,min:r.min,unit:r.unit,cost:r.cost,loc:r.loc};
    if(r.action==='update'){jobs.push(()=>db.collection('stock').doc(r.id).update(o));uS++}
    else{jobs.push(()=>db.collection('stock').doc('st'+Date.now()+'-'+i+'-'+DEV).set(o));cS++}
  });
  return{jobs,cA,cG,uA,cS,uS};
}

/* ====== شيت المعدات (بيان المعدات) — استيراد وتصدير بنفس أعمدة ملف العميل ====== */
/* الأعمدة الستاشر بالحرف زي ملفه، والقيم بتتخزن كما هي — مفيش تحويل لأسماء الأنواع */
const EQ_HEAD=['الكود','المجموعة','اسم المعدة','النوع / التصنيف','الماركة','الموديل','سنة التصنيع','تاريخ التركيب','المكان — القسم / الدور','القدرة / السعة','السيريال','الفولت والفاز','الفريون / الكمية','الفلاتر وميعاد تغييرها','دورية الفحص','ملاحظات'];
const EQ_UNITS=[['ك.ف.أ','kVA'],['كيلو فولت أمبير','kVA'],['ك.و','كيلووات'],['كيلووات','كيلووات'],['حصان','حصان'],['BTU','BTU'],['أمبير','أمبير'],['فولت','فولت'],['كجم','كجم'],['لتر','لتر'],['طن','طن'],['م³','متر مكعب/ساعة'],['متر مكعب','متر مكعب/ساعة']];
let eqP=null;
function eqFindSheet(wb){
  for(const name of wb.SheetNames){
    const ws=wb.Sheets[name];if(!ws)continue;
    const raw=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
    for(let i=0;i<Math.min(raw.length,12);i++){
      const h=(raw[i]||[]).map(XS);
      if(h.some(c=>c.indexOf('اسم المعدة')>=0)&&h.some(c=>c.indexOf('الكود')>=0))return{name,raw,hi:i,h};
    }
  }
  return null;
}
function eqCap(txt){
  const s=XS(txt);if(!s)return{cap:0,capu:'',capRaw:''};
  const m=s.match(/(\d+(?:[.,]\d+)?)/);
  const cap=m?parseFloat(String(m[1]).replace(',','.')):0;
  let capu='';
  for(const [k,u] of EQ_UNITS){if(s.indexOf(k)>=0){capu=u;break}}
  return {cap,capu,capRaw:s};
}
function eqLoc(txt){
  const s=XS(txt);if(!s)return{f:'',r:''};
  const parts=s.split(/\s*[—–-]\s*/).filter(Boolean);
  if(parts.length>=2)return{f:parts[0],r:parts.slice(1).join(' — ')};
  return{f:'',r:s};
}
function eqKeyOf(o){return [XS(o.type),XS(o.name),XS(o.loc)].join('|').toLowerCase()}
function eqParse(wb){
  const sh=eqFindSheet(wb);
  if(!sh)return{found:false,rows:[],err:[],sheets:wb.SheetNames};
  const h=sh.h, C={};
  [['code','الكود'],['grp','المجموعة'],['name','اسم المعدة'],['type','النوع'],['brand','الماركة'],['model','الموديل'],['mfgYear','سنة التصنيع'],['instDate','تاريخ التركيب'],['locRaw','المكان'],['capRaw','القدرة'],['serial','السيريال'],['volt','الفولت'],['ref','الفريون'],['filter','الفلاتر'],['inspFreq','دورية'],['notes','ملاحظات']]
    .forEach(([k,t])=>{C[k]=h.findIndex(c=>c.indexOf(t)>=0)});
  const out={found:true,sheet:sh.name,rows:[],err:[]};
  const seenKeys=new Set(assets.map(a=>eqKeyOf(a)));
  const codesSeen=new Set();
  for(let i=sh.hi+1;i<sh.raw.length;i++){
    const r=sh.raw[i]||[];
    if(r.every(c=>XS(c)===''))continue;
    const g=k=>C[k]>=0?r[C[k]]:'';
    const code=XS(g('code')),name=XS(g('name')),type=XS(g('type'));
    if(code.indexOf('مثال')===0)continue;
    if(!name){out.err.push({row:i+1,msg:'اسم المعدة ناقص'});continue}
    if(!type){out.err.push({row:i+1,msg:'النوع / التصنيف ناقص'});continue}
    if(ATY.indexOf(type)<0){out.err.push({row:i+1,msg:'النوع «'+type+'» مش في قايمة الأنواع — أضفه من «أنواع الأصول» الأول'});continue}
    const lc=code.toLowerCase();
    if(code&&codesSeen.has(lc)){out.err.push({row:i+1,msg:'الكود «'+code+'» مكرر في الملف'});continue}
    if(code)codesSeen.add(lc);
    const lp=eqLoc(g('locRaw')),cp=eqCap(g('capRaw'));
    const instRaw=XS(g('instDate'));
    const y=instRaw.match(/(\d{4})/);
    const inst=y?+y[1]:0;
    const rec={row:i+1,code,grp:XS(g('grp')),name,type,brand:XS(g('brand')),model:XS(g('model')),
      mfgYear:+XS(g('mfgYear')).replace(/[^\d]/g,'')||'',
      inst, instDate:/\d{4}-\d{2}-\d{2}/.test(instRaw)?instRaw:(inst?inst+'-01-01':''),
      f:lp.f,r:lp.r,loc:lp.f&&lp.r?lp.f+' – '+lp.r:(lp.f||lp.r),
      cap:cp.cap,capu:cp.capu,capRaw:cp.capRaw,serial:XS(g('serial')),volt:XS(g('volt')),
      ref:XS(g('ref')),filter:XS(g('filter')),inspFreq:XS(g('inspFreq')),notes:XS(g('notes'))};
    const ex=code?assets.find(a=>sameCode(a.code,code)):null;
    if(ex){rec.action='update';rec.id=ex.id;out.rows.push(rec);continue}
    const k=eqKeyOf(rec);
    if(!code&&seenKeys.has(k)){rec.action='skip';out.rows.push(rec);continue}
    seenKeys.add(k);
    rec.action='create';out.rows.push(rec);
  }
  return out;
}
function eqFile(f){
  if(!f)return;
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل مش محملة — جرّب بعد ما النت يرجع');return}
  const rd=new FileReader();
  rd.onload=()=>{
    let wb;try{wb=XLSX.read(new Uint8Array(rd.result),{type:'array'})}catch(e){alert('تعذر قراءة الملف: '+e.message);return}
    eqP=eqParse(wb);
    if(!eqP.found){alert('مش لاقي ورقة فيها «اسم المعدة» و«الكود» — استخدم الشيت الأصلي من غير ما تغيّر العناوين');eqP=null}
    render();
  };
  rd.readAsArrayBuffer(f);
}
function vEqCard(){
  const p=eqP;
  const cr=p?p.rows.filter(r=>r.action==='create'):[],up=p?p.rows.filter(r=>r.action==='update'):[],sk=p?p.rows.filter(r=>r.action==='skip'):[];
  let h=`<div class="card addf" style="margin-top:8px"><b>شيت المعدات (بيان المعدات)</b>
  <div class="msg">نفس الأعمدة الستاشر اللي في ملفك. «تصدير» بينزّل الشيت من سجل الأصول، و«استيراد» بيقرأ الشيت ويطابق بالكود: كود موجود = تحديث، كود جديد = إضافة، وبدون كود بيتطابق بنوع+اسم+مكان فمش بيتكرر لو رفعته تاني.</div>
  <div class="row" style="margin-top:6px;flex-wrap:wrap">
    <button class="btn alt" onclick="eqExport()">تصدير شيت المعدات</button>
    <label class="btn" style="flex-direction:row">اختيار شيت المعدات المملوء<input type="file" accept=".xlsx,.xls" style="display:none" onchange="eqFile(this.files[0])"></label>
    ${p?`<button class="btn alt" onclick="eqP=null;render()">إلغاء</button>`:''}
  </div>`;
  if(p){
    h+=`<div class="grid" style="margin:8px 0"><div class="k s-ok"><b>${cr.length}</b>جديد</div><div class="k"><b>${up.length}</b>تحديث</div><div class="k"><b>${sk.length}</b>متخطى (موجود)</div><div class="k ${p.err.length?'s-bad':''}"><b>${p.err.length}</b>سطر فيه خطأ</div></div>`;
    if(p.err.length)h+=`<div class="card s-bad" style="margin-bottom:8px"><b>أخطاء (الأسطر دي مش هتتستورد):</b><br>${p.err.slice(0,20).map(e=>'سطر '+e.row+': '+esc(e.msg)).join('<br>')}</div>`;
    const show=p.rows.filter(r=>r.action!=='skip').slice(0,25);
    h+=`<div class="wrap" style="max-height:260px;overflow:auto"><table><tr><th>سطر</th><th>الكود</th><th>اسم المعدة</th><th>النوع</th><th>المكان</th><th>الإجراء</th></tr>${show.map(r=>`<tr><td>${r.row}</td><td dir="ltr">${esc(r.code||'—')}</td><td class="l">${esc(r.name)}</td><td>${esc(r.type)}</td><td class="l">${esc(r.loc||'—')}</td><td class="${r.action==='create'?'s-ok':''}">${r.action==='create'?'جديد':'تحديث'}</td></tr>`).join('')}</table></div>
    <div class="row" style="margin-top:8px"><button class="btn" onclick="eqApply()">تأكيد الاستيراد (${cr.length+up.length} سطر)</button></div>`;
  }
  return h+'</div>';
}
async function eqApply(){
  const p=eqP;if(!p)return;
  const list=p.rows.filter(r=>r.action!=='skip');
  if(!list.length){alert('مفيش سطور تستورد');return}
  if(!confirm('استيراد '+list.length+' سطر؟ (جديد '+list.filter(r=>r.action==='create').length+' · تحديث '+list.filter(r=>r.action==='update').length+')'))return;
  let nC=0,nU=0;
  for(const r of list){
    const o={name:r.name,type:r.type,grp:r.grp,brand:r.brand,model:r.model,mfgYear:r.mfgYear,inst:r.inst,instDate:r.instDate,
      cap:r.cap,capu:r.capu,capRaw:r.capRaw,serial:r.serial,volt:r.volt,ref:r.ref,filter:r.filter,inspFreq:r.inspFreq,notes:r.notes,
      loc:r.loc,...(r.f?{f:r.f}:{}),...(r.r?{r:r.r}:{})};
    if(r.action==='update'){
      const ex=assets.find(a=>a.id===r.id);if(!ex)continue;
      const patch={};Object.keys(o).forEach(k=>{if(String(o[k]===undefined?'':o[k]).trim()!==''||k==='cap')patch[k]=o[k]});
      Object.assign(ex,patch);
      try{await db.collection('assets').doc(ex.id).update(patch)}catch(e){}
      nU++;
    }else{
      let code=r.code;
      if(!code){try{code=nextCodes(r.type,1)[0]}catch(e){code='EQ-'+Date.now()}}
      if(assetByCode(code)){nU++;continue}
      const id='as'+Date.now()+'-'+DEV+'-'+nC,rec={id,code,...o,mode:'فردي',qty:0,cond:'جيد ويعمل',value:0};
      assets.push(rec);
      try{await db.collection('assets').doc(id).set(rec)}catch(e){}
      try{await assetLogAdd(code,'إنشاء','استيراد شيت المعدات')}catch(e){}
      nC++;
    }
  }
  eqP=null;toast('تم الاستيراد: '+nC+' جديد · '+nU+' تحديث');render();
}
function eqExport(){
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل مش محملة');return}
  if(!assets.length){alert('مفيش أصول في السجل');return}
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};
  const rows=[EQ_HEAD].concat(assets.map(a=>{
    const capTxt=(a.cap?String(a.cap):'')+(a.capu?(' '+a.capu):'')||(a.capRaw||'');
    return [a.code||'',a.grp||'',a.name||'',a.type||'',a.brand||'',a.model||'',
      a.mfgYear||'',(a.instDate?a.instDate:(a.inst?String(a.inst):'')),a.loc||'',
      capTxt,a.serial||'',a.volt||'',a.ref||'',a.filter||'',a.inspFreq||'',a.notes||''];
  }));
  const ws=XLSX.utils.aoa_to_sheet(rows);
  ws['!cols']=[{wch:12},{wch:18},{wch:28},{wch:16},{wch:14},{wch:14},{wch:10},{wch:12},{wch:26},{wch:16},{wch:16},{wch:18},{wch:16},{wch:24},{wch:18},{wch:26}];
  XLSX.utils.book_append_sheet(wb,ws,'المعدات');
  dl('شيت_المعدات_'+ymd(new Date())+'.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
  toast('اتصدّر '+assets.length+' أصل');
}
