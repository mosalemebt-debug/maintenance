/* لوحة المؤشرات الشهرية الجاهزة للجنة (P2-13) */
const kpiMonths=()=>{const o=[],t=new Date();for(let i=0;i<12;i++){const d=new Date(t.getFullYear(),t.getMonth()-i,1);o.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}return o};
let kpiM=kpiMonths()[0];
const mRange=m=>{const [y,mm]=m.split('-').map(Number);const from=m+'-01',to=ymd(new Date(y,mm,0));return{from,to}};
function kpiData(m){
  const {from,to}=mRange(m),inR=v=>{const x=iso(v);return typeof x==='string'&&x>=from&&x<=to};
  const nNew=notices.filter(n=>inR(n.date)),nClosed=notices.filter(n=>n.status==='تم الإصلاح'&&inR(n.fixdate));
  const dd=nClosed.map(n=>(new Date(iso(n.fixdate))-new Date(iso(n.date)))/864e5).filter(x=>!isNaN(x)&&x>=0);
  const avg=dd.length?dd.reduce((a,b)=>a+b,0)/dd.length:null;
  const slaOk=nClosed.filter(n=>slaInfo(n).txt==='ضمن المهلة').length;
  /* إنجاز المهام الوقائية: المستحق في الشهر مقابل اللي اتنفذ */
  const due=tasks.filter(t=>t.active!==false).filter(t=>{const i=pmInfo(t);return i.due>=from&&i.due<=to}).length;
  const done=taskRuns.filter(r=>r.result!=='لم يتم'&&inR(r.doneAt)).length;
  const rec={};nNew.forEach(n=>{if(!n.asset)return;rec[n.asset]=(rec[n.asset]||0)+1});
  const rep=Object.entries(rec).filter(([,c])=>c>=3).sort((a,b)=>b[1]-a[1]);
  const parts=purchases.filter(p=>inR(p.ddate)||inR(p.rdate)).reduce((t,p)=>t+(+p.price||0)*(+p.qty||0),0);
  const vend=jobsheets.filter(j=>inR(j.end)||inR(j.date)).reduce((t,j)=>t+(+j.cost||0),0);
  const roundsMonth=Object.entries(rounds).filter(([d])=>d>=from&&d<=to);
  const full=roundsMonth.filter(([d,r])=>roundStatus(d,r).blank===0).length;
  return{m,from,to,nNew:nNew.length,nClosed:nClosed.length,rate:nNew.length?Math.round(100*nClosed.length/nNew.length):0,
    sla:nClosed.length?Math.round(100*slaOk/nClosed.length):0,avg,due,done,pmRate:due?Math.round(100*Math.min(done,due)/due):(done?100:0),
    rep,parts,vend,cost:parts+vend,roundDays:roundsMonth.length,roundFull:full,openNow:notices.filter(n=>n.status!=='تم الإصلاح').length};
}
function vKPI(){
  const d=kpiData(kpiM),snap=kpiSnap.find(x=>x.id===kpiM);
  const k=(v,l,cls)=>`<div class="k ${cls||''}"><b>${v}</b>${l}</div>`;
  return `<div class="card"><div class="row"><label>الشهر<select onchange="kpiM=this.value;render()">${kpiMonths().map(m=>`<option value="${m}" ${m===kpiM?'selected':''}>${m}</option>`).join('')}</select></label>
  <button class="btn" onclick="pdf('مؤشرات_${kpiM}')">تصدير PDF</button><button class="btn alt" onclick="wordExp('مؤشرات_${kpiM}')">تصدير Word</button><button class="btn alt" onclick="kpiSave('${kpiM}')">حفظ نسخة الشهر</button>
  <span class="msg">${snap?'نسخة محفوظة بتاريخ '+fd(String(snap.at).slice(0,10)):'مفيش نسخة محفوظة للشهر ده'}</span></div></div>
  <div class="card" id="rep"><div style="text-align:center;margin-bottom:6px">${logoImg(46)}</div><h3>مؤشرات أداء الصيانة – ${kpiM}</h3><div class="msg">من ${fd(d.from)} إلى ${fd(d.to)} · قسم الصيانة · مستشفى الابتسامة</div>
  <div class="grid" style="margin:8px 0">
  ${k(d.nNew,'عدد الأعطال المسجلة')}${k(d.nClosed,'الأعطال المغلقة')}${k(d.rate+'%','نسبة الإغلاق',d.rate>=80?'s-ok':d.rate>=60?'s-warn':'s-bad')}
  ${k(d.sla+'%','الالتزام بالمهلة',d.sla>=85?'s-ok':d.sla>=60?'s-warn':'s-bad')}${k(d.avg===null?'—':d.avg.toFixed(1),'متوسط زمن الإصلاح (يوم)')}
  ${k(d.pmRate+'%','إنجاز المهام الوقائية ('+d.done+'/'+d.due+')',d.pmRate>=90?'s-ok':d.pmRate>=70?'s-warn':'s-bad')}${k(d.rep.length,'أعطال متكررة (٣ مرات أو أكثر)',d.rep.length?'s-warn':'s-ok')}
  ${k(money(d.cost),'تكلفة الشهر (ج.م)')}</div>
  <h4>تفصيل التكلفة</h4><table><tr><th>البند</th><th>القيمة (ج.م)</th></tr><tr><td class="l">قطع الغيار والمشتريات</td><td>${money(d.parts)}</td></tr><tr><td class="l">أعمال الشركات (JobSheet)</td><td>${money(d.vend)}</td></tr><tr><td class="l"><b>الإجمالي</b></td><td><b>${money(d.cost)}</b></td></tr></table>
  <h4>الأعطال المتكررة</h4><table><tr><th>الأصل</th><th>عدد الأعطال</th></tr>${d.rep.map(([c,n])=>`<tr><td>${esc(c)}</td><td>${n}</td></tr>`).join('')||'<tr><td colspan="2">لا يوجد</td></tr>'}</table>
  <h4>المرور اليومي</h4><table><tr><th>أيام مرور محفوظة</th><th>منها مكتمل</th><th>مفتوح حالياً</th></tr><tr><td>${d.roundDays}</td><td>${d.roundFull}</td><td>${d.openNow}</td></tr></table>
  <table style="margin-top:8px"><tr><th>أعدّه</th><th>اعتماد مدير الصيانة</th><th>اعتماد إدارة الجودة</th></tr><tr><td style="height:40px">قسم الصيانة</td><td></td><td></td></tr></table>
  <div class="msg" style="margin-top:8px">ملاحظة: المؤشر بيتحسب من بيانات البرنامج لحظة العرض. اضغط «حفظ نسخة الشهر» لتثبيت الأرقام في تقرير اللجنة.</div></div>`;
}
async function kpiSave(m){
  const d=kpiData(m),o={...d,at:new Date().toISOString(),by:window.USER_EMAIL||''};
  o.rep=d.rep.map(([c,n])=>({code:c,n}));
  await db.collection('kpiSnap').doc(m).set(o);toast('تم حفظ نسخة شهر '+m+' ✓');render();
}
