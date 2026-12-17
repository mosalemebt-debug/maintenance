/* المرفقات: صور الأعطال وتقارير الشركات وتحاليل المياه (بتتضغط قبل الحفظ) */
const ATT_MAX=300*1024;      /* 300 كيلوبايت للصورة بعد الضغط */
const ATT_HARD=700*1024;     /* أقصى حجم للملف غير الصورة */
const attOf=ref=>attachments.filter(a=>a.ref===ref);
function attPick(ref,kind){
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*,application/pdf';
  inp.multiple=true;inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=async()=>{for(const f of inp.files)await attSave(f,ref,kind);inp.remove();render()};
  inp.click();
}
function attRead(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)})}
async function attCompress(f){
  if(!/^image\//.test(f.type))return{url:await attRead(f),size:f.size,type:f.type};
  const bmp=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(f)});
  const maxW=1400,sc=Math.min(1,maxW/Math.max(bmp.width,bmp.height));
  const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*sc);cv.height=Math.round(bmp.height*sc);
  cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);
  let q=0.8,url=cv.toDataURL('image/jpeg',q);
  while(url.length*0.75>ATT_MAX&&q>0.35){q-=0.1;url=cv.toDataURL('image/jpeg',q)}
  return{url,size:Math.round(url.length*0.75),type:'image/jpeg'};
}
async function attSave(f,ref,kind){
  if(f.size>8*1024*1024){toast('الملف أكبر من ٨ ميجا – اختار ملف أصغر');return}
  let d;
  try{d=await attCompress(f)}catch(e){toast('تعذر قراءة الملف');return}
  if(!/^image\//.test(f.type)&&d.size>ATT_HARD){toast('الملف «'+f.name+'» أكبر من ٧٠٠ كيلوبايت – صوّره أو اضغطه الأول');return}
  const id='at'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);
  const o={ref,kind,name:f.name,type:d.type,size:d.size,at:new Date().toISOString(),by:window.USER_EMAIL||'',data:d.url};
  attachments.push({id,...o});
  await db.collection('attachments').doc(id).set(o);
  toast('تم حفظ المرفق ✓');
}
function attList(ref){
  const l=attOf(ref);if(!l.length)return 'لا يوجد مرفقات.';
  return l.map(a=>`<a href="${a.data||'#'}" download="${esc(a.name||'file')}" target="_blank">${esc(a.name||'ملف')}</a> (${Math.round((a.size||0)/1024)}ك)`).join(' · ');
}
function attGallery(ref,limit){
  const l=attOf(ref).slice(0,limit||6);if(!l.length)return '';
  return `<div class="row" style="gap:6px;flex-wrap:wrap">${l.map(a=>/^image\//.test(a.type||'')?`<a href="${a.data}" target="_blank" title="${esc(a.name||'')}"><img src="${a.data}" alt="" style="width:74px;height:74px;object-fit:cover;border:1px solid var(--bd);border-radius:8px"></a>`:`<a class="btn sm alt" href="${a.data||'#'}" download="${esc(a.name||'file')}">📄 ${esc((a.name||'ملف').slice(0,18))}</a>`).join('')}</div>`;
}
async function attDel(id){
  if(!confirm('حذف المرفق؟'))return;
  const i=attachments.findIndex(a=>a.id===id);if(i>=0)attachments.splice(i,1);
  await db.collection('attachments').doc(id).delete();render();
}
