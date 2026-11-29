/* دوائي — أدوات إضافية (مياه، سفر، رمضان، ملاحظات، مواعيد). كلها محلية بدون أي اتصال. */
window.DAWTools = function (S) {
  'use strict';

  function ex() {
    var st = S.getState();
    if (!st.extras || typeof st.extras !== 'object') st.extras = { water: {}, notes: [], appts: [], ramadan: { iftar: '18:00', suhoor: '03:30' } };
    if (!st.extras.water) st.extras.water = {};
    if (!Array.isArray(st.extras.notes)) st.extras.notes = [];
    if (!Array.isArray(st.extras.appts)) st.extras.appts = [];
    if (!st.extras.ramadan) st.extras.ramadan = { iftar: '18:00', suhoor: '03:30' };
    return st.extras;
  }
  var esc = function (v) { return S.escapeHtml(String(v == null ? '' : v)); };
  function head(title, sub) {
    return '<div class="modal-head"><div><h2>' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' +
      '<button type="button" class="modal-close" data-close-modal aria-label="اقفل">✕</button></div>';
  }
  function backBtn() { return '<button type="button" class="btn btn-ghost btn-sm" data-tool="hub">‹ الأدوات</button>'; }
  function waLink(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }
  function bind(modal) {
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-tool]') : null;
      if (!t) return;
      e.preventDefault();
      handle(t.getAttribute('data-tool'), t, modal);
    });
  }
  function open(html, label) { var m = S.showModal(html, { label: label }); bind(m); return m; }

  /* ---------- الهب ---------- */
  var TOOLS = [
    ['water', 'عداد المياه', 'سجّل كوبايات المياه النهاردة'],
    ['travel', 'حاسبة السفر', 'عدد الجرعات اللي محتاجها لرحلتك'],
    ['ramadan', 'وضع رمضان', 'مواعيد أدويتك مقارنة بالفطار والسحور'],
    ['notes', 'ملاحظات الأعراض', 'سجّل أي عَرَض أو ملاحظة عشان تحكيها لدكتورك'],
    ['appts', 'المواعيد', 'مواعيد الدكتور والتحاليل مع تذكير']
  ];
  function openHub() {
    var html = head('أدوات مفيدة', 'كلها شغالة على جهازك بدون إنترنت') + '<div class="modal-body"><div class="tool-grid">' +
      TOOLS.map(function (t) {
        return '<button type="button" class="tool-tile" data-tool="' + t[0] + '"><strong>' + t[1] + '</strong><span>' + t[2] + '</span></button>';
      }).join('') + '</div></div>';
    open(html, 'أدوات');
  }
  function hubButtonHtml() {
    return '<button type="button" class="btn btn-ghost btn-block" data-action="open-tools">' + S.ICONS.sparkle + ' افتح الأدوات المفيدة</button>' +
      '<p class="field-hint">عداد مياه، حاسبة سفر، وضع رمضان، ملاحظات أعراض، ومواعيد.</p>';
  }

  /* ---------- المياه ---------- */
  var WATER_GOAL = 8;
  function openWater() {
    var e = ex(), k = S.todayKey(), n = e.water[k] || 0;
    var cups = '';
    for (var i = 1; i <= Math.max(WATER_GOAL, n); i++) cups += '<span class="cup' + (i <= n ? ' on' : '') + '"></span>';
    var html = head('عداد المياه', 'كوباية = حوالي 250 مل') + '<div class="modal-body">' + backBtn() +
      '<div class="water-count" id="water-n">' + n + ' <small>من ' + WATER_GOAL + ' كوبايات</small></div>' +
      '<div class="cups">' + cups + '</div>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary" data-tool="water-add">+ كوباية</button>' +
      '<button type="button" class="btn btn-ghost" data-tool="water-sub">− تراجع</button></div>' +
      '<p class="field-hint">الرقم تقريبي للتتبع بس. لو دكتورك حدد لك كمية سوائل معينة (مثلاً لمرض القلب أو الكلى)، اتبع كلامه.</p></div>';
    open(html, 'مياه');
  }

  /* ---------- حاسبة السفر ---------- */
  function openTravel(days) {
    days = Math.max(1, Math.min(120, parseInt(days, 10) || 7));
    var st = S.getState(), from = S.todayKey(), to = S.addDays(from, days - 1);
    var counts = {};
    S.dosesInRange(from, to).forEach(function (d) { var id = d.medicineId; if (id) counts[id] = (counts[id] || 0) + 1; });
    var rows = '', lines = [], prn = [];
    st.medicines.forEach(function (m) {
      if ((m.scheduleType || 'daily') === 'prn') { prn.push(m.name); return; }
      var c = counts[m.id] || 0;
      if (!c) return;
      rows += '<div class="tool-row"><strong>' + esc(m.name) + '</strong><span>' + c + ' جرعة</span></div>';
      lines.push('• ' + m.name + ': ' + c + ' جرعة');
    });
    if (!rows) rows = '<p class="muted small">مفيش جرعات مجدولة في الفترة دي.</p>';
    var text = 'احتياج الأدوية لرحلة ' + days + ' يوم:\n' + lines.join('\n') + (prn.length ? '\nعند الحاجة: ' + prn.join('، ') : '');
    var html = head('حاسبة السفر', 'عدد الجرعات المجدولة من النهاردة') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="tr-days">عدد أيام الرحلة</label><input class="input" id="tr-days" type="number" inputmode="numeric" min="1" max="120" value="' + days + '" dir="ltr"></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="travel-go">احسب</button>' +
      '<div class="tool-list">' + rows + '</div>' +
      (prn.length ? '<p class="muted small">أدوية عند الحاجة (مش داخلة في الحساب): ' + prn.map(esc).join('، ') + '</p>' : '') +
      '<a class="btn btn-ghost btn-block" target="_blank" rel="noopener" href="' + waLink(text) + '">' + S.ICONS.whatsapp + ' ابعت القائمة على واتساب</a>' +
      '<p class="field-hint">ده عدد الجرعات بس. الكمية الاحتياطية، وظبط المواعيد لو في فرق توقيت، وتصاريح السفر بالأدوية: اسأل دكتورك أو الصيدلي. وخلّي الأدوية في الشنطة اللي معاك مش المشحونة.</p></div>';
    open(html, 'سفر');
  }

  /* ---------- رمضان ---------- */
  function mins(t) { var p = String(t || '').split(':'); return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0); }
  function ramadanSlot(tm, iftar, suhoor) {
    var t = mins(tm), i = mins(iftar), s = mins(suhoor);
    if (t >= s - 90 && t <= s + 30) return 'وقت السحور';
    if (t >= i - 15 && t <= i + 120) return 'وقت الفطار';
    if (t > i + 120 || t < s - 90) return 'بين الفطار والسحور';
    return 'أثناء الصيام';
  }
  function openRamadan() {
    var e = ex(), r = e.ramadan, st = S.getState();
    var rows = '', lines = [];
    st.medicines.forEach(function (m) {
      if ((m.scheduleType || 'daily') === 'prn') return;
      (m.times || []).forEach(function (tm) {
        var slot = ramadanSlot(tm, r.iftar, r.suhoor);
        rows += '<div class="tool-row"><strong>' + esc(m.name) + '</strong><span>' + esc(S.fmtTime(tm)) + ' · ' + slot + '</span></div>';
        lines.push('• ' + m.name + ' ' + S.fmtTime(tm) + ' — ' + slot);
      });
    });
    if (!rows) rows = '<p class="muted small">ضيف أدويتك الأول عشان تظهر هنا.</p>';
    var text = 'أدويتي ومواعيدها مقارنة بالفطار (' + S.fmtTime(r.iftar) + ') والسحور (' + S.fmtTime(r.suhoor) + '):\n' + lines.join('\n') + '\nعايز أسأل: إيه التعديل المناسب في ميعاد كل دوا في رمضان؟';
    var html = head('وضع رمضان', 'شوف أدويتك مقارنة بالفطار والسحور') + '<div class="modal-body">' + backBtn() +
      '<div class="two-col"><div class="field"><label for="rm-iftar">ميعاد الفطار</label><input class="input" id="rm-iftar" type="time" value="' + esc(r.iftar) + '" dir="ltr"></div>' +
      '<div class="field"><label for="rm-suhoor">ميعاد السحور</label><input class="input" id="rm-suhoor" type="time" value="' + esc(r.suhoor) + '" dir="ltr"></div></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="ramadan-go">حدّث</button>' +
      '<div class="tool-list">' + rows + '</div>' +
      '<a class="btn btn-ghost btn-block" target="_blank" rel="noopener" href="' + waLink(text) + '">' + S.ICONS.whatsapp + ' ابعت القائمة لدكتورك على واتساب</a>' +
      '<p class="field-hint"><strong>مهم:</strong> التطبيق مش بيغيّر مواعيد أدويتك لوحده. أي تعديل في ميعاد أو تقسيم جرعة في الصيام لازم يكون بعد ما تسأل دكتورك أو الصيدلي، خصوصاً أدوية السكر والضغط والأنسولين.</p></div>';
    open(html, 'رمضان');
  }

  /* ---------- ملاحظات الأعراض ---------- */
  function openNotes() {
    var e = ex(), st = S.getState();
    var opts = '<option value="">عام (مش دوا معين)</option>' + st.medicines.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>'; }).join('');
    var list = e.notes.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var rows = list.length ? list.map(function (n) {
      return '<div class="tool-row note-row"><div><strong>' + esc(n.date) + (n.medName ? ' · ' + esc(n.medName) : '') + '</strong><br><span>' + esc(n.text) + '</span></div>' +
        '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="note-del" data-id="' + esc(n.id) + '" aria-label="امسح الملاحظة">' + S.ICONS.trash + '</button></div>';
    }).join('') : '<p class="muted small">لسه مفيش ملاحظات.</p>';
    var html = head('ملاحظات الأعراض', 'اكتب اللي حسّيت بيه عشان تحكيه لدكتورك') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="nt-med">متعلقة بدوا؟</label><select class="input" id="nt-med">' + opts + '</select></div>' +
      '<div class="field"><label for="nt-text">الملاحظة</label><textarea class="input" id="nt-text" rows="3" maxlength="300" placeholder="مثلاً: دوخة بعد الجرعة بساعة"></textarea></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="note-add">حفظ الملاحظة</button>' +
      '<div class="tool-list">' + rows + '</div>' +
      '<p class="field-hint">للتوثيق بس. لو العَرَض شديد أو مفاجئ، كلّم دكتورك أو اتصل بالإسعاف فوراً.</p></div>';
    open(html, 'ملاحظات');
  }

  /* ---------- المواعيد ---------- */
  function icsEscape(s) { return String(s).replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\n/g, '\\n'); }
  function apptIcs(a) {
    var d = a.date.replace(/-/g, ''), t = (a.time || '09:00').replace(':', '') + '00';
    var now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//dawaei//appt//AR', 'BEGIN:VEVENT', 'UID:' + a.id + '@dawaei', 'DTSTAMP:' + now,
      'DTSTART:' + d + 'T' + t, 'DURATION:PT1H', 'SUMMARY:' + icsEscape(a.title), 'LOCATION:' + icsEscape(a.place || ''),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(a.title), 'TRIGGER:-P1D', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(a.title), 'TRIGGER:-PT1H', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function downloadText(name, text, mime) {
    var blob = new Blob([text], { type: mime });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function openAppts() {
    var e = ex(), today = S.todayKey();
    var list = e.appts.slice().sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
    var rows = list.length ? list.map(function (a) {
      var past = a.date < today;
      return '<div class="tool-row note-row' + (past ? ' past' : '') + '"><div><strong>' + esc(a.title) + '</strong><br><span>' + esc(a.date) + ' · ' + esc(S.fmtTime(a.time || '09:00')) + (a.place ? ' · ' + esc(a.place) : '') + (past ? ' (فات)' : '') + '</span></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-tool="appt-ics" data-id="' + esc(a.id) + '">تذكير .ics</button>' +
        '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="appt-del" data-id="' + esc(a.id) + '" aria-label="امسح الميعاد">' + S.ICONS.trash + '</button></div></div>';
    }).join('') : '<p class="muted small">لسه مفيش مواعيد.</p>';
    var html = head('المواعيد', 'دكتور، تحاليل، أشعة') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="ap-title">الميعاد</label><input class="input" id="ap-title" type="text" maxlength="80" placeholder="مثلاً: دكتور القلب"></div>' +
      '<div class="two-col"><div class="field"><label for="ap-date">التاريخ</label><input class="input" id="ap-date" type="date" dir="ltr" value="' + today + '"></div>' +
      '<div class="field"><label for="ap-time">الوقت</label><input class="input" id="ap-time" type="time" dir="ltr" value="09:00"></div></div>' +
      '<div class="field"><label for="ap-place">المكان</label><input class="input" id="ap-place" type="text" maxlength="80"></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="appt-add">أضف الميعاد</button>' +
      '<div class="tool-list">' + rows + '</div>' +
      '<p class="field-hint">ملف .ics بيتفتح في تقويم الموبايل ويرن تذكير قبلها بيوم وبساعة حتى والتطبيق مقفول.</p></div>';
    open(html, 'مواعيد');
  }

  /* ---------- الأحداث ---------- */
  function val(modal, id) { var el = S.$('#' + id, modal); return el ? el.value.trim() : ''; }
  function handle(tool, el, modal) {
    var e = ex(), id = el.getAttribute('data-id');
    if (tool === 'hub') openHub();
    else if (tool === 'water') openWater();
    else if (tool === 'water-add' || tool === 'water-sub') {
      var k = S.todayKey(), n = e.water[k] || 0;
      e.water[k] = Math.max(0, Math.min(30, n + (tool === 'water-add' ? 1 : -1)));
      var keys = Object.keys(e.water).sort(); while (keys.length > 120) delete e.water[keys.shift()];
      S.save(); openWater();
    }
    else if (tool === 'travel') openTravel(7);
    else if (tool === 'travel-go') openTravel(val(modal, 'tr-days'));
    else if (tool === 'ramadan') openRamadan();
    else if (tool === 'ramadan-go') {
      e.ramadan = { iftar: val(modal, 'rm-iftar') || '18:00', suhoor: val(modal, 'rm-suhoor') || '03:30' };
      S.save(); openRamadan();
    }
    else if (tool === 'notes') openNotes();
    else if (tool === 'note-add') {
      var text = val(modal, 'nt-text');
      if (!text) { S.toast('اكتب الملاحظة الأول', { type: 'danger' }); return; }
      var mid = val(modal, 'nt-med'), med = S.getState().medicines.filter(function (m) { return m.id === mid; })[0];
      e.notes.unshift({ id: 'n' + Date.now().toString(36), date: S.todayKey(), medId: mid, medName: med ? med.name : '', text: text.slice(0, 300) });
      e.notes = e.notes.slice(0, 300); S.save(); S.toast('الملاحظة اتحفظت', { type: 'success' }); openNotes();
    }
    else if (tool === 'note-del') { e.notes = e.notes.filter(function (n) { return n.id !== id; }); S.save(); openNotes(); }
    else if (tool === 'appts') openAppts();
    else if (tool === 'appt-add') {
      var title = val(modal, 'ap-title'), date = val(modal, 'ap-date');
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { S.toast('اكتب اسم الميعاد وتاريخه', { type: 'danger' }); return; }
      e.appts.push({ id: 'a' + Date.now().toString(36), title: title.slice(0, 80), date: date, time: val(modal, 'ap-time') || '09:00', place: val(modal, 'ap-place').slice(0, 80) });
      e.appts = e.appts.slice(-200); S.save(); S.toast('الميعاد اتضاف', { type: 'success' }); openAppts();
    }
    else if (tool === 'appt-del') { e.appts = e.appts.filter(function (a) { return a.id !== id; }); S.save(); openAppts(); }
    else if (tool === 'appt-ics') {
      var a = e.appts.filter(function (x) { return x.id === id; })[0];
      if (a) downloadText('dawaei-appointment-' + a.date + '.ics', apptIcs(a), 'text/calendar');
    }
  }

  return { openHub: openHub, hubButtonHtml: hubButtonHtml, ramadanSlot: ramadanSlot };
};
