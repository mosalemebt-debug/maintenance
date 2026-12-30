/* المرور اليومي */
/* ---------- المرور اليومي (مفيش ✓ افتراضي: كل خانة «لم يُفحص» لحد ما تتعلّم) ---------- */
let draft=null;
/* خيارات الخانة: القيمة المخزنة، والنص المعروض */
const RMARKS=[['✓','صح'],['✗','خطأ'],['لا يوجد','لا يوجد'],['مشغولة','مشغول']];
const rmLbl=v=>{const x=RMARKS.find(m=>m[0]===(v||''));return x?x[1]:'صح'};
/* حالة المرور: مكتمل / جزئي / غير مكتمل — بتحسب الخانات اللي لسه «لم يُفحص» */
function roundStatus(date,r){
  /* الحالة بتتحسب على قايمة الأماكن اللي المرور نفسه اتحفظ بيها (r.keys)، مش على القايمة الحالية:
     مكان اتضاف بعد اليوم ده مبيتحسبش عليه لا في المقام ولا كخانة فاضلة. */
  const L=AL(date);
  const keys=(r&&Array.isArray(r.keys)&&r.keys.length)?r.keys:rKeys(L);
  const tot=keys.length*CATS.length;
  if(!r)return{txt:'غير مكتمل',cls:'s-bad',pct:0,blank:tot,done:0,tot};
  const m=r.marks||{};let blank=0,na=0,done=0;
  keys.forEach((k,i)=>{
    const a=String(k||'').split('|').slice(1).join('|')||'';
    CATS.forEach((c,j)=>{
      const v=m[i+'_'+j];
      if(v===undefined||v===''){if(rNone(a,j))na++;else blank++}
      else if(v!=='لا يوجد')done++;
    });
  });
  const need=Math.max(1,tot-na),pct=Math.round(100*done/need);
  return{txt:blank?('جزئي – '+pct+'%'):'مكتمل',cls:blank?(done?'s-warn':'s-bad'):'s-ok',pct,blank,done,tot:need};
}
function getDraft(){
  if(!draft||draft.date!==rdate){
    const r=rounds[rdate],x=rnd(rdate,r),m={};
    /* كل خانة بتبدأ «صح» (أو «لا يوجد» لو مش موجودة) — وهو بيعدّل الاستثناءات بعد المرور */
    AL(rdate).forEach((row,i)=>CATS.forEach((c,j)=>{const v=x.marks[i+'_'+j];m[i+'_'+j]=(v===undefined||v==='')?rDef(rdate,i,j):v}));
    draft={date:rdate,dirty:false,saved:!!r,marks:m,notes:{...x.notes},sup:(r&&r.sup)||''};
  }
  return draft;
}
const supList=()=>[...new Set(Object.values(rounds).map(r=>r.sup).filter(Boolean))];
function dSup(v){const d=getDraft();d.sup=v.trim();d.dirty=true;render()}
const fullMarks=d=>{const m={};AL(d.date).forEach((x,i)=>CATS.forEach((c,j)=>m[i+'_'+j]=d.marks[i+'_'+j]||rDef(d.date,i,j)));return m};
function roundTable(d,withOpen){
  const bad=Object.values(fullMarks(d)).filter(x=>x==='✗').length;
  const stTxt=d.dirty?'⚠ تعديلات غير محفوظة':(d.saved&&withOpen)?'✔ محفوظ':'لم يُحفظ بعد';
  const stCls2=d.dirty?'s-warn':(d.saved&&withOpen)?'s-ok':'s-warn';
  let h=`<div class="card"><div class="row"><button class="btn alt" onclick="shiftDay(-1)">◀ اليوم السابق</button><button class="btn alt" onclick="goDay(ymd(new Date()))">اليوم</button><button class="btn alt" onclick="shiftDay(1)">اليوم التالي ▶</button>
  <label>التاريخ (${DAYS[new Date(rdate+'T12:00:00').getDay()]})<input type="date" value="${rdate}" onchange="goDay(this.value)"></label><label>المشرف المنفّذ للمرور<input id="rsup" list="suplist" data-keep="1" value="${esc(d.sup)}" onchange="dSup(this.value)" placeholder="اسم المشرف"></label><datalist id="suplist">${supList().map(s=>`<option value="${esc(s)}">`).join('')}</datalist></div>
  <div class="row" style="margin-top:8px"><span class="${stCls2}" style="padding:6px 10px;border-radius:6px"><b>${stTxt}</b></span><span class="${bad?'s-bad':'s-ok'}" style="padding:6px 10px;border-radius:6px"><b>خطأ: ${bad}</b></span><span class="s-ok" style="padding:6px 10px;border-radius:6px"><b>صح: ${Object.values(fullMarks(d)).filter(x=>x==='✓').length}</b></span><span class="msg" style="padding:6px 10px"><b>عدد الأماكن: ${AL(d.date).length}</b></span><button class="btn" onclick="saveRound()">حفظ المرور اليومي</button></div>
  <div class="msg" style="margin-top:6px">كل الخانات متعلّمة <b>صح</b> افتراضي — عدّل بس اللي فيه خطأ أو مشغول أو لا يوجد.</div>
  <div class="row" style="margin-top:8px"><label>تاريخ النسخ<input type="date" id="cpd" value="${cpVal()}" onchange="cpDate=this.value"></label><button class="btn alt" onclick="copyRoundTo()">📋 انسخ اليوم ده إلى التاريخ</button><button class="btn alt" onclick="copyRoundFrom()">📥 انسخ من التاريخ إلى اليوم ده</button></div>
  </div>
  ${withOpen?rMissCard():''}
  <div class="card wrap"><table><tr><th>المكان</th>${CATS.map(c=>`<th>${c}</th>`).join('')}<th>ملاحظات</th>${withOpen?'<th>مفتوح بالعلاجية</th>':''}</tr>`;
  let last='';
  AL(d.date).forEach((x,i)=>{
    if(x.f!==last){h+=`<tr><td class="fl" colspan="${CATS.length+2+(withOpen?1:0)}">${x.f}</td></tr>`;last=x.f}
    const occ=CATS.every((c,j)=>d.marks[i+'_'+j]==='مشغولة');
    h+=`<tr><td class="l"><span>${x.a}</span> <button class="btn sm ${occ?'':'alt'}" onclick="occupy(${i})">${occ?'✔ مشغول':'مشغول'}</button></td>`+CATS.map((c,j)=>{const m=d.marks[i+'_'+j]||rDef(d.date,i,j);
      return `<td class="${m==='✗'?'s-bad':m==='✓'?'s-ok':m===''?'s-non':''}"><select onchange="dSet(${i},${j},this.value)">${RMARKS.map(([o,l])=>`<option value="${o}" ${o===m?'selected':''}>${l}</option>`).join('')}</select></td>`}).join('')
      +`<td><textarea rows="1" data-keep="1" oninput="fit(this)" onchange="dNote(${i},this.value)">${esc(d.notes[i])}</textarea></td>`;
    if(withOpen){const open=notices.filter(n=>n.dept&&n.dept.includes(x.a)&&iso(n.date)<=rdate&&(n.status!=='تم الإصلاح'||(n.fixdate&&iso(n.fixdate)>rdate)));h+=`<td class="${open.length?'s-warn':''}">${open.map(n=>`<button class="btn sm alt" style="margin:1px" title="${esc(n.details||'')}" onclick="openEdit('notices','${n.id}')">${esc(n.ref)}</button>`).join(' ')}</td>`}
    h+='</tr>';
  });
  return h+'</table></div><div class="card"><button class="btn" onclick="saveRound()">حفظ المرور اليومي</button></div>';
}
let cpDate='';
function cpVal(){return cpDate||ymd(new Date(new Date(rdate+'T12:00:00').getTime()+864e5))}
function copyRoundTo(){
  const t=document.getElementById('cpd').value;
  if(!t||t===rdate){toast('اختار تاريخ مختلف عن اليوم الحالي');return}
  if(rounds[t]&&!confirm('يوم '+t+' فيه مرور محفوظ. هيتستبدل بنسخة اليوم الحالي عند الحفظ. تكمل؟'))return;
  const s=getDraft(),x=carry(fullMarks(s),s.notes,rdate,t);
  draft={date:t,dirty:true,saved:!!rounds[t],marks:x.marks,notes:x.notes,sup:''};
  rdate=t;cpDate='';toast('اتنسخ إلى '+t+' – راجع واضغط حفظ');render();
}
function copyRoundFrom(){
  const t=document.getElementById('cpd').value;
  if(!t||t===rdate){toast('اختار تاريخ مختلف عن اليوم الحالي');return}
  const r=rounds[t];
  if(!r){toast('مفيش مرور محفوظ في '+t);return}
  const d=getDraft();
  if((d.dirty||d.saved)&&!confirm('هتستبدل بيانات اليوم الحالي بمرور '+t+'. تكمل؟'))return;
  const sr=rnd(t,r),x=carry(sr.marks,sr.notes,t,rdate);
  draft={date:rdate,dirty:true,saved:!!rounds[rdate],marks:x.marks,notes:x.notes,sup:d.sup};
  toast('اتنسخ من '+t+' – راجع واضغط حفظ');render();
}
/* ---------- ورقة المرور اليومي للطباعة: صفحة واحدة، كل الخانات فاضية ---------- */
/* ---------- أيام من غير مرور: الشهر اللي فيه أيام اتخطّت من غير ما تتسجل ---------- */
let rMiss={m:0,y:0};
function rMissCtx(){
  const d=new Date(rdate+'T12:00:00');
  if(!rMiss.m)rMiss.m=d.getMonth()+1;
  if(!rMiss.y)rMiss.y=d.getFullYear();
  return {m:rMiss.m,y:rMiss.y};
}
function rMissSet(k,v){
  if(k==='m'&&+v)rMiss.m=+v;
  if(k==='y'&&+v)rMiss.y=+v;
  render();
}
/* حالة كل يوم في الشهر: اتسجل مروره / من غير مرور / لسه جاي / قبل بداية المرور */
function rMissDays(){
  const {m,y}=rMissCtx(),dim=new Date(y,m,0).getDate(),today=ymd(new Date()),out=[];
  for(let d=1;d<=dim;d++){
    const ds=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const r=rounds[ds]||null;
    out.push({d,ds,r,st:ds>today?'future':(ds<RCUT?'before':(r?'done':'miss'))});
  }
  return out;
}
function rMissCard(){
  const {m,y}=rMissCtx(),L=rMissDays();
  const done=L.filter(x=>x.st==='done'),miss=L.filter(x=>x.st==='miss'),fut=L.filter(x=>x.st==='future'),bef=L.filter(x=>x.st==='before');
  const cell=x=>{
    const cls=x.st==='done'?'s-ok':x.st==='miss'?'s-bad':'';
    const t=x.st==='done'?'مرور مسجل':x.st==='miss'?'من غير مرور':x.st==='future'?'لسه جاي':'قبل بداية المرور';
    const st=x.st==='miss'?'style="background:#b42318;color:#fff;border-color:#b42318"':x.st==='future'?'style="opacity:.45"':'';
    return `<button class="btn sm ${cls}" ${st} title="${t}" style="min-width:34px;padding:4px 2px;font-size:12px${x.st==='miss'?';font-weight:700':''}" onclick="goDay('${x.ds}')">${x.d}</button>`;
  };
  const firstMiss=miss.length?miss[0]:null;
  return `<div class="card"><div class="row" style="align-items:flex-end;flex-wrap:wrap">
    <b style="align-self:center">أيام من غير مرور</b>
    <label>الشهر<select onchange="rMissSet('m',this.value)">${MONTH_AR.map((x,i)=>`<option value="${i+1}" ${i+1===m?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
    <label>السنة<input type="number" min="2024" max="2100" value="${y}" style="width:100px" onchange="rMissSet('y',this.value)"></label>
    ${firstMiss?`<button class="btn" onclick="goDay('${firstMiss.ds}')">افتح أول يوم ناقص (${fd(firstMiss.ds)})</button>`:''}
  </div>
  <div class="msg" style="margin-top:6px"><b>${MONTH_AR[m-1]} ${y}:</b> <span class="s-ok" style="padding:2px 6px;border-radius:6px">${done.length} يوم فيه مرور</span> · <span class="s-bad" style="padding:2px 6px;border-radius:6px">${miss.length} يوم من غير مرور</span>${fut.length?' · '+fut.length+' يوم لسه جاي':''}${bef.length?' · '+bef.length+' يوم قبل بداية المرور':''}</div>
  <div class="row" style="margin-top:6px;gap:4px">${L.map(cell).join('')}</div>
  ${miss.length?`<div class="msg" style="margin-top:8px"><b>الأيام الناقصة:</b> <span dir="ltr" style="unicode-bidi:isolate">${miss.map(x=>String(x.d).padStart(2,'0')).join('، ')}</span></div>`:'<div class="msg s-ok" style="margin-top:8px"><b>كل أيام الشهر اللي فاتت عليها مرور مسجل.</b></div>'}
  </div>`;
}
function vRound(){return roundTable(getDraft(),true)}
function vERound(){return roundTable(getDraft(),false)}
/* تعليم كل الخانات «سليم» — زر صريح، مش افتراضي */
function allSafe(){
  const d=getDraft(),n=Object.values(fullMarks(d)).filter(x=>x==='').length;
  if(!n){toast('كل الخانات متعلّمة بالفعل');return}
  if(!confirm('هتعلّم '+n+' خانة «سليم» في مرور '+dFmt(rdate)+'.\nده معناه إنك راجعت الأماكن دي فعلاً. تكمل؟'))return;
  const fm=fullMarks(d);Object.keys(fm).forEach(k=>{if(fm[k]==='')d.marks[k]='✓'});
  d.dirty=true;render();
}
function occupy(i){const d=getDraft();const all=CATS.every((c,j)=>d.marks[i+'_'+j]==='مشغولة');CATS.forEach((c,j)=>d.marks[i+'_'+j]=all?rDef(d.date,i,j):'مشغولة');d.dirty=true;render()}
function dSet(i,j,v){const d=getDraft();if(!d.startedAt)d.startedAt=new Date().toISOString();d.marks[i+'_'+j]=v;d.dirty=true;render()}
function dNote(i,v){const d=getDraft();d.notes[i]=v;d.dirty=true;render()}
/* لو فيه إخطار مرور لنفس المكان والبند لسه مفتوح، أو اتفتح قبل تاريخ المرور واتصلّح بعده (أو في نفس اليوم) فمش بنكرره */
const roundDup=(a,c,date)=>notices.some(n=>n.src==='مرور'&&n.dept===a&&n.cat===c&&(n.status!=='تم الإصلاح'||iso(n.date)===date||(iso(n.date)<=date&&(!n.fixdate||iso(n.fixdate)>=date))));
async function applyRound(date,marks,notes,by,sup,extra){
  sup=(sup||'').trim();const L=AL(date);
  const rv=date>=RCUT?{v:3,keys:rKeys(L),device:((extra&&extra.device)||DEV),startedAt:(extra&&extra.startedAt)||'',finishedAt:(extra&&extra.finishedAt)||new Date().toISOString()}:{};
  await db.collection('rounds').doc(date).set({marks,notes,sup,...rv});
  rounds[date]={marks,notes,sup,...rv};
  for(let i=0;i<L.length;i++)for(let j=0;j<CATS.length;j++){
    if(marks[i+'_'+j]!=='✗')continue;
    const a=L[i].a,c=CATS[j];
    if(roundDup(a,c,date))continue;
    await addNotice({date,dept:a,reporter:'المرور اليومي'+(sup?' – '+sup:''),details:(notes[i]||'عطل')+' – '+c,src:'مرور',cat:c,by:by||''});
  }
}
async function saveRound(){
  const d=getDraft(),marks=fullMarks(d);
  if(!(d.sup||'').trim()){alert('اكتب اسم المشرف المنفّذ للمرور قبل الحفظ');const e=document.getElementById('rsup');if(e)e.focus();return}
  if(window.ROLE==='entry'){await send({type:'round',data:{date:rdate,marks,notes:d.notes,sup:d.sup.trim(),...(rdate>=RCUT?{v:3,keys:rKeys(AL(rdate)),device:DEV,startedAt:d.startedAt||'',finishedAt:new Date().toISOString()}:{})}});draft=null;render();return}
  await applyRound(rdate,marks,d.notes,'',d.sup,{startedAt:d.startedAt,device:DEV});draft=null;toast('تم حفظ المرور اليومي ✓');render();
}
