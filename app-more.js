/* دوائي — أدوات إضافية 2 (تقرير، جدول الثلاجة، تحليل، تفاصيل الدوا، ألبوم، ...). محلي بالكامل. */
window.DAWMore = function (S, H) {
  'use strict';
  var esc = H.esc, head = H.head, backBtn = H.backBtn, open = H.open, val = H.val;

  function ex() {
    var e = H.ex();
    if (!e.medx) e.medx = {};
    if (!Array.isArray(e.questions)) e.questions = [];
    if (!Array.isArray(e.injections)) e.injections = [];
    if (!Array.isArray(e.gaps)) e.gaps = [];
    if (!Array.isArray(e.album)) e.album = [];
    if (!e.flags) e.flags = {};
    return e;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function perDay(m) {
    var n = (m.times || []).length, t = m.scheduleType || 'daily';
    if (t === 'weekdays') return n * ((m.weekdays || []).length / 7);
    if (t === 'alternate') return n / 2;
    return n;
  }
  function printHtml(title, body) {
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-9999px;width:0;height:0;border:0';
    document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open();
    d.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
      'body{font-family:Tahoma,Arial,sans-serif;padding:18px;color:#111}h1{font-size:20px;margin:0 0 6px}h2{font-size:15px;margin:16px 0 6px}' +
      'table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:6px 8px;font-size:13px;text-align:center}' +
      '.box{display:inline-block;width:26px;height:26px;border:2px solid #222;border-radius:4px}p,li{font-size:13px;line-height:1.7}.small{color:#555;font-size:11px}' +
      '</style></head><body>' + body + '</body></html>');
    d.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(function () { f.remove(); }, 4000); }, 300);
  }
  function addDays(k, n) { return S.addDays(k, n); }
  function nowKey() { return S.todayKey(); }

  /* ---- إحصائيات ---- */
  function collect(days) {
    var st = S.getState(), today = nowKey(), now = new Date(), per = {}, list = [];
    st.medicines.forEach(function (m) { per[m.id] = { med: m, due: 0, taken: 0, missed: 0 }; });
    for (var i = 0; i < days; i++) {
      var k = addDays(today, -i);
      S.dosesForDate(k).forEach(function (d) {
        if (S.doseDate(d.date, d.time) > now) return;
        var s = S.doseStatus(d, now), r = per[d.medicineId]; if (!r) return;
        r.due++; if (s === 'taken') r.taken++; else r.missed++;
        list.push({ d: d, s: s, k: k });
      });
    }
    return { per: per, list: list };
  }
  function pct(a, b) { return b ? Math.round(a * 100 / b) : 0; }

  /* ---- تقرير للدكتور ---- */
  function reportData() {
    var st = S.getState(), c = collect(30), due = 0, taken = 0, rows = [], lines = [];
    var byDoc = {};
    Object.keys(c.per).forEach(function (id) {
      var r = c.per[id]; due += r.due; taken += r.taken;
      if (!r.due && (r.med.scheduleType || 'daily') !== 'prn') return;
      var doc = (ex().medx[id] || {}).doctor || 'من غير تحديد دكتور';
      (byDoc[doc] = byDoc[doc] || []).push(r);
    });
    var tbl = '';
    Object.keys(byDoc).forEach(function (doc) {
      tbl += '<tr><th colspan="4">' + esc(doc) + '</th></tr>';
      lines.push('— ' + doc);
      byDoc[doc].forEach(function (r) {
        tbl += '<tr><td>' + esc(r.med.name) + '</td><td>' + esc(S.medDoseText(r.med)) + '</td><td>' + esc((r.med.times || []).map(S.fmtTime).join(' / ')) + '</td><td>' + (r.due ? pct(r.taken, r.due) + '% (' + r.taken + '/' + r.due + ')' : '—') + '</td></tr>';
        lines.push('• ' + r.med.name + ' — ' + S.medDoseText(r.med) + ' — ' + (r.med.times || []).map(S.fmtTime).join(' / ') + (r.due ? ' — التزام ' + pct(r.taken, r.due) + '%' : ''));
      });
    });
    var pr = st.profile || {}, v = (st.vitals || []).slice(0, 5);
    var vit = v.map(function (x) { return x.date + ': ' + (x.type === 'bp' ? 'ضغط ' + x.sys + '/' + x.dia : x.type === 'sugar' ? 'سكر ' + x.value : 'وزن ' + x.value); });
    var notes = ex().notes.slice(0, 6).map(function (n) { return n.date + ' ' + (n.medName ? '(' + n.medName + ') ' : '') + n.text; });
    var qs = ex().questions.map(function (q) { return q.text; });
    var head1 = 'ملخص آخر 30 يوم — ' + (pr.name || 'مريض') + (pr.allergies ? '\nحساسية: ' + pr.allergies : '') + (pr.conditions ? '\nحالات مزمنة: ' + pr.conditions : '');
    var text = head1 + '\nالتزام عام: ' + pct(taken, due) + '% (' + taken + ' من ' + due + ' جرعة)\n' + lines.join('\n') +
      (vit.length ? '\nآخر القياسات:\n' + vit.join('\n') : '') + (notes.length ? '\nملاحظات أعراض:\n' + notes.join('\n') : '') + (qs.length ? '\nأسئلة للدكتور:\n' + qs.map(function (q) { return '- ' + q; }).join('\n') : '') +
      '\n(سجل شخصي من تطبيق دوائي، مش تشخيص طبي)';
    var html = '<h1>ملخص الأدوية — دوائي</h1><p>' + esc(pr.name || '') + ' — آخر 30 يوم — ' + nowKey() + '</p>' +
      (pr.allergies ? '<p><b>حساسية:</b> ' + esc(pr.allergies) + '</p>' : '') + (pr.conditions ? '<p><b>حالات مزمنة:</b> ' + esc(pr.conditions) + '</p>' : '') +
      '<p><b>الالتزام العام: ' + pct(taken, due) + '%</b> (' + taken + ' من ' + due + ' جرعة)</p>' +
      '<table><tr><th>الدوا</th><th>الجرعة</th><th>المواعيد</th><th>الالتزام</th></tr>' + tbl + '</table>' +
      (vit.length ? '<h2>آخر القياسات</h2><ul>' + vit.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (notes.length ? '<h2>ملاحظات أعراض</h2><ul>' + notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (qs.length ? '<h2>أسئلة للدكتور</h2><ul>' + qs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="small">سجل شخصي من تطبيق دوائي لمساعدة المتابعة، مش تشخيص ولا نصيحة طبية.</p>';
    return { text: text, html: html, overall: pct(taken, due) };
  }
  function openReport() {
    var r = reportData();
    open(head('تقرير للدكتور', 'ملخص 30 يوم: الأدوية والالتزام والقياسات') + '<div class="modal-body">' + backBtn() +
      '<div class="water-count">' + r.overall + '% <small>التزام آخر 30 يوم</small></div>' +
      '<pre class="report-pre">' + esc(r.text) + '</pre>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary" data-tool="report-print">اطبع / PDF</button>' +
      '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + H.waLink(r.text) + '">واتساب</a></div>' +
      '<p class="field-hint">سجل شخصي للمتابعة، مش تشخيص ولا نصيحة طبية.</p></div>', 'تقرير');
  }

  /* ---- جدول الثلاجة ---- */
  function fridgeHtml() {
    var st = S.getState(), today = nowKey(), cols = '', rows = '';
    var names = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    for (var i = 0; i < 7; i++) { var k = addDays(today, i); cols += '<th>' + names[S.parseDateKey(k).getDay()] + '<br><span class="small">' + k.slice(5) + '</span></th>'; }
    st.medicines.forEach(function (m) {
      if ((m.scheduleType || 'daily') === 'prn') return;
      (m.times || []).forEach(function (t) {
        rows += '<tr><td style="text-align:right"><b>' + esc(m.name) + '</b><br><span class="small">' + esc(S.medDoseText(m)) + ' — ' + esc(S.fmtTime(t)) + '</span></td>';
        for (var i2 = 0; i2 < 7; i2++) rows += '<td>' + (S.dosesForDate(addDays(today, i2)).some(function (d) { return d.medicineId === m.id && d.time === t; }) ? '<span class="box"></span>' : '<span class="small">—</span>') + '</td>';
        rows += '</tr>';
      });
    });
    return '<h1>جدول الأدوية الأسبوعي — دوائي</h1><p class="small">علّم المربع بعد ما تاخد الجرعة. من ' + today + '</p><table><tr><th>الدوا والميعاد</th>' + cols + '</tr>' + rows + '</table>';
  }
  function openFridge() {
    open(head('جدول الثلاجة', 'ورقة أسبوعية بمربعات كبيرة تتعلق على الثلاجة') + '<div class="modal-body">' + backBtn() +
      '<div class="fridge-prev">' + fridgeHtml().replace(/<h1>.*?<\/h1>/, '') + '</div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="fridge-print">اطبع الجدول</button></div>', 'جدول');
  }

  /* ---- طمّن العيلة ---- */
  function familyText() {
    var now = new Date(), key = nowKey(), ds = S.dosesForDate(key), st = S.getState(), lines = [], tk = 0, pend = 0;
    ds.forEach(function (d) {
      var s = S.doseStatus(d, now);
      if (s === 'taken') tk++; else if (s === 'pending') pend++;
      lines.push((s === 'taken' ? '✅ ' : s === 'pending' ? '⏳ ' : '⚠️ ') + d.med.name + ' ' + S.fmtTime(d.time));
    });
    return (st.profile && st.profile.name ? st.profile.name + ': ' : '') + 'ملخص جرعات النهاردة — خدت ' + tk + ' من ' + ds.length + '\n' + lines.join('\n') + '\n(مرسل يدوياً من تطبيق دوائي)';
  }
  function openFamily() {
    var t = familyText();
    open(head('طمّن العيلة', 'رسالة جاهزة بملخص جرعات النهاردة') + '<div class="modal-body">' + backBtn() +
      '<pre class="report-pre">' + esc(t) + '</pre><div class="btn-row"><a class="btn btn-primary" target="_blank" rel="noopener" href="' + H.waLink(t) + '">واتساب</a>' +
      '<a class="btn btn-ghost" href="sms:?body=' + encodeURIComponent(t) + '">رسالة SMS</a></div>' +
      '<p class="field-hint">بيفتح التطبيق اللي تختاره وانت تختار الشخص. التطبيق مش بيبعت لوحده.</p></div>', 'طمن');
  }

  /* ---- أسئلة للدكتور ---- */
  function openQuestions() {
    var e = ex();
    var rows = e.questions.length ? e.questions.map(function (q) {
      return '<div class="tool-row note-row"><span>' + esc(q.text) + '</span><button type="button" class="btn btn-danger-ghost btn-sm" data-tool="q-del" data-id="' + esc(q.id) + '" aria-label="امسح السؤال">' + S.ICONS.trash + '</button></div>';
    }).join('') : '<p class="muted small">لسه مفيش أسئلة.</p>';
    open(head('أسئلة للدكتور', 'اكتب السؤال لما يخطر على بالك، وهتلاقيه في تقرير الدكتور') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="q-text">السؤال</label><textarea class="input" id="q-text" rows="2" maxlength="200"></textarea></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="q-add">أضف السؤال</button><div class="tool-list">' + rows + '</div></div>', 'أسئلة');
  }

  /* ---- أرقام الطوارئ ---- */
  var EMERG = [
    ['الطوارئ الأساسية', true, [
      ['الإسعاف', '123', ''], ['شرطة النجدة', '122', ''], ['المطافئ والحماية المدنية', '180', ''],
      ['رقم الطوارئ الموحد', '112', 'ظاهر في أدلة رسمية لكن 123 و122 و180 هم الأساس']]],
    ['مرور وسياحة وأمن', false, [
      ['شرطة المرور', '128', ''], ['شرطة السياحة', '126', ''], ['نجدة الطرق السريعة', '01221110000', ''],
      ['الأمن العام', '115', ''], ['مكافحة جرائم المعلومات', '108', '']]],
    ['مرافق', false, [
      ['طوارئ الكهرباء', '121', ''], ['طوارئ الغاز الطبيعي', '129', ''], ['طوارئ المياه والصرف', '125', '']]],
    ['صحة', false, [
      ['الخط الساخن لوزارة الصحة', '105', ''], ['الصحة النفسية وعلاج الإدمان', '16328', ''],
      ['صندوق مكافحة الإدمان', '16023', ''],
      ['المركز القومي للسموم (قصر العيني)', '0223640402', 'الرقم ده منتشر في المصادر'],
      ['المركز القومي للسموم (رقم موقع كلية الطب)', '0223647545', 'مكتوب في موقع كلية طب القاهرة، جرّب التاني لو ما ردش'],
      ['شكاوى الصيدليات والأدوية المغشوشة', '19562', 'جهاز حماية المستهلك']]],
    ['حماية', false, [
      ['شكاوى المرأة', '15115', ''], ['نجدة الطفل', '16000', '']]]
  ];
  function openEmerg() {
    var st = S.getState(), pr = st.profile || {}, rows = '';
    EMERG.forEach(function (g) {
      rows += '<h3 class="small-h">' + g[0] + '</h3><div class="stack">';
      g[2].forEach(function (n) {
        rows += '<a class="btn ' + (g[1] ? 'btn-danger-ghost' : 'btn-ghost') + ' btn-block em-call" href="tel:' + n[1] + '">' + S.ICONS.phone + ' <span class="em-name">' + n[0] + '</span><bdi class="em-num">' + n[1] + '</bdi></a>' +
          (n[2] ? '<p class="field-hint em-note">' + n[2] + '</p>' : '');
      });
      rows += '</div>';
    });
    var mine = '';
    if (pr.contactPhone) mine += '<a class="btn btn-ghost btn-block em-call" href="tel:' + esc(pr.contactPhone) + '">' + S.ICONS.phone + ' <span class="em-name">' + esc(pr.contactName || 'جهة الطوارئ') + '</span><bdi class="em-num">' + esc(pr.contactPhone) + '</bdi></a>';
    (st.pharmacies || []).filter(function (p) { return p.phone; }).slice(0, 5).forEach(function (p) {
      mine += '<a class="btn btn-ghost btn-block em-call" href="tel:' + esc(p.phone) + '">' + S.ICONS.phone + ' <span class="em-name">' + esc(p.name) + '</span><bdi class="em-num">' + esc(p.phone) + '</bdi></a>';
    });
    open(head('أرقام الطوارئ', 'اتصال بضغطة واحدة') + '<div class="modal-body">' + backBtn() +
      '<button type="button" class="btn btn-primary btn-block" data-tool="aid">الإسعافات الأولية بالصور</button>' + rows +
      '<h3 class="small-h">أرقامك المحفوظة</h3><div class="stack">' + (mine || '<p class="muted small">ضيف جهة اتصال في بطاقة الطوارئ وصيدلياتك وهتظهر هنا.</p>') + '</div>' +
      '<p class="field-hint">في الطوارئ الحقيقية اتصل بالإسعاف 123 فوراً. التطبيق مش بديل للمساعدة الطبية. الأرقام متراجعة من مواقع حكومية ورسمية في نوفمبر 2026، والأرقام ممكن تتغير.</p></div>', 'طوارئ');
  }

  /* ---- إنجازات ---- */
  function openBadges() {
    var streak = S.computeStreak(), c = collect(7), week = 0, due = 0;
    Object.keys(c.per).forEach(function (id) { week += c.per[id].taken; due += c.per[id].due; });
    var defs = [[3, 'بداية قوية', '3 أيام ملتزم'], [7, 'أسبوع كامل', '7 أيام ورا بعض'], [14, 'أسبوعين', '14 يوم ورا بعض'], [30, 'شهر من الالتزام', '30 يوم'], [60, 'بطل الالتزام', '60 يوم']];
    var html = defs.map(function (d) {
      var on = streak >= d[0];
      return '<div class="badge-tile' + (on ? ' on' : '') + '"><strong>' + (on ? '🏅 ' : '🔒 ') + d[1] + '</strong><span>' + d[2] + '</span></div>';
    }).join('');
    if (due >= 7 && pct(week, due) >= 90) html += '<div class="badge-tile on"><strong>⭐ أسبوع فوق 90%</strong><span>' + pct(week, due) + '% آخر 7 أيام</span></div>';
    var msg = streak >= 7 ? 'ما شاء الله، استمر على كده.' : streak >= 1 ? 'شغل جميل، كمّل يوم بعد يوم.' : 'ابدأ النهاردة، وأول يوم هيفتح لك أول شارة.';
    open(head('إنجازاتك', msg) + '<div class="modal-body">' + backBtn() + '<div class="water-count">' + streak + ' <small>يوم ورا بعض</small></div><div class="badge-grid">' + html + '</div></div>', 'إنجازات');
  }

  /* ---- الميزانية وموعد النفاد ---- */
  function openBudget() {
    var e = ex(), st = S.getState(), total = 0, rows = '';
    st.medicines.forEach(function (m) {
      if ((m.scheduleType || 'daily') === 'prn') return;
      var mx = e.medx[m.id] || {}, price = parseFloat(mx.price) || 0, box = parseFloat(mx.boxSize) || 0, pd = perDay(m);
      var month = price && box && pd ? Math.round(pd * 30 / box * price) : 0; total += month;
      var left = pd ? Math.floor(m.stockQty / pd) : 0, until = pd && m.stockQty ? addDays(nowKey(), left) : '';
      rows += '<div class="tool-row stock-row"><div><strong>' + esc(m.name) + '</strong><br><span>' + (month ? 'تقريباً ' + month + ' جنيه/شهر' : 'اكتب السعر وعدد العلبة') + (until ? ' · المخزون يكفي لحد ' + until : '') + '</span></div>' +
        '<div class="stock-in"><label>سعر العلبة<input class="input" type="number" min="0" dir="ltr" inputmode="decimal" data-bp="' + esc(m.id) + '" value="' + esc(mx.price || '') + '"></label>' +
        '<label>جرعات بالعلبة<input class="input" type="number" min="0" dir="ltr" inputmode="numeric" data-bb="' + esc(m.id) + '" value="' + esc(mx.boxSize || '') + '"></label></div></div>';
    });
    open(head('الميزانية الشهرية', 'تقدير التكلفة وموعد نفاد المخزون') + '<div class="modal-body">' + backBtn() +
      '<div class="water-count">' + total + ' <small>جنيه تقريباً في الشهر</small></div><div class="tool-list">' + (rows || '<p class="muted small">ضيف أدويتك الأول.</p>') + '</div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="budget-save">حفظ</button>' +
      '<p class="field-hint">تقدير بس على حسب جدولك والأسعار اللي كتبتها. المخزون بياخد من رقم "المتبقي" في الدوا.</p></div>', 'ميزانية');
  }

  /* ---- فاصل بين دوائين ---- */
  function gapWarnings() {
    var e = ex(), st = S.getState(), out = [];
    e.gaps.forEach(function (g) {
      var a = st.medicines.filter(function (m) { return m.id === g.a; })[0], b = st.medicines.filter(function (m) { return m.id === g.b; })[0];
      if (!a || !b) return;
      var worst = null;
      (a.times || []).forEach(function (ta) { (b.times || []).forEach(function (tb) {
        var d = Math.abs(S.minutesOf(ta) - S.minutesOf(tb)); d = Math.min(d, 1440 - d);
        if (d < g.hours * 60 && (worst === null || d < worst)) worst = d;
      }); });
      out.push({ g: g, a: a, b: b, ok: worst === null, worst: worst });
    });
    return out;
  }
  function openGaps() {
    var e = ex(), st = S.getState();
    var opts = st.medicines.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>'; }).join('');
    var rows = gapWarnings().map(function (w) {
      return '<div class="tool-row note-row"><div><strong>' + esc(w.a.name) + ' ↔ ' + esc(w.b.name) + '</strong><br><span>' + (w.ok ? '✅ الفاصل ' + w.g.hours + ' ساعة محترم' : '⚠️ أقرب ميعادين بينهم ' + w.worst + ' دقيقة (أقل من ' + w.g.hours + ' ساعة)') + '</span></div>' +
        '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="gap-del" data-id="' + esc(w.g.id) + '" aria-label="امسح">' + S.ICONS.trash + '</button></div>';
    }).join('');
    open(head('فاصل بين دوائين', 'نبّهني لو ميعاد دوائين قريبين من بعض') + '<div class="modal-body">' + backBtn() +
      (st.medicines.length > 1 ? '<div class="two-col"><div class="field"><label for="gp-a">الدوا الأول</label><select class="input" id="gp-a">' + opts + '</select></div>' +
        '<div class="field"><label for="gp-b">الدوا التاني</label><select class="input" id="gp-b">' + opts + '</select></div></div>' +
        '<div class="field"><label for="gp-h">أقل فاصل بالساعات</label><input class="input" id="gp-h" type="number" min="0.5" max="12" step="0.5" value="4" dir="ltr"></div>' +
        '<button type="button" class="btn btn-primary btn-block" data-tool="gap-add">أضف قاعدة</button>' : '<p class="muted small">محتاج دوائين على الأقل.</p>') +
      '<div class="tool-list">' + (rows || '') + '</div>' +
      '<p class="field-hint">انت اللي بتحدد الفاصل. اسأل الصيدلي أو الدكتور عن الفاصل المناسب لدوائك (زي أدوية الغدة مع الحديد والكالسيوم). التطبيق بينبه بس.</p></div>', 'فاصل');
  }

  /* ---- مواقع الحقن ---- */
  var SITES = ['البطن - يمين', 'البطن - شمال', 'الفخذ - يمين', 'الفخذ - شمال', 'الذراع - يمين', 'الذراع - شمال'];
  function openInject() {
    var e = ex(), st = S.getState(), last = e.injections[0], next = last ? SITES[(SITES.indexOf(last.site) + 1) % SITES.length] : SITES[0];
    var inj = st.medicines.filter(function (m) { return m.form === 'injection'; });
    var meds = (inj.length ? inj : st.medicines).map(function (m) { return '<option value="' + esc(m.name) + '">' + esc(m.name) + '</option>'; }).join('');
    var map = SITES.map(function (s) { return '<span class="site-chip' + (s === next ? ' next' : '') + (last && s === last.site ? ' last' : '') + '">' + s + '</span>'; }).join('');
    var rows = e.injections.slice(0, 10).map(function (x) { return '<div class="tool-row"><strong>' + esc(x.med) + '</strong><span>' + esc(x.date) + ' · ' + esc(x.site) + '</span></div>'; }).join('');
    open(head('مواقع الحقن', 'سجّل مكان الحقن وبدّل بين المواقع') + '<div class="modal-body">' + backBtn() +
      '<div class="site-map">' + map + '</div><p class="muted small">المقترح المرة الجاية في الدور: <b>' + next + '</b></p>' +
      '<div class="field"><label for="in-med">الدوا</label><select class="input" id="in-med">' + (meds || '<option value="">حقنة</option>') + '</select></div>' +
      '<div class="field"><label for="in-site">المكان</label><select class="input" id="in-site">' + SITES.map(function (s) { return '<option' + (s === next ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="inj-add">سجّل الحقنة</button><div class="tool-list">' + rows + '</div>' +
      '<p class="field-hint">ترتيب التبديل مجرد تنظيم. اتبع تعليمات دكتورك أو الممرضة في أماكن الحقن المناسبة.</p></div>', 'حقن');
  }

  /* ---- ألبوم ---- */
  function albumDb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('dawaei_album', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('p', { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  function albumPut(rec) { return albumDb().then(function (db) { return new Promise(function (res, rej) { var t = db.transaction('p', 'readwrite'); t.objectStore('p').put(rec); t.oncomplete = res; t.onerror = function () { rej(t.error); }; }); }); }
  function albumGet(id) { return albumDb().then(function (db) { return new Promise(function (res) { var q = db.transaction('p').objectStore('p').get(id); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(null); }; }); }); }
  function albumDel(id) { return albumDb().then(function (db) { return new Promise(function (res) { var t = db.transaction('p', 'readwrite'); t.objectStore('p').delete(id); t.oncomplete = res; }); }); }
  function compress(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('compress')); }, 'image/jpeg', 0.72);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); }; img.src = url;
    });
  }
  function openAlbum() {
    var e = ex();
    var rows = e.album.length ? e.album.map(function (a) {
      return '<div class="album-item"><button type="button" class="album-thumb" data-tool="album-view" data-id="' + esc(a.id) + '" aria-label="افتح الصورة"><img alt="" data-album-img="' + esc(a.id) + '"></button><div><strong>' + esc(a.title) + '</strong><br><span class="muted small">' + esc(a.kind) + ' · ' + esc(a.date) + '</span></div>' +
        '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="album-del" data-id="' + esc(a.id) + '" aria-label="امسح">' + S.ICONS.trash + '</button></div>';
    }).join('') : '<p class="muted small">لسه مفيش صور.</p>';
    var m = open(head('ألبوم الوصفات والتحاليل', 'صور مضغوطة بتتحفظ على جهازك بس') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="al-title">العنوان</label><input class="input" id="al-title" type="text" maxlength="60" placeholder="مثلاً: تحليل سكر تراكمي"></div>' +
      '<div class="field"><label for="al-kind">النوع</label><select class="input" id="al-kind"><option>وصفة</option><option>تحليل</option><option>أشعة</option><option>أخرى</option></select></div>' +
      '<div class="field"><label for="al-file">الصورة</label><input class="input" id="al-file" type="file" accept="image/*"></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="album-add">احفظ في الألبوم</button><div class="tool-list">' + rows + '</div></div>', 'ألبوم');
    if (m) e.album.forEach(function (a) {
      albumGet(a.id).then(function (r) { var im = m.querySelector('[data-album-img="' + a.id + '"]'); if (r && im) im.src = URL.createObjectURL(r.blob); });
    });
  }
  function albumAdd(modal) {
    var f = S.$('#al-file', modal), file = f && f.files && f.files[0];
    if (!file) { S.toast('اختار صورة الأول', { type: 'danger' }); return; }
    compress(file).then(function (blob) {
      var rec = { id: 'al' + Date.now().toString(36), blob: blob }, e = ex();
      return albumPut(rec).then(function () {
        e.album.unshift({ id: rec.id, title: (val(modal, 'al-title') || 'بدون عنوان').slice(0, 60), kind: val(modal, 'al-kind') || 'أخرى', date: nowKey() });
        e.album = e.album.slice(0, 60); S.save(); S.toast('اتحفظت في الألبوم', { type: 'success' }); openAlbum();
      });
    }).catch(function () { S.toast('مقدرتش أحفظ الصورة', { type: 'danger' }); });
  }

  /* ---- تأجيل جرعات اليوم ---- */
  function postpone(hours) {
    var st = S.getState(), now = new Date(), n = 0; st.snoozes = st.snoozes || {};
    S.dosesForDate(nowKey()).forEach(function (d) {
      var s = S.doseStatus(d, now); if (s !== 'pending' && s !== 'overdue') return;
      st.snoozes[d.key] = Math.max(now.getTime(), S.doseDate(d.date, d.time).getTime()) + hours * 3600000; n++;
    });
    S.save(); S.renderAll(); S.closeModal();
    S.toast(n ? 'اتأجلت ' + n + ' جرعات ' + hours + ' ساعة (الجدول الأساسي زي ما هو)' : 'مفيش جرعات متبقية النهاردة', { type: n ? 'success' : undefined });
  }
  function openPostpone() {
    open(head('تأجيل جرعات النهاردة', 'للظروف الطارئة بس') + '<div class="modal-body">' + backBtn() +
      '<div class="btn-row"><button type="button" class="btn btn-primary" data-tool="post-1">أجّل ساعة</button><button type="button" class="btn btn-primary" data-tool="post-2">أجّل ساعتين</button></div>' +
      '<p class="field-hint">بيأجل التنبيهات المتبقية النهاردة بس ومبيغيّرش جدولك. أي تغيير في مواعيد الدوا نفسها اسأل عنه دكتورك أو الصيدلي.</p></div>', 'تأجيل');
  }

  /* ---- تحليل الالتزام ---- */
  function openAnalysis() {
    var c = collect(60), wk = { d: 0, t: 0 }, we = { d: 0, t: 0 }, onT = 0, late = 0, delays = [], hours = {};
    c.list.forEach(function (x) {
      var dow = S.parseDateKey(x.k).getDay(), bucket = (dow === 5 || dow === 6) ? we : wk;
      bucket.d++; if (x.s === 'taken') bucket.t++;
      if (x.s === 'taken') {
        var lg = S.getLog(x.d), dl = lg && lg.updatedAt ? (new Date(lg.updatedAt) - S.doseDate(x.d.date, x.d.time)) / 60000 : null;
        if (dl != null && dl >= -30 && dl < 720) { delays.push(Math.max(0, dl)); if (dl > 60) late++; else onT++; }
      } else { var h = x.d.time.slice(0, 2); hours[h] = (hours[h] || 0) + 1; }
    });
    var worst = Object.keys(hours).sort(function (a, b) { return hours[b] - hours[a]; })[0];
    var avg = delays.length ? Math.round(delays.reduce(function (a, b) { return a + b; }, 0) / delays.length) : 0;
    var bars = Object.keys(hours).sort().map(function (h) { return '<div class="bar-row"><span>' + S.fmtTime(h + ':00') + '</span><i style="width:' + Math.min(100, hours[h] * 100 / (hours[worst] || 1)) + '%"></i><b>' + hours[h] + '</b></div>'; }).join('');
    open(head('تحليل الالتزام', 'آخر 60 يوم من سجلك') + '<div class="modal-body">' + backBtn() +
      '<div class="tool-list"><div class="tool-row"><strong>أيام الأسبوع (سبت-خميس)</strong><span>' + pct(wk.t, wk.d) + '% (' + wk.t + '/' + wk.d + ')</span></div>' +
      '<div class="tool-row"><strong>الويك إند (جمعة وسبت)</strong><span>' + pct(we.t, we.d) + '% (' + we.t + '/' + we.d + ')</span></div>' +
      '<div class="tool-row"><strong>في الميعاد (خلال ساعة)</strong><span>' + onT + '</span></div>' +
      '<div class="tool-row"><strong>متأخرة (أكتر من ساعة)</strong><span>' + late + '</span></div>' +
      '<div class="tool-row"><strong>متوسط التأخير في التسجيل</strong><span>' + avg + ' دقيقة</span></div></div>' +
      '<h3 class="small-h">التزام كل دوا (60 يوم)</h3><div class="tool-list">' + Object.keys(c.per).filter(function (k) { return c.per[k].due; }).map(function (k) { var r = c.per[k]; return '<div class="tool-row"><strong>' + esc(r.med.name) + '</strong><span>' + pct(r.taken, r.due) + '% (فاتت ' + r.missed + ')</span></div>'; }).join('') + '</div>' +
      '<h3 class="small-h">أكتر وقت بتفوتك فيه الجرعات</h3>' + (bars ? '<div class="bars">' + bars + '</div><p class="muted small">أكتر ساعة: ' + S.fmtTime(worst + ':00') + '</p>' : '<p class="muted small">مفيش جرعات فايتة. ممتاز.</p>') +
      '<p class="field-hint">وقت التسجيل هو لحظة ما ضغطت "خدتها"، فلو سجلت متأخر هيظهر كتأخير.</p></div>', 'تحليل');
  }

  /* ---- تفاصيل الدوا ---- */
  var COLORS = ['#e74c3c', '#e67e22', '#f1c40f', '#27ae60', '#16a085', '#2980b9', '#8e44ad', '#7f8c8d'];
  var CRIT = ['رجّ قبل الاستعمال', 'تحت اللسان', 'ما تكسرش القرص', 'على معدة فاضية', 'بعيد عن الضوء'];
  function medxList() {
    var e = ex(), st = S.getState();
    var act = st.medicines.filter(function (m) { return !(e.medx[m.id] || {}).archived; }), arch = st.medicines.filter(function (m) { return (e.medx[m.id] || {}).archived; });
    function row(m) { var mx = e.medx[m.id] || {}; return '<div class="tool-row"><div><span class="color-dot" style="background:' + esc(mx.color || '#bbb') + '"></span> <strong>' + esc(m.name) + '</strong>' + (mx.doctor ? '<br><span>' + esc(mx.doctor) + '</span>' : '') + '</div><button type="button" class="btn btn-ghost btn-sm" data-tool="medx-edit" data-id="' + esc(m.id) + '">تفاصيل</button></div>'; }
    open(head('تفاصيل الدوا', 'لون، تخزين، دكتور، تنبيهات استخدام، أرشفة') + '<div class="modal-body">' + backBtn() +
      '<div class="tool-list">' + (act.map(row).join('') || '<p class="muted small">ضيف أدويتك الأول.</p>') + '</div>' +
      (arch.length ? '<h3 class="small-h">الأرشيف (أدوية موقوفة)</h3><div class="tool-list">' + arch.map(function (m) { var a = e.medx[m.id].archived; return '<div class="tool-row note-row"><div><strong>' + esc(m.name) + '</strong><br><span>' + esc(a.date) + ' · ' + esc(a.reason) + '</span></div><button type="button" class="btn btn-ghost btn-sm" data-tool="medx-restore" data-id="' + esc(m.id) + '">رجّعه</button></div>'; }).join('') + '</div>' : '') + '</div>', 'تفاصيل');
  }
  function medxForm(id) {
    var e = ex(), m = S.getMed(id); if (!m) return; var mx = e.medx[id] || {};
    var sw = COLORS.map(function (c) { return '<label class="sw"><input type="radio" name="mx-color" value="' + c + '"' + (mx.color === c ? ' checked' : '') + '><span style="background:' + c + '"></span></label>'; }).join('');
    var chips = CRIT.map(function (c) { return '<label class="chip-ck"><input type="checkbox" name="mx-crit" value="' + esc(c) + '"' + ((mx.crit || []).indexOf(c) >= 0 ? ' checked' : '') + '> ' + esc(c) + '</label>'; }).join('');
    var hist = (mx.history || []).map(function (h) { return '<li>' + esc(h.date) + ': ' + esc(h.from) + ' ← ' + esc(h.to) + '</li>'; }).join('');
    open(head(m.name, 'تفاصيل إضافية') + '<div class="modal-body"><button type="button" class="btn btn-ghost btn-sm" data-tool="medx">‹ رجوع</button>' +
      '<div class="field"><label>لون الحبة / العلبة</label><div class="sw-row">' + sw + '</div></div>' +
      '<div class="two-col"><div class="field"><label for="mx-store">التخزين</label><select class="input" id="mx-store"><option value="">عادي</option><option value="ثلاجة"' + (mx.store === 'ثلاجة' ? ' selected' : '') + '>في الثلاجة</option><option value="بعيد عن الحرارة"' + (mx.store === 'بعيد عن الحرارة' ? ' selected' : '') + '>بعيد عن الحرارة</option></select></div>' +
      '<div class="field"><label for="mx-imp">الأهمية</label><select class="input" id="mx-imp"><option value="">عادي</option><option value="مهم"' + (mx.imp === 'مهم' ? ' selected' : '') + '>مهم (متفوتوش)</option></select></div></div>' +
      '<div class="field"><label for="mx-doc">الدكتور / التخصص</label><input class="input" id="mx-doc" type="text" maxlength="40" value="' + esc(mx.doctor || '') + '"></div>' +
      '<div class="field"><label>تنبيهات الاستخدام</label><div class="chip-row">' + chips + '</div></div>' +
      '<div class="field"><label for="mx-pre">سؤال قبل الجرعة (اختياري)</label><input class="input" id="mx-pre" type="text" maxlength="60" placeholder="مثلاً: قست السكر؟" value="' + esc(mx.pre || '') + '"></div>' +
      '<div class="two-col"><div class="field"><label for="mx-open">اتفتح بتاريخ</label><input class="input" id="mx-open" type="date" dir="ltr" value="' + esc(mx.openedOn || '') + '"></div>' +
      '<div class="field"><label for="mx-valid">صالح كام يوم بعد الفتح</label><input class="input" id="mx-valid" type="number" min="1" dir="ltr" value="' + esc(mx.validDays || '') + '"></div></div>' +
      '<p class="field-hint">مدة الصلاحية بعد الفتح اكتبها من نشرة الدوا أو اسأل الصيدلي.</p>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="medx-save" data-id="' + esc(id) + '">حفظ</button>' +
      '<h3 class="small-h">تغيير الجرعة</h3><div class="field"><label for="mx-dose">الجرعة الجديدة (الحالية: ' + esc(m.doseAmount) + ' ' + esc(m.doseUnit) + ')</label><input class="input" id="mx-dose" type="text" maxlength="10" dir="ltr" placeholder="مثلاً 0.5"></div>' +
      '<button type="button" class="btn btn-ghost btn-block" data-tool="medx-dose" data-id="' + esc(id) + '">سجّل تغيير الجرعة (بقرار الدكتور)</button>' + (hist ? '<ul class="small">' + hist + '</ul>' : '') +
      '<h3 class="small-h">إيقاف الدوا (أرشفة)</h3><div class="field"><label for="mx-why">السبب</label><input class="input" id="mx-why" type="text" maxlength="60" placeholder="مثلاً: خلص الكورس"></div>' +
      '<button type="button" class="btn btn-danger-ghost btn-block" data-tool="medx-arch" data-id="' + esc(id) + '">وقف وأرشفة</button></div>', 'تفاصيل');
  }
  function medxSave(id, modal) {
    var e = ex(), mx = e.medx[id] || (e.medx[id] = {}), c = modal.querySelector('input[name=mx-color]:checked');
    mx.color = c ? c.value : ''; mx.store = val(modal, 'mx-store'); mx.imp = val(modal, 'mx-imp'); mx.doctor = val(modal, 'mx-doc');
    mx.crit = [].slice.call(modal.querySelectorAll('input[name=mx-crit]:checked')).map(function (x) { return x.value; });
    mx.pre = val(modal, 'mx-pre'); mx.openedOn = val(modal, 'mx-open'); mx.validDays = parseInt(val(modal, 'mx-valid'), 10) || '';
    S.save(); S.renderAll(); S.toast('اتحفظت التفاصيل', { type: 'success' }); medxList();
  }
  function medxDose(id, modal) {
    var m = S.getMed(id), nv = val(modal, 'mx-dose'); if (!m || !nv) { S.toast('اكتب الجرعة الجديدة', { type: 'danger' }); return; }
    var e = ex(), mx = e.medx[id] || (e.medx[id] = {}); mx.history = mx.history || [];
    mx.history.unshift({ date: nowKey(), from: m.doseAmount + ' ' + m.doseUnit, to: nv + ' ' + m.doseUnit });
    m.doseAmount = nv; S.save(); S.renderAll(); S.toast('اتسجل تغيير الجرعة', { type: 'success' }); medxForm(id);
  }
  function medxArch(id, modal) {
    var m = S.getMed(id), e = ex(); if (!m) return; var mx = e.medx[id] || (e.medx[id] = {});
    mx.archived = { date: nowKey(), reason: val(modal, 'mx-why') || 'بدون سبب' }; mx.prevEnd = m.endDate || '';
    m.endDate = addDays(nowKey(), -1); S.save(); S.renderAll(); S.toast('اتأرشف الدوا', { type: 'success' }); medxList();
  }
  function medxRestore(id) {
    var m = S.getMed(id), e = ex(); if (!m) return; var mx = e.medx[id] || {};
    m.endDate = mx.prevEnd || null; delete mx.archived; S.save(); S.renderAll(); S.toast('اتفعّل الدوا تاني', { type: 'success' }); medxList();
  }

  /* ---- إضافة بالنص ---- */
  function arDigits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
  function parseSchedule(text) {
    var out = [];
    arDigits(text).split(/\n+/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var times = [], re = /(\d{1,2})[:.](\d{2})/g, m;
      while ((m = re.exec(line))) { var h = +m[1], mi = +m[2]; if (h < 24 && mi < 60) times.push(pad(h) + ':' + pad(mi)); }
      var name = line.replace(/(\d{1,2})[:.](\d{2})/g, '').replace(/[,،\-–—|]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (name && times.length) out.push({ name: name.slice(0, 60), times: times.slice(0, 6) });
    });
    return out;
  }
  function openPaste() {
    open(head('إضافة بالنص', 'الصق جدولك وهنضيف الأدوية') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="ps-text">سطر لكل دوا: الاسم ثم المواعيد</label><textarea class="input" id="ps-text" rows="6" dir="auto" placeholder="بانادول 500   08:00 20:00&#10;كونكور 5   09:00"></textarea></div>' +
      '<div id="ps-prev" class="tool-list"></div><div class="btn-row"><button type="button" class="btn btn-ghost" data-tool="paste-prev">معاينة</button><button type="button" class="btn btn-primary" data-tool="paste-add">أضف</button></div>' +
      '<p class="field-hint">المواعيد لازم تكون بالشكل 08:00. الجرعة وباقي التفاصيل تقدر تعدلها بعدين من الدوا نفسه.</p></div>', 'إضافة');
  }

  /* ---- شارات الكروت ---- */
  function badgesHtml(med) {
    var mx = (H.ex().medx || {})[med.id]; if (!mx && !(med.endDate && med.startDate)) return '';
    mx = mx || {}; var out = [];
    if (mx.color) out.push('<span class="mx-chip"><i class="color-dot" style="background:' + esc(mx.color) + '"></i> اللون</span>');
    if (mx.store) out.push('<span class="mx-chip">' + (mx.store === 'ثلاجة' ? '❄️ ' : '☀️ ') + esc(mx.store) + '</span>');
    if (mx.imp) out.push('<span class="mx-chip imp">⭐ مهم</span>');
    (mx.crit || []).forEach(function (c) { out.push('<span class="mx-chip crit">' + esc(c) + '</span>'); });
    if (mx.doctor) out.push('<span class="mx-chip">' + esc(mx.doctor) + '</span>');
    if (mx.openedOn && mx.validDays) {
      var until = addDays(mx.openedOn, mx.validDays); out.push('<span class="mx-chip' + (until < nowKey() ? ' crit' : '') + '">بعد الفتح: ' + (until < nowKey() ? 'انتهت صلاحيته ' : 'لحد ') + until + '</span>');
    }
    var html = out.length ? '<div class="mx-row">' + out.join('') + '</div>' : '';
    if (mx.pre) html += '<div class="mx-pre">قبل الجرعة: ' + esc(mx.pre) + '</div>';
    if (med.endDate && med.startDate && (med.scheduleType || 'daily') !== 'prn') {
      var t = nowKey(), tot = Math.round((S.parseDateKey(med.endDate) - S.parseDateKey(med.startDate)) / 86400000) + 1, day = Math.round((S.parseDateKey(t) - S.parseDateKey(med.startDate)) / 86400000) + 1;
      if (tot > 1 && tot <= 120 && day >= 1 && day <= tot) html += '<div class="course"><div class="course-bar"><i style="width:' + Math.round(day * 100 / tot) + '%"></i></div><span>كورس: يوم ' + day + ' من ' + tot + ' — كمّله للآخر زي ما الدكتور حدد</span></div>';
    }
    return html;
  }

  /* ---- إعدادات سريعة: تباين / اهتزاز ---- */
  function applyFlags() {
    var f = ex().flags; document.documentElement.setAttribute('data-contrast', f.contrast ? 'high' : 'normal');
  }
  function vibe() { return ex().flags.vibrate ? [300, 150, 300, 150, 600] : undefined; }
  function openComfort() {
    var f = ex().flags;
    open(head('الراحة والتنبيه', 'تباين عالي واهتزاز') + '<div class="modal-body">' + backBtn() +
      '<label class="tool-row"><span>تباين عالي (ألوان أوضح)</span><input type="checkbox" data-tool="flag-contrast"' + (f.contrast ? ' checked' : '') + '></label>' +
      '<label class="tool-row"><span>اهتزاز مع تنبيه الجرعة</span><input type="checkbox" data-tool="flag-vibrate"' + (f.vibrate ? ' checked' : '') + '></label>' +
      '<label class="tool-row"><span>شاشة تنبيه كبيرة لما التطبيق مفتوح</span><input type="checkbox" data-tool="flag-big"' + (f.big ? ' checked' : '') + '></label>' +
      '<p class="field-hint">الاهتزاز بيشتغل مع إشعارات أندرويد حسب إعدادات الموبايل.</p></div>', 'راحة');
  }
  function bigAlert(dose, med, onTaken, onMissed) {
    if (!ex().flags.big || document.visibilityState !== 'visible' || !med) return;
    var old = document.getElementById('bigAlert'); if (old) old.remove();
    var el = document.createElement('div'); el.id = 'bigAlert'; el.className = 'big-alert'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'وقت الدوا');
    el.innerHTML = '<div class="big-alert-card"><div class="big-time">' + esc(S.fmtTime(dose.time)) + '</div><h2>' + esc(med.name) + '</h2><p>' + esc(S.medDoseText(med)) + '</p>' +
      '<button type="button" class="big-btn ok" data-big="ok">خدتها ✓</button><button type="button" class="big-btn no" data-big="no">فاتتني</button><button type="button" class="big-later" data-big="later">فكّرني بعدين</button></div>';
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-big]'); if (!b) return;
      var w = b.getAttribute('data-big'); if (w === 'ok') onTaken(dose.key); else if (w === 'no') onMissed(dose.key); el.remove();
    });
    document.body.appendChild(el);
  }

  /* ---- صيانة ومشاركة ---- */
  function usageKb() { try { var n = 0; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } return Math.round(n / 1024); } catch (e) { return 0; } }
  function medsListText() { return 'أدويتي:\n' + S.getState().medicines.map(function (m) { return '• ' + m.name + ' — ' + S.medDoseText(m) + ' — ' + (m.times || []).map(S.fmtTime).join(' / '); }).join('\n'); }
  function openMaint() {
    var st = S.getState(), old = addDays(nowKey(), -365), n = st.logs.filter(function (l) { return l.date < old; }).length;
    open(head('صيانة ومشاركة', 'مساحة، تنظيف، ومشاركة') + '<div class="modal-body">' + backBtn() +
      '<div class="tool-list"><div class="tool-row"><strong>المساحة المستخدمة على الجهاز</strong><span>' + usageKb() + ' كيلوبايت</span></div><div class="tool-row"><strong>سجل أقدم من سنة</strong><span>' + n + ' جرعة</span></div></div>' +
      '<button type="button" class="btn btn-ghost btn-block" data-tool="prune"' + (n ? '' : ' disabled') + '>امسح السجل الأقدم من سنة</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-tool="copy-meds">انسخ قائمة الأدوية</button>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="share-app">شارك التطبيق مع حد من العيلة</button>' +
      '<p class="field-hint">المشاركة بتبعت رابط التطبيق بس، مش أدويتك.</p></div>', 'صيانة');
  }
  function updateBadge() {
    if (!navigator.setAppBadge) return;
    var now = new Date(), n = S.dosesForDate(nowKey()).filter(function (d) { var s = S.doseStatus(d, now); return (s === 'pending' || s === 'overdue') && S.doseDate(d.date, d.time) <= now; }).length;
    try { if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } catch (e) {}
  }
  setInterval(updateBadge, 60000); setTimeout(updateBadge, 1500);

  /* ---- التوزيع ---- */
  var TILES = [
    ['report', 'تقرير للدكتور', 'ملخص 30 يوم للطباعة أو واتساب'],
    ['fridge', 'جدول الثلاجة', 'ورقة أسبوعية بمربعات كبيرة'],
    ['family', 'طمّن العيلة', 'رسالة بملخص جرعات النهاردة'],
    ['analysis', 'تحليل الالتزام', 'ويك إند، تأخير، أوقات النسيان'],
    ['medx', 'تفاصيل الدوا', 'لون، تخزين، دكتور، أرشفة'],
    ['budget', 'الميزانية', 'تكلفة الشهر وموعد نفاد المخزون'],
    ['gaps', 'فاصل بين دوائين', 'تنبيه لو الميعادين قريبين'],
    ['inject', 'مواقع الحقن', 'سجل وتبديل أماكن الحقن'],
    ['album', 'ألبوم الصور', 'وصفات وتحاليل على جهازك'],
    ['paste', 'إضافة بالنص', 'الصق جدولك وهنضيفه'],
    ['postpone', 'تأجيل النهاردة', 'أجّل جرعات اليوم ساعة أو ساعتين'],
    ['questions', 'أسئلة للدكتور', 'قائمة تروح مع التقرير'],
    ['emerg', 'أرقام الطوارئ', 'كل الأرقام الرسمية بضغطة'],
    ['aid', 'الإسعافات الأولية', 'خطوات بسيطة بالصور'],
    ['badges', 'إنجازاتك', 'شارات وتشجيع'],
    ['maint', 'صيانة ومشاركة', 'مساحة، نسخ القائمة، مشاركة التطبيق'],
    ['comfort', 'تباين واهتزاز', 'تباين عالي، اهتزاز، شاشة تنبيه كبيرة']
  ];
  var AID = window.DAWAid ? window.DAWAid(S, H) : null;
  var PROS = [window.DAWPro, window.DAWPro2, window.DAWPro3, window.DAWPro4].filter(Boolean).map(function (f) { return f(S, H); });
  function proTiles() { var o = []; PROS.forEach(function (p) { o = o.concat(p.tiles || []); }); return o; }
  function decorateHub(m) { PROS.forEach(function (p) { if (p.decorateHub) p.decorateHub(m); }); }
  function handle(tool, el, modal, id) {
    if (AID && (tool === 'aid' || tool.indexOf('aid-') === 0)) return AID.handle(tool, el, modal, id);
    for (var pi = 0; pi < PROS.length; pi++) { if (PROS[pi].handle(tool, el, modal, id)) return true; }
    var e = ex();
    switch (tool) {
      case 'report': openReport(); return true;
      case 'report-print': printHtml('ملخص الأدوية', reportData().html); return true;
      case 'fridge': openFridge(); return true;
      case 'fridge-print': printHtml('جدول أسبوعي', fridgeHtml()); return true;
      case 'family': openFamily(); return true;
      case 'analysis': openAnalysis(); return true;
      case 'medx': medxList(); return true;
      case 'medx-edit': medxForm(id); return true;
      case 'medx-save': medxSave(id, modal); return true;
      case 'medx-dose': medxDose(id, modal); return true;
      case 'medx-arch': medxArch(id, modal); return true;
      case 'medx-restore': medxRestore(id); return true;
      case 'budget': openBudget(); return true;
      case 'budget-save':
        S.getState().medicines.forEach(function (m) {
          var p = S.$('[data-bp="' + m.id + '"]', modal), b = S.$('[data-bb="' + m.id + '"]', modal); if (!p) return;
          var mx = e.medx[m.id] || (e.medx[m.id] = {}); mx.price = p.value.trim(); mx.boxSize = b.value.trim();
        });
        S.save(); S.toast('اتحفظت', { type: 'success' }); openBudget(); return true;
      case 'gaps': openGaps(); return true;
      case 'gap-add':
        var a = val(modal, 'gp-a'), b2 = val(modal, 'gp-b'), h = parseFloat(val(modal, 'gp-h')) || 4;
        if (!a || !b2 || a === b2) { S.toast('اختار دوائين مختلفين', { type: 'danger' }); return true; }
        e.gaps.push({ id: 'g' + Date.now().toString(36), a: a, b: b2, hours: Math.max(0.5, Math.min(12, h)) }); S.save(); openGaps(); return true;
      case 'gap-del': e.gaps = e.gaps.filter(function (g) { return g.id !== id; }); S.save(); openGaps(); return true;
      case 'inject': openInject(); return true;
      case 'inj-add': e.injections.unshift({ med: val(modal, 'in-med') || 'حقنة', site: val(modal, 'in-site'), date: nowKey() }); e.injections = e.injections.slice(0, 100); S.save(); S.toast('اتسجلت', { type: 'success' }); openInject(); return true;
      case 'album': openAlbum(); return true;
      case 'album-add': albumAdd(modal); return true;
      case 'album-del': albumDel(id).then(function () { e.album = e.album.filter(function (a2) { return a2.id !== id; }); S.save(); openAlbum(); }); return true;
      case 'album-view': albumGet(id).then(function (r) {
        if (!r) return; var u = URL.createObjectURL(r.blob);
        open(head('صورة') + '<div class="modal-body"><button type="button" class="btn btn-ghost btn-sm" data-tool="album">‹ الألبوم</button><img class="album-full" alt="" src="' + u + '"></div>', 'صورة');
      }); return true;
      case 'paste': openPaste(); return true;
      case 'paste-prev':
      case 'paste-add':
        var items = parseSchedule(val(modal, 'ps-text'));
        if (!items.length) { S.toast('مفيش أدوية مفهومة. اكتب الاسم ثم المواعيد مثل 08:00', { type: 'danger' }); return true; }
        if (tool === 'paste-prev') { S.$('#ps-prev', modal).innerHTML = items.map(function (i) { return '<div class="tool-row"><strong>' + esc(i.name) + '</strong><span>' + i.times.join(' / ') + '</span></div>'; }).join(''); return true; }
        items.forEach(function (i) { S.getState().medicines.push(S.normalizeMedicine({ name: i.name, times: i.times, doseAmount: '1', doseUnit: 'قرص' })); });
        S.save(); S.renderAll(); S.closeModal(); S.toast('اتضافت ' + items.length + ' أدوية', { type: 'success' }); return true;
      case 'postpone': openPostpone(); return true;
      case 'post-1': postpone(1); return true;
      case 'post-2': postpone(2); return true;
      case 'questions': openQuestions(); return true;
      case 'q-add': var q = val(modal, 'q-text'); if (!q) return true; e.questions.unshift({ id: 'q' + Date.now().toString(36), text: q.slice(0, 200) }); S.save(); openQuestions(); return true;
      case 'q-del': e.questions = e.questions.filter(function (x) { return x.id !== id; }); S.save(); openQuestions(); return true;
      case 'emerg': openEmerg(); return true;
      case 'badges': openBadges(); return true;
      case 'comfort': openComfort(); return true;
      case 'maint': openMaint(); return true;
      case 'prune': var oldK = addDays(nowKey(), -365); S.getState().logs = S.getState().logs.filter(function (l) { return l.date >= oldK; }); S.save(); S.renderAll(); S.toast('اتمسح السجل القديم', { type: 'success' }); openMaint(); return true;
      case 'copy-meds': if (navigator.clipboard) navigator.clipboard.writeText(medsListText()).then(function () { S.toast('اتنسخت القائمة', { type: 'success' }); }, function () { S.toast('مقدرتش أنسخ', { type: 'danger' }); }); return true;
      case 'share-app':
        var shareUrl = location.origin + location.pathname;
        if (navigator.share) navigator.share({ title: 'دوائي', text: 'تطبيق دوائي لتذكير الأدوية', url: shareUrl }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(shareUrl).then(function () { S.toast('اتنسخ الرابط', { type: 'success' }); });
        return true;
      case 'flag-contrast': e.flags.contrast = el.checked; S.save(); applyFlags(); return true;
      case 'flag-vibrate': e.flags.vibrate = el.checked; S.save(); if (el.checked && navigator.vibrate) navigator.vibrate(200); return true;
      case 'flag-big': e.flags.big = el.checked; S.save(); return true;
    }
    return false;
  }
  setTimeout(applyFlags, 0);
  return { tiles: TILES.concat(proTiles()), decorateHub: decorateHub, handle: handle, badgesHtml: badgesHtml, vibe: vibe, bigAlert: bigAlert, parseSchedule: parseSchedule, gapWarnings: gapWarnings };
};
