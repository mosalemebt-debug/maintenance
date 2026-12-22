/* الاتصال والمزامنة وتسجيل الـService Worker */
/* ---------- الاتصال والمزامنة ---------- */
window.SAVE_FAILS=[];   /* تغييرات فشل حفظها على الخادم: {col,id,op,data,code,at} */
function sfBar(){
  let b=document.getElementById('sfbar');
  const n=(window.SAVE_FAILS||[]).length;
  if(!n){if(b)b.remove();return}
  if(!b){
    b=document.createElement('div');b.id='sfbar';
    b.style.cssText='position:fixed;inset-inline:0;top:0;z-index:9998;background:#b42318;color:#fff;padding:7px 10px;font-size:12px;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;direction:rtl;box-shadow:0 2px 8px rgba(0,0,0,.3)';
    document.body.appendChild(b);
  }
  const last=window.SAVE_FAILS[n-1]||{};
  b.innerHTML='<b>⚠ '+n+' تغيير لسه مااتحفظش على الخادم</b>'
    +'<span style="opacity:.9">آخر خطأ: '+esc(String(last.code||'—'))+(last.col?' · '+esc(last.col):'')+'</span>'
    +'<button onclick="sfRetry()" style="background:#fff;color:#b42318;border:0;border-radius:6px;padding:3px 10px;font:inherit;cursor:pointer">إعادة المحاولة</button>'
    +'<button onclick="sfClear()" style="background:rgba(255,255,255,.2);color:#fff;border:1px solid rgba(255,255,255,.6);border-radius:6px;padding:3px 10px;font:inherit;cursor:pointer">إخفاء</button>';
}

function nuBar(){
  let b=document.getElementById('nubar');
  if(!window.NO_USERDOC){if(b)b.remove();return}
  if(b)return;
  b=document.createElement('div');b.id='nubar';
  b.style.cssText='position:fixed;inset-inline:0;bottom:0;z-index:9997;background:#b7791f;color:#fff;padding:6px 10px;font-size:12px;text-align:center;direction:rtl';
  b.textContent='⚠ الحساب ده مش متسجل في شاشة «المستخدمين»، فمفيش له صلاحيات — أي حفظ منه هيترفض. المدير يضيفه من شاشة المستخدمين.';
  document.body.appendChild(b);
}
window.nuBar=nuBar;
window.sfBar=sfBar;
async function sfRetry(){
  const list=(window.SAVE_FAILS||[]).slice();if(!list.length)return;
  const left=[];
  for(const f of list){
    if(!f.col||!f.id||!f.op){left.push(f);continue}
    try{await db.collection(f.col).doc(f.id)[f.op](f.data)}catch(e){f.code=(e&&e.code)||String(e);left.push(f)}
  }
  window.SAVE_FAILS=left;
  toast(left.length?'لسه فيه '+left.length+' تغيير مش قادر يتحفظ':'تم حفظ كل التغييرات ✓');
  sfBar();syncUI();
}
window.sfRetry=sfRetry;
function sfClear(){
  if(!(window.SAVE_FAILS||[]).length)return;
  if(!confirm('إخفاء التغييرات اللي مااتحفظتش؟ (مش هتتحفظ على الخادم، بس هتفضل على الجهاز لحد ما تقفل البرنامج)'))return;
  window.SAVE_FAILS=[];sfBar();syncUI();
}
window.sfClear=sfClear;
function syncUI(){
  const e=document.getElementById('net');
  const off=!navigator.onLine,p=window._pend||0,f=(window.SAVE_FAILS||[]).length;
  if(e){
    let t;
    if(f)t='🔴 '+f+' تغيير مااتحفظش';
    else if(off)t='🔴 غير متصل – شغلك بيتحفظ على الجهاز'+(p?' ('+p+' بانتظار الرفع)':'');
    else if(p)t='🟡 جاري رفع '+p+' تغيير...';
    else if(window._fcAll)t='🟡 جاري الاتصال بالخادم...';
    else t='🟢 متصل ومتزامن';
    e.textContent=t;
  }
  sfBar();nuBar();
  if((window._lastP||0)>0&&p===0&&!off&&!f)toast('تمت مزامنة كل التغييرات ✓');
  window._lastP=p;
}
window.syncUI=syncUI;
window.syncFail=(e,col,id,op,data)=>{
  const code=(e&&e.code)||String((e&&e.message)||e||'');
  (window.SAVE_FAILS=window.SAVE_FAILS||[]).push({col:col||'',id:id||'',op:op||'',data:data||null,code,at:new Date().toISOString()});
  toast('تعذر حفظ التغيير على الخادم'+(code?' ('+code+')':'')+' — التغيير مش على السيرفر');
  syncUI();
};
window.addEventListener('online',()=>{toast('رجع الإنترنت – جاري رفع التغييرات');syncUI()});
window.addEventListener('offline',()=>{toast('الإنترنت قطع – كمّل شغلك وهيتحفظ على الجهاز');syncUI()});
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}

/* ---------- فحص صلاحيات الحساب الحالي ---------- */
async function permSelfTest(){
  if(typeof db==='undefined'||!db){alert('البرنامج لسه بيتصل بالخادم — استنى ثانية وحاول تاني');return}
  const cols=['notices','purchases','rounds','assets','assetLog','stock','jobsheets','tasks','taskRuns','readings','gasLog','kpiSnap','attendance'];
  const out=[];
  for(const c of cols){
    const id='_selftest_'+Date.now().toString(36)+'_'+c;
    const data={_selftest:true,at:new Date().toISOString()};
    if(c==='attendance')data.user=String(window.USER_EMAIL||'').toLowerCase();
    try{await db.collection(c).doc(id).set(data);out.push([c,'✔ متاح',''])}
    catch(e){out.push([c,'✖ مرفوض',String((e&&e.code)||(e&&e.message)||e)]);continue}
    try{await db.collection(c).doc(id).delete()}catch(e){out.push([c,'✔ متاح (المسح مرفوض)',''])}
  }
  const bad=out.filter(x=>x[1]!=='✔ متاح');
  const d=document.createElement('div');d.id='ptest';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;overflow:auto;padding:12px';
  d.innerHTML='<div class="card" style="max-width:760px;margin:16px auto"><b>فحص صلاحيات الحساب: '+esc(String(window.USER_EMAIL||''))+'</b>'
   +'<div class="msg">الدور: '+esc(String(window.ROLE||''))+(window.NO_USERDOC?' · مفيش وثيقة صلاحيات للحساب ده في شاشة المستخدمين':'')+' — النتيجة: '+(bad.length?bad.length+' مجموعة مرفوضة':'كل المجموعات متاحة')+'</div>'
   +'<div class="wrap" style="margin-top:8px"><table><tr><th>المجموعة</th><th>النتيجة</th><th>الخطأ</th></tr>'
   +out.map(([c,r,e])=>`<tr><td>${esc(c)}</td><td class="${r==='✔ متاح'?'s-ok':'s-bad'}">${esc(r)}</td><td class="l">${esc(e)}</td></tr>`).join('')
   +'</table></div><div class="msg">لو ظهر «permission-denied»: قواعد Firestore مش منشورة أو الحساب مش له صلاحية كتابة على المجموعة دي.</div>'
   +'<div class="row" style="margin-top:8px"><button class="btn alt" onclick="document.getElementById(\'ptest\').remove()">إغلاق</button></div></div>';
  document.body.appendChild(d);
}
window.permSelfTest=permSelfTest;
/* زرار صغير في الهيدر */
(function(){
  const put=()=>{const h=document.querySelector('header');if(!h||document.getElementById('ptbtn'))return;
    const b=document.createElement('button');b.id='ptbtn';b.title='فحص صلاحيات الحساب الحالي';
    b.style.cssText='float:left;margin-inline-end:10px;background:rgba(255,255,255,.18);color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:6px;padding:0 8px;font-size:12px;cursor:pointer';
    b.textContent='🔧 فحص';b.onclick=()=>permSelfTest();h.appendChild(b)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',put);else put();
  setTimeout(put,1500);
})();