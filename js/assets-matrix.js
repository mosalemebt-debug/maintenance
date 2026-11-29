/* استيراد حصر الغرف: جدول (الدور / المكان) × أصناف بالأعداد + ورقة تفاصيل اختيارية (ماركة، مقاس، سنة، أماكن) */
let mx=null;
const lk=s=>nk(s).replace(/ه/g,'');
const mxItemKey=s=>nk(s).replace(/^ال/,'').replace(/(ات|ه)$/,'');
const MX_GUESS=[[/كشاف|لمب|اضاء|إضاء/,'كشاف'],[/باب/,'باب'],[/شباك|نافذ/,'شباك'],[/حوض|مغسل/,'حوض'],[/قاعد|مرحاض|كرسي\s*حمام/,'قاعدة'],[/(^|\s)دش|شاور/,'دش'],[/شفاط/,'شفاط'],[/سخان/,'سخان مياه'],[/خلاط|حنفي/,'خلاط'],[/ثلاج/,'ثلاجة'],[/تلفزيون|شاشة/,'تلفزيون'],[/سرير/,'سرير'],[/دولاب|خزان/,'دولاب'],[/مكتب/,'مكتب'],[/ترابيز|طاول/,'ترابيزة'],[/كنب|انتريه|أنتريه/,'كنب'],[/كرسي/,'كرسي'],[/ستار|ستاير/,'ستارة']];
const mxRoot=w=>String(w).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/^ال/,'').replace(/(ات|ه)$/,'');
const mxToks=s=>String(s||'').split(/[\s+\-_\/()]+/).map(mxRoot).filter(w=>w.length>1);
/* الأنواع اللي أضافها المستخدم (إضافة نوع أصل) لها أولوية: مطابقة بالكلمات (لمبة كاسة = لمبات الكاسة) */
function mxCustomGuess(h){const ht=mxToks(h);let best='',bl=0;for(const t of ((settings.assetLists||{}).types||[])){const n=t&&t.name;if(!n||!ATY.includes(n))continue;const tt=mxToks(n);if(tt.length&&tt.every(w=>ht.includes(w))&&tt.length>bl){best=n;bl=tt.length}}return best}
function mxGuess(h){const c=mxCustomGuess(h);if(c)return c;for(const [rx,t] of MX_GUESS)if(rx.test(h)&&ATY.includes(t))return t;return ''}
function mxSplitType(t){t=XS(t).replace(/[\\\/\s]+$/,'').replace(/\s+/g,' ');const m=t.match(/^(.*?\S)\s+(\d.*)$/);return m?{brand:m[1],model:m[2]}:{brand:t,model:''}}
/* النوع والقدرة من خلية واحدة: «LG 55 بوصة» ← ماركة LG + قدرة 55 بوصة، «فريش 20 لتر»، «36 وات» */
function mxSpec(t){
  t=XS(t);let cap=0,capu='';
  const m=t.match(/(\d+(?:[.,]\d+)?)\s*(كيلو\s*وات|kw|وات|بوص[ةه]|[اإ]نش|inch|لتر|حصان|hp|[اأ]مبير|سم|cm|كجم)/i);
  if(m){cap=+m[1].replace(',','.');const u=m[2].replace(/\s+/g,'');capu=/^(كيلووات|kw)$/i.test(u)?'كيلووات':u==='وات'?'وات':/^(بوص|[اإ]نش|inch)/i.test(u)?'بوصة':u==='لتر'?'لتر':/^(حصان|hp)$/i.test(u)?'حصان':/مبير/.test(u)?'أمبير':/^(سم|cm)$/i.test(u)?'سم':'كجم';
    t=(t.slice(0,m.index)+' '+t.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim()}
  return{...mxSplitType(t),cap,capu};
}
const mxTypes=()=>ATY.filter(t=>t!=='تكييف');
function mxFindMatrix(ws){
  const raw=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
  for(let i=0;i<Math.min(raw.length,15);i++){const h=raw[i].map(XS),fi=h.findIndex(c=>c.startsWith('الدور')),pi=h.findIndex(c=>c.startsWith('المكان'));if(fi>=0&&pi>=0)return{raw,hi:i,fi,pi,h}}
  return null;
}
function mxParse(wb){
  const m={cols:[],data:[],details:[],note:[]};let mName=null;
  for(const name of wb.SheetNames){const ws=wb.Sheets[name];if(!ws)continue;const M=mxFindMatrix(ws);if(!M)continue;mName=name;
    const{raw,hi,fi,pi,h}=M,W=Math.max(...raw.slice(0,hi+3).map(r=>r.length));
    const sub0=raw[hi+1]||[],hasSub=XS(sub0[pi])===''&&sub0.some(c=>/^(العدد|نوع)/.test(XS(c))),sub=hasSub?sub0.map(XS):[],start=hasSub?hi+2:hi+1;
    const body=raw.slice(start).filter(r=>XS(r[pi])!==''),isNum=v=>typeof v==='number'||/^[\d.\s]*$/.test(XS(v));
    let lastH='';
    for(let j=pi+1;j<W;j++){
      const isSub=x=>x&&!/^(العدد|نوع)/.test(x);let hj=h[j]||'';
      if(!hj){if(hasSub&&isSub(sub[j])&&lastH)hj=lastH;else continue}else lastH=hj;
      const sfx=hasSub&&isSub(sub[j])?sub[j]:'';if(sfx)hj=hj+' '+sfx;
      const k=j+1;let tj=-1;
      if(k<W&&!(h[k]||'')){const hasTxt=body.some(r=>XS(r[k])!==''&&!isNum(r[k]));if(/^نوع/.test(sub[k]||'')||hasTxt)tj=k}
      const t=mxCfgType(hj)||mxGuess(hj),mm=hj.match(/^(.*?)\s*\((.*)\)\s*$/),nm=(mm?mm[1]:hj).replace(/\s*\+\s*/g,' + ').replace(/\s+/g,' ').trim();
      m.cols.push({j,tj,h:hj.replace(/\s+/g,' ').trim(),name:nm,notes:mm?mm[2].replace(/\s+/g,' ').trim():'',type:t,mode:t&&GRP_TYPES.includes(t)?'مجموعة':'فردي'});
    }
    let lastF='';
    for(let i=start;i<raw.length;i++){const r=raw[i];
      if(XS(r[fi])!=='')lastF=XS(r[fi]);
      const place0=XS(r[pi]);if(!place0)continue;const sn=locSnap(lastF,place0),place=sn?sn.r:place0;
      m.data.push({row:i+1,f:sn?sn.f:fixFloor(lastF),b:sn?sn.b:'',snap:!!sn,place,qty:m.cols.map(c=>Math.max(0,Math.floor(XN(r[c.j])))),txt:m.cols.map(c=>c.tj>=0?XS(r[c.tj]):'')});
    }
    break;
  }
  if(!mName)return null;
  for(const name of wb.SheetNames){if(name===mName)continue;const ws=wb.Sheets[name];if(!ws)continue;
    XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true}).forEach((r,i)=>{
      if(XS(r[0])===''||XS(r[4])==='')return;if(XS(r[0]).startsWith('الصنف'))return;
      m.details.push({row:i+1,item:XS(r[0]),brand:XS(r[1]),model:XS(r[2]),inst:yearOf(r[3])||'',locs:XS(r[4]).split(/\s*[-–—،\n]\s*/).map(XS).filter(Boolean)});
    });
  }
  return m;
}
function mxCompute(){
  if(!mx)return;
  const rows=[],warn=[],keysSeen=new Set(assets.map(a=>a.impKey).filter(Boolean));
  const colDet=c=>mx.details.filter(d=>{const a=mxItemKey(c.h),b=mxItemKey(d.item);return a.length>1&&b.length>1&&(a.includes(b)||b.includes(a))});
  const placeKeys=new Set(mx.data.map(d=>lk(d.place)));
  const nlm=new Map();mx.data.forEach(d=>{if(!d.snap&&d.f&&d.place)nlm.set(nk(d.f)+'|'+locKey(d.place),{f:d.f,p:d.place})});mx.newLocs=[...nlm.values()];
  if(mx.newLocs.length)warn.push(mx.newLocs.length+' مكان مش في إعدادات المواقع (هيتضافوا للقايمة لو سيبت الخيار مفعّل): '+mx.newLocs.slice(0,6).map(x=>x.p).join('، ')+(mx.newLocs.length>6?'…':''));
  const nof=mx.data.filter(d=>!d.f).map(d=>d.place);if(nof.length)warn.push('أماكن من غير دور: '+nof.slice(0,6).join('، '));
  /* تحذيرات ورقة التفاصيل */
  mx.details.forEach(d=>{
    const cs=mx.cols.map((c,ci)=>({c,ci})).filter(({c})=>c.type&&colDet(c).includes(d));
    if(!cs.length){warn.push('ورقة التفاصيل سطر '+d.row+': الصنف «'+d.item+'» مش مطابق لأي عمود في الجدول (أو العمود نوعه غير محدد)');return}
    d.locs.forEach(l=>{
      if(!placeKeys.has(lk(l))){warn.push('ورقة التفاصيل سطر '+d.row+': المكان «'+l+'» مش موجود في الجدول');return}
      const rs=mx.data.filter(x=>lk(x.place)===lk(l));
      if(!rs.some(x=>cs.some(({ci})=>x.qty[ci]>0)))warn.push('«'+d.item+'» مذكور في «'+l+'» بورقة التفاصيل لكن العدد في الجدول صفر – مش هيتسجل، راجع الجدول');
    });
  });
  mx.data.forEach(d=>mx.cols.forEach((c,ci)=>{
    const qty=d.qty[ci];if(!qty||!c.type)return;
    const dets=colDet(c),mine=dets.find(x=>x.locs.some(l=>lk(l)===lk(d.place)));
    if(dets.length&&!mine)warn.push('«'+c.h+'» في «'+d.place+'» (عدد '+qty+') مش مذكور في قائمة الأماكن بورقة التفاصيل – هيتسجل من غير ماركة/مقاس/سنة');
    const mode=c.mode,pl=placeLabel(d.place),loc=d.f?d.f+' – '+pl:pl,base=['mx',nk(c.h),nk(d.f),lk(pl)].join('|'),base0=['mx',nk(c.h),nk(d.f),lk(d.place)].join('|');
    const cb=mxSpec(d.txt[ci]);
    const rec={col:c.h,name:c.name||c.h,notes:c.notes||'',type:c.type,mode,qty,f:d.f,b:d.b||'',place:pl,loc,brand:cb.brand||(mine?mine.brand:''),model:cb.model||(mine?mine.model:''),cap:cb.cap,capu:cb.capu,inst:mine?mine.inst:'',base};
    if(mode==='مجموعة'){
      const ex=assets.find(a=>a.impKey===base||a.impKey===base0||(a.src==='استيراد حصر الغرف'&&a.loc===loc&&a.type===c.type&&nk(a.name)===nk(rec.name)));
      if(ex){const same=(+ex.qty||0)===qty&&(!rec.brand||ex.brand===rec.brand)&&(!rec.model||ex.model===rec.model)&&(!rec.cap||(+ex.cap===rec.cap&&ex.capu===rec.capu))&&(!rec.inst||+ex.inst===+rec.inst);rec.action=same?'skip':'update';rec.id=ex.id;rec.old=+ex.qty||0}else rec.action='create';
      rec.n=1;rows.push(rec);return;
    }
    if(qty>200){warn.push('«'+c.h+'» في «'+d.place+'»: العدد '+qty+' أكبر من 200 كأصول فردية – اتخطى');return}
    const have=assets.filter(a=>a.src==='استيراد حصر الغرف'&&a.loc===loc&&a.type===c.type&&nk(String(a.name).replace(/\s\d+$/,''))===nk(rec.name)).length,keys=[];if(have<qty)for(let k=0;k<qty;k++)if(!keysSeen.has(base+'|'+k)&&!keysSeen.has(base0+'|'+k))keys.push({k,key:base+'|'+k});
    rec.action=keys.length?'create':'skip';rec.keys=keys;rec.n=keys.length;rows.push(rec);
  }));
  const emptyP=mx.data.filter(d=>!d.qty.some(q=>q>0)&&!d.txt.some(Boolean)).map(d=>d.place);
  if(emptyP.length)warn.push(emptyP.length+' مكان من غير أي عدد في الجدول (لم يُحصر بعد؟): '+emptyP.slice(0,8).join('، ')+(emptyP.length>8?'…':''));
  mx.cols.forEach((c,ci)=>{if(c.type==='باب'&&/حمام/.test(c.h)){const ps=mx.data.filter(d=>d.qty[ci]>0&&!/حمام/.test(d.place)).map(d=>d.place);if(ps.length)warn.push('«'+c.h+'» مسجل في مكان مش حمام ('+ps.join('، ')+') – راجع: ممكن يكون المقصود صف الحمام بتاعه')}});
  mx.cols.forEach((c,ci)=>{if(c.tj<0||!c.type)return;const ps=mx.data.filter(d=>d.qty[ci]>0&&!d.txt[ci]).map(d=>d.place);if(ps.length)warn.push('«'+c.h+'»: '+ps.length+' مكان فيه عدد ومن غير نوع/ماركة ('+ps.slice(0,6).join('، ')+(ps.length>6?'…':'')+')')});
  mx.unset=mx.cols.filter(c=>!c.type&&mx.data.some(d=>d.qty[mx.cols.indexOf(c)]>0));
  mx.rows=rows;mx.warn=[...new Set(warn)];
}
async function mxLoad(f){
  if(!f)return;
  if(typeof XLSX==='undefined'){alert('مكتبة الإكسل غير محملة – تأكد من الإنترنت وجرّب تاني');return}
  let m;try{m=mxParse(XLSX.read(await f.arrayBuffer()))}catch(e){alert('تعذر قراءة الملف: '+e.message);return}
  if(!m||!m.cols.length){alert('مش لاقي جدول فيه عمودين «الدور» و«المكان» وبعدهم أعمدة الأصناف. استخدم «تحميل نموذج الحصر».');return}
  m.file=f.name;mx=m;mxCompute();render();
}
function mxCancel(){mx=null;render()}
function mxSet(i,k,v){const c=mx.cols[i];c[k]=v;if(k==='type')c.mode=v&&GRP_TYPES.includes(v)?'مجموعة':'فردي';mxCompute();render()}
/* ===== شكل الحصر الموحّد (الهيدر): صف أسماء الأصناف + صف «العدد / نوع / قدرة» – للقالب والتصدير ===== */
const MX_STD=[['باب بلكونة المونتال',0],['شباك المونتال',0],['مكتب بمشتملاته (مكتب + كرسي شبك بعجل + 2 كرسي جلد + ترابيزة صغيرة خشب)',0],['سرير مريض',0],['سرير كهربا مريض',0],['مرتبة سرير',0],['حوض',1],['خلاط',1],['كشاف 60*60',1],['كشاف بنل',1],['لمبة كاسة',1],['باب غرفة (كالون وأكرة ومفصلات)',0],['باب حمام (كالون وأكرة ومفصلات)',0],['كرسي عجل طبيب',0],['كرسي جلد',0],['كنب جلد',0],['ترابيزة',0],['كمود (ترابيزة جانبية)',0],['ثلاجة ميني بار',0],['دولاب',0],['شاشة',1],['ستارة رول',0],['ستارة سحب',0],['ستارة واتر بروف سحب',0],['قاعدة',1],['دش (سماعة وخلاط دش)',1],['سخان',1],['شفاط',1]];
const MX_TXT_TYPES=['كشاف','حوض','خلاط','قاعدة','دش','سخان مياه','شفاط','تلفزيون'];
const MX_NOTES=['عمود «نوع / قدرة» بعد كل صنف: اكتب الماركة والقدرة في نفس الخلية لكل مكان، مثال: «LG 55 بوصة» أو «فريش 20 لتر» أو «36 وات» أو «ايديال ستاندر».','الوحدات اللي بتتقري: بوصة، وات، كيلو وات، لتر، حصان، أمبير، سم، كجم. باقي الكلام بيتسجل ماركة/موديل.','الأحواض والقواعد والخلاطات والدش: اكتب النوع/الماركة بس (ملهاش قدرة).','الخلية الفاضية = لا يوجد / غير معروف. العدد 0 = حصرناه ومفيش.','القوس في اسم الصنف (مثل «باب غرفة (كالون وأكرة)») بيتسجل ملاحظة على الأصل.','إعادة رفع نفس الملف ما بتكررش الأصول: المجموعات بيتحدّث عددها، والفردي بيتضاف الناقص بس.'];
/* بنود الهيدر القابلة للتعديل (محفوظة في الإعدادات) */
function mxItems(){const c=(settings.mxHeader||{}).items;return Array.isArray(c)&&c.length?c:MX_STD.map(([h,t])=>({h,txt:!!t}))}
function mxCfgType(h){const k=nk(String(h||'')),k2=nk(String(h||'').replace(/\(.*?\)/g,''));const it=mxItems().find(x=>x.type&&ATY.includes(x.type)&&(nk(x.h)===k||nk(String(x.h).replace(/\(.*?\)/g,''))===k2));return it?it.type:''}
async function mxItemsSave(a){await saveSet('mxHeader',{items:a});render()}
async function mxItemAdd(){
  const h=$('#mh_n').value.trim();if(!h){alert('اكتب اسم البند');return}
  if(mxItems().some(x=>nk(x.h)===nk(h))){alert('البند «'+h+'» موجود بالفعل في الهيدر');return}
  const type=$('#mh_t').value;await mxItemsSave([...mxItems(),{h,txt:$('#mh_x').checked,...(type?{type}:{})}]);toast('تم إضافة «'+h+'» للهيدر ✓');
}
async function mxItemDel(i){const a=mxItems().slice();if(!confirm('حذف «'+a[i].h+'» من هيدر الحصر؟ (الأصول المسجلة مش بتتمسح)'))return;a.splice(i,1);await mxItemsSave(a)}
async function mxItemMove(i,d){const a=mxItems().slice(),j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];await mxItemsSave(a)}
async function mxItemSet(i,k,v){const a=mxItems().map(x=>({...x}));if(k==='type'){if(v)a[i].type=v;else delete a[i].type}else a[i][k]=v;await mxItemsSave(a)}
async function mxItemsReset(){if(!confirm('الرجوع لبنود الهيدر الأصلية؟'))return;await mxItemsSave(MX_STD.map(([h,t])=>({h,txt:!!t})))}
function vMxHeader(){
  const it=mxItems();
  return `<div class="card addf"><b>بنود هيدر الحصر (القالب والتصدير)</b><div class="msg hint">دي الأصناف اللي بتظهر كأعمدة في «تحميل نموذج الحصر» و«تصدير حصر الغرف». أضف بند جديد، أو غيّر ترتيبه، أو حدد لو ليه عمود «نوع / قدرة». اختيار النوع بيحدد نوع الأصل عند الاستيراد (تلقائي = البرنامج يخمّنه من الاسم). ممكن تكتب بين قوسين ملاحظة تتسجل على الأصل.</div>
  <div class="wrap"><table class="ntbl"><tr><th>#</th><th>البند</th><th>النوع</th><th>نوع / قدرة</th><th></th></tr>${it.map((x,i)=>`<tr><td>${i+1}</td><td class="l">${esc(x.h)}</td><td><select onchange="mxItemSet(${i},'type',this.value)"><option value="">تلقائي</option>${ATY.map(t=>`<option ${x.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></td><td><input type="checkbox" ${x.txt?'checked':''} onchange="mxItemSet(${i},'txt',this.checked)"></td><td style="white-space:nowrap"><button class="btn sm alt" onclick="mxItemMove(${i},-1)">↑</button> <button class="btn sm alt" onclick="mxItemMove(${i},1)">↓</button> <button class="btn sm alt" onclick="mxItemDel(${i})">✕</button></td></tr>`).join('')}</table></div>
  <div class="row" style="margin-top:8px"><label>بند جديد<input id="mh_n" data-keep="1" placeholder="مثال: مروحة سقف" style="min-width:200px"></label><label>النوع<select id="mh_t"><option value="">تلقائي</option>${ATY.map(t=>`<option>${esc(t)}</option>`).join('')}</select></label><label style="flex-direction:row;align-items:center;gap:6px"><input id="mh_x" type="checkbox" data-keep="1"> له عمود «نوع / قدرة»</label><button class="btn" onclick="mxItemAdd()">إضافة للهيدر</button><button class="btn alt" onclick="mxItemsReset()">رجوع للافتراضي</button></div></div>`;
}
/* كاتب xlsx بسيط (zip بدون ضغط) بنفس تنسيق الملف: هيدر أزرق + صف فرعي + RTL + تجميد */
function mxZip(files){
  const enc=new TextEncoder(),T=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0}
  const crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
  const u16=n=>[n&255,(n>>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
  const out=[],cd=[];let off=0;
  files.forEach(f=>{const nm=enc.encode(f.name),d=enc.encode(f.data),c=crc(d);
    const lh=[0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0),...nm];
    out.push(Uint8Array.from(lh),d);
    cd.push(Uint8Array.from([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off),...nm]));
    off+=lh.length+d.length});
  const cdl=cd.reduce((a,b)=>a+b.length,0);
  const end=Uint8Array.from([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cdl),...u32(off),0,0]);
  const parts=[...out,...cd,end],tot=parts.reduce((a,b)=>a+b.length,0),r=new Uint8Array(tot);let p=0;parts.forEach(b=>{r.set(b,p);p+=b.length});return r;
}
function mxXlsx(cols,rows,notes,locs){
  const X=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const L=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
  const str=(r,c,t,s)=>`<c r="${L(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${X(t)}</t></is></c>`,numc=(r,c,v,s)=>`<c r="${L(c)}${r}" s="${s}"><v>${v}</v></c>`;
  /* تخطيط الأعمدة: ٢ (دور/مكان) ثم لكل صنف عمود عدد (+ عمود نوع/قدرة) */
  const lay=[];cols.forEach((c,i)=>{lay.push({i,k:'n',c:lay.length+2});if(c.txt)lay.push({i,k:'t',c:lay.length+2})});
  const W=2+lay.length;
  let h1=str(1,0,'الدور',1)+str(1,1,'المكان',1),h2=`<c r="A2" s="2"/><c r="B2" s="2"/>`;
  lay.forEach(x=>{h1+=x.k==='n'?str(1,x.c,cols[x.i].h,1):`<c r="${L(x.c)}1" s="1"/>`;h2+=str(2,x.c,x.k==='n'?'العدد':'نوع / قدرة',2)});
  let sd=`<row r="1" ht="48" customHeight="1">${h1}</row><row r="2">${h2}</row>`;
  rows.forEach((rw,ri)=>{const r=ri+3;let x=str(r,0,rw.f||'',3)+str(r,1,rw.p||'',0);
    lay.forEach(l=>{const cell=rw.cells[l.i];if(!cell)return;if(l.k==='n'){if(cell.q!=null)x+=numc(r,l.c,cell.q,3)}else if(cell.t)x+=str(r,l.c,cell.t,3)});
    sd+=`<row r="${r}">${x}</row>`});
  const colsX=`<cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="22" customWidth="1"/>${lay.map(l=>`<col min="${l.c+1}" max="${l.c+1}" width="${l.k==='t'?18:13}" customWidth="1"/>`).join('')}</cols>`;
  const sh1=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane xSplit="2" ySplit="2" topLeftCell="C3" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="C3" sqref="C3"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${colsX}<sheetData>${sd}</sheetData></worksheet>`;
  const sh2=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="110" customWidth="1"/></cols><sheetData>${notes.map((t,i)=>`<row r="${i+1}">${str(i+1,0,t,5)}</row>`).join('')}</sheetData></worksheet>`;
  const lr=locs||[],shortF=f=>String(f||'').replace(/^الدور\s*/,''),uniq=[...new Set(lr.map(x=>x.r).filter(Boolean))],flU=[...new Set(lr.map(x=>shortF(x.f)).filter(Boolean))];
  const dv=lr.length?`<dataValidations count="2"><dataValidation type="list" errorStyle="warning" allowBlank="1" showErrorMessage="1" errorTitle="دور غير معتمد" error="الدور مش في قايمة المواقع. تكمل؟" sqref="A3:A2000"><formula1>"${X(flU.join(','))}"</formula1></dataValidation><dataValidation type="list" errorStyle="warning" allowBlank="1" showErrorMessage="1" errorTitle="مكان غير معتمد" error="المكان مش في قايمة المواقع المعتمدة (إعدادات المواقع). تكمل؟" sqref="B3:B2000"><formula1>'المواقع'!$D$2:$D$${uniq.length+1}</formula1></dataValidation></dataValidations>`:'';
  const sh1v=sh1.replace('</sheetData>','</sheetData>'+dv);
  const sh3=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="2" width="24" customWidth="1"/><col min="3" max="3" width="4" customWidth="1"/><col min="4" max="4" width="28" customWidth="1"/></cols><sheetData><row r="1">${str(1,0,'الدور',1)}${str(1,1,'المكان',1)}${str(1,3,'قايمة الأماكن (للقايمة المنسدلة)',1)}</row>${lr.map((x,i)=>`<row r="${i+2}">${str(i+2,0,shortF(x.f),0)}${str(i+2,1,x.r||'',0)}${i<uniq.length?str(i+2,3,uniq[i],0):''}</row>`).join('')}${uniq.slice(lr.length).map((u,k)=>`<row r="${lr.length+k+2}">${str(lr.length+k+2,3,u,0)}</row>`).join('')}</sheetData></worksheet>`;
  const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',RN='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PR='http://schemas.openxmlformats.org/package/2006/relationships';
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const styles=`${H}<styleSheet xmlns="${NS}"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F4E78"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E1F2"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return mxZip([
    {name:'[Content_Types].xml',data:`${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${lr.length?'<Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>':''}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
    {name:'_rels/.rels',data:`${H}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${RN}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml',data:`${H}<workbook xmlns="${NS}" xmlns:r="${RN}"><bookViews><workbookView/></bookViews><sheets><sheet name="حصر الغرف" sheetId="1" r:id="rId1"/><sheet name="ملاحظات" sheetId="2" r:id="rId2"/>${lr.length?'<sheet name="المواقع" sheetId="3" r:id="rId4"/>':''}</sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels',data:`${H}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${RN}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${RN}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${RN}/styles" Target="styles.xml"/>${lr.length?`<Relationship Id="rId4" Type="${RN}/worksheet" Target="worksheets/sheet3.xml"/>`:''}</Relationships>`},
    {name:'xl/styles.xml',data:styles},{name:'xl/worksheets/sheet1.xml',data:sh1v},{name:'xl/worksheets/sheet2.xml',data:sh2},...(lr.length?[{name:'xl/worksheets/sheet3.xml',data:sh3}]:[])]);
}
const mxSave=(name,u8)=>dl(name,u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.length));
function mxTplDownload(){
  const cols=mxItems().map(x=>({h:x.h,txt:!!x.txt})),rows=[{f:'',p:'',cells:{}},{f:'',p:'',cells:{}},{f:'',p:'',cells:{}}];
  mxSave('نموذج_حصر_الغرف.xlsx',mxXlsx(cols,rows,MX_NOTES,locRows()));
}
/* تصدير الأصول بنفس شكل الاستيراد: صف لكل مكان وعمود لكل صنف بالعدد + نوع/قدرة (أصول الغرف فقط، بدون التكييف) */
function mxExportModel(){
  const F=['الدور الأرضي','الدور الأول','الدور الثاني'],items=new Map(),places=new Map();
  mxItems().forEach(x=>{const ik=nk(x.h);if(!items.has(ik))items.set(ik,{h:x.h,type:x.type||'',txt:!!x.txt,ik,cfg:true})});
  assets.filter(a=>!isAC(a)&&a.stat!=='مُكهّن').forEach(a=>{
    let hdr=String(a.name||'').trim();const kp=String(a.impKey||'').split('|');
    if(kp[0]==='mx'&&kp.length===5)hdr=hdr.replace(/\s\d+$/,'');
    if(a.src==='استيراد حصر الغرف'&&a.notes)hdr=hdr+' ('+a.notes+')';
    const ik=nk(hdr);if(!items.has(ik)&&!mxGuess(String(a.name||'')))return;
    let f=a.f||'',p=a.r||'';
    if(!f||!p){const ps=String(a.loc||'').split(' – ').map(x=>x.trim()).filter(Boolean);if(ps.length>1){f=f||fixFloor(ps[0]);p=p||ps.slice(1).join(' – ')}else{p=p||ps[0]||'عام'}}
    f=fixFloor(f);
    if(!items.has(ik))items.set(ik,{h:hdr,type:a.type,txt:false,ik});
    const it=items.get(ik),q=isGrp(a)?(+a.qty||1):1,t=[a.brand,a.model,a.cap?(a.cap+' '+(a.capu||'')):''].map(x=>String(x||'').trim()).filter(Boolean).join(' ');
    if(t||MX_TXT_TYPES.includes(a.type))it.txt=true;
    const pk=nk(f)+'|'+lk(p);if(!places.has(pk))places.set(pk,{f:(f||'').replace(/^الدور\s*/,''),fo:F.indexOf(f)<0?9:F.indexOf(f),p,cells:new Map(),n:places.size});
    const c=places.get(pk).cells;if(!c.has(ik))c.set(ik,{q:0,ts:[]});const e=c.get(ik);e.q+=q;if(t&&!e.ts.includes(t))e.ts.push(t);
  });
  const list=[...items.values()],idx=new Map(list.map((it,i)=>[it.ik,i]));
  const rows=[...places.values()].sort((x,y)=>x.fo-y.fo||x.n-y.n).map(pl=>{const cells={};pl.cells.forEach((v,k)=>{cells[idx.get(k)]={q:v.q,t:v.ts.join(' / ')}});return{f:pl.f,p:pl.p,cells}});
  return{cols:list.map(it=>({h:it.h,txt:it.txt})),rows};
}
function mxExport(){
  const m=mxExportModel();if(!m.rows.length){alert('مفيش أصول غرف بأماكن تتصدّر');return}
  mxSave('حصر_الغرف_'+ymd(new Date())+'.xlsx',mxXlsx(m.cols,m.rows,MX_NOTES,locRows()));toast('تم تجهيز حصر الغرف: '+m.rows.length+' مكان · '+m.cols.length+' صنف');
}
function vMxImport(){
  let h=`<div class="card addf"><b>استيراد حصر الغرف (جدول: الدور / المكان × الأصناف بالأعداد)</b><div class="msg hint">نفس شكل ملفك: صف لكل مكان، وعمود لكل صنف (كشاف، باب، حوض، سخان...) بالعدد، وورقة تانية اختيارية فيها الماركة والمقاس والسنة والأماكن. هتشوف معاينة وتحدد نوع كل عمود قبل أي حفظ. التكييف مالوش دعوة بالاستيراد ده (له صفحته).</div><div class="row" style="margin-top:6px"><button class="btn alt" onclick="mxTplDownload()">تحميل نموذج الحصر</button><label class="btn" style="flex-direction:row">اختيار ملف الحصر<input type="file" accept=".xlsx" onchange="mxLoad(this.files[0]);this.value=''" hidden></label></div>`;
  if(mx){
    const cr=mx.rows.filter(r=>r.action==='create'),up=mx.rows.filter(r=>r.action==='update'),sk=mx.rows.filter(r=>r.action==='skip');
    const nI=cr.filter(r=>r.mode==='فردي').reduce((t,r)=>t+r.n,0),nG=cr.filter(r=>r.mode==='مجموعة').length,show=mx.rows.filter(r=>r.action!=='skip');
    h+=`<div style="margin-top:10px"><b>معاينة الملف: ${esc(mx.file)}</b> · ${mx.data.length} مكان · ${mx.cols.length} عمود</div>
    <div class="wrap" style="max-height:280px;margin:8px 0"><table><tr><th>العمود</th><th>الاسم اللي هيتسجل</th><th>النوع</th><th>طريقة التسجيل</th></tr>${mx.cols.map((c,i)=>`<tr><td class="l">${esc(c.h)}${c.tj>=0?'<div class="msg">+ عمود نوع/ماركة</div>':''}</td><td><input value="${esc(c.name)}" onchange="mxSet(${i},'name',this.value)" style="min-width:140px"></td><td><select onchange="mxSet(${i},'type',this.value)"><option value="">— تجاهل العمود —</option>${mxTypes().map(t=>`<option ${c.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></td><td><select onchange="mxSet(${i},'mode',this.value)">${['فردي','مجموعة'].map(o=>`<option ${c.mode===o?'selected':''}>${o}</option>`).join('')}</select></td></tr>`).join('')}</table></div>`;
    if(mx.unset.length)h+=`<div class="card s-warn" style="margin-bottom:8px">أعمدة فيها أعداد ونوعها مش محدد (مش هتتسجل): ${mx.unset.map(c=>esc(c.h)).join('، ')}. اختار نوعها من الجدول فوق، ولو النوع مش في القايمة ضيفه من «إضافة نوع أصل».</div>`;
    h+=`<div class="grid" style="margin:8px 0"><div class="k s-ok"><b>${nI}</b>أصل فردي جديد</div><div class="k s-ok"><b>${nG}</b>مجموعة جديدة</div><div class="k"><b>${up.length}</b>تحديث عدد مجموعة</div><div class="k"><b>${sk.length}</b>متخطى (موجود)</div><div class="k ${mx.warn.length?'s-warn':''}"><b>${mx.warn.length}</b>تنبيه</div></div>`;
    if(mx.warn.length)h+=`<div class="card s-warn" style="margin-bottom:8px"><b>تنبيهات (راجعها قبل التأكيد):</b><br>${mx.warn.slice(0,30).map(esc).join('<br>')}${mx.warn.length>30?'<br>… وتنبيهات أخرى':''}</div>`;
    if(show.length)h+=`<div class="wrap" style="max-height:300px"><table><tr>${['الإجراء','النوع','الاسم','الطريقة','العدد','الموقع','الماركة / الموديل / السنة'].map(x=>`<th>${x}</th>`).join('')}</tr>${show.slice(0,60).map(r=>`<tr><td class="${r.action==='create'?'s-ok':''}">${r.action==='create'?'جديد':'تحديث (كان '+r.old+')'}</td><td>${esc(r.type)}</td><td class="l">${esc(r.name)}</td><td>${r.mode}</td><td>${r.mode==='مجموعة'?r.qty:r.n+(r.n<r.qty?' من '+r.qty:'')}</td><td class="l">${esc(r.loc)}</td><td class="l">${[r.brand,r.model,r.cap?r.cap+' '+r.capu:'',r.inst].filter(Boolean).map(esc).join(' · ')||'—'}</td></tr>`).join('')}</table></div>${show.length>60?'<div class="msg">معروض أول 60 سطر فقط.</div>':''}`;
    h+=`<div class="row" style="margin-top:8px">${mx.newLocs&&mx.newLocs.length?`<label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" ${mx.addLocs!==false?'checked':''} onchange="mx.addLocs=this.checked"> أضف الأماكن الجديدة (${mx.newLocs.length}) لإعدادات المواقع</label>`:''}<button class="btn" ${cr.length+up.length?'':'disabled'} onclick="mxApply()">تأكيد الاستيراد</button><button class="btn alt" onclick="mxCancel()">إلغاء</button></div><div id="mxmsg" class="msg"></div>`;
  }
  return h+'</div>';
}
async function mxApply(){
  if(!mx)return;
  if(!navigator.onLine){alert('لازم تكون متصل بالإنترنت أثناء الاستيراد');return}
  const jobs=[];let cI=0,cG=0,uG=0;
  if(mx.newLocs&&mx.newLocs.length&&mx.addLocs!==false)await saveSet('locations',{rows:[...locRows(),...mx.newLocs.map(x=>({b:LOC_B,f:x.f,d:'',r:x.p}))]});
  for(const r of mx.rows){
    if(r.action==='update'){
      const p={qty:r.qty};if(r.brand)p.brand=r.brand;if(r.model)p.model=r.model;if(r.cap){p.cap=r.cap;p.capu=r.capu}if(r.inst)p.inst=r.inst;
      const ex=assets.find(a=>a.id===r.id);if(ex)Object.assign(ex,p);
      jobs.push(()=>db.collection('assets').doc(r.id).update(p));uG++;
    }else if(r.action==='create'){
      const mk=(code,name,key)=>({code,name,type:r.type,loc:r.loc,...(r.f?{f:r.f}:{}),...(r.b?{b:r.b}:{}),r:r.place,cap:r.cap||0,capu:r.capu||'',brand:r.brand,model:r.model,inst:r.inst,life:'',value:0,notes:r.notes||'',mode:r.mode,qty:r.mode==='مجموعة'?r.qty:0,qtyFix:0,qtyDead:0,impKey:key,src:'استيراد حصر الغرف'});
      if(r.mode==='مجموعة'){const code=nextCodes(r.type,1)[0],id='as_'+code,o=mk(code,r.name,r.base);assets.push({id,...o});jobs.push(()=>db.collection('assets').doc(id).set(o));cG++}
      else r.keys.forEach(({k,key})=>{const code=nextCodes(r.type,1)[0],id='as_'+code,o=mk(code,r.name+(r.qty>1?' '+(k+1):''),key);assets.push({id,...o});jobs.push(()=>db.collection('assets').doc(id).set(o));cI++});
    }
  }
  const msg=document.getElementById('mxmsg');
  window.NOLOG=true;
  try{
    for(let i=0;i<jobs.length;i+=15){await Promise.all(jobs.slice(i,i+15).map(f=>f()));if(msg)msg.textContent='جاري الحفظ… '+Math.min(i+15,jobs.length)+' من '+jobs.length}
  }catch(e){window.NOLOG=false;alert('حصل خطأ أثناء الحفظ: '+e.message+'\nأعد الاستيراد (الموجود بيتخطى تلقائياً).');return}
  window.NOLOG=false;
  mx=null;render();toast('تم الاستيراد ✓ – أصول فردية '+cI+' · مجموعات '+cG+' · تحديث '+uG);
}
