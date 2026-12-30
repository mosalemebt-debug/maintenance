/* إدارة المستخدمين والصلاحيات (للمدير فقط) */
/* لكل صفحة: [المفتاح, الاسم, مجموعات القراءة, مجموعات الكتابة]
   الصلاحية: none (مخفية) / view (عرض فقط) / edit (عرض وتعديل).
   الصفحات اللي ملهاش مجموعات كتابة (المتابعة، التقارير...) عرض فقط دايماً. */
const PAGES=[
  ['daily','المتابعة اليومية',['notices','purchases','rounds','assets'],[]],
  ['att','الحضور والانصراف',['attendance'],['attendance']],
  ['atttech','حضور الفني',['attendance'],['attendance']],
  ['round','المرور اليومي',['rounds','notices'],['rounds','notices']],
  ['notices','الصيانة العلاجية',['notices','purchases','assets'],['notices','purchases']],
  ['jobsheets','JobSheet',['jobsheets','notices','assets'],['jobsheets']],
  ['purch','طلبات الشراء',['purchases','notices'],['purchases']],
  ['adash','لوحة الأصول',['assets'],[]],
  ['assets','سجل الأصول',['assets','assetLog','notices','purchases','stock','jobsheets'],['assets','assetLog','notices']],
  ['acassets','أصول التكييف',['assets'],['assets']],
  ['stock','المخزن',['stock','purchases','assets'],['stock','purchases','settings']],
  ['reports','التقارير',['notices','purchases','rounds','jobsheets','assets'],[]],
  ['pmplan','خطة المرافق',[],[]],
  ['pm','الخطة الوقائية',['tasks','taskRuns','readings','assets','notices','gasLog'],['tasks','taskRuns','readings','gasLog']],
  ['vendors','الشركات والعقود',['vendors','jobsheets','tasks','purchases'],['vendors']],
  ['emerg','بطاقات الطوارئ',['assets','notices','tasks','vendors'],[]],
  ['kpi','مؤشرات الأداء الشهرية',['notices','tasks','taskRuns','purchases','jobsheets','readings'],['kpiSnap']],
  ['pdocs','إصدارات الخطة',['pmDocs','tasks'],['pmDocs']],
  ['audit','سجل التعديلات',['auditLog'],[]]
];
const LV={none:'بدون',view:'عرض فقط',edit:'عرض وتعديل'};
const pgOf=k=>PAGES.find(p=>p[0]===k);
/* مستوى المستخدم الحالي في صفحة */
function level(k){
  if(window.ROLE==='admin')return 'edit';
  if(window.ROLE!=='custom')return 'none';
  const p=pgOf(k);if(!p)return 'none';
  const P=(window.PERMS||{}).pages||{};
  let v=P[k]||'none';
  /* توافق: مين كان ماخد صلاحية «حضور الفني» بس، بيفتحله «الحضور والانصراف» (نفس الصفحة) */
  if(k==='att'&&v==='none'&&P.atttech&&P.atttech!=='none')v=P.atttech;
  /* توافق: صفحات الأصول القديمة (لوحة الأصول / أصول التكييف) بقت جوه تاب «الأصول» */
  if(k==='assets'&&v==='none')v=(P.adash&&P.adash!=='none')?P.adash:((P.acassets&&P.acassets!=='none')?P.acassets:'none');
  return v==='edit'&&!p[3].length?'view':v;
}
const canView=k=>window.ROLE==='admin'?true:level(k)!=='none';
const isRO=k=>{const p=pgOf(k);return window.ROLE==='custom'&&!!p&&p[3].length>0&&level(k)!=='edit'};
function firstTab(){const p=PAGES.find(x=>canView(x[0]));return p?p[0]:'noaccess'}
const canRead=c=>window.ROLE!=='custom'||c==='settings'||((window.PERMS||{}).r||[]).includes(c);
const canWrite=c=>window.ROLE!=='custom'||c==='auditLog'||((window.PERMS||{}).w||[]).includes(c);
/* اشتراك في مجموعة بيانات (المستخدم المخصص يشترك فقط في اللي يقدر يقراه) */
function sub(name,cb){if(!canRead(name))return;return db.collection(name).onSnapshot(cb)}
function vNoAccess(){return '<div class="card s-bad">الحساب ده مفيهوش صلاحية على أي صفحة. كلّم المدير.</div>'}
/* حساب مجموعات القراءة والكتابة من اختيارات الصفحات (بتتخزن في وثيقة المستخدم وقواعد Firestore بتقرأها) */
function calcRW(pages){
  const r=new Set(['settings']),w=new Set();
  PAGES.forEach(([k,,pr,pw])=>{const v=pages[k]||'none';if(v==='none')return;pr.forEach(c=>r.add(c));if(v==='edit')pw.forEach(c=>{w.add(c);r.add(c)})});
  return{r:[...r],w:[...w]};
}

/* ---------- واجهة المدير ---------- */
let usersList=[];
let UF={email:'',name:'',pw:'',type:'custom',pages:{},editing:false};
const uSet=(k,v)=>{UF[k]=v};
const uPg=(k,v)=>{UF.pages[k]=v};
function uType(v){UF.type=v;render()}
function uPreset(l){PAGES.forEach(([k,,,w])=>{UF.pages[k]=k==='audit'?'none':l==='none'?'none':(l==='edit'&&w.length?'edit':'view')});render()}
function uNew(){UF={email:'',name:'',pw:'',type:'custom',pages:{},editing:false};render()}
function uEdit(email){
  const u=usersList.find(x=>x.id===email);if(!u)return;
  UF={email:u.email||email,name:u.name||'',pw:'',type:u.role==='entry'?'entry':'custom',pages:{...(u.pages||{})},editing:true};
  render();window.scrollTo(0,0);
}
const U_ERR={'auth/email-already-in-use':'الإيميل ده مسجّل قبل كده','auth/invalid-email':'صيغة الإيميل غلط','auth/weak-password':'كلمة المرور ضعيفة (6 حروف على الأقل)','auth/network-request-failed':'مفيش اتصال بالإنترنت','auth/too-many-requests':'محاولات كتير، استنى شوية','auth/operation-not-allowed':'فعّل Email/Password من Firebase ← Authentication'};
async function uSave(){
  const email=String(UF.email||'').trim().toLowerCase(),name=String(UF.name||'').trim();
  if(!/^[^\s'"<>]+@[^\s'"<>]+\.[^\s'"<>]+$/.test(email)){alert('اكتب إيميل صحيح');return}
  if(window.isAdminEmail&&window.isAdminEmail(email)){alert('ده إيميل المدير، مش محتاج صلاحيات');return}
  if(!UF.editing){
    if(String(UF.pw||'').length<6){alert('كلمة المرور لازم 6 حروف على الأقل');return}
    if(!navigator.onLine){alert('إنشاء مستخدم جديد محتاج إنترنت');return}
    try{await window.fbAdmin.createUser(email,UF.pw)}
    catch(e){
      if(e&&e.code==='auth/email-already-in-use'){if(!confirm('الحساب ده موجود بالفعل في Firebase. أحفظ له الصلاحيات بس (من غير تغيير كلمة المرور)؟'))return}
      else{alert(U_ERR[e&&e.code]||('تعذر إنشاء المستخدم: '+(e&&e.message||e)));return}
    }
  }
  const old=usersList.find(x=>x.id===email)||{};
  const pages={};if(UF.type==='custom')PAGES.forEach(([k])=>{const v=UF.pages[k]||'none';if(v!=='none')pages[k]=v});
  const rw=UF.type==='custom'?calcRW(pages):{r:[],w:[]};
  await db.collection('users').doc(email).set({email,name,role:UF.type,pages,r:rw.r,w:rw.w,disabled:!!old.disabled,created:old.created||new Date().toISOString(),updated:new Date().toISOString(),by:window.USER_EMAIL||''});
  toast(UF.editing?'تم حفظ الصلاحيات ✓':'تمت إضافة المستخدم ✓');
  UF={email:'',name:'',pw:'',type:'custom',pages:{},editing:false};render();
}
async function uToggle(email){
  const u=usersList.find(x=>x.id===email);if(!u)return;
  if(!confirm((u.disabled?'تفعيل ':'إيقاف ')+email+'؟'))return;
  await db.collection('users').doc(email).set({...u,id:undefined,disabled:!u.disabled,updated:new Date().toISOString()});
}
async function uReset(email){
  if(!confirm('نبعت لـ '+email+' رابط لتغيير كلمة المرور؟'))return;
  try{await window.fbAdmin.resetPw(email);toast('تم إرسال الرابط على الإيميل ✓')}catch(e){alert(U_ERR[e&&e.code]||'تعذر الإرسال')}
}
async function uDel(email){
  if(!confirm('حذف صلاحيات '+email+'؟\nهيتشال وصوله للبيانات فوراً. (الحساب نفسه بيفضل في Firebase Authentication وتقدر تمسحه من هناك).'))return;
  await db.collection('users').doc(email).delete();
}
function uSummary(u){
  if(u.role==='entry')return 'مرور يومي، إخطار جديد، طلب شراء (يرسل للوارد)';
  const s=PAGES.filter(p=>(u.pages||{})[p[0]]).map(p=>p[1]+(u.pages[p[0]]==='edit'?' ✎':' 👁'));
  return s.length?s.join('، '):'لا يوجد';
}
function vUsers(){
  if(window.ROLE!=='admin')return '<div class="card s-bad">الصفحة دي للمدير فقط.</div>';
  const ed=UF.editing;
  const grid=UF.type==='custom'?`<div class="fbar"><span class="msg">اختيار سريع:</span><button class="btn sm alt" onclick="uPreset('none')">مسح الكل</button><button class="btn sm alt" onclick="uPreset('view')">عرض فقط للكل</button><button class="btn sm alt" onclick="uPreset('edit')">عرض وتعديل للكل</button></div>
  <div class="wrap"><table><tr><th>الصفحة</th><th>الصلاحية</th></tr>${PAGES.map(([k,n,,w])=>`<tr><td>${n}</td><td><select onchange="uPg('${k}',this.value)">${['none','view',...(w.length?['edit']:[])].map(v=>`<option value="${v}" ${(UF.pages[k]||'none')===v?'selected':''}>${LV[v]}</option>`).join('')}</select></td></tr>`).join('')}</table></div>`
    :'<div class="msg">مدخل البيانات بيشوف «مرور يومي، إخطار جديد، طلب شراء» بس، وكل اللي بيدخله بيروح «صندوق الوارد» وبيتحول لإخطارات لما تفتح البرنامج.</div>';
  const form=`<div class="card"><b>${ed?'تعديل صلاحيات: '+esc(UF.email):'إضافة مستخدم جديد'}</b>
  <div class="row"><label>الاسم<input data-keep="1" value="${esc(UF.name)}" oninput="uSet('name',this.value)"></label>
  <label>الإيميل<input data-keep="1" dir="ltr" type="email" ${ed?'disabled':''} value="${esc(UF.email)}" oninput="uSet('email',this.value)"></label>
  ${ed?'':`<label>كلمة المرور (6 حروف+)<input data-keep="1" dir="ltr" type="text" autocomplete="off" value="${esc(UF.pw)}" oninput="uSet('pw',this.value)"></label>`}
  <label>نوع المستخدم<select onchange="uType(this.value)"><option value="custom" ${UF.type==='custom'?'selected':''}>مستخدم بصلاحيات محددة</option><option value="entry" ${UF.type==='entry'?'selected':''}>مدخل بيانات (بدون تقارير)</option></select></label>
  <button class="btn" onclick="uSave()">${ed?'حفظ الصلاحيات':'إنشاء المستخدم'}</button>${ed?'<button class="btn alt" onclick="uNew()">إلغاء</button>':''}</div>${grid}</div>`;
  const rows=[...usersList].sort((a,b)=>String(a.email).localeCompare(String(b.email)));
  const list=`<div class="card wrap"><table><tr>${['الاسم','الإيميل','النوع','الصفحات','الحالة','إجراءات'].map(x=>`<th>${x}</th>`).join('')}</tr>
  ${rows.map(u=>`<tr><td>${esc(u.name||'')}</td><td class="l" dir="ltr">${esc(u.email||u.id)}</td><td>${u.role==='entry'?'مدخل بيانات':'صلاحيات محددة'}</td><td class="l">${esc(uSummary(u))}</td><td class="${u.disabled?'s-bad':'s-ok'}">${u.disabled?'موقوف':'نشط'}</td>
  <td><button class="btn sm alt" onclick="uEdit('${esc(u.id)}')">تعديل</button> <button class="btn sm alt" onclick="uToggle('${esc(u.id)}')">${u.disabled?'تفعيل':'إيقاف'}</button> <button class="btn sm alt" onclick="uReset('${esc(u.id)}')">رابط كلمة مرور</button> <button class="btn sm alt" onclick="uDel('${esc(u.id)}')">حذف</button></td></tr>`).join('')||'<tr><td colspan="6">لا يوجد مستخدمين بعد.</td></tr>'}</table></div>`;
  return form+list;
}
