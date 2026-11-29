/* دوائي — الحزمة 4 (v1.10.0): سجلات صحية شخصية وحاسبات صغيرة. كلها محلية، وكل شخص (بروفايل) له سجلاته. */
window.DAWPro4 = function (S, H) {
  'use strict';
  var esc = H.esc, head = H.head, backBtn = H.backBtn, open = H.open;
  function profKey() { try { return localStorage.getItem('dawaei_active_key') || 'med_reminder_v2'; } catch (e) { return 'med_reminder_v2'; } }
  function KEY() { return 'dawaei_pro4_' + profKey(); }
  function D() { try { return JSON.parse(localStorage.getItem(KEY())) || {}; } catch (e) { return {}; } }
  function setD(d) { try { localStorage.setItem(KEY(), JSON.stringify(d)); } catch (e) { S.toast('مقدرتش أحفظ. المساحة ممكن تكون مليانة.', { type: 'danger' }); } }
  function today() { return S.todayKey(); }
  function backTo(key) { return '<button type="button" class="btn btn-ghost btn-sm" data-tool="p4-hub">‹ سجلاتي الصحية</button>'; }

  var TR = {
    labs: { t: 'نتايج التحاليل', s: 'سجّل قيمة كل تحليل وتابع التغيير', f: [['name', 'اسم التحليل', 'text', 'مثلاً: سكر صايم'], ['value', 'النتيجة', 'number', ''], ['unit', 'الوحدة', 'text', 'mg/dL'], ['date', 'التاريخ', 'date', '']], trend: 'value', group: 'name' },
    vacc: { t: 'التطعيمات', s: 'تاريخ التطعيم والجرعة الجاية', f: [['name', 'اسم التطعيم', 'text', ''], ['date', 'تاريخ الجرعة', 'date', ''], ['next', 'الجرعة الجاية', 'date', '']], due: 'next' },
    allergy: { t: 'الحساسية', s: 'اللي بتتحسس منه ورد الفعل', f: [['name', 'المسبب', 'text', 'مثلاً: بنسلين'], ['react', 'رد الفعل', 'text', ''], ['sev', 'الشدة', 'select', ['خفيفة', 'متوسطة', 'شديدة']]] },
    doctors: { t: 'دليل الدكاترة', s: 'أسماء وأرقام وعناوين', f: [['name', 'الاسم', 'text', ''], ['spec', 'التخصص', 'text', ''], ['phone', 'التليفون', 'tel', ''], ['addr', 'العنوان', 'text', '']], phone: 'phone' },
    pharm: { t: 'الصيدليات', s: 'صيدلياتك المفضلة وأرقامها', f: [['name', 'الاسم', 'text', ''], ['phone', 'التليفون', 'tel', ''], ['note', 'ملاحظة', 'text', 'مثلاً: بتوصّل لحد البيت']], phone: 'phone' },
    weight: { t: 'سجل الوزن', s: 'تابع وزنك بالكيلو', f: [['value', 'الوزن (كجم)', 'number', ''], ['date', 'التاريخ', 'date', '']], trend: 'value' },
    temp: { t: 'سجل الحرارة', s: 'درجة الحرارة مع الوقت', f: [['value', 'الحرارة (°م)', 'number', '37'], ['date', 'التاريخ', 'date', ''], ['note', 'ملاحظة', 'text', '']], trend: 'value', warn: function (e) { return +e.value >= 38 ? 'حمى' : ''; } },
    pain: { t: 'مفكرة الألم', s: 'مكان الألم وشدته من 0 لـ 10', f: [['where', 'المكان', 'text', 'مثلاً: الضهر'], ['value', 'الشدة (0-10)', 'number', ''], ['date', 'التاريخ', 'date', ''], ['note', 'إيه اللي زوّده أو خفّفه', 'text', '']], trend: 'value' },
    steps: { t: 'المشي', s: 'خطوات أو دقايق مشي في اليوم', f: [['value', 'الخطوات أو الدقايق', 'number', ''], ['date', 'التاريخ', 'date', '']], trend: 'value' },
    hist: { t: 'التاريخ المرضي', s: 'عمليات وأمراض مزمنة ودخول مستشفى', f: [['name', 'الحالة أو العملية', 'text', ''], ['date', 'التاريخ', 'date', ''], ['note', 'تفاصيل', 'text', '']] },
    ins: { t: 'التأمين والبطاقات', s: 'أرقام التأمين والكارنيهات', f: [['name', 'الجهة', 'text', ''], ['num', 'الرقم', 'text', ''], ['exp', 'تاريخ الانتهاء', 'date', '']], due: 'exp' },
    ice: { t: 'جهات اتصال الطوارئ', s: 'مين نكلمه لو حصل طارئ', f: [['name', 'الاسم', 'text', ''], ['rel', 'القرابة', 'text', ''], ['phone', 'التليفون', 'tel', '']], phone: 'phone' },
    habit: { t: 'عادات صحية', s: 'سجّل اللي عملته النهاردة', f: [['name', 'العادة', 'text', 'مثلاً: مشي نص ساعة'], ['date', 'التاريخ', 'date', '']], group: 'name', count: true },
    diary: { t: 'يوميات صحية', s: 'سطر عن يومك', f: [['text', 'اكتب', 'text', ''], ['date', 'التاريخ', 'date', '']] }
  };
  var ORDER = ['labs', 'vacc', 'allergy', 'doctors', 'pharm', 'weight', 'temp', 'pain', 'steps', 'hist', 'ins', 'ice', 'habit', 'diary'];

  var TILES = [['p4-hub', 'سجلاتي الصحية', 'تحاليل، تطعيمات، حساسية، دكاترة، وزن، حرارة وغيرها'],
    ['p4-frac', 'حاسبة نص القرص', 'الدوا هيكفّي كام يوم لو بتقسم الأقراص'],
    ['p4-shift', 'تغيير الميعاد مع السفر', 'احسب مواعيد الجرعات بفرق توقيت'],
    ['p4-file', 'ملفي الصحي كامل', 'كل سجلاتك في نص واحد للنسخ أو واتساب'],
    ['p4-bk', 'تذكير النسخة الاحتياطية', 'آخر نسخة واحفظ نسخة جديدة'],
    ['p4-rep', 'تكرار التنبيه', 'التنبيه يتكرر لحد ما تضغط خدت'],
    ['p4-gate', 'تفعيل التنبيهات', 'شاشة التفعيل بضغطة واحدة']];

  function fieldHtml(key, f) {
    var id = 'p4f-' + f[0], ph = typeof f[3] === 'string' ? f[3] : '';
    if (f[2] === 'select') return '<div class="field"><label for="' + id + '">' + f[1] + '</label><select class="input" id="' + id + '">' + f[3].map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select></div>';
    var v = f[2] === 'date' ? ' value="' + today() + '"' : '';
    if (f[0] === 'next' || f[0] === 'exp') v = '';
    return '<div class="field"><label for="' + id + '">' + f[1] + '</label><input class="input" id="' + id + '" type="' + (f[2] === 'number' ? 'number' : f[2]) + '"' + (f[2] === 'number' ? ' step="any" inputmode="decimal"' : '') + (f[2] === 'tel' ? ' inputmode="tel"' : '') + ' maxlength="120" placeholder="' + esc(ph) + '"' + v + '></div>';
  }
  function days(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000); }
  function entryLine(T, e) {
    var parts = [];
    T.f.forEach(function (f) { if (e[f[0]] !== undefined && e[f[0]] !== '') parts.push(String(e[f[0]])); });
    return parts.join(' · ');
  }
  function openHub() {
    var d = D();
    open(head('سجلاتي الصحية', 'خاصة بالشخص المفتوح وعلى جهازك بس') + '<div class="modal-body">' + '<button type="button" class="btn btn-ghost btn-sm" data-tool="hub">‹ الأدوات</button>' +
      '<div class="tool-grid">' + ORDER.map(function (k) {
        var n = (d[k] || []).length;
        return '<button type="button" class="tool-tile" data-tool="p4-open" data-id="' + k + '"><strong>' + TR[k].t + '</strong><span>' + TR[k].s + (n ? ' (' + n + ')' : '') + '</span></button>';
      }).join('') + '</div></div>', 'سجلات');
  }
  function openTracker(k) {
    var T = TR[k], d = D(), list = d[k] || [], rows = '';
    var shown = list.map(function (e, i) { return [e, i]; }).reverse();
    shown.forEach(function (p) {
      var e = p[0], i = p[1], extra = '';
      if (T.trend) { var prev = null; for (var j = i - 1; j >= 0; j--) { if (!T.group || list[j][T.group] === e[T.group]) { prev = list[j]; break; } } if (prev && !isNaN(+e[T.trend]) && !isNaN(+prev[T.trend])) { var df = Math.round((+e[T.trend] - +prev[T.trend]) * 100) / 100; extra += ' <span class="field-hint">(' + (df > 0 ? '+' : '') + df + ' عن اللي قبله)</span>'; } }
      if (T.warn) { var w = T.warn(e); if (w) extra += ' <strong>' + w + '</strong>'; }
      if (T.due && e[T.due]) { var dd = days(today(), e[T.due]); extra += ' <span class="field-hint">' + (dd < 0 ? '(فات من ' + (-dd) + ' يوم)' : dd === 0 ? '(النهاردة)' : '(بعد ' + dd + ' يوم)') + '</span>'; }
      var call = T.phone && e[T.phone] ? ' <a class="btn btn-ghost btn-sm" href="tel:' + esc(String(e[T.phone]).replace(/[^\d+]/g, '')) + '">اتصل</a>' : '';
      rows += '<div class="tool-row"><div>' + esc(entryLine(T, e)) + extra + '</div><div class="btn-row">' + call +
        '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="p4-del" data-id="' + k + ':' + i + '" aria-label="امسح">امسح</button></div></div>';
    });
    var summary = '';
    if (T.count) { var c = {}; list.forEach(function (e) { if (e.date === today()) c[e.name] = 1; }); summary = '<p class="field-hint">النهاردة: ' + Object.keys(c).length + ' عادة اتعملت. إجمالي السجل: ' + list.length + '</p>'; }
    if (T.trend && list.length > 1) { var vals = list.map(function (e) { return +e[T.trend]; }).filter(function (x) { return !isNaN(x); }); if (vals.length) { var sum = vals.reduce(function (a, b) { return a + b; }, 0); summary = '<p class="field-hint">آخر قيمة ' + vals[vals.length - 1] + ' · المتوسط ' + Math.round(sum / vals.length * 10) / 10 + ' · أقل ' + Math.min.apply(null, vals) + ' · أعلى ' + Math.max.apply(null, vals) + '</p>'; } }
    open(head(T.t, T.s) + '<div class="modal-body">' + backTo() + summary +
      '<div class="tool-list">' + (rows || '<p class="field-hint">لسه مفيش حاجة. أضف أول سجل من تحت.</p>') + '</div>' +
      T.f.map(function (f) { return fieldHtml(k, f); }).join('') +
      '<button type="button" class="btn btn-primary btn-block" data-tool="p4-add" data-id="' + k + '">أضف</button></div>', T.t);
  }
  function addEntry(k, modal) {
    var T = TR[k], e = {}, any = false;
    T.f.forEach(function (f) { var el = modal.querySelector('#p4f-' + f[0]); var v = el ? el.value.trim() : ''; if (f[2] === 'number' && v !== '') v = Math.round(parseFloat(v) * 100) / 100; e[f[0]] = v; if (v !== '' && f[2] !== 'date' && f[2] !== 'select') any = true; });
    if (!any) { S.toast('اكتب البيانات الأول', { type: 'danger' }); return; }
    if (k === 'pain' && (e.value < 0 || e.value > 10)) { S.toast('الشدة من 0 لـ 10', { type: 'danger' }); return; }
    var d = D(); d[k] = (d[k] || []).concat([e]).slice(-500); setD(d);
    S.toast('اتحفظ', { type: 'success' }); openTracker(k);
  }
  function delEntry(id) {
    var p = id.split(':'), k = p[0], i = +p[1], d = D(); if (!d[k]) return;
    var removed = d[k].splice(i, 1)[0]; setD(d);
    S.toast('اتمسح', { type: 'info', duration: 8000, actionLabel: 'تراجع', onAction: function () { var d2 = D(); d2[k] = d2[k] || []; d2[k].splice(i, 0, removed); setD(d2); } });
    openTracker(k);
  }
  function openFrac() {
    open(head('حاسبة نص القرص', 'لو دكتورك قالك تقسم القرص') + '<div class="modal-body">' + '<button type="button" class="btn btn-ghost btn-sm" data-tool="hub">‹ الأدوات</button>' +
      '<div class="field"><label for="p4-box">عدد الأقراص في العلبة</label><input class="input" id="p4-box" type="number" inputmode="numeric" value="30"></div>' +
      '<div class="field"><label for="p4-per">القرص في الجرعة</label><select class="input" id="p4-per"><option value="0.25">ربع</option><option value="0.5">نص</option><option value="1" selected>واحد</option><option value="1.5">واحد ونص</option><option value="2">اتنين</option></select></div>' +
      '<div class="field"><label for="p4-day">عدد الجرعات في اليوم</label><input class="input" id="p4-day" type="number" inputmode="numeric" value="1"></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="p4-frac-go">احسب</button><p id="p4-fres" class="pro-ok"></p>' +
      '<p class="field-hint">القسمة بتتعمل بس لو الدكتور أو الصيدلي قال إن القرص ينفع يتقسم.</p></div>', 'حاسبة');
  }
  function fracGo(m) {
    var box = +m.querySelector('#p4-box').value, per = +m.querySelector('#p4-per').value, dy = +m.querySelector('#p4-day').value;
    var r = m.querySelector('#p4-fres'); if (!(box > 0 && per > 0 && dy > 0)) { r.textContent = 'اكتب أرقام صح'; return; }
    var n = Math.floor(box / (per * dy)); var end = new Date(); end.setDate(end.getDate() + n);
    r.textContent = 'العلبة تكفّي ' + n + ' يوم، وتخلص تقريباً يوم ' + end.toLocaleDateString('ar-EG') + '.';
  }
  function openShift() {
    var meds = S.getState().medicines, opts = meds.map(function (x) { return '<li>' + esc(x.name) + ': ' + esc((x.times || []).join('، ')) + '</li>'; }).join('');
    open(head('تغيير الميعاد مع السفر', 'احسب مواعيدك بفرق التوقيت') + '<div class="modal-body">' + '<button type="button" class="btn btn-ghost btn-sm" data-tool="hub">‹ الأدوات</button>' +
      '<div class="field"><label for="p4-off">فرق الساعات عن مصر (مثلاً 3 أو -5)</label><input class="input" id="p4-off" type="number" step="0.5" value="0"></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="p4-shift-go">احسب</button><div id="p4-sres"></div>' +
      '<ul class="pro-ol" style="display:none" id="p4-src">' + opts + '</ul>' +
      '<p class="field-hint">دي حسبة مساعدة. اسأل دكتورك قبل ما تغيّر مواعيد أدوية مهمة زي الأنسولين.</p></div>', 'سفر');
  }
  function fmt(h) { h = ((h % 24) + 24) % 24; var hh = Math.floor(h), mm = Math.round((h - hh) * 60); if (mm === 60) { hh = (hh + 1) % 24; mm = 0; } return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
  function shiftGo(m) {
    var off = parseFloat(m.querySelector('#p4-off').value) || 0, out = '';
    S.getState().medicines.forEach(function (x) {
      var ts = (x.times || []).map(function (t) { var p = String(t).split(':'); return fmt((+p[0] + (+p[1] || 0) / 60) + off); });
      if (ts.length) out += '<div class="tool-row"><strong>' + esc(x.name) + '</strong><span>' + ts.join('، ') + '</span></div>';
    });
    m.querySelector('#p4-sres').innerHTML = out || '<p class="field-hint">مفيش أدوية بمواعيد.</p>';
  }
  function fileText() {
    var d = D(), out = ['ملفي الصحي — دوائي', 'التاريخ: ' + today(), ''];
    var meds = S.getState().medicines;
    if (meds.length) { out.push('الأدوية:'); meds.forEach(function (x) { out.push('• ' + x.name + (x.times && x.times.length ? ' (' + x.times.join('، ') + ')' : '')); }); out.push(''); }
    ORDER.forEach(function (k) { var l = d[k] || []; if (!l.length) return; out.push(TR[k].t + ':'); l.slice(-30).forEach(function (e) { out.push('• ' + entryLine(TR[k], e)); }); out.push(''); });
    return out.join('\n');
  }
  function openFile() {
    var t = fileText();
    open(head('ملفي الصحي كامل', 'الأدوية وكل سجلاتك') + '<div class="modal-body">' + '<button type="button" class="btn btn-ghost btn-sm" data-tool="hub">‹ الأدوات</button>' +
      '<pre class="pro-p" style="white-space:pre-wrap;direction:rtl;text-align:right">' + esc(t) + '</pre>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary" data-tool="p4-copy">انسخ</button><a class="btn btn-ghost" target="_blank" rel="noopener" href="' + H.waLink(t) + '">ابعت واتساب</a></div></div>', 'ملف');
  }

  function repGet() { try { var r = JSON.parse(localStorage.getItem('dawaei_repeat') || 'null'); if (r && r.n >= 0) return r; } catch (e) {} return { n: 3, min: 5 }; }
  function openRep() {
    var r = repGet();
    function opt(v, cur, lab) { return '<option value="' + v + '"' + (v == cur ? ' selected' : '') + '>' + lab + '</option>'; }
    open(head('تكرار التنبيه', 'لو ماخدتش الدوا، التنبيه يرجع يرن') + '<div class="modal-body">' + '<button type="button" class="btn btn-ghost btn-sm" data-tool="hub">‹ الأدوات</button>' +
      '<div class="field"><label for="p4-rn">عدد مرات التكرار</label><select class="input" id="p4-rn">' + opt(0, r.n, 'من غير تكرار') + opt(1, r.n, 'مرة') + opt(2, r.n, 'مرتين') + opt(3, r.n, '3 مرات') + opt(4, r.n, '4 مرات') + opt(5, r.n, '5 مرات') + '</select></div>' +
      '<div class="field"><label for="p4-rm">كل كام دقيقة</label><select class="input" id="p4-rm">' + opt(3, r.min, '3 دقايق') + opt(5, r.min, '5 دقايق') + opt(10, r.min, '10 دقايق') + opt(15, r.min, '15 دقيقة') + '</select></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="p4-rep-save">احفظ</button>' +
      '<p class="field-hint">التكرار بيوقف أول ما تفتح التطبيق وتضغط «خدت» والنت شغال. من غير نت التكرار هيكمل.</p></div>', 'تكرار');
  }
  function openBk() {
    var d = D(), last = d.lastBackup, msg = last ? 'آخر نسخة: ' + last + ' (من ' + days(last, today()) + ' يوم)' : 'لسه معملتش نسخة احتياطية.';
    open(head('تذكير النسخة الاحتياطية', 'عشان بياناتك ما تضيعش لو الموبايل اتغير') + '<div class="modal-body">' + '<button type="button" class="btn btn-ghost btn-sm" data-tool="hub">‹ الأدوات</button>' +
      '<p class="pro-p">' + esc(msg) + '</p>' +
      '<p class="field-hint">من الإعدادات صدّر نسخة (ملف أو كود نقل)، وبعدين دوس هنا تسجّل إنك عملتها.</p>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="p4-bk-done">سجّلت إني عملت نسخة النهاردة</button></div>', 'نسخة');
  }
  function bkNag() {
    var d = D(); if (!S.getState().medicines.length) return;
    var gap = d.lastBackup ? days(d.lastBackup, today()) : 999;
    if (gap < 14 || d.bkNag === today()) return;
    d.bkNag = today(); setD(d);
    setTimeout(function () { S.toast(d.lastBackup ? 'عدّى ' + gap + ' يوم على آخر نسخة احتياطية. صدّر نسخة من الأدوات.' : 'مفيش نسخة احتياطية لبياناتك. صدّر نسخة من الأدوات.', { type: 'info', duration: 9000 }); }, 6000);
  }
  setTimeout(bkNag, 4000);

  function handle(tool, el, modal, id) {
    switch (tool) {
      case 'p4-hub': openHub(); return true;
      case 'p4-open': openTracker(id); return true;
      case 'p4-add': addEntry(id, modal); return true;
      case 'p4-del': delEntry(id); return true;
      case 'p4-frac': openFrac(); return true;
      case 'p4-frac-go': fracGo(modal); return true;
      case 'p4-shift': openShift(); return true;
      case 'p4-shift-go': shiftGo(modal); return true;
      case 'p4-file': openFile(); return true;
      case 'p4-copy': try { navigator.clipboard.writeText(fileText()).then(function () { S.toast('اتنسخ', { type: 'success' }); }, function () { S.toast('مقدرتش أنسخ', { type: 'danger' }); }); } catch (e) { S.toast('مقدرتش أنسخ', { type: 'danger' }); } return true;
      case 'p4-bk': openBk(); return true;
      case 'p4-rep': openRep(); return true;
      case 'p4-rep-save': try { localStorage.setItem('dawaei_repeat', JSON.stringify({ n: +modal.querySelector('#p4-rn').value, min: +modal.querySelector('#p4-rm').value })); if (window.DawaeiPush) window.DawaeiPush.sync(true); } catch (e) {} S.toast('اتحفظ', { type: 'success' }); openRep(); return true;
      case 'p4-gate': if (window.DawaeiPushGate) { try { localStorage.removeItem('dawaei_gate'); } catch (e) {} var mm = document.querySelector('.modal-close'); if (mm) mm.click(); window.DawaeiPushGate.show(); } return true;
      case 'p4-bk-done': var d = D(); d.lastBackup = today(); setD(d); S.toast('اتسجّل', { type: 'success' }); openBk(); return true;
    }
    return false;
  }
  return { tiles: TILES, handle: handle };
};
