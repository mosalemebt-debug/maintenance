/* رابط الإبلاغ العام – صفحة المشرفين (من غير تسجيل دخول ومن غير كود) */
const AREAS = [["الدور الثاني", ["غرفة 201", "غرفة 202", "غرفة 203", "غرفة 204", "غرفة 205", "غرفة 206", "غرفة 207", "غرفة 208", "غرفة 209", "غرفة 210", "الحضانة", "غرفة النفايات – الدور الثاني", "الكافتيريا", "العمليات", "مخزن أدوية فرعي – الدور الثاني"]], ["الدور الأول", ["عيادة 1", "عيادة 2", "عيادة 3", "السجلات الطبية", "عيادة 5", "غرفة الدعم الطبي", "حمام رجالي – الدور الأول", "حمام حريمي – الدور الأول", "غرفة 100 (حسابات المرضى)", "غرفة 101", "غرفة 102", "غرفة 103", "غرفة 104", "غرفة 105", "غرفة 106", "غرفة 107", "غرفة 108", "غرفة نواب 1", "غرفة نواب 2", "مكتب مديرة الفندقة", "مخزن أدوية رئيسي"]], ["الدور الأرضي", ["الريسيبشن", "مكتب مدير المستشفى", "الخزن", "غرفة طوارئ", "غرفة IT", "معمل التحليل", "معمل الذكورة", "التعقيم", "الصيدلية", "المطبخ", "المغسلة", "حمام رجالي – الأرضي", "حمام حريمي – الأرضي"]]];
const $ = s => document.querySelector(s);
const ymd = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hhm = d => String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
const COOL = 45*1000;   /* ثانية واحدة على الأقل بين كل بلاغين من نفس الموبايل */

/* الدور والمكان من قائمة البرنامج نفسها */
const fl = $('#f_floor'), dlLoc = $('#dl_loc');
AREAS.forEach(([f]) => { const o = document.createElement('option'); o.textContent = f; fl.appendChild(o); });
function fillLoc(){
  const row = AREAS.find(x => x[0] === fl.value);
  dlLoc.innerHTML = row ? row[1].map(a => '<option>' + a.replace(/"/g,'') + '</option>').join('') : '';
}
fl.onchange = fillLoc; fillLoc();

/* الصورة: تتصغّر قبل الإرسال (نفس حدود البرنامج: ٣٠٠ كيلوبايت) */
const ATT_MAX = 300*1024;
let photo = '';
const ph = $('#ph'), fin = $('#f_photo');
ph.onclick = () => fin.click();
function read(f){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(f); }); }
async function shrink(f){
  const bmp = await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=URL.createObjectURL(f); });
  const maxW = 1200, sc = Math.min(1, maxW/Math.max(bmp.width,bmp.height));
  const cv = document.createElement('canvas'); cv.width=Math.round(bmp.width*sc); cv.height=Math.round(bmp.height*sc);
  cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);
  let q=0.8, url=cv.toDataURL('image/jpeg',q);
  while(url.length*0.75 > ATT_MAX && q > 0.3){ q -= 0.1; url = cv.toDataURL('image/jpeg',q); }
  return url;
}
fin.onchange = async () => {
  const f = fin.files && fin.files[0]; if(!f) return;
  ph.textContent = 'جاري تجهيز الصورة…';
  try{
    photo = await shrink(f);
    ph.innerHTML = '<img src="'+photo+'" alt=""><div class="msg">اضغط لتغيير الصورة</div>';
  }catch(e){ photo=''; ph.innerHTML = '📷 اضغط لتصوير العطل'; err('تعذر قراءة الصورة، جرّب تاني أو ابعت بدون صورة'); }
};

/* فايربيز: بيتحمّل عند الإرسال بس، عشان الصفحة تفتح بسرعة على الموبايل */
let FB = null;
async function fb(){
  if(FB) return FB;
  const [a,f] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')
  ]);
  const app = a.initializeApp(window.FIREBASE_CONFIG);
  FB = { db: f.getFirestore(app), f };
  return FB;
}

/* تنبيه على موبايل الصيانة لما يوصل بلاغ — عبر Cloudflare Worker، والتوكن جوه Cloudflare مش هنا */
const NOTIFY_URL = 'https://maint-notify.mosalem-ebt.workers.dev/';
const NOTIFY_CHATS = ['6766941744'];   /* زوّد هنا رقم أي حد تاني بيعمل /start للبوت */
function notifyNew(){
  try{
    fetch(NOTIFY_URL, {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({ text:'بلاغ جديد في برنامج الصيانة', chat_ids:NOTIFY_CHATS }),
      keepalive:true
    }).catch(function(){});
  }catch(e){}
}

/* بصمة الموبايل: بتستخدم في منع الإرسال المتكرر من نفس الجهاز */
function did(){
  let v = ''; try{ v = localStorage.getItem('devid')||'' }catch(e){}
  if(!v){ v = 'd'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); try{ localStorage.setItem('devid',v) }catch(e){} }
  return v;
}
function err(m){ const e=$('#err'); e.textContent=m; e.style.display='block'; }
function clearErr(){ $('#err').style.display='none'; }

$('#frm').onsubmit = async ev => {
  ev.preventDefault(); clearErr();
  const v = id => ($(id).value||'').trim();
  const o = { dept:v('#f_dept'), floor:v('#f_floor'), loc:v('#f_loc'), dev:v('#f_dev'), details:v('#f_details'), reporter:v('#f_reporter') };
  if(o.dept.length < 2) return err('اكتب القسم.');
  if(o.details.length < 5) return err('اكتب وصف العطل.');
  if(o.reporter.length < 2) return err('اكتب اسمك.');
  let last = 0; try{ last = +(localStorage.getItem('repAt')||0) }catch(e){}
  if(Date.now() - last < COOL){ const s = Math.ceil((COOL-(Date.now()-last))/1000); return err('لسه باعت بلاغ من شوية. استنى '+s+' ثانية قبل ما تبعت تاني.'); }
  const b = $('#send'); b.disabled = true; const old = b.textContent; b.textContent = 'جاري الإرسال…'; $('#stat').textContent='';
  try{
    /* الخانة المخفية: البوتات بس اللي بتملاها، فبنقفل الإرسال من غير ما نزعّج اللي باعت */
    if(v('#f_web')){ $('#frm').style.display='none'; $('#done').style.display='block'; window.scrollTo(0,0); return; }
    const { db, f } = await fb();
    const now = new Date();
    await f.addDoc(f.collection(db,'publicReports'), {
      dept:o.dept, floor:o.floor, loc:o.loc, dev:o.dev, details:o.details, reporter:o.reporter,
      photo:photo||'', date:ymd(now), time:hhm(now), createdAt:f.serverTimestamp(), did:did(),
      ua:String(navigator.userAgent||'').slice(0,120), imported:false
    });
    try{ localStorage.setItem('repAt', String(Date.now())) }catch(e){}
    notifyNew();
    $('#frm').style.display='none'; $('#done').style.display='block'; window.scrollTo(0,0);
  }catch(e){
    const m = String(e && e.code || e && e.message || e);
    err(/permission|denied/i.test(m) ? 'الإرسال مقفول دلوقتي – كلّم الصيانة.' : 'تعذر الإرسال – اتأكد من النت وجرّب تاني.');
    console.warn(e);
  }finally{ b.disabled=false; b.textContent=old; }
};

$('#again').onclick = () => {
  photo=''; fin.value=''; ph.innerHTML='📷 اضغط لتصوير العطل';
  ['#f_dept','#f_loc','#f_dev','#f_details','#f_reporter'].forEach(s=>$(s).value='');
  $('#done').style.display='none'; $('#frm').style.display='block'; clearErr(); window.scrollTo(0,0);
};
