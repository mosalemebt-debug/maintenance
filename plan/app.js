/* خطة المذاكرة: الحساب والعلامات والحفظ على الجهاز. */
(function () {
    'use strict';

    var D = window.PLAN_DATA;
    var HOURS_PER_WEEK = 9;
    var TICKS_KEY = 'plan-ticks.v1';
    var PACE_KEY = 'plan-pace.v1';
    var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

    var PACE_OPTIONS = [
        { value: 9, label: '٩ ساعات' },
        { value: 12, label: '١٢ ساعة' },
        { value: 15, label: '١٥ ساعة' }
    ];

    var PHASES = [
        { id: 'diploma', label: 'المرحلة ١', title: 'الدبلومة، الأبواب ١ إلى ١٢', span: 'الأسابيع ١ إلى ١٦' },
        { id: 'medical', label: 'المرحلة ٢', title: 'الأماكن الطبية وأنظمة العزل', span: 'الأسابيع ١٧ إلى ٢٠' },
        { id: 'office', label: 'المرحلة ٣', title: 'تسليمات المكتب الفني', span: 'الأسابيع ٢١ إلى ٢٣' },
        { id: 'pack', label: 'المرحلة ٤', title: 'تجميع الحزمة النهائية', span: 'الأسبوع ٢٤' }
    ];

    var arDigits = function (value) {
        return String(value).replace(/[0-9]/g, function (digit) { return AR_DIGITS[Number(digit)]; });
    };

    var hoursWord = function (hours) {
        return hours === 1 ? 'ساعة واحدة' : arDigits(hours) + ' ساعات';
    };

    var weeksWord = function (weeks) {
        if (weeks <= 0) return 'مفيش أسابيع';
        if (weeks === 1) return 'أسبوع واحد';
        if (weeks === 2) return 'أسبوعين';
        return arDigits(weeks) + ' أسبوع';
    };

    var hoursLeftWord = function (hours) {
        if (hours <= 0) return 'مفيش ساعات';
        if (hours === 1) return 'ساعة واحدة';
        if (hours === 2) return 'ساعتين';
        return arDigits(hours) + ' ساعة';
    };

    var arDate = function (date, withWeekday) {
        var day = date.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
        if (!withWeekday) return day;
        return date.toLocaleDateString('ar-EG', { weekday: 'long' }) + ' ' + day;
    };

    var esc = function (text) {
        return String(text == null ? '' : text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    };

    /* ---------- الحفظ على الجهاز ---------- */

    var readStore = function (key, fallback) {
        try {
            var raw = window.localStorage.getItem(key);
            return raw == null ? fallback : JSON.parse(raw);
        } catch (error) {
            return fallback;
        }
    };

    var writeStore = function (key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            /* المتصفح قافل التخزين: العلامات بتفضل في الصفحة، ومش بتتحفظ بعد ما تقفل. */
        }
    };

    var savedTicks = readStore(TICKS_KEY, []);
    var doneIds = {};
    if (Object.prototype.toString.call(savedTicks) === '[object Array]') {
        savedTicks.forEach(function (id) { doneIds[id] = true; });
    }

    var savedPace = Number(readStore(PACE_KEY, HOURS_PER_WEEK));
    var pace = [9, 12, 15].indexOf(savedPace) >= 0 ? savedPace : HOURS_PER_WEEK;

    /* ---------- البنود ---------- */

    var items = [];
    D.blocks.forEach(function (entry) {
        entry.block.weeks.forEach(function (week) {
            var index = items.length + 1;
            var id = 'w' + String(index).padStart(2, '0');
            /* ٢١٦ ساعة على ٢٤ أسبوع: الباب ١ ساعة، وأول أسبوع أوتوكاد ٨ ساعات، والباقي ٩. */
            var hours = index === 1 ? 1 : index === 2 ? 8 : HOURS_PER_WEEK;
            items.push({
                id: id,
                collection: entry.collection,
                title: week.title,
                hours: hours,
                detail: (entry.short || entry.block.label) + '، ' + hoursWord(hours)
            });
        });
    });

    var itemsByPhase = {};
    items.forEach(function (item) {
        if (!itemsByPhase[item.collection]) itemsByPhase[item.collection] = [];
        itemsByPhase[item.collection].push(item);
    });

    /* ---------- الحساب ---------- */

    var addDays = function (from, days) {
        var next = new Date(from.getFullYear(), from.getMonth(), from.getDate());
        next.setDate(next.getDate() + days);
        return next;
    };

    /* الأسبوع بيبدأ السبت ويقفل الجمعة، والحساب من أول سبت جاي. */
    var planStart = function (today) {
        var day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        day.setDate(day.getDate() + ((6 - day.getDay() + 7) % 7));
        return day;
    };

    var buildSchedule = function (today) {
        var start = planStart(today);
        var perPhase = PHASES.map(function (phase) {
            var phaseItems = itemsByPhase[phase.id] || [];
            var pending = phaseItems.filter(function (item) { return !doneIds[item.id]; });
            var hoursLeft = pending.reduce(function (sum, item) { return sum + item.hours; }, 0);
            return { phase: phase, items: phaseItems, pending: pending, hoursLeft: hoursLeft };
        });

        var cumulative = 0;
        var results = perPhase.map(function (entry) {
            var before = Math.ceil(cumulative / pace);
            cumulative += entry.hoursLeft;
            var after = Math.ceil(cumulative / pace);
            return {
                phase: entry.phase,
                doneCount: entry.items.length - entry.pending.length,
                totalCount: entry.items.length,
                hoursLeft: entry.hoursLeft,
                weeksLeft: after - before,
                finish: entry.hoursLeft === 0 ? null : addDays(start, after * 7 - 1)
            };
        });

        var totalHours = perPhase.reduce(function (sum, entry) {
            return sum + entry.items.reduce(function (inner, item) { return inner + item.hours; }, 0);
        }, 0);
        var hoursLeft = perPhase.reduce(function (sum, entry) { return sum + entry.hoursLeft; }, 0);
        var weeksLeft = Math.ceil(hoursLeft / pace);
        var first = perPhase.reduce(function (found, entry) { return found || entry.pending[0]; }, null);

        return {
            doneCount: perPhase.reduce(function (sum, entry) { return sum + entry.items.length - entry.pending.length; }, 0),
            totalCount: perPhase.reduce(function (sum, entry) { return sum + entry.items.length; }, 0),
            totalHours: totalHours,
            hoursLeft: hoursLeft,
            weeksLeft: weeksLeft,
            start: start,
            finish: hoursLeft === 0 ? null : addDays(start, weeksLeft * 7 - 1),
            next: first ? first : null,
            phases: results
        };
    };

    var phaseLine = function (result) {
        if (result.totalCount === 0) return 'بنود المرحلة دي لسه بتتحمّل.';
        if (result.hoursLeft === 0) return 'خلصت المرحلة دي كلها، ' + arDigits(result.totalCount) + ' بند.';
        var pending = result.totalCount - result.doneCount;
        return 'باقي ' + arDigits(pending) + ' بند، ' + weeksWord(result.weeksLeft) + ' على وتيرتك، وبتخلص ' + arDate(result.finish, true) + '.';
    };

    /* ---------- الرسم ---------- */

    var factItems = [
        { key: 'done', label: 'خلصت' },
        { key: 'left', label: 'الباقي' },
        { key: 'next', label: 'اللي جاي' },
        { key: 'finish', label: 'تخلص' }
    ];

    var factsHtml = function (rows) {
        return rows.map(function (row) {
            return '<div class="fact"><dt>' + esc(row.label) + '</dt><dd' + (row.key ? ' data-fact="' + row.key + '"' : '') + '>' + esc(row.value) + '</dd></div>';
        }).join('');
    };

    var rowsHtml = function (rows) {
        return '<div class="rows">' + rows.map(function (row) {
            return '<div class="row"><div class="row-name"><bdi>' + esc(row.name) + '</bdi></div>' +
                (row.detail ? '<div class="row-detail">' + esc(row.detail) + '</div>' : '') + '</div>';
        }).join('') + '</div>';
    };

    var calloutHtml = function (title, body, tone) {
        return '<div class="callout' + (tone === 'warning' ? ' warning' : '') + '">' +
            '<p class="callout-title">' + esc(title) + '</p><p>' + body + '</p></div>';
    };

    var groupHtml = function (label, heading, body, extraClass) {
        return '<section class="group' + (extraClass ? ' ' + extraClass : '') + '">' +
            '<p class="group-label">' + esc(label) + '</p>' +
            (heading ? '<h2 class="group-heading">' + esc(heading) + '</h2>' : '') + body + '</section>';
    };

    var sourceHtml = function (source) {
        var name = '<bdi>' + esc(source.name) + '</bdi>';
        var lead = source.href
            ? '<a href="' + esc(source.href) + '" target="_blank" rel="noopener">' + name + '</a>'
            : '<strong>' + name + '</strong>';
        return '<p>' + lead + '، ' + esc(source.meta) + '</p>';
    };

    var blockHtml = function (entry, sources) {
        var block = entry.block;
        var weeks = block.weeks.map(function (week) {
            return { name: 'الأسبوع ' + arDigits(week.n) + '، ' + week.title, detail: week.detail };
        });
        var body = '<p>' + esc(block.goal) + '</p>' + rowsHtml(weeks) +
            '<h3 class="sub">جوه الباب</h3><p>' + esc(block.inside) + '</p>' +
            (sources ? '<h3 class="sub">المصادر</h3>' + sources.map(sourceHtml).join('') : '') +
            calloutHtml('مخرج الباب', esc(block.output));
        return groupHtml(block.label + '، ' + block.span, block.title, body);
    };

    var phaseHtml = function (phase) {
        var phaseItems = itemsByPhase[phase.id] || [];
        var list = phaseItems.map(function (item) {
            return '<li class="item" data-item="' + item.id + '">' +
                '<label class="item-row">' +
                '<input class="item-check" type="checkbox" data-id="' + item.id + '">' +
                '<span class="item-text">' +
                '<span class="item-title"><bdi>' + esc(item.title) + '</bdi></span>' +
                '<span class="item-meta">' + esc(item.detail) + '</span>' +
                '</span></label></li>';
        }).join('');
        return '<section class="group" data-phase-group="' + phase.id + '">' +
            '<p class="group-label">' + esc(phase.label + '، ' + phase.span) + '</p>' +
            '<h2 class="group-heading">' + esc(phase.title) + '</h2>' +
            '<p class="phase-line" data-phase-line="' + phase.id + '"></p>' +
            '<ul class="items">' + list + '</ul></section>';
    };

    var paceHtml = function () {
        return '<p class="pace-label" id="pace-label">الوتيرة</p>' +
            '<div class="choice" role="group" aria-labelledby="pace-label">' +
            PACE_OPTIONS.map(function (option) {
                return '<button type="button" data-pace="' + option.value + '" aria-pressed="false">' + esc(option.label) + '</button>';
            }).join('') + '</div>';
    };

    var projectsHtml = D.projects.map(function (project) {
        return '<h3 class="sub">مشروع ' + arDigits(project.n) + ': ' + esc(project.title) + '</h3>' +
            '<p>' + esc(project.why) + '</p>' +
            '<ul class="bullets">' + project.contents.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>';
    }).join('');

    var html =
        '<header class="head">' +
        '<h1>خطة ٢٤ أسبوع على دبلومة التوزيع الكهربي</h1>' +
        '<p class="head-fact">٢٤ أسبوع، ٩ ساعات في الأسبوع، وبتتعدل مع كل بند تعلّم عليه</p>' +
        '<p class="head-intro">الخطة بقت قايمة عليها علامات: كل بند تخلصه وتعلّم عليه بيطلع من الشغل الباقي، والباقي بيتوزّع تاني من أول يوم سبت بنفس وتيرتك، فتاريخ الخلاص بيقرب كل ما تخلص أسرع. الأبواب الاثنا عشر هي العمود الفقري زي ما هي، وكل باب بيتقفل بمخرج من مخرجاتها.</p>' +
        '<figure class="cover"><img src="cover.jpg" width="1200" height="800" alt="مقطع داخلي لمبنى مستشفى يوضح غرفة لوحات كهربائية ومسارات كابلات متجهة لغرفة عمليات" fetchpriority="high">' +
        '<figcaption class="caption">رسم توضيحي، مش صورة من مستشفاك.</figcaption></figure>' +
        '</header>' +

        '<section class="group" id="live">' +
        '<p class="group-label">الخطة دلوقتي</p>' +
        '<div class="bar" aria-hidden="true"><div class="bar-fill" id="bar-fill"></div></div>' +
        '<p class="live-caption" id="live-caption" aria-live="polite"></p>' +
        '<dl class="facts">' + factsHtml(factItems) + '</dl>' +
        paceHtml() +
        '<p class="caption">٩ ساعات هي وتيرة الخطة الأصلية. اللي تختاره بيغيّر تاريخ الخلاص على طول.</p>' +
        calloutHtml('إزاي الخطة بتتعدل', 'علّم على البند لما تخلصه. البند بيطلع من الشغل الباقي، والباقي بيتوزّع من أول يوم سبت بنفس وتيرتك، فتاريخ الخلاص بيقرب. العلامات بتتحفظ على الجهاز، فبتلاقيها زي ما سبتها لما تفتح البرنامج تاني.') +
        '</section>' +

        groupHtml('العلامات', 'علّم على اللي خلصته',
            '<p>دي البنود اللي بتعلّم عليها، بترتيب الخطة. كل بند ٩ ساعات، ما عدا الباب ١ (ساعة واحدة) وأول أسبوع من الأوتوكاد (٨ ساعات)، فمجموع الخطة ٢١٦ ساعة على ٢٤ أسبوع. البند اللي بتعلّم عليه بيتشطب وبيطلع من الحساب، والباقي بيتحرك لوحده.</p>') +

        PHASES.map(phaseHtml).join('') +

        groupHtml('قبل ما تبدأ', '',
            '<dl class="facts">' + factsHtml([
                { label: 'الوقت', value: '٩ ساعات في الأسبوع: ساعة في أيام الشغل، وأربع ساعات في يوم الراحة' },
                { label: 'العمود الفقري', value: 'أبواب الدبلومة بترتيبها، من غير ما تقفز باب' },
                { label: 'الأسلوب', value: 'كل باب بيتقفل بمخرج مكتوب. مفيش أسبوع بيعدّي من غير ملف' },
                { label: 'المستشفى', value: 'الأولوية دايماً للمكان اللي انت شايفه كل يوم' }
            ]) + '</dl>' +
            calloutHtml('اللي اتشال من الخطة القديمة', 'الأوتوكاد، والديلاكس، والـETAP، وتصميم التوزيع، واللوحات، والتأريض، وحصر الكميات: كل ده جوه الدبلومة، فمش هتشتريه ولا تتفرج عليه مرتين. فضل برّه الدبلومة الجزء الطبي، وتسليمات المكتب الفني، والصيانة.')) +

        groupHtml('الدبلومة', 'اللي بتقرا عليه',
            '<dl class="facts">' + factsHtml(D.diplomaFacts) + '</dl>' +
            '<p>صفحة الدبلومة: <a href="' + esc(D.diplomaUrl) + '" target="_blank" rel="noopener"><bdi>Electrical Distribution Course</bdi></a></p>' +
            calloutHtml('طابقت الصفحة مع وصفك', 'الصفحة فيها ١٢ باب بنفس الترتيب اللي انت كتبته، من المقدمة والمقاولات لحد التأريض وحصر الكميات. مفيش باب زايد ولا ناقص، فالجلسة اللي جاية مش محتاجة مراجعة تاني.')) +

        groupHtml('المرجع', 'إيه اللي في كل باب',
            '<p>تحت كل باب اللي جواه والمخرج اللي بيقفله، والمصادر برّه الدبلومة. الترتيب ده هو ترتيب الدبلومة نفسه: باب الأوتوكاد أطول باب فخد ٣ أسابيع، والأبواب الصغيرة زي التأريض وحصر الكميات خدت أسبوع لكل واحد.</p>') +

        D.blocks.filter(function (entry) { return entry.collection === 'diploma'; })
            .map(function (entry) { return blockHtml(entry); }).join('') +

        groupHtml('برّه الدبلومة', 'اللي الدبلومة مش بتعلّمه',
            '<p>تلات حاجات بس. الباب الطبي هو اللي بيفرّقك، والمكتب الفني هو اللي بيحوّل شغلك لورق بيتسلّم، والصيانة هي دخلك الحالي ومصدر الأمثلة.</p>') +

        D.blocks.filter(function (entry) { return entry.collection === 'medical'; })
            .map(function (entry) { return blockHtml(entry, D.medicalSources); }).join('') +
        D.blocks.filter(function (entry) { return entry.collection === 'office'; })
            .map(function (entry) { return blockHtml(entry, D.officeSources); }).join('') +
        D.blocks.filter(function (entry) { return entry.collection === 'pack'; })
            .map(function (entry) { return blockHtml(entry); }).join('') +

        groupHtml('المشاريع', 'المشاريع الثلاثة',
            '<p>التلاتة مش تمارين. كل واحد بيطلع حزمة كاملة تفتحها في أي إنترفيو، ومحدش فيهم بيبدأ من الصفر: الأول من شغلك، والتاني تصميم كامل، والتالت بيوسّعك. ومخرجاتهم هي نفسها مخرجات أبواب الدبلومة، فمش هتعمل شغل مرتين.</p>' + projectsHtml) +

        groupHtml('الخط اللي ميقفش', 'الصيانة',
            '<p>ساعتين في الأسبوع من شغلك الحالي، بيدخلوا الخطة كتطبيق مش كمذاكرة. اللي بيفرق إن كل واحدة بتتحول لورقة في ملف، فتبقى جزء من الشغل اللي بتقدمه.</p>' +
            rowsHtml(D.maintenance.map(function (item) { return { name: item.name, detail: item.detail }; }))) +

        groupHtml('التكلفة', '',
            '<dl class="facts">' + factsHtml(D.costs) + '</dl>') +

        groupHtml('اقرا ده قبل ما تدفع', 'ملاحظات',
            calloutHtml('الدبلومة آخر تحديث ٢٠٢١', 'المحتوى قديم في حاجات زي أسعار ومواصفات الأجهزة. خُد منها الطريقة والترتيب، وخُد الأرقام والاشتراطات من النسخة السارية من الكود المصري والمعيار، مش من المحاضرة.', 'warning') +
            calloutHtml('البرامج مش مجانية كلها', 'DIALux مجاني، وETAP ليه نسخة تجريبية ٣٠ يوم، وAutoCAD مش مجاني فاستخدم رخصة الشغل. متشتريش أي كورس تاني في الأبواب اللي الدبلومة بتغطيها.') +
            calloutHtml('لو أسبوع فاتك', 'متعوّضوش بالمذاكرة. الخطة بتعيد ترتيب الباقي من أول يوم سبت لوحدها، والأسبوع اللي فات بيتحوّل لأسبوع في الآخر. الخطة بتتقاس بالمخرجات مش بالتاريخ.')) +

        groupHtml('على الموبايل', 'ثبّت البرنامج',
            '<p>من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية»، البرنامج بيفتح بعدها لوحده زي أي تطبيق، وبيشتغل من غير إنترنت.</p>') +

        '<p class="closing">الخطة اتعدلت في ٢٥ ديسمبر ٢٠٢٦: بقت عليها علامات، والباقي بيترتب لوحده من أول يوم سبت بعد اليوم اللي بتفتح فيه البرنامج. صفحة الدبلومة والمصادر اتفحصت في ٢١ ديسمبر ٢٠٢٦. مفيش حاجة اتسجلت أو اتدفعت من الصفحة دي. العلامات والوتيرة محفوظين على الجهاز اللي بتفتح منه.</p>';

    var app = document.getElementById('app');
    app.innerHTML = html;

    /* ---------- التحديث ---------- */

    var barFill = document.getElementById('bar-fill');
    var liveCaption = document.getElementById('live-caption');
    var paceButtons = Array.prototype.slice.call(app.querySelectorAll('.choice button[data-pace]'));
    var checkboxes = Array.prototype.slice.call(app.querySelectorAll('.item-check'));
    var phaseLines = {};
    Array.prototype.forEach.call(app.querySelectorAll('[data-phase-line]'), function (node) {
        phaseLines[node.getAttribute('data-phase-line')] = node;
    });

    var setFact = function (key, value) {
        var node = app.querySelector('[data-fact="' + key + '"]');
        if (node) node.textContent = value;
    };

    var update = function () {
        var schedule = buildSchedule(new Date());
        var doneHours = Math.max(schedule.totalHours - schedule.hoursLeft, 0);
        var percent = schedule.totalHours === 0 ? 0 : Math.round((doneHours / schedule.totalHours) * 100);

        barFill.style.width = percent + '%';
        liveCaption.textContent = 'خلصت ' + arDigits(schedule.doneCount) + ' من ' + arDigits(schedule.totalCount) +
            ' بند، و' + arDigits(doneHours) + ' ساعة من ' + arDigits(schedule.totalHours) + '.';

        setFact('done', arDigits(schedule.doneCount) + ' من ' + arDigits(schedule.totalCount) + ' بند');
        setFact('left', weeksWord(schedule.weeksLeft) + '، ' + hoursLeftWord(schedule.hoursLeft));
        setFact('next', schedule.next ? schedule.next.title + '، من ' + arDate(schedule.start) : 'مفيش بند باقي');
        setFact('finish', schedule.finish ? arDate(schedule.finish, true) : 'خلصت الخطة');

        paceButtons.forEach(function (button) {
            button.setAttribute('aria-pressed', String(Number(button.getAttribute('data-pace')) === pace));
        });

        checkboxes.forEach(function (box) {
            var id = box.getAttribute('data-id');
            var isDone = !!doneIds[id];
            box.checked = isDone;
            var row = box.closest('.item');
            if (row) row.classList.toggle('done', isDone);
        });

        schedule.phases.forEach(function (result) {
            var node = phaseLines[result.phase.id];
            if (node) node.textContent = phaseLine(result);
        });
    };

    app.addEventListener('change', function (event) {
        var target = event.target;
        if (!target || !target.classList || !target.classList.contains('item-check')) return;
        var id = target.getAttribute('data-id');
        if (target.checked) doneIds[id] = true;
        else delete doneIds[id];
        writeStore(TICKS_KEY, Object.keys(doneIds));
        update();
    });

    app.addEventListener('click', function (event) {
        var button = event.target.closest ? event.target.closest('.choice button[data-pace]') : null;
        if (!button) return;
        var next = Number(button.getAttribute('data-pace'));
        if ([9, 12, 15].indexOf(next) < 0 || next === pace) return;
        pace = next;
        writeStore(PACE_KEY, pace);
        update();
    });

    update();

    /* ---------- التشغيل من غير إنترنت ---------- */

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('sw.js').catch(function () { /* البرنامج بيفتح عادي من غير كاش */ });
        });
    }
})();
