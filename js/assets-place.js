/* صفحة المكان: كل أصول المكان (بما فيها التكييف) في صفحة واحدة — للعرض والطباعة والجرد مقابل الواقع */
let plSel='',plOnly=true,plQ='';
const plKey=(f,r)=>nk(fixFloor(f)||'')+'|'+locKey(r);
/* مكان الأصل: من حقول f/r، ولو ناقصة من نص الموقع (الدور › المكان) */
function plOf(a){
  let f=a.f||'',r=a.r||'';
  if(!f||!r){const ps=String(a.loc||'').split(/\s*(?:›|–)\s*/).map(x=>x.trim()).filter(Boolean);
    if(ps.length>1){f=f||ps[0];r=r||ps.slice(1).join(' – ')}else if(!r){r=ps[0]||''}}
  return {f:fixFloor(f),r:String(r||'').trim()};
}
/* قايمة الأماكن: كل موقع في إعدادات المواقع + أي مكان في الأصول مش مسجل فيها، مع عدد الأصناف والقطع */
function plPlaces(){
  const seen=new Map();
  locRows().forEach(x=>{const k=plKey(x.f,x.r);if(!seen.has(k))seen.set(k,{f:x.f||'',r:x.r||'',b:x.b||'',n:0,q:0,ac:0,bad:0,extra:false})});
  assets.forEach(a=>{if(a.stat==='مُكهّن')return;const p=plOf(a);if(!p.r&&!p.f)return;
    const sn=locSnap(p.f,p.r),k=sn?plKey(sn.f,sn.r):plKey(p.f,p.r);
    let e=seen.get(k);
    if(!e){e={f:sn?sn.f:p.f,r:sn?sn.r:p.r,b:sn?sn.b:'',n:0,q:0,ac:0,bad:0,extra:true};seen.set(k,e)}
    if(isAC(a)){e.ac++;return}
    e.n++;e.q+=isGrp(a)?(+a.qty||1):1;
    if(assetStats(a).st!=='شغال')e.bad++;
  });
  const fo=f=>{const i=['الدور الأرضي','الدور الأول','الدور الثاني','الدور الثالث','الدور الرابع'].indexOf(fixFloor(f));return i<0?9:i};
  return [...seen.values()].sort((x,y)=>fo(x.f)-fo(y.f)||String(x.r).localeCompare(String(y.r),'ar',{numeric:true}));
}
function plAssets(f,r){
  const k=plKey(f,r);
  return assets.filter(a=>a.stat!=='مُكهّن').filter(a=>{const p=plOf(a);const sn=locSnap(p.f,p.r);return (sn?plKey(sn.f,sn.r):plKey(p.f,p.r))===k});
}
const plQty=a=>isGrp(a)?(+a.qty||1):1;
/* صفحة واحدة A4 لمكان واحد */
function plPage(f,r){
  const list=plAssets(f,r),eq=list.filter(a=>!isAC(a)).sort((x,y)=>String(x.type||'').localeCompare(String(y.type||''),'ar')||String(x.name||'').localeCompare(String(y.name||''),'ar')),ac=list.filter(isAC);
  const tot=eq.reduce((t,a)=>t+plQty(a),0),bad=eq.filter(a=>assetStats(a).st!=='شغال').length;
  const lbl=[fixFloor(f),r].filter(Boolean).join(' › ')||'بدون مكان';
  const box=(v,l)=>`<div style="border:1.5px solid #000;padding:2px 8px;min-width:74px;text-align:center"><b style="font-size:13px">${v}</b><div style="font-size:9px">${l}</div></div>`;
  let h=`<div class="prpage rtl">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border:2px solid #000;padding:6px 10px">
    <div style="font-size:11px;line-height:1.5"><b>مستشفى الابتسامة</b> – مصر الجديدة<div style="font-size:9px">إدارة الصيانة</div></div>
    <div style="text-align:center"><div class="t">جرد أصول المكان</div><div style="font-size:15px;font-weight:800">${esc(lbl)}</div></div>
    <div style="font-size:9px;line-height:1.6;text-align:left">تاريخ الطباعة<br><b style="font-size:11px">${dFmt(ymd(new Date()))}</b></div>
  </div>
  <div style="display:flex;gap:6px;margin-top:6px">${box(eq.length,'عدد الأصناف')}${box(tot,'إجمالي القطع')}${box(bad,'معطل')}${box(ac.length,'وحدة تكييف')}<div style="flex:1;border:1.5px solid #000;padding:2px 8px;font-size:9px;display:flex;align-items:center">قارن كل سطر بالواقع: علّم «موجود / ناقص / زيادة»، واكتب الفرق في خانة الملاحظة.</div></div>`;
  h+=`<table style="margin-top:6px"><colgroup><col style="width:4%"><col style="width:19%"><col style="width:9%"><col style="width:8%"><col style="width:5%"><col style="width:8%"><col style="width:9%"><col style="width:10%"><col style="width:6%"><col style="width:6%"><col style="width:6%"><col style="width:10%"></colgroup>
  <tr><th>#</th><th>الصنف</th><th>النوع</th><th>الكود</th><th>العدد</th><th>الحالة</th><th>سنة التركيب</th><th>ماركة / موديل</th><th>موجود</th><th>ناقص</th><th>زيادة</th><th>ملاحظة</th></tr>`;
  h+=eq.length?eq.map((a,i)=>{const st=effCond({a,...assetStats(a)}),yr=yearOf(a.inst);
    return `<tr><td>${i+1}</td><td style="text-align:right">${esc(a.name)}${a.notes?'<div class="g">'+esc(a.notes)+'</div>':''}</td><td>${esc(a.type||'')}</td><td>${esc(a.code||'')}</td><td><b>${plQty(a)}</b></td><td>${esc(st)}</td><td>${yr||'—'}</td><td style="text-align:right">${esc([a.brand,a.model].filter(Boolean).join(' / '))}</td><td>☐</td><td>☐</td><td>☐</td><td></td></tr>`}).join('')
    :'<tr><td colspan="12">مفيش أصول مسجلة على المكان ده</td></tr>';
  h+='</table>';
  if(ac.length){
    h+=`<div style="margin-top:8px;font-weight:800;font-size:11px;background:#eee;border:1.5px solid #000;padding:2px 8px">وحدات التكييف في المكان (${ac.length})</div>
    <table><colgroup><col style="width:4%"><col style="width:14%"><col style="width:14%"><col style="width:16%"><col style="width:10%"><col style="width:12%"><col style="width:10%"><col style="width:6%"><col style="width:6%"><col style="width:8%"></colgroup>
    <tr><th>#</th><th>الكود</th><th>القدرة</th><th>ماركة / موديل</th><th>سنة التركيب</th><th>المواصفات</th><th>الحالة</th><th>موجود</th><th>ناقص</th><th>ملاحظة</th></tr>`;
    h+=ac.map((a,i)=>`<tr><td>${i+1}</td><td>${esc(a.code||'')}</td><td>${esc([+a.cap?a.cap:'',a.capu||''].filter(Boolean).join(' '))}</td><td style="text-align:right">${esc([a.brand,a.model].filter(Boolean).join(' / '))}</td><td>${yearOf(a.inst)||'—'}</td><td style="text-align:right">${esc(a.spec||a.notes||'')}</td><td>${esc(effCond({a,...assetStats(a)}))}</td><td>☐</td><td>☐</td><td></td></tr>`).join('');
    h+='</table>';
  }
  h+=`<div style="display:flex;gap:10px;margin-top:10px;font-size:10px">
    <div style="flex:1;border:1.5px solid #000;padding:6px">توقيع الفني المسئول: <span style="display:inline-block;min-width:120px;border-bottom:1px dotted #000">&nbsp;</span></div>
    <div style="flex:1;border:1.5px solid #000;padding:6px">توقيع مشرف الصيانة: <span style="display:inline-block;min-width:120px;border-bottom:1px dotted #000">&nbsp;</span></div>
    <div style="flex:1;border:1.5px solid #000;padding:6px">التاريخ: <span style="display:inline-block;min-width:100px;border-bottom:1px dotted #000">&nbsp;</span></div>
  </div>
  <div class="g" style="margin-top:4px">أي فرق بين الورقة والواقع يتكتب في خانة الملاحظة، والورقة ترجع لإدارة الصيانة عشان يتعدّل السجل.</div>
  </div>`;
  return h;
}
/* معاينة الطباعة: صفحة لكل مكان */
function plPrintFull(list){
  if(!list||!list.length){alert('مفيش أماكن للطباعة');return}
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>صفحة المكان – معاينة قبل الطباعة (${list.length} صفحة)</b><div class="row" style="margin-top:8px"><button class="btn" onclick="window.print()">طباعة</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div><div class="msg">كل مكان في صفحة لوحده. اطبع الورقة وامشي بيها على المكان وعلّم الموجود والناقص والزيادة.</div></div><div id="prpages">${list.map(p=>plPage(p.f,p.r)).join('')}</div>`;
  document.body.appendChild(o);
  window.scrollTo(0,0);
}

/* ===== نسخة مضغوطة: مكانين أو أكتر في ورقة A4 واحدة (طباعة كل الأماكن) ===== */
/* بلوك مكان واحد بشكل مضغوط: سطر عنوان + جدول واحد (فيه التكييف) — من غير سطر توقيعات */
function plBlock(f,r){
  const list=plAssets(f,r);
  const eq=list.filter(a=>!isAC(a)).sort((x,y)=>String(x.type||'').localeCompare(String(y.type||''),'ar')||String(x.name||'').localeCompare(String(y.name||''),'ar'));
  const ac=list.filter(a=>isAC(a)).sort((x,y)=>String(x.code||'').localeCompare(String(y.code||''),'en',{numeric:true}));
  const tot=eq.reduce((t,a)=>t+plQty(a),0),bad=eq.filter(a=>assetStats(a).st!=='شغال').length;
  const lbl=[fixFloor(f),r].filter(Boolean).join(' › ')||'بدون مكان';
  const rows=[];
  eq.forEach((a,i)=>{const st=effCond({a,...assetStats(a)});
    rows.push(`<tr><td>${i+1}</td><td style="text-align:right">${esc(a.name)}${a.notes?' <span class="g">('+esc(a.notes)+')</span>':''}</td><td>${esc(a.code||'')}</td><td>${plQty(a)}</td><td>${esc(st)}</td><td></td><td></td><td></td><td></td></tr>`)});
  ac.forEach((a,i)=>{const st=effCond({a,...assetStats(a)}),cap=[+a.cap?a.cap:'',a.capu||''].filter(Boolean).join(' ');
    rows.push(`<tr><td>${eq.length+i+1}</td><td style="text-align:right">تكييف ${esc([a.brand,a.model].filter(Boolean).join(' '))}${a.notes?' <span class="g">('+esc(a.notes)+')</span>':''}</td><td>${esc(a.code||'')}</td><td>1</td><td>${esc(st)}</td><td></td><td></td><td></td><td>${esc(cap)}</td></tr>`)});
  const n=rows.length;
  return `<div class="plc" data-rows="${n}">
  <div class="plh"><b>${esc(lbl)}</b><span>${eq.length} صنف · ${tot} قطعة · ${bad} معطل${ac.length?' · '+ac.length+' تكييف':''} · ${dFmt(ymd(new Date()))}</span></div>
  <table><colgroup><col style="width:4%"><col style="width:34%"><col style="width:13%"><col style="width:6%"><col style="width:10%"><col style="width:7%"><col style="width:7%"><col style="width:7%"><col style="width:12%"></colgroup>
  <thead><tr><th>#</th><th>الصنف</th><th>الكود</th><th>العدد</th><th>الحالة</th><th>موجود</th><th>ناقص</th><th>زيادة</th><th>ملاحظة</th></tr></thead>
  <tbody>${n?rows.join(''):'<tr><td colspan="9">مفيش أصول مسجلة على المكان ده</td></tr>'}</tbody>
  </table>
  </div>`;
}
/* توزيع الأماكن: ٣ في الورقة كحد أقصى، ولو ورقة مش بتستحمل بخط ٨.٥ ينقل آخر مكان للورقة اللي بعدها */
const PL_PAGE_PX=1060;   /* ارتفاع المحتوى المطبوع: A4 297مم − هوامش 7مم من فوق وتحت */
function plPackBlocks(blocks){
  const CAP=PL_PAGE_PX-8,fits=pg=>plMeasure(pg.map(b=>b.html).join(''),8.5,1.6)<=CAP;
  const pages=[];let cur=[];
  blocks.forEach(b=>{
    if(cur.length>=3){pages.push(cur);cur=[]}
    if(cur.length&&!fits([...cur,b])){pages.push(cur);cur=[]}
    cur.push(b);
  });
  if(cur.length)pages.push(cur);
  /* لو آخر ورقة فيها مكان واحد، ناخد مكان من اللي قبلها لو الورقة تستحمل */
  const L=pages.length;
  if(L>1&&pages[L-1].length===1&&pages[L-2].length===3){
    const moved=pages[L-2][2],prev=[pages[L-2][0],pages[L-2][1]];
    if(fits(prev)){pages[L-2]=prev;pages[L-1].unshift(moved)}
  }
  return pages;
}
/* المعاينة والطباعة: مكان واحد = الصفحة الكاملة القديمة زي ما هي، أكتر من مكان = نسخة مضغوطة تتوزع على ارتفاع الورقة */
function plMeasure(html,fs,rh){
  const d=document.createElement('div');
  d.className='plpage';
  d.style.cssText=`position:absolute;left:-99999px;top:0;width:741px;padding:0;margin:0;background:#fff;--fs:${fs}px;--rh:${rh}em`;
  d.innerHTML=html;document.body.appendChild(d);
  const h=d.getBoundingClientRect().height||0;d.remove();return h;
}
/* أكبر خط + أطول صف بحيث المحتوى يملا ارتفاع الورقة من غير ما يتعداه */
function plFitPage(html,rows){
  const CAP=PL_PAGE_PX-8,sparse=rows<=10;
  let hi=sparse?17:13;const maxRh=sparse?5.5:3.4;
  let lo=8.5,best=8.5;
  for(let i=0;i<6;i++){const mid=(lo+hi)/2;if(plMeasure(html,mid,1.6)<=CAP){best=mid;lo=mid}else hi=mid}
  const fs=Math.round(best*10)/10;
  const h1=plMeasure(html,fs,1.6),h2=plMeasure(html,fs,2.6);
  let rh=1.6;
  if(h2>h1+1)rh=1.6+(CAP-h1)/(h2-h1);
  rh=Math.min(maxRh,Math.max(1.6,rh));
  return{fs:fs,rh:Math.round(rh*100)/100};
}
function plPrint(list){
  if(!list||!list.length){alert('مفيش أماكن للطباعة');return}
  if(list.length<=1)return plPrintFull(list);
  const old=document.getElementById('prv');if(old)old.remove();
  const css=`.plpage{--fs:8.5px;--rh:1.6em;background:#fff;width:794px;max-width:100%;margin:0 auto 12px;padding:10px;box-sizing:border-box;direction:rtl;font-family:"Segoe UI",Tahoma,Arial,sans-serif;font-size:var(--fs);-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .plc{border:1px solid #000;margin:0 0 0.5em;font-size:1em;line-height:1.2;color:#000;width:100%}
  .plc .plh{display:flex;justify-content:space-between;gap:0.6em;align-items:baseline;background:#eee;border-bottom:1px solid #000;padding:0.25em 0.45em}
  .plc .plh b{font-size:1.15em}
  .plc .plh span{font-size:0.92em;white-space:nowrap}
  .plc table{width:100%;border-collapse:collapse;table-layout:fixed;margin:0}
  .plc th,.plc td{border:1px solid #000;padding:0.2em 0.3em;font-size:1em;text-align:center;white-space:normal;word-break:break-word;vertical-align:middle;background:#fff;color:#000;height:var(--rh);line-height:1.2}
  .plc th{background:#e4e4e4;font-size:0.95em;font-weight:700;height:auto}
  .plc .g{color:#555}
  @media print{
    @page{size:A4 portrait;margin:7mm}
    body>*:not(#prv){display:none!important}
    #prv .prtools{display:none!important}
    #prv{position:static!important;inset:auto!important;background:#fff!important;padding:0!important;overflow:visible!important;z-index:auto!important}
    #prv .plpage{width:auto!important;max-width:none!important;margin:0!important;padding:0!important;break-after:page;page-break-after:always}
    #prv .plpage:last-child{break-after:auto;page-break-after:auto}
    #prv .plc{break-inside:avoid;page-break-inside:avoid}
  }`;
  const o=document.createElement('div');o.id='prv';
  o.innerHTML='<div class="prtools"></div><div id="prpages"></div>';
  document.body.appendChild(o);
  const st=document.getElementById('plcss');if(st)st.remove();
  const sc=document.createElement('style');sc.id='plcss';sc.textContent=css;document.head.appendChild(sc);
  /* ١) نبني بلوكات الأماكن في مكان مخفي ونقيس ارتفاعها بعرض الورقة الحقيقي */
  const holder=document.createElement('div');
  holder.className='plpage';
  holder.style.cssText='position:absolute;left:-99999px;top:0;width:741px;padding:0;margin:0;background:#fff;--fs:8.5px;--rh:1.6em';
  holder.innerHTML=list.map(p=>plBlock(p.f,p.r)).join('');
  document.body.appendChild(holder);
  let blocks=[];
  try{
    blocks=[...holder.children].map((el,i)=>({f:list[i].f,r:list[i].r,rows:+(el.getAttribute('data-rows')||0),html:el.outerHTML,h:el.getBoundingClientRect().height||el.offsetHeight||140}));
  }catch(e){blocks=list.map(p=>({f:p.f,r:p.r,rows:0,html:plBlock(p.f,p.r),h:140}))}
  holder.remove();
  if(!blocks.length){alert('مفيش حاجة تتطبع');return}
  /* ٢) توزيع على صفحات: ٣ أماكن كحد أقصى */
  const pages=plPackBlocks(blocks);
  /* ٣) كل ورقة تتفرد على ارتفاع A4: خط أكبر وصفوف أطول بقدر ما تستحمل */
  const fitted=pages.map(pg=>{
    const html=pg.map(b=>b.html).join('');
    const rows=pg.reduce((t,b)=>t+(b.rows||0),0);
    const fit=plFitPage(html,rows);
    return{html:html,fs:fit.fs,rh:fit.rh,n:pg.length,rows:rows};
  });
  o.querySelector('.prtools').innerHTML=`<b>طباعة كل الأماكن — نسخة مضغوطة (${fitted.length} ورقة لـ${list.length} مكان)</b>
  <div class="row" style="margin-top:8px"><button class="btn" onclick="window.print()">طباعة</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div>
  <div class="msg">بحد أقصى ٣ أماكن في الورقة، وكل ورقة خطها وصفوفها مكبّرين ليملوا ارتفاع A4. الأعمدة: الصنف · الكود · العدد · الحالة · موجود · ناقص · زيادة · ملاحظة. عدد الأماكن في كل ورقة: ${fitted.map(p=>p.n).join(' · ')}</div>`;
  o.querySelector('#prpages').innerHTML=fitted.map(pg=>`<div class="plpage" data-fs="${pg.fs}" data-rh="${pg.rh}" style="--fs:${pg.fs}px;--rh:${pg.rh}em">${pg.html}</div>`).join('');
  window.scrollTo(0,0);
}
function plPick(k){plSel=k;render()}
function vPlaces(){
  const all=plPlaces(),shown=all.filter(p=>(!plOnly||p.n||p.ac)&&(!plQ||norm([p.f,p.r].join(' ')).includes(norm(plQ))));
  if(!plSel||!shown.some(p=>plKey(p.f,p.r)===plSel)){const f0=shown.find(p=>p.n||p.ac)||shown[0];plSel=f0?plKey(f0.f,f0.r):''}
  const cur=shown.find(p=>plKey(p.f,p.r)===plSel)||all.find(p=>plKey(p.f,p.r)===plSel)||null;
  const withA=all.filter(p=>p.n||p.ac);
  let h=`<div class="card"><div class="row" style="align-items:flex-end">
    <label style="flex:1 1 200px">بحث عن مكان<input id="pl_q" data-keep="1" value="${esc(plQ)}" placeholder="مثال: 107 أو حمام" oninput="plQ=this.value;render()"></label>
    <label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" style="width:auto;min-height:0" ${plOnly?'checked':''} onchange="plOnly=this.checked;render()"> الأماكن اللي فيها أصول بس</label>
    <button class="btn" onclick="plPrint(${cur?`[{f:'${esc(cur.f).replace(/'/g,'')}',r:'${esc(cur.r).replace(/'/g,'')}'}]`:'[]'})">طباعة صفحة المكان</button>
    <button class="btn alt" onclick="plPrint(${JSON.stringify(withA.map(p=>({f:p.f,r:p.r}))).replace(/"/g,'&quot;')})">طباعة كل الأماكن (${withA.length})</button>
  </div>
  <div class="msg">${all.length} مكان في القايمة · ${withA.length} فيهم أصول · ${all.reduce((t,p)=>t+p.n,0)} صنف و${all.reduce((t,p)=>t+p.q,0)} قطعة مسجلة.</div></div>`;
  let chips='',lastF='';
  shown.forEach(p=>{const k=plKey(p.f,p.r);
    if(p.f!==lastF){lastF=p.f;chips+=`<div style="flex-basis:100%;font-weight:700;font-size:12px;margin:6px 0 2px;color:var(--pri)">${esc(p.f||'بدون دور')}</div>`}
    chips+=`<button class="btn sm ${k===plSel?'':'alt'}" onclick="plPick('${k.replace(/'/g,'')}')">${esc(p.r||'—')}${p.n||p.ac?` <b>${p.n}${p.ac?'+'+p.ac+'❄':''}</b>`:''}</button>`});
  h+=`<div class="card"><div class="row" style="gap:6px">${shown.length?chips:'<span class="msg">مفيش أماكن مطابقة</span>'}</div></div>`;
  if(cur)h+=`<div class="card" style="overflow:auto;padding:6px"><div style="width:794px;margin:0 auto">${plPage(cur.f,cur.r)}</div></div>`;
  else h+=`<div class="card"><div class="msg">اختار مكان من فوق، أو اطبع كل الأماكن.</div></div>`;
  return h;
}
