/* البلاغات الواردة من رابط الإبلاغ العام (report.html) */
let linkReports=[],_impBusy=false;
const linkIso=r=>{const t=r&&r.createdAt;try{if(!t)return '';return t.toDate?t.toDate().toISOString():String(t)}catch(e){return ''}};
function linkSub(){
  if(!db||window.ROLE!=='admin')return;
  db.collection('publicReports').onSnapshot(s=>{
    linkReports=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>linkIso(b).localeCompare(linkIso(a)));
    renderSoon();importLinkReports();
  },e=>console.warn('publicReports:',e&&e.message));
}
/* تحويل البلاغ لإخطار: نفس الترقيم ونفس الأولوية التلقائية زي أي إخطار بيتسجل بالإيد */
async function importLinkReports(){
  if(_impBusy||!db||window.ROLE!=='admin'||!window._noticesReady)return;
  const todo=linkReports.filter(r=>!r.imported);
  if(!todo.length)return;
  _impBusy=true;let ok=0;
  try{
    for(const r of todo.slice().reverse()){
      try{await db.collection('publicReports').doc(r.id).update({imported:true,importedAt:new Date().toISOString()})}catch(e){continue}
      const n=await addNotice({date:r.date||ymd(new Date()),time:r.time||'',dept:r.dept||'',floor:r.floor||'',loc:r.loc||'',reporter:r.reporter||'',details:r.details||'',dev:r.dev||'',src:'link',linkId:r.id});
      if(!n)continue;ok++;
      try{await db.collection('publicReports').doc(r.id).update({noticeRef:n.ref})}catch(e){}
      if(r.photo){
        const aid='at'+Date.now()+'-'+DEV+Math.random().toString(36).slice(2,4);
        try{await db.collection('attachments').doc(aid).set({ref:n.ref,kind:'notice',name:'صورة البلاغ.jpg',type:'image/jpeg',size:Math.round(String(r.photo).length*0.75),at:new Date().toISOString(),by:r.reporter||'',data:r.photo})}catch(e){}
      }
    }
    if(ok)toast('تم تسجيل '+ok+' بلاغ من الرابط ✓');
  }finally{_impBusy=false}
}
/* كارت بيبان في «الصيانة العلاجية» بآخر البلاغات الواردة من الرابط */
function linkCard(){
  const l=linkReports.filter(r=>r.imported).slice(0,4);
  if(!l.length)return '';
  return `<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><b>بلاغات واردة من رابط الإبلاغ</b><span class="msg">آخر ${l.length} بلاغ</span></div>
  <div class="row" style="gap:8px;margin-top:8px;align-items:stretch">${l.map(r=>`<div style="flex:0 0 300px;max-width:320px;border:1px solid var(--bd);border-radius:10px;padding:8px;background:var(--card)">
    ${r.photo?`<img src="${r.photo}" alt="" style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:6px;display:block">`:''}
    <div><b>${esc(r.dept||'—')}</b> <span class="msg">${esc(r.floor||'')} ${esc(r.loc||'')}</span></div>
    <div style="margin-top:3px">${esc(r.details||'')}</div>
    <div class="msg" style="margin-top:4px">الجهاز: ${esc(r.dev||'—')} · المبلّغ: ${esc(r.reporter||'—')}</div>
    <div class="msg">${fd(r.date)} ${esc(r.time||'')}</div>
    <div style="margin-top:5px"><span class="lk">من الرابط</span> ${r.noticeRef?`<b>${esc(r.noticeRef)}</b>`:'<span class="msg">جاري التسجيل…</span>'}</div>
  </div>`).join('')}</div></div>`;
}
