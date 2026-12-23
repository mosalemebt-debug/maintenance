/* بطاقات الطوارئ والبدائل للمرافق الحرجة (P2-12) */
/* المحتوى مبني على خطة المرافق 3.3 و5.1.1.3 و5.1.2.2، ومصحّح على تأكيدات مدير الصيانة الميدانية */
const EMCARDS=[
  {k:'elec',t:'انقطاع الكهرباء / فشل المولد',ic:'⚡',
   facts:['مولد واحد GEN-01 قدرة 100 ك.ف.أ','لوحة ATS تقلب الحمل تلقائياً','المصعد ينزل تلقائياً لأقرب طابق ويفتح أبوابه'],
   steps:['اتأكد إن ATS قلبت على المولد خلال ١٠–١٥ ثانية، وسجّل وقت الانقطاع.','راجع حمل المولد: الأولوية لشبكة الغازات، طلمبات المياه والحريق، غرفة الداتا، المصعد، المطبخ، أقسام الطوارئ والعمليات والحضانات.','لو المولد ما اشتغلش: بلّغ شركة ماجيك (زياراتهم من ٢٧ لآخر الشهر) واتفق على مولد خارجي من شركة متخصصة.','افصل الأحمال غير الحرجة (تكييفات غير طوارئ، مغسلة، سخانات) لو الحمل زاد عن ٨٠٪.','سجّل كل انقطاع في سجل الأعطال بوقت البداية والنهاية وزمن التوقف.'],
   alt:'مولد خارجي مستأجر من شركة متخصصة + التواصل مع شركة الكهرباء',resp:'مدير الصيانة / فني الكهرباء',tel:'شركة ماجيك – المولدات (٢٧ → آخر الشهر)'},
  {k:'water',t:'انقطاع المياه أو تلوث الخزانات',ic:'💧',
   facts:['خزانا شرب TK-01 وTK-02 سعة ٢ م³ لكل واحد','خزان إطفاء TK-03 سعة ١٠ م³','تطهير الخزانات كل ٣ شهور مع تحليل مياه معتمد'],
   steps:['اتأكد من مستوى الخزانات وعوامات التغذية، وسجّل القراءة.','لو الانقطاع من الشبكة: بلّغ شركة المياه لتوفير فناطيس واملأ الخزانات.','لو التحليل غير مطابق: اقفل الخزان، استخدم الخزان الآخر، وأعد التطهير والتحليل قبل الاستخدام.','راجع ضغط طلمبات المياه، ولو الضغط وقع راجع الجوكي والمصافي.','سجّل الواقعة ونتيجة التحليل في البرنامج (الخزانات والمياه).'],
   alt:'فناطيس مياه من شركة المياه + التحويل بين الخزانات (مناورة)',resp:'فني السباكة / مدير الصيانة',tel:'شركة المياه – الطوارئ'},
  {k:'gas',t:'انخفاض ضغط الغازات الطبية أو تسريب',ic:'🫁',
   facts:['محطة غازات مركزية + راك أكسجين ونيتروجين وCO2 وكومبريسور هواء طبي','لا توجد أجهزة إنذار غازات في الموقع — الفحص يدوي بالقراءة اليومية'],
   steps:['اقرأ ضغط كل شبكة من المخفض وسجّلها في سجل الغازات.','لو الضغط أقل من المعدل: راجع المخفض الاحتياطي وحوّل عليه.','افحص الوصلات والمحابس بحثاً عن تسريب بصابون أو كاشف، وافتح التهوية.','لو التسريب في شبكة: اقفل محبس الشبكة، وأبلغ فني الغازات، ونقل المرضى على أسطوانات محمولة.','سجّل حركة الأسطوانات (فارغ/ممتلئ/ضغط) في سجل الأسطوانات.'],
   alt:'مخفض احتياطي + أسطوانات أكسجين احتياطية على كل دور',resp:'فني الغازات الطبية',tel:'مورد الغازات الطبية'},
  {k:'lift',t:'توقف المصعد أو حبس أشخاص',ic:'🛗',
   facts:['مصعد واحد حمولة ٩٥٠ كجم','ينزل تلقائياً لأقرب طابق ويفتح أبوابه عند انقطاع الكهرباء','شركة الكتر للمصاعد: زيارة من ١ إلى ٧ من كل شهر'],
   steps:['اتأكد إن الكهرباء واصلة للمصعد من المولد، وسجّل الحالة.','طمّن المحبوسين، وامنع محاولة فتح الأبواب من الداخل.','لو المصعد مش رجع لأقرب طابق: اتصل بشركة الكتر فوراً، وممنوع الإنزال اليدوي من غير فني الشركة.','علّق لافتة «خارج الخدمة» على باب المصعد.','سجّل العطل والزمن في سجل الأعطال، وأصدر JobSheet للشركة.'],
   alt:'السلالم + نقل المرضى على كرسي/سرير متحرك',resp:'فني الكهرباء / شركة المصاعد',tel:'شركة الكتر – المصاعد (١ → ٧ من كل شهر)'},
  {k:'fire',t:'فشل مضخة الحريق أو حريق',ic:'🔥',
   facts:['مضخة حريق FP-01 قدرة ١٥ حصان','مضخة جوكي FP-02 قدرة ١.٥ حصان (بديل مركّب للحفاظ على الضغط، مش المضخة الأصلية)','مضخة مياه الشرب WP-01 قدرة ٢ حصان ومربوطة بالخزانين TK-01 وTK-02','خزان إطفاء TK-03 سعة ١٠ م³','مضخة الحريق مغذية من خط الطوارئ'],
   steps:['اتأكد إن المضخة على وضع الأوتوماتيك، وسجّل ضغط الشبكة.','لو المضخة ما اشتغلتش أوتوماتيك: شغّلها يدوي من لوحة التحكم.','لو المضخة فشلت: أبلغ الدفاع المدني والمورد فوراً، وابدأ إخلاء المنطقة.','افحص مستوى خزان الإطفاء والعوامات.','سجّل الواقعة وأصدر JobSheet للمورد.'],
   alt:'مضخة الجوكي للحفاظ على الضغط + إطفاء يدوي + الدفاع المدني',resp:'مدير الصيانة',tel:'الدفاع المدني ١٨٠ / مورد مكافحة الحريق'},
  {k:'tel',t:'عطل السنترال أو الاتصالات',ic:'☎️',
   facts:['سنترال داخلي في غرفة IT','شركة السنترال تزور نصف سنوي'],
   steps:['اتأكد من التيار والباتري في راك السنترال.','لو العطل في الخطوط الخارجية: بلّغ شركة الاتصالات.','استخدم الموبايل كبديل فوري لأرقام الطوارئ والأقسام.','سجّل العطل وأصدر JobSheet للشركة.'],
   alt:'الموبايل المباشر لكل قسم + خط طوارئ مستقل',resp:'فني IT',tel:'شركة الاتصالات / شركة السنترال'}
];
function vEmerg(){
  const approved=(settings.emerg||{}).approved||'';
  return `<div class="card"><b>بطاقات الطوارئ</b><div class="msg">بطاقة لكل مرفق حرج: الخطوات المرقمة، البديل، المسئول، وأرقام الطوارئ. اطبعها A5 وعلّقها في غرفة المولد والمحطة وغرفة IT.</div>
  <div class="row" style="margin-top:6px"><label>اعتماد البطاقات (الاسم والتاريخ)<input id="em_appr" data-keep="1" value="${esc(approved)}" placeholder="مثال: م/ محمد خالد – 17/12/2026"></label><button class="btn" onclick="emApprove()">حفظ الاعتماد</button><button class="btn alt" onclick="emPrintAll()">طباعة كل البطاقات A5</button></div></div>
  ${EMCARDS.map(c=>`<div class="card"><b>${c.ic} ${esc(c.t)}</b>
  <div class="msg" style="margin-top:4px"><b>ثوابت الموقع:</b> ${c.facts.map(esc).join(' · ')}</div>
  <ol style="margin:6px 18px 6px 0;padding:0">${c.steps.map(s=>`<li style="margin:3px 0">${esc(s)}</li>`).join('')}</ol>
  <div class="msg"><b>البديل:</b> ${esc(c.alt)} · <b>المسئول:</b> ${esc(c.resp)} · <b>الطوارئ:</b> ${esc(c.tel)}</div>
  <div class="row" style="margin-top:6px"><button class="btn sm alt" onclick="emPrint('${c.k}')">طباعة البطاقة A5</button></div></div>`).join('')}`;
}
async function emApprove(){
  if(window.ROLE!=='admin'){alert('اعتماد البطاقات من صلاحية مدير الصيانة فقط');return}
  const v=(document.getElementById('em_appr')||{}).value||'';
  await saveSet('emerg',{approved:v.trim()});toast('تم حفظ الاعتماد ✓');render();
}
function emPage(c){
  const ap=(settings.emerg||{}).approved||'';
  return `<div class="prpage rtl" style="width:520px;font-size:11px"><div style="text-align:center">${logoImg(40)}</div><div class="t" style="text-align:center">${esc(c.ic)} ${esc(c.t)}</div>
  <div class="g" style="text-align:center;margin-bottom:4px">مستشفى الابتسامة – قسم الصيانة – بطاقة طوارئ</div>
  <table style="margin-top:4px"><tr><td class="l"><div class="g">ثوابت الموقع</div>${c.facts.map(esc).join('<br>')}</td></tr></table>
  <table style="margin-top:4px"><tr><td class="l" style="vertical-align:top"><div class="g">الخطوات</div><ol style="margin:4px 16px 0 0;padding:0">${c.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></td></tr></table>
  <table style="margin-top:4px"><tr><td class="l"><div class="g">البديل</div>${esc(c.alt)}</td></tr><tr><td class="l"><div class="g">المسئول</div>${esc(c.resp)}</td></tr><tr><td class="l"><div class="g">أرقام الطوارئ</div>${esc(c.tel)}</td></tr></table>
  <table style="margin-top:6px"><tr><td class="l" style="height:34px"><div class="g">اعتماد مدير الصيانة</div>${esc(ap)}</td></tr></table></div>`;
}
function emPrintAll(){emShow(EMCARDS)}
function emPrint(k){const c=EMCARDS.find(x=>x.k===k);if(c)emShow([c])}
function emShow(list){
  const old=document.getElementById('prv');if(old)old.remove();
  const o=document.createElement('div');o.id='prv';
  o.innerHTML=`<div class="prtools"><b>بطاقات الطوارئ (${list.length}) – معاينة A5</b><div class="row" style="margin-top:8px"><button class="btn" onclick="emDoPrint()">طباعة</button><button class="btn alt" onclick="document.getElementById('prv').remove()">إغلاق</button></div></div><div id="prpages">${list.map(emPage).join('')}</div>`;
  document.body.appendChild(o);
}
function emDoPrint(){
  const st=document.createElement('style');st.id='em_a5';st.textContent='@media print{@page{size:A5 portrait;margin:6mm}#prpages .prpage{width:100%;padding:0;page-break-after:always}}';
  document.head.appendChild(st);window.print();setTimeout(()=>{const s=document.getElementById('em_a5');if(s)s.remove()},1500);
}
