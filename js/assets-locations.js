/* الأقسام والحالات والمواقع والنقل */
/* ===== المرحلة 1: الأقسام والحالات والمواقع ===== */
const FURN_T=['باب','شباك','كرسي','كنب','سرير','دولاب','مكتب','ترابيزة','ستارة','تلفزيون','أخرى'];
const HIDE_T=['نظام إنذار حريق','حضانة أطفال','غسالة / مجفف / مكواة','تكييف'];
const secDef=t=>FURN_T.includes(t)||(GRP_TYPES.includes(t)&&!['حوض','قاعدة','خلاط','كشاف','دش'].includes(t)&&!PFX_BASE_ENG.includes(t))?'تجهيزات':'هندسي';
const PFX_BASE_ENG=['تكييف','مولد','لوحة كهرباء','موتور مياه','مصعد','محطة غازات','غسالة / مجفف / مكواة','غسالة','مجفف','مكواة','سخان مياه','نظام نداء ممرضات','UPS','ثلاجة','شفاط','مخرج غاز طبي'];
const CONDS=['جيد ويعمل','يعمل ويحتاج صيانة','تالف ويحتاج إصلاح','تالف ويحتاج إحلال أو استبدال','خارج الخدمة'];
const secOf=t=>(settings.secMap||{})[t]||secDef(t);
const secA=a=>a.sec||secOf(a.type);
let aSec='';
function effCond(x){const a=x.a,c=a.cond||'جيد ويعمل';
  if(a.stat==='مُكهّن')return 'خارج الخدمة';
  if(a.dec==='استبدال'&&!a.decDone)return 'تالف ويحتاج إحلال أو استبدال';
  if(x.st!=='شغال'&&CONDS.indexOf(c)<2)return 'تالف ويحتاج إصلاح';
  return c;}
async function assetCond(id){const a=assets.find(x=>x.id===id);if(!a)return;
  const v=prompt('اختار رقم الحالة:\n'+CONDS.map((c,i)=>(i+1)+' - '+c).join('\n'),String(Math.max(1,CONDS.indexOf(a.cond||'جيد ويعمل')+1)));
  const c=CONDS[(+v)-1];if(!c)return;a.cond=c;
  await db.collection('assets').doc(id).update({cond:c});await assetLogAdd(a.code,'تغيير حالة',c);render();}
const locRows=()=>{const r=(settings.locations||{}).rows;return r&&r.length?r:AREAS.flatMap(([f,rs])=>rs.map(x=>({b:'المبنى الرئيسي',f,d:'',r:x})))};
const locLbl=r=>[r.b,r.f,r.r].filter(Boolean).join(' › ');
function locObj(){const i=$('#as_lc')?$('#as_lc').value:'';const r=i!==''?locRows()[+i]:null;return r?{b:r.b||'',f:r.f||'',r:r.r||''}:{}}
function locStr(){const i=$('#as_lc')?$('#as_lc').value:'',r=i!==''?locRows()[+i]:null,x=$('#as_l').value.trim();return [r?locLbl(r):($('#as_fl')?$('#as_fl').value:''),x].filter(Boolean).join(' – ')}
async function addLoc(){const g=k=>$('#lc_'+k).value.trim(),o={b:g('b'),f:g('f'),r:g('r')};
  if(!o.b||!o.f){alert('اكتب المبنى والدور على الأقل');return}
  await saveSet('locations',{rows:[...locRows(),o]});['b','f','r'].forEach(k=>$('#lc_'+k).value='');toast('اتضاف الموقع ✓');render();}
async function delLoc(i){if(!confirm('حذف الموقع من القائمة؟ الأصول المسجلة عليه مش هتتأثر.'))return;
  const r=[...locRows()];r.splice(i,1);await saveSet('locations',{rows:r});render();}
function vLocSet(){const r=locRows();
  return `<div class="card addf"><b>إعدادات المواقع (مبنى › دور › غرفة)</b><div class="msg hint">القائمة دي بتظهر في «موقع الأصل» عند التسجيل. إضافة أو حذف موقع مابيغيّرش الأصول المسجلة.</div><div class="row" style="margin-top:6px"><label>المبنى<input id="lc_b" data-keep="1"></label><label>الدور<input id="lc_f" data-keep="1"></label><label>الغرفة<input id="lc_r" data-keep="1"></label><button class="btn" onclick="addLoc()">إضافة موقع</button></div>${locTools()}<details style="margin-top:6px"><summary>المواقع الحالية (${r.length})</summary>${r.map((x,i)=>`<span style="display:inline-flex;gap:4px;margin:2px;border:1px solid var(--bd);border-radius:14px;padding:2px 4px 2px 10px">${esc(locLbl(x))}<button class="btn sm alt" onclick="delLoc(${i})">✕</button></span>`).join('')}</details></div>`}
/* ===== المرحلة 2 و3: النقل والترقيم ===== */
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return ymd(x)};
function assetMove(id){const a=assets.find(x=>x.id===id);if(!a)return;closeEdit();
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:520px;margin:40px auto"><b>نقل ${esc(a.code)} – ${esc(a.name)}</b><div class="msg">الموقع الحالي: ${esc(a.loc||'بدون موقع')}</div><label>الموقع الجديد<select id="mv_l">${locRows().map((r,i)=>`<option value="${i}">${esc(locLbl(r))}</option>`).join('')}</select></label><div class="row" style="margin-top:8px"><button class="btn" onclick="assetMoveDo('${id}')">تأكيد النقل</button><button class="btn alt" onclick="assetDetail('${id}')">رجوع</button></div></div>`;document.body.appendChild(d)}
async function assetMoveDo(id){const a=assets.find(x=>x.id===id),r=locRows()[+$('#mv_l').value];if(!a||!r)return;
  const old=a.loc||'بدون موقع',p={loc:locLbl(r),b:r.b||'',f:r.f||'',r:r.r||''};Object.assign(a,p);
  await db.collection('assets').doc(id).update(p);await assetLogAdd(a.code,'نقل','من '+old+' إلى '+p.loc);toast('تم النقل ✓');assetDetail(id)}
async function assetPieces(id){const a=assets.find(x=>x.id===id);if(!a)return;
  if(!isGrp(a)||(+a.qty||0)<2){alert('الترقيم للمجموعات اللي عددها قطعتين أو أكتر');return}
  if(a.pieces&&!confirm('القطع مرقّمة بالفعل. إعادة الترقيم؟'))return;
  a.pieces=Array.from({length:+a.qty},(_,i)=>a.code+'-'+String(i+1).padStart(2,'0'));
  await db.collection('assets').doc(id).update({pieces:a.pieces});await assetLogAdd(a.code,'ترقيم','ترقيم '+a.qty+' قطعة');assetDetail(id)}

/* ===== مواقع ثابتة للحصر والتكييف والاستيراد: قايمة معتمدة + مطابقة أسماء الأماكن عليها ===== */
const LOC_B='المبنى الرئيسي';
const LOC_SEED=(()=>{const rm=(a,b)=>{const o=[];for(let n=a;n<=b;n++)o.push('غرفة '+n,'حمام '+n);return o};return[
 ['الدور الأرضي',['مدير المستشفى','غرفة IT','الخزنة','ريسبشن','الطوارئ','معمل الذكورة','معمل الدم','التعقيم','حمام رجالي','حمام سيدات','الصيدلية','المطبخ','المغسلة والمجفف','طرقة الدور الأرضي']],
 ['الدور الأول',['عيادة 1','عيادة 2','عيادة 3','عيادة 5','استراحة العيادات','ريسبشن العيادات والطرقة','السجلات الطبية','غرفة الحسابات','غرفة الدعم الطبي','غرفة الجودة','مخزن رئيسي','مخزن ورقيات','طرقة امام المخازن','غرفة نواب 1','حمام غرفة نواب 1','غرفة نواب 2','حمام غرفة نواب 2','حمام رجالي','حمام سيدات',...rm(101,108)]],
 ['الدور الثاني',['الحضانة','تطهير الحضانات','غرفة 201','حمام 201','غرفة 202','حمام 202','مخزن الأدوية','حمام مخزن الأدوية','حمام العمليات','استراحة أطباء العمليات','تحضير وإفاقة عمليات','عمليات 1','عمليات 2','كونتر تمريض الدور الثاني','طرقة واستراحة الدور الثاني','معمل الأجنة','الكافتيريا',...rm(203,210)]]]})();
/* مفتاح المكان: نتجاهل «غرفة/غرف» والأقواس والمسافات والهمزات، فـ «107» = «غرفة 107» و«حمام نواب 1» = «حمام غرفة نواب 1» */
const locKey=s=>lk(String(s==null?'':s).replace(/\(.*?\)/g,'').replace(/غرف[ةه]?/g,'').replace(/[\s\-–_]+/g,''));
function locSnap(f,p){
  const fk=nk(fixFloor(f)||''),pk=locKey(p);if(!pk)return null;
  const c=locRows().filter(r=>(!fk||nk(fixFloor(r.f))===fk)&&locKey(r.r)===pk);
  return c.length===1?c[0]:null;
}
async function locSeedApply(){
  const n=LOC_SEED.reduce((t,[f,r])=>t+r.length,0);
  if(!confirm('استبدال قايمة المواقع بالقايمة المعتمدة للمبنى ('+n+' موقع)؟\nالأصول المسجلة مش هتتأثر. تقدر تعدّل القايمة بعدها.'))return;
  await saveSet('locations',{rows:LOC_SEED.flatMap(([f,rs])=>rs.map(r=>({b:LOC_B,f,d:'',r})))});toast('اتعتمدت قايمة المواقع ✓');render();
}
async function locBulkSave(){
  const rows=[],bad=[];
  $('#lc_bulk').value.split('\n').map(x=>x.trim()).filter(Boolean).forEach((ln,i)=>{
    const p=ln.split('|').map(x=>x.trim());
    if(p.length===2&&p[0]&&p[1])rows.push({b:LOC_B,f:p[0],d:'',r:p[1]});
    else if(p.length===3&&p[0]&&p[1]&&p[2])rows.push({b:p[0],f:p[1],d:'',r:p[2]});
    else bad.push(i+1)});
  if(bad.length){alert('سطور فيها غلط في الشكل (لازم: الدور | الغرفة): '+bad.slice(0,10).join('، '));return}
  if(!rows.length){alert('القايمة فاضية');return}
  const seen=new Set(),dup=[];rows.forEach(r=>{const k=nk(r.f)+'|'+locKey(r.r);if(seen.has(k))dup.push(r.f+' | '+r.r);seen.add(k)});
  if(dup.length&&!confirm('فيه '+dup.length+' موقع بيتكرر بمعنى واحد ('+dup.slice(0,4).join('، ')+'…). تكمل؟'))return;
  if(!confirm('حفظ '+rows.length+' موقع؟ الأصول المسجلة مش هتتأثر.'))return;
  await saveSet('locations',{rows});toast('اتحفظت المواقع ✓');render();
}
const locTools=()=>`<div class="msg hint" style="margin-top:6px">المواقع دي هي المرجع الثابت: استيراد الحصر واستيراد التكييف بيطابقوا أسماء الأماكن عليها (مثلاً «107» = «غرفة 107») وبيسجلوا الأصل بنفس اسم القايمة، والنموذج والتصدير فيهم قايمة منسدلة منها.</div><div class="row" style="margin-top:6px"><button class="btn alt" onclick="locSeedApply()">اعتماد قايمة المبنى الفعلية (${LOC_SEED.reduce((t,[f,r])=>t+r.length,0)} موقع)</button></div><details style="margin-top:6px"><summary>تعديل كل القايمة كنص</summary><div class="msg hint">سطر لكل موقع بالشكل: <b>الدور | الغرفة</b> (أو <b>المبنى | الدور | الغرفة</b>).</div><textarea id="lc_bulk" rows="10" data-keep="1" style="width:100%;min-width:0">${esc(locRows().map(r=>(r.b&&r.b!==LOC_B?r.b+' | ':'')+r.f+' | '+r.r).join('\n'))}</textarea><div class="row" style="margin-top:6px"><button class="btn" onclick="locBulkSave()">حفظ القايمة</button></div></details>`;

/* ===== مطابقة مواقع الأصول القديمة على قايمة المواقع المعتمدة (معاينة ثم تطبيق) ===== */
let lfx=null;
function locParse(a){
  const rows=locRows(),floors=new Set(rows.map(r=>nk(fixFloor(r.f)))),blds=new Set(rows.map(r=>nk(r.b||'')).filter(Boolean));
  let parts=String(a.loc||'').replace(/\s*›\s*/g,' – ').split(' – ').map(x=>x.trim()).filter(Boolean);
  const fi=parts.findIndex(p=>floors.has(nk(fixFloor(p))));
  if(fi>=0)return{f:fixFloor(parts[fi]),p:parts[fi+1]||'',d:parts.slice(fi+2).join(' – ')};
  if(a.f&&a.r)return{f:fixFloor(a.f),p:a.r,d:''};
  parts=parts.filter(p=>!blds.has(nk(p)));
  return{f:a.f?fixFloor(a.f):'',p:parts[0]||'',d:parts.slice(1).join(' – ')};
}
function locTarget(a,t){const x=locParse(a);return{loc:t.f+' – '+t.r+(x.d?' – '+x.d:''),f:t.f,r:t.r,b:t.b||LOC_B}}
function locFixScan(){
  const rows=locRows().slice(),g=new Map();let total=0,ok=0;
  assets.forEach(a=>{const x=locParse(a);if(!x.p)return;total++;
    const sn=locSnap(x.f,x.p),k=nk(x.f)+'|'+nk(x.p);
    if(sn){const t=locTarget(a,sn);if(a.loc===t.loc&&a.f===t.f&&a.r===t.r&&(a.b||'')===t.b){ok++;return}}
    if(!g.has(k))g.set(k,{f:x.f,p:x.p,ids:[],si:sn?rows.indexOf(sn):-1,ch:sn?String(rows.indexOf(sn)):'keep'});
    g.get(k).ids.push(a.id)});
  lfx={rows,groups:[...g.values()].sort((a,b)=>(a.si<0)-(b.si<0)||b.ids.length-a.ids.length),total,ok};render();
}
function vLocFix(){
  let h=`<div class="card addf"><b>مطابقة مواقع الأصول القديمة على القايمة المعتمدة</b><div class="msg hint">بيفحص كل الأصول (بما فيها التكييف) ويقترح لكل اسم مكان قديم الموقع المعتمد المناسب، وبعد ما توافق بيحدّث «الموقع» والدور والغرفة والمبنى. تفصيل الموقع (لو مكتوب بعد الغرفة) بيفضل زي ما هو. مفيش حاجة بتتغيّر قبل ما تضغط «تطبيق».</div><div class="row" style="margin-top:6px"><button class="btn alt" onclick="locFixScan()">فحص الأصول</button></div>`;
  if(lfx){
    const need=lfx.groups.reduce((t,g)=>t+g.ids.length,0),unr=lfx.groups.filter(g=>g.si<0);
    h+=`<div class="msg" style="margin-top:8px">فُحص ${lfx.total} أصل: ${lfx.ok} مطابق بالفعل · ${need} محتاج توحيد${unr.length?' · '+unr.reduce((t,g)=>t+g.ids.length,0)+' أصل في '+unr.length+' اسم مكان مش لاقيله مقابل (اختار له الموقع بنفسك أو سيبه)':''}.</div>`;
    if(lfx.groups.length)h+=`<div class="wrap" style="max-height:340px;margin:8px 0"><table><tr><th>المكان القديم</th><th>عدد الأصول</th><th>يتحوّل إلى</th></tr>${lfx.groups.map((g,i)=>`<tr><td class="l ${g.si<0?'s-warn':''}">${esc(g.f?g.f+' – ':'')}${esc(g.p)}</td><td>${g.ids.length}</td><td><select onchange="lfx.groups[${i}].ch=this.value"><option value="keep" ${g.ch==='keep'?'selected':''}>— بدون تغيير —</option>${lfx.rows.map((r,j)=>`<option value="${j}" ${g.ch===String(j)?'selected':''}>${esc(r.f+' – '+r.r)}</option>`).join('')}${g.f?`<option value="new" ${g.ch==='new'?'selected':''}>+ إضافة «${esc(g.p)}» للقايمة كما هو</option>`:''}</select></td></tr>`).join('')}</table></div><div class="row"><button class="btn" onclick="locFixApply()">تطبيق على الأصول</button><button class="btn alt" onclick="lfx=null;render()">إلغاء</button></div>`;
  }
  return h+'</div>';
}
async function locFixApply(){
  if(!lfx)return;
  if(!navigator.onLine){alert('لازم تكون متصل بالإنترنت');return}
  const adds=[],jobs=[];
  lfx.groups.forEach(g=>{if(g.ch==='new'&&g.f&&!adds.some(x=>nk(x.f)===nk(g.f)&&locKey(x.r)===locKey(g.p)))adds.push({b:LOC_B,f:g.f,d:'',r:g.p})});
  lfx.groups.forEach(g=>{if(g.ch==='keep')return;const t=g.ch==='new'?{b:LOC_B,f:g.f,r:g.p}:lfx.rows[+g.ch];if(!t)return;
    g.ids.forEach(id=>{const a=assets.find(x=>x.id===id);if(!a)return;const p=locTarget(a,t);
      if(a.loc===p.loc&&a.f===p.f&&a.r===p.r&&(a.b||'')===p.b)return;jobs.push({a,p})})});
  if(!jobs.length){alert('مفيش تغييرات هتتطبق (كلها «بدون تغيير»)');return}
  if(!confirm('تحديث موقع '+jobs.length+' أصل'+(adds.length?' وإضافة '+adds.length+' موقع جديد للقايمة':'')+'؟'))return;
  window.NOLOG=true;
  try{
    if(adds.length)await saveSet('locations',{rows:[...locRows(),...adds]});
    for(let i=0;i<jobs.length;i+=15)await Promise.all(jobs.slice(i,i+15).map(({a,p})=>{Object.assign(a,p);return db.collection('assets').doc(a.id).update(p)}));
  }catch(e){window.NOLOG=false;alert('حصل خطأ أثناء التحديث: '+e.message);return}
  window.NOLOG=false;
  try{await assetLogAdd('—','توحيد المواقع','تحديث موقع '+jobs.length+' أصل على قايمة المواقع المعتمدة')}catch(e){}
  lfx=null;toast('تم توحيد مواقع '+jobs.length+' أصل ✓');render();
}
