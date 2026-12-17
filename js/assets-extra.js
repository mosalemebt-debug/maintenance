/* تقارير الأصول: خط الطوارئ، تغطية المولد، واكتمال البيانات (P1-6 / P2-16) */
function emgModal(title,html){
  closeEdit();
  const d=document.createElement('div');d.id='md';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;overflow:auto;padding:12px';
  d.innerHTML=`<div class="card" style="max-width:900px;margin:16px auto"><b>${title}</b>${html}<div class="row" style="margin-top:8px"><button class="btn alt" onclick="closeEdit()">إغلاق</button></div></div>`;
  document.body.appendChild(d);
}
const engAssets=()=>assets.filter(a=>a.stat!=='مُكهّن'&&secOf(a.type)==='هندسي');
function emgReport(){
  const list=engAssets().filter(a=>a.onEmergency==='نعم');
  const unk=engAssets().filter(a=>!a.onEmergency||a.onEmergency==='غير محدد');
  const byZ={};list.forEach(a=>{const z=a.zone||'بدون منطقة';byZ[z]=(byZ[z]||0)+1});
  emgModal('أصول خط الطوارئ',`<div class="msg">الأصول اللي بتفضل شغالة على المولد وقت الانقطاع. ${list.length} أصل موسوم، و${unk.length} أصل لسه «غير محدد».</div>
  <table style="margin-top:6px"><tr><th>المنطقة الحرجة</th><th>عدد الأصول</th></tr>${Object.entries(byZ).sort((a,b)=>b[1]-a[1]).map(([z,n])=>`<tr><td class="l">${esc(z)}</td><td>${n}</td></tr>`).join('')||'<tr><td colspan="2">مفيش أصول موسومة على خط الطوارئ</td></tr>'}</table>
  <div class="wrap" style="margin-top:8px"><table><tr><th>الكود</th><th>الاسم</th><th>النوع</th><th>المنطقة</th><th>الموقع</th></tr>${list.slice(0,60).map(a=>`<tr><td>${esc(a.code)}</td><td class="l">${esc(a.name)}</td><td>${esc(a.type)}</td><td>${esc(a.zone||'')}</td><td class="l">${esc(a.loc||'')}</td></tr>`).join('')||'<tr><td colspan="5">—</td></tr>'}</table></div>
  <div class="msg" style="margin-top:6px">الوسم من كارت الأصل (تعديل البيانات ← «على خط الطوارئ؟» و«المنطقة الحرجة»)، وفلتر السجل بيعرضهم.</div>`);
}
/* جدول الأحمال المعتمد في خطة المرافق (5.1.1.2) مقابل اللي مسجل فعلاً */
const GEN_LOADS=[
  {l:'شبكة الغازات الطبية',z:'غازات',types:['محطة غازات','راك أكسجين','راك نيتروجين','راك CO2','كومبريسور هواء طبي','مخفض / منظم غاز']},
  {l:'طلمبات المياه والحريق',z:'',types:['موتور مياه','طلمبة حريق','طلمبة جوكي']},
  {l:'غرفة الداتا',z:'داتا',types:['راك داتا','UPS','NVR']},
  {l:'المصعد',z:'مصاعد',types:['مصعد']},
  {l:'المطبخ',z:'مطبخ',types:[]},
  {l:'أقسام الطوارئ والعمليات والعناية والحضانات',z:'عمليات',types:['حضانة أطفال']},
  {l:'المعامل',z:'معامل',types:[]},
  {l:'السنترال والاتصالات',z:'سنترال',types:['سنترال']},
  {l:'المغسلة',z:'مغسلة',types:['غسالة','مجفف','مغسلة / مجفف صناعي']}
];
function genCoverage(){
  const rows=GEN_LOADS.map(g=>{
    const hit=engAssets().filter(a=>a.onEmergency==='نعم'&&((g.z&&a.zone===g.z)||g.types.includes(a.type)||(a.zone&&a.zone===g.z)));
    const any=engAssets().filter(a=>(g.z&&a.zone===g.z)||g.types.includes(a.type));
    return{g,hit:hit.length,any:any.length,codes:hit.map(a=>a.code).slice(0,8).join('، ')};
  });
  const missing=rows.filter(r=>!r.any),untagged=rows.filter(r=>r.any&&!r.hit);
  emgModal('تغطية المولد مقابل الجدول المعتمد',`<div class="msg">الجدول من خطة المرافق 5.1.1.2 (الأحمال اللي المولد بيغطيها) — والمقارنة بما هو مسجل فعلاً في السجل وموسوم على خط الطوارئ.</div>
  <table style="margin-top:6px"><tr><th>الحمل في الخطة</th><th>أصول مسجلة</th><th>موسومة على الطوارئ</th><th>الأكواد</th><th>الحالة</th></tr>
  ${rows.map(r=>`<tr><td class="l">${esc(r.g.l)}</td><td>${r.any}</td><td>${r.hit}</td><td class="l msg">${esc(r.codes||'—')}</td><td class="${r.any?(r.hit?'s-ok':'s-warn'):'s-bad'}">${r.any?(r.hit?'مغطى':'مسجل وغير موسوم'):'بلا أصل مسجل'}</td></tr>`).join('')}</table>
  <div class="msg" style="margin-top:6px">${missing.length?'حمل بلا أصل مسجل: '+missing.map(r=>esc(r.g.l)).join('، ')+' — سجّله من سجل الأصول. ':''}${untagged.length?'ومسجل وغير موسوم على الطوارئ: '+untagged.map(r=>esc(r.g.l)).join('، ')+'.':''}</div>
  <div class="msg">ملاحظة: سعة المولد المعتمدة ١٠٠ ك.ف.أ (تأكيد مدير الصيانة)، وسجل نسبة التحميل الفعلية من قراءات الأمبير في «القراءات».</div>`);
}
function dataComplete(){
  const types=ATY.filter(t=>secOf(t)==='هندسي');
  const fields=[['inst','سنة التركيب'],['value','قيمة الاستبدال'],['loc','الموقع'],['cap','القدرة'],['serial','الرقم التسلسلي']];
  const rows=types.map(t=>{
    const list=assets.filter(a=>a.type===t&&a.stat!=='مُكهّن');if(!list.length)return null;
    const cell=f=>{const miss=list.filter(a=>!a[f]&&a[f]!==0).length;return{pct:Math.round(100*(list.length-miss)/list.length),miss}};
    return{t,n:list.length,c:fields.map(([f])=>cell(f))};
  }).filter(Boolean).sort((a,b)=>b.n-a.n);
  const all=engAssets();
  const tot=fields.map(([f,l])=>{const miss=all.filter(a=>!a[f]&&a[f]!==0).length;return{l,pct:Math.round(100*(all.length-miss)/Math.max(1,all.length)),miss}});
  emgModal('اكتمال البيانات',`<div class="msg">${all.length} أصل هندسي في الخدمة. النسبة = المكتمل من الحقل. املأ الناقص من «تعديل جماعي» للأنواع المتماثلة.</div>
  <div class="grid" style="margin:8px 0">${tot.map(x=>`<div class="k ${x.pct>=90?'s-ok':x.pct>=60?'s-warn':'s-bad'}"><b>${x.pct}%</b>${esc(x.l)} (ناقص ${x.miss})</div>`).join('')}</div>
  <div class="wrap"><table><tr><th>النوع</th><th>العدد</th>${fields.map(([,l])=>`<th>${esc(l)}</th>`).join('')}</tr>
  ${rows.map(r=>`<tr><td class="l">${esc(r.t)}</td><td>${r.n}</td>${r.c.map(c=>`<td class="${c.pct>=90?'s-ok':c.pct>=60?'s-warn':'s-bad'}">${c.pct}%</td>`).join('')}</tr>`).join('')||'<tr><td colspan="7">لا توجد أصول هندسية مسجلة</td></tr>'}</table></div>
  <div class="msg" style="margin-top:6px">ملاحظة: سنة التركيب بقت إلزامية للأنواع الهندسية عند الإضافة.</div>`);
}
