/* التشغيل والتنقل والرسم (init / nav / render) */
/* إعادة رسم مؤجّلة: عشرات مستمعات Firestore بتنادي الرسم مع بعض، فنجمعهم في رسمة واحدة */
let _rq=0;
function renderSoon(){if(_rq)return;_rq=setTimeout(()=>{_rq=0;render()},80)}
async function init(){
  nav();render();
  try{db=wrapDb(await claude.use('db'))}catch(e){db=null}
  if(!db){$('#main').insertAdjacentHTML('afterbegin','<div class="card s-bad">تعذر الاتصال بقاعدة البيانات؛ راجع إعدادات firebase-config.js.</div>');return}
  if(typeof prSheetCleanup==='function')prSheetCleanup();
  if(window.ROLE==='entry'){tab='e_round';nav();render();return}
  if(window.ROLE==='custom'){tab=firstTab();nav();render()}
  if(window.ROLE==='admin'){db.collection('users').onSnapshot(s=>{usersList=s.docs.map(d=>({id:d.id,...d.data()}));renderSoon()});db.collection('inbox').onSnapshot(s=>procInbox(s.docs.map(d=>({id:d.id,o:d.data()}))))}
  const t=setTimeout(()=>{},10000);
  sub('notices',s=>{notices=s.docs.map(d=>normN({id:d.id,...d.data()})).sort((a,b)=>a.n-b.n);window._noticesReady=true;clearTimeout(t);renderSoon()});
  sub('purchases',s=>{purchases=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.k-b.k);renderSoon()});
  sub('rounds',s=>{rounds={};s.docs.forEach(d=>rounds[d.id]=d.data());renderSoon()});
  sub('settings',s=>{settings={};s.docs.forEach(d=>settings[d.id]=d.data());applyAssetLists();renderSoon();setTimeout(pmapRun,600)});
  sub('auditLog',s=>{auditLog=s.docs.map(d=>d.data()).sort((a,b)=>String(b.at).localeCompare(String(a.at)));renderSoon()});
  sub('jobsheets',s=>{jobsheets=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>num(a.no)-num(b.no));renderSoon()});
  sub('assetLog',s=>{assetLog=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.at).localeCompare(String(a.at)));renderSoon()});
  sub('assets',s=>{assets=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(a.code).localeCompare(String(b.code),'en',{numeric:true}));renderSoon();setTimeout(pmapRun,800);setTimeout(amapRun,1500);setTimeout(amap2Run,2400)});
  attSub();
  sub('stock',s=>{stock=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar'));renderSoon()});
  sub('tasks',s=>{tasks=s.docs.map(d=>({id:d.id,...d.data()})).filter(t=>!(typeof pmFridgeSeedTask==='function'&&pmFridgeSeedTask(t))).sort((a,b)=>String(a.code||'').localeCompare(String(b.code||''),'en',{numeric:true}));renderSoon()});
  sub('taskRuns',s=>{taskRuns=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.doneAt||b.due||'').localeCompare(String(a.doneAt||a.due||'')));renderSoon()});
  sub('readings',s=>{readings=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));renderSoon()});
  sub('pmCells',s=>{pmCells=s.docs.map(d=>({id:d.id,...d.data()}));renderSoon()});
  sub('formRows',s=>{formRows=s.docs.map(d=>({id:d.id,...d.data()}));renderSoon()});
  sub('planRows',s=>{planRows=s.docs.map(d=>({id:d.id,...d.data()}));renderSoon()});
  sub('vendors',s=>{vendors=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ar'));renderSoon()});
  sub('pmDocs',s=>{pmDocs=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.approvedAt||'').localeCompare(String(a.approvedAt||'')));renderSoon()});
  sub('attachments',s=>{attachments=s.docs.map(d=>({id:d.id,...d.data()}));renderSoon()});
  sub('gasLog',s=>{gasLog=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));renderSoon()});
  sub('kpiSnap',s=>{kpiSnap=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(b.m||'').localeCompare(String(a.m||'')));renderSoon()});
  if(window.ROLE==='admin'&&typeof linkSub==='function')linkSub();
  setTimeout(pmapRun,2500);
  setTimeout(amapRun,3200);
  setTimeout(amap2Run,4200);
}
/* الحضور: المدير بيشوف الكل، وأي حساب تاني بيقرأ سجله هو بس (الاستعلام نفسه مقصور على إيميله) */
function attSub(){
  const em=String(window.USER_EMAIL||'').toLowerCase();
  const base=db.collection('attendance');
  const q=(window.ROLE==='admin'||!em)?base:base.where('user','==',em);
  q.onSnapshot(s=>{attendance=s.docs.map(d=>({id:d.id,...d.data()})).filter(x=>window.ROLE==='admin'||String(x.user||'').toLowerCase()===em);renderSoon()});
}
const NAVG=[['الرئيسية',[['daily','المتابعة اليومية'],['att','الحضور والانصراف']]],['التشغيل',[['round','المرور اليومي'],['notices','الصيانة العلاجية'],['pm','الخطة الوقائية'],['pmplan','خطة المرافق'],['jobsheets','JobSheet']]],['الأصول والمشتريات',[['purch','طلبات الشراء'],['assets','الأصول'],['stock','المخزن']]],['التقارير',[['reports','التقارير'],['metrics','مؤشرات']]],['النظام',[['audit','سجل التعديلات'],['backup','نسخ احتياطي'],['users','المستخدمين']]]];
const lastTab={};
function badges(){
  const o={};try{o.pm=typeof pmBadge==='function'?pmBadge():0;o.notices=notices.filter(n=>n.status!=='تم الإصلاح').length;o.stock=stock.filter(x=>+x.qty<=+x.min).length;o.purch=purchases.filter(p=>p.status!=='تم التركيب').length;o.jobsheets=jobsheets.filter(j=>['صادر','قيد التنفيذ'].includes(j.status)).length}catch(e){}
  return o;
}
function nav(){
  const hd=document.getElementById('hdate');if(hd)hd.textContent=DAYS[new Date().getDay()]+' '+dFmt(ymd(new Date()));
  if(window.ROLE==='entry'){$('#nav').innerHTML='<div class="nt">'+[['e_round','مرور يومي'],['e_notice','إخطار جديد'],['e_purch','طلب شراء']].map(([k,v])=>`<button class="${tab===k?'on':''}" onclick="tab='${k}';nav();render();window.scrollTo(0,0)">${v}</button>`).join('')+'</div>';return}
  const bd=badges();const bg=n=>n?`<span class="bg">${n}</span>`:'';
  const MAIN0=['daily','att','round','notices','assets','pm'],MAIN=MAIN0.filter(canView),NM={};
  NAVG.forEach(([g,l])=>l.forEach(([k,v])=>NM[k]=v));
  const more=Object.keys(NM).filter(k=>!MAIN0.includes(k)&&canView(k));
  $('#nav').innerHTML=`<div class="nt">${MAIN.map(k=>`<button class="${tab===k?'on':''}" onclick="go('${k}')">${NM[k]}${bg(bd[k])}</button>`).join('')}<select class="${more.includes(tab)?'on':''}" onchange="if(this.value)go(this.value)"><option value="">المزيد ▾</option>${more.map(k=>`<option value="${k}" ${tab===k?'selected':''}>${NM[k]}${bd[k]?' ('+bd[k]+')':''}</option>`).join('')}</select></div>`;
}
function goGroup(i){tab=lastTab[i]||NAVG[i][1][0][0];nav();render();window.scrollTo(0,0)}
function go(t){if(t==='pm'&&window._lt!=='pm'){try{pmYearAsk()}catch(e){}}tab=t;nav();render();window.scrollTo(0,0)}
function toggleForm(){const on=document.body.classList.toggle('showf');if(on){const f=document.querySelector('.addf');if(f)f.scrollIntoView({behavior:'smooth',block:'start'})}}
function goForm(t){go(t);document.body.classList.add('showf');const f=document.querySelector('.addf');if(f)f.scrollIntoView()}
let nAll=false,nf={q:'',fl:'',lc:'',st:'',pr:'',late:false},af={q:'',t:'',st:'',lv:'',dc:''},pf2={q:'',st:'',ap:'',dl:''};
function liveFilter(el,obj,key){obj[key]=el.type==='checkbox'?el.checked:el.value;const id=el.id,pos=el.selectionStart;window.forceR=true;render();window.forceR=false;const e=document.getElementById(id);if(e){e.focus();try{e.setSelectionRange(pos,pos)}catch(_){}}}
const norm=v=>String(v??'').toLowerCase();
function nFilterBar(){
  const L=notices.filter(nfOK).length;
  return `<div class="card"><div class="fbar"><label style="flex:2 1 200px">بحث (رقم، قسم، عطل، ممثل...)<input id="q_n" data-keep="1" value="${esc(nf.q)}" oninput="liveFilter(this,nf,'q')"></label><label>الدور<select id="fl_n" onchange="liveFilter(this,nf,'fl')"><option value="">الكل</option>${nFloors().map(x=>`<option ${nf.fl===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label>المكان<input id="lc_n" list="nlocs" data-keep="1" placeholder="مثال: 107 أو حمام" value="${esc(nf.lc)}" oninput="liveFilter(this,nf,'lc')"></label><datalist id="nlocs">${[...new Set(notices.map(n=>String(n.loc||'').trim()).filter(Boolean))].sort().map(x=>`<option value="${esc(x)}">`).join('')}</datalist><label>الحالة<select id="s_n" onchange="liveFilter(this,nf,'st')"><option value="">الكل</option><option value="__open" ${nf.st==='__open'?'selected':''}>المفتوحة فقط</option>${ST.map(x=>`<option ${nf.st===x?'selected':''}>${x}</option>`).join('')}</select></label><label>الأولوية<select id="pri_n" onchange="liveFilter(this,nf,'pr')"><option value="">الكل</option>${PR.map(x=>`<option ${nf.pr===x?'selected':''}>${x}</option>`).join('')}</select></label><label style="flex-direction:row;align-items:center;gap:4px;flex:0 0 auto"><input id="l_n" type="checkbox" style="width:auto;min-height:0" ${nf.late?'checked':''} onchange="liveFilter(this,nf,'late')"> المتأخرة فقط</label><button class="btn sm alt" onclick="nAll=!nAll;render()">${nAll?'عرض مختصر':'عرض كل الأعمدة'}</button><button class="btn sm alt" onclick="nf={q:'',fl:'',lc:'',st:'',pr:'',late:false};render()">مسح الفلاتر</button><span class="msg">عرض ${L} من ${notices.length}</span></div></div>`;
}
function nfOK(n){
  if(nf.st==='__open'?n.status==='تم الإصلاح':(nf.st&&n.status!==nf.st))return false;
  const si=slaInfo(n);if(nf.pr&&si.pr!==nf.pr)return false;if(nf.late&&!si.over)return false;
  if(nf.fl&&nFloor(n)!==nf.fl)return false;
  if(nf.lc){const a=n.asset?assetByCode(n.asset):null;if(!norm([n.loc,a&&a.loc].join(' ')).includes(norm(nf.lc.trim())))return false}
  if(nf.q){const t=norm([n.ref,n.dept,n.loc,n.details,n.action,n.rep,n.reporter,n.asset,n.notes].join(' '));if(!t.includes(norm(nf.q)))return false}return true;
}
function pFilterBar(){return `<div class="card"><div class="fbar"><label style="flex:2 1 200px">بحث (صنف، إخطار...)<input id="q_p" data-keep="1" value="${esc(pf2.q)}" oninput="liveFilter(this,pf2,'q')"></label><label>الحالة<select id="s_p" onchange="liveFilter(this,pf2,'st')"><option value="">الكل</option>${PST.map(x=>`<option ${pf2.st===x?'selected':''}>${x}</option>`).join('')}</select></label><label>الموافقة<select id="a_p" onchange="liveFilter(this,pf2,'ap')"><option value="">الكل</option>${APR.map(x=>`<option ${pf2.ap===x?'selected':''}>${x}</option>`).join('')}</select></label><label>التوريد / التركيب<select id="d_p" onchange="liveFilter(this,pf2,'dl')"><option value="">الكل</option>${['لم يتم','تم التوريد','تم التركيب'].map(x=>`<option ${pf2.dl===x?'selected':''}>${x}</option>`).join('')}</select></label></div></div>`}
const pfOK=p=>{if(pf2.st&&p.status!==pf2.st)return false;if(pf2.ap&&aprOf(p)!==pf2.ap)return false;if(pf2.dl&&DELV(p)!==pf2.dl)return false;return !pf2.q||norm([p.item,p.ref,p.notes,p.code].join(' ')).includes(norm(pf2.q))};
function dupBanner(){
  const d=[...new Set(notices.map(n=>n.ref).filter((r,i,a)=>r&&a.indexOf(r)!==i))];
  return d.length?`<div class="card s-bad"><b>⚠ أرقام إخطارات مكررة: ${d.slice(0,6).join('، ')}</b> <button class="btn sm" onclick="nf.q='${d[0]}';go('notices')">عرض</button></div>`:'';
}
function qa(){return `<div class="card"><div class="fbar qa"><button class="btn" onclick="go('round')">ادخل مرور اليوم</button><button class="btn alt" onclick="goForm('notices')">إخطار جديد</button><button class="btn alt" onclick="goForm('purch')">طلب شراء</button><button class="btn alt" onclick="go('assets')">سجل الأصول</button></div></div>`}
function render(){
  if(!window.forceR&&document.activeElement&&['INPUT','TEXTAREA'].includes(document.activeElement.tagName)&&document.activeElement.dataset.keep)return;
  if(window.ROLE==='custom'){if(tab!=='noaccess'&&!canView(tab))tab=firstTab();document.body.classList.toggle('ro',isRO(tab))}
  if(window._lt!==tab){document.body.classList.remove('showf');window._lt=tab}
  const keepV={};document.querySelectorAll('#main input[id],#main select[id],#main textarea[id]').forEach(e=>{if(/^(f|p|as|st|ni|nq)_/.test(e.id)&&e.value!=='')keepV[e.id]=e.value});
  const wy=window.scrollY,ws=[...document.querySelectorAll('.wrap:not(#rep)')].map(w=>[w.scrollTop,w.scrollLeft]);
  const VW={round:vRound,notices:vNotices,purch:vPurch,reports:vReports,daily:vDaily,att:vAtt,atttech:vAttTech,backup:vBackup,audit:vAudit,assets:vAssetsHub,adash:vADash,acassets:vACAssets,stock:vStock,jobsheets:vJobs,e_round:vERound,e_notice:vENotice,e_purch:vEPurch,users:vUsers,noaccess:vNoAccess,metrics:vMetrics};
  if(typeof pmViews==='function')Object.assign(VW,pmViews());
  if(typeof vPMPlan==='function')VW.pmplan=vPMPlan;
  $('#main').innerHTML=VW[tab]();
  document.querySelectorAll('textarea').forEach(fit);
  labelize();
  Object.entries(keepV).forEach(([id,v])=>{const e=document.getElementById(id);if(e&&e.tagName!=='BUTTON')e.value=v});
  document.querySelectorAll('.wrap:not(#rep)').forEach((w,i)=>{if(ws[i]){w.scrollTop=ws[i][0];w.scrollLeft=ws[i][1]}});
  window.scrollTo(0,wy);
  nav();
  const fb=document.getElementById('fab');if(fb)fb.style.display=document.querySelector('.addf')?'flex':'none';
}
function labelize(){
  document.querySelectorAll('main table').forEach(t=>{
    if(t.closest('#rep')||!t.rows.length||t.rows[0].cells[0].tagName!=='TH')return;
    t.classList.add('rt');const hs=[...t.rows[0].cells].map(c=>c.textContent.trim());
    [...t.rows].slice(1).forEach(r=>{if(r.cells.length===hs.length)[...r.cells].forEach((c,i)=>c.dataset.l=hs[i])});
  });
}
function fit(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}
const DEV=localStorage.getItem('devtag')||(()=>{const t=Math.random().toString(36).slice(2,5);localStorage.setItem('devtag',t);return t})();
const uid=(p,n)=>p+String(n).padStart(4,'0')+'-'+DEV;
let lastN=0,lastK=0;
const nextN=()=>(lastN=Math.max(lastN,...notices.map(n=>n.n))+1);
const nextK=()=>(lastK=Math.max(+lastK||0,...purchases.map(p=>+p.k||0))+1);
async function addNotice(o){
  const n=nextN(),d={n,ref:ref(n),status:'',...o};if(!d.prio)d.prio=autoPrio(d.dept,d.details);
  const id=uid('n',n);
  notices.push({id,...d});
  await db.collection('notices').doc(id).set(d);
  return {id,...d};
}
/* ===== ترحيل يعمل مرة واحدة: توحيد أسماء الأماكن على القايمة الرسمية (معتمد ٣٠/١٢/٢٠٢٦) =====
   بيشتغل تلقائي بعد تحميل البيانات، مرة واحدة بس (علامة settings.migr.places)، وبيتحقق قبل كل تعديل.
   مفيش أي شاشة ليه: المدير بيفتح البرنامج عادي وبيلاقي رسالة «تم توحيد أسماء الأماكن». */
const PMAP_VER=1;
const PMAP_FIX=[
 ['الدور الأرضي','الطواريء','الدور الأرضي','الطوارئ'],
 ['الدور الأرضي','الصيدالية','الدور الأرضي','الصيدلية'],
 ['الدور الأرضي','الريسبشن 1','الدور الأرضي','ريسبشن'],
 ['الدور الأرضي','الريسبشن 2','الدور الأرضي','ريسبشن'],
 ['الدور الأرضي','الريسبشن 3','الدور الأرضي','ريسبشن'],
 ['الدور الأول','حسابات مرضى','الدور الأول','غرفة الحسابات'],
 ['الدور الأول','ريسبشن العيادات','الدور الأول','ريسبشن العيادات والطرقة'],
 ['الدور الأول','غرف نواب','الدور الأول','غرفة نواب 1'],
 ['الدور الثاني','استراحه الدور الثاني','الدور الثاني','طرقة واستراحة الدور الثاني'],
 ['الدور الثاني','استراحه العمليات','الدور الثاني','استراحة أطباء العمليات'],
 ['الدور الثاني','تحضير وافاقه','الدور الثاني','تحضير وإفاقة عمليات'],
 ['الدور الثاني','مخزن ادوية فرعي','الدور الثاني','مخزن الأدوية']];
const PMAP_CODE={
 'EP-01':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'EP-02':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'EP-03':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'EP-04':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'EP-07':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'FA-01':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'GEN-01':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'GEN-02':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'LT-56':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'LT-57':['الدور الأرضي','غرفة الكهرباء والمولدات'],
 'FP-01':['الدور الأرضي','غرفة المضخات والخزانات'],
 'FP-02':['الدور الأرضي','غرفة المضخات والخزانات'],
 'TK-01':['الدور الأرضي','غرفة المضخات والخزانات'],
 'TK-02':['الدور الأرضي','غرفة المضخات والخزانات'],
 'TK-03':['الدور الأرضي','غرفة المضخات والخزانات'],
 'PUMP-01':['الدور الأرضي','غرفة المضخات والخزانات'],
 'PUMP-02':['الدور الأرضي','غرفة المضخات والخزانات'],
 'CB-23':['الدور الأرضي','غرفة المضخات والخزانات'],
 'CB-24':['الدور الأرضي','غرفة المضخات والخزانات'],
 'GAS-01':['الدور الأرضي','محطة الغازات الطبية'],
 'LIFT-01':['الدور الأرضي','المصعد'],
 'LT-55':['الدور الأرضي','المصعد'],
 'EP-05':['الدور الأول','لوحة كهرباء – الدور الأول'],'EP-08':['الدور الأول','لوحة كهرباء – الدور الأول'],
 'EP-06':['الدور الثاني','لوحة كهرباء – الدور الثاني'],'EP-09':['الدور الثاني','لوحة كهرباء – الدور الثاني'],'EP-10':['الدور الثاني','لوحة كهرباء – الدور الثاني'] };
const PMAP_NEW=[
 ['الدور الأرضي','غرفة الكهرباء والمولدات'],
 ['الدور الأرضي','غرفة المضخات والخزانات'],
 ['الدور الأرضي','محطة الغازات الطبية'],
 ['الدور الأرضي','المصعد'],
 ['الدور الأول','لوحة كهرباء – الدور الأول'],
 ['الدور الثاني','لوحة كهرباء – الدور الثاني'],
 ['الدور الأول','غرفة 100'],
 ['الدور الأول','حمام 100'],
 ['الدور الأول','مكتب مديرة الفندقة'] ];
const PMAP_DEL=[["الدور الثاني","عام"],["الدور الثاني","الدور الأرضي"]];
let pmapBusy=false;
/* مفتاح المكان محلي (مش معتمد على ملفات الأصول التانية) */
const pmapNK=s=>String(s==null?'':s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\sـ]/g,'');
const pmapKey=(f,p)=>pmapNK(typeof fixFloor==='function'?fixFloor(f):f)+'|'+pmapNK(String(p==null?'':p).replace(/\(.*?\)/g,'').replace(/غرف[ةه]?/g,'').replace(/[\s\-–_]+/g,'')).replace(/ه/g,'');
async function pmapRun(){
  if(pmapBusy||window.ROLE!=='admin')return;
  if(!db||!assets.length)return;
  if(!((settings.locations||{}).rows||[]).length)return;      /* ميفضلش يكتب قايمة بديلة من الكود */
  if(+((settings.migr||{}).places||0)>=PMAP_VER)return;
  pmapBusy=true;
  try{
    const rows=locRows().slice(),have=new Set(rows.map(x=>pmapKey(x.f,x.r))),mv=[];
    assets.forEach(a=>{
      const c=PMAP_CODE[String(a.code||'').trim()];
      let t=c?{f:c[0],r:c[1]}:null;
      if(!t){const hit=PMAP_FIX.find(x=>pmapKey(x[0],x[1])===pmapKey(a.f,a.r));if(hit)t={f:hit[2],r:hit[3]}}
      if(!t)return;
      const loc=t.f+' – '+t.r;
      if(String(a.loc||'')===loc&&fixFloor(a.f)===t.f&&String(a.r||'')===t.r)return;
      mv.push({id:a.id,f:t.f,r:t.r,loc});
    });
    const adds=[];PMAP_NEW.forEach(([f,r])=>{if(!have.has(pmapKey(f,r))){adds.push({b:LOC_B,f,d:'',r});have.add(pmapKey(f,r))}});
    const del=new Set(PMAP_DEL.map(([f,r])=>pmapKey(f,r)));
    const keep=[...rows,...adds].filter(x=>!del.has(pmapKey(x.f,x.r)));
    if(mv.length)for(let i=0;i<mv.length;i+=15)await Promise.all(mv.slice(i,i+15).map(x=>db.collection('assets').doc(x.id).update({f:x.f,r:x.r,loc:x.loc,b:LOC_B})));
    if(keep.length!==rows.length)await saveSet('locations',{rows:keep});
    await saveSet('migr',{...(settings.migr||{}),places:PMAP_VER});
    if(mv.length||keep.length!==rows.length){if(typeof plSel!=='undefined')plSel='';toast('تم توحيد أسماء الأماكن ✓ ('+mv.length+' حركة، '+adds.length+' مكان جديد)');renderSoon()}
  }catch(e){console.warn('pmap',e)}
  pmapBusy=false;
}

/* ===== ترحيل مرة واحدة: تصحيح محتويات الأماكن (ملاحظات المستخدم ٣٠/١٢/٢٠٢٦) =====
   بيشتغل تلقائي بعد تحميل البيانات، مرة واحدة بس (settings.migr.assets)، للمدير، وبيتحقق من وجود كل أصل قبل ما يلمسه. */
const AMAP_VER=1;
const AMAP_DEL=['LT-55','SK-39','SK-38','LT-56','LT-57','GEN-02','CB-23','CB-24','FR-22','CB-22','DR-82','DR-83','DR-84','DR-85',
 'TV-19','FR-18','CT-60','CT-61','BD-27','SF-18','CH-18',
 'TB-38','SK-22','FX-22','CT-59','TL-17','CH-21','EF-17','WH-17',
 'BD-25','CH-17','SF-17','CT-57','CT-58',
 'SK-23','FX-24','SH-18','CT-62','WH-18','EF-18','TL-18',
 'FX-23','BD-29','BD-30','WN-25','SH-26','WH-24','SH-25','WH-23','SH-21','SH-22'];
const AMAP_REN=[['CH-25','كنب فوتيه جلد','كنب'],['BD-01','سرير كشف','سرير'],['BD-03','سرير كشف','سرير'],['BD-05','سرير كشف','سرير'],['BD-07','سرير كشف','سرير']];
const AMAP_ADD=[['الدور الأرضي','الخزنة','مروحة','أخرى','فردي',0],
 ['الدور الأرضي','الخزنة','كرسي جلد','كرسي','مجموعة',1],
 ['الدور الأرضي','الصيدلية','مكتب بمشتملاته','مكتب','مجموعة',1],
 ['الدور الأول','السجلات الطبية','مكتب بمشتملاته','مكتب','مجموعة',1],
 ['الدور الأول','حمام غرفة الحسابات','شفاط','شفاط','فردي',0],
 ['الدور الأول','حمام غرفة الحسابات','دش','دش','مجموعة',1],
 ['الدور الأول','حمام غرفة الحسابات','قاعدة','قاعدة','مجموعة',1],
 ['الدور الأول','حمام غرفة الحسابات','سخان','سخان مياه','فردي',0],
 ['الدور الأول','حمام غرفة الحسابات','ستارة واتر بروف سحب','ستارة','مجموعة',1]];
let amapBusy=false;
const amapKey=s=>pmapNK(String(s==null?'':s)).replace(/\s+/g,'');
async function amapRun(){
  if(amapBusy||window.ROLE!=='admin')return;
  if(!db||!assets.length)return;
  if(!((settings.locations||{}).rows||[]).length)return;
  if(+((settings.migr||{}).assets||0)>=AMAP_VER)return;
  amapBusy=true;
  const log={del:[],ren:[],add:[]};
  try{
    /* ١) حذف أصول بأكوادها */
    for(const code of AMAP_DEL){
      const a=assets.find(x=>String(x.code||'').trim().toUpperCase()===code);
      if(!a)continue;
      await db.collection('assets').doc(a.id).delete();
      assets=assets.filter(x=>x.id!==a.id);log.del.push(code);
    }
    /* ٢) إعادة تسمية / تغيير نوع */
    for(const [code,name,type] of AMAP_REN){
      const a=assets.find(x=>String(x.code||'').trim().toUpperCase()===code);
      if(!a)continue;
      const p={name};if(type)p.type=type;
      await db.collection('assets').doc(a.id).update(p);Object.assign(a,p);log.ren.push(code+'→'+name);
    }
    /* ٣) إضافة أصول جديدة */
    const mk=(f,place,name,type,mode,qty)=>{
      const sn=locSnap(f,place),ff=sn?sn.f:fixFloor(f),rr=sn?sn.r:place;
      const code=nextCodes(type,1)[0],id='as_'+code;
      const o={code,name,type,mode,qty:mode==='مجموعة'?(qty||1):0,qtyFix:0,qtyDead:0,loc:ff+' – '+rr,f:ff,r:rr,b:(sn&&sn.b)||LOC_B,
        cap:0,capu:'',brand:'',model:'',inst:'',life:'',value:0,notes:'',src:'تصحيح محتويات ٣٠/١٢'};
      assets.push({id,...o});return{id,o};
    };
    const adds=[];
    AMAP_ADD.forEach(([f,place,name,type,mode,qty])=>{
      const sn=locSnap(f,place),ff=sn?sn.f:fixFloor(f),rr=sn?sn.r:place;
      if(assets.some(a=>fixFloor(a.f)===ff&&String(a.r||'')===rr&&amapKey(a.name)===amapKey(name)))return;
      adds.push(mk(f,place,name,type,mode,qty));
    });
    /* ٤) كشاف 32 وات لكل الحمامات */
    locRows().forEach(x=>{
      if(!/حمام/.test(String(x.r||'')))return;
      if(assets.some(a=>fixFloor(a.f)===fixFloor(x.f)&&String(a.r||'')===String(x.r)&&/كشاف\s*32/.test(String(a.name||''))))return;
      adds.push(mk(x.f,x.r,'كشاف 32 وات','كشاف','مجموعة',1));
    });
    for(let i=0;i<adds.length;i+=15)await Promise.all(adds.slice(i,i+15).map(x=>db.collection('assets').doc(x.id).set(x.o)));
    log.add=adds.map(x=>x.o.code);
    await saveSet('migr',{...(settings.migr||{}),assets:AMAP_VER});
    if(log.del.length||log.add.length||log.ren.length){
      toast('تم تصحيح محتويات الأماكن ✓ (حذف '+log.del.length+' · إضافة '+log.add.length+' · تعديل '+log.ren.length+')');
      renderSoon();
    }
  }catch(e){console.warn('amap',e)}
  amapBusy=false;
}

/* ===== ترحيل مرة واحدة: قرارات المستخدم ٣٠/١٢/٢٠٢٦ على بنود صفحة المكان =====
   بيشتغل تلقائي بعد تحميل البيانات، مرة واحدة (settings.migr.assets2)، للمدير، ومش بيلمس اللي اتعمل في v146. */
const AMAP2_VER=1;
const AMAP2_DEL=['BD-28','BD-26','BD-30','SH-17','DK-06'];
let amap2Busy=false;
async function amap2Run(){
  if(amap2Busy||window.ROLE!=='admin')return;
  if(!db||!assets.length)return;
  if(!((settings.locations||{}).rows||[]).length)return;
  if(+((settings.migr||{}).assets2||0)>=AMAP2_VER)return;
  amap2Busy=true;const del=[];
  try{
    for(const code of AMAP2_DEL){
      const a=assets.find(x=>String(x.code||'').trim().toUpperCase()===code);
      if(!a)continue;
      await db.collection('assets').doc(a.id).delete();
      assets=assets.filter(x=>x.id!==a.id);del.push(code);
    }
    await saveSet('migr',{...(settings.migr||{}),assets2:AMAP2_VER});
    if(del.length){toast('تم تطبيق قرارات صفحة المكان ✓ (حذف '+del.length+')');renderSoon()}
  }catch(e){console.warn('amap2',e)}
  amap2Busy=false;
}
