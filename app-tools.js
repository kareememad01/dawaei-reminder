/* دوائي — أدوات إضافية (مياه، سفر، رمضان، ملاحظات، مواعيد). كلها محلية بدون أي اتصال. */
window.DAWTools = function (S) {
  'use strict';

  function ex() {
    var st = S.getState();
    if (!st.extras || typeof st.extras !== 'object') st.extras = { water: {}, notes: [], appts: [], ramadan: { iftar: '18:00', suhoor: '03:30' } };
    if (!st.extras.water) st.extras.water = {};
    if (!st.extras.stock) st.extras.stock = {};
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
      if (t.tagName !== 'INPUT') e.preventDefault();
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
    ['appts', 'المواعيد', 'مواعيد الدكتور والتحاليل مع تذكير'],
    ['qr', 'QR الأدوية', 'كود يقراه أي موبايل بدون إنترنت'],
    ['stock', 'المخزون', 'كام يوم فاضل من كل دوا'],
    ['prof', 'أفراد العيلة', 'أدوية أكتر من شخص على نفس الجهاز']
  ];
  var MORE = null;
  function openHub() {
    var html = head('أدوات مفيدة', 'كلها شغالة على جهازك بدون إنترنت') + '<div class="modal-body"><div class="tool-grid">' +
      TOOLS.concat(MORE ? MORE.tiles : []).map(function (t) {
        return '<button type="button" class="tool-tile" data-tool="' + t[0] + '"><strong>' + t[1] + '</strong><span>' + t[2] + '</span></button>';
      }).join('') + '</div></div>';
    var hm = open(html, 'أدوات'); if (MORE && MORE.decorateHub) MORE.decorateHub(hm);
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
      return '<div class="tool-row note-row"><div><strong>' + esc(n.date) + (n.medName ? ' · ' + esc(n.medName) : '') + (n.doseTime ? ' (جرعة ' + esc(S.fmtTime(n.doseTime)) + ')' : '') + '</strong><br><span>' + esc(n.text) + '</span></div>' +
        '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="note-del" data-id="' + esc(n.id) + '" aria-label="امسح الملاحظة">' + S.ICONS.trash + '</button></div>';
    }).join('') : '<p class="muted small">لسه مفيش ملاحظات.</p>';
    var html = head('ملاحظات الأعراض', 'اكتب اللي حسّيت بيه عشان تحكيه لدكتورك') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="nt-med">متعلقة بدوا؟</label><select class="input" id="nt-med">' + opts + '</select></div>' +
      '<div class="field"><label for="nt-dose">مرتبطة بجرعة النهاردة؟</label><select class="input" id="nt-dose"><option value="">لا</option>' + S.dosesForDate(S.todayKey()).map(function (d) { return '<option value="' + esc(d.medicineId + '|' + d.time) + '">' + esc(d.med.name + ' ' + S.fmtTime(d.time)) + '</option>'; }).join('') + '</select></div>' +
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
      'DTSTART:' + d + 'T' + t, 'DURATION:PT1H'].concat(a.repeat ? ['RRULE:FREQ=MONTHLY;INTERVAL=' + a.repeat] : [], [ 'SUMMARY:' + icsEscape(a.title), 'LOCATION:' + icsEscape(a.place || ''),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(a.title), 'TRIGGER:-P1D', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(a.title), 'TRIGGER:-PT1H', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR']).join('\r\n');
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
      return '<div class="tool-row note-row' + (past ? ' past' : '') + '"><div><strong>' + esc(a.title) + '</strong><br><span>' + esc(a.date) + ' · ' + esc(S.fmtTime(a.time || '09:00')) + (a.place ? ' · ' + esc(a.place) : '') + (a.repeat ? ' · يتكرر كل ' + a.repeat + ' شهر' : '') + (past && !a.repeat ? ' (فات)' : '') + '</span></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-tool="appt-ics" data-id="' + esc(a.id) + '">تذكير .ics</button>' +
        '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="appt-del" data-id="' + esc(a.id) + '" aria-label="امسح الميعاد">' + S.ICONS.trash + '</button></div></div>';
    }).join('') : '<p class="muted small">لسه مفيش مواعيد.</p>';
    var html = head('المواعيد', 'دكتور، تحاليل، أشعة') + '<div class="modal-body">' + backBtn() +
      '<div class="field"><label for="ap-title">الميعاد</label><input class="input" id="ap-title" type="text" maxlength="80" placeholder="مثلاً: دكتور القلب"></div>' +
      '<div class="two-col"><div class="field"><label for="ap-date">التاريخ</label><input class="input" id="ap-date" type="date" dir="ltr" value="' + today + '"></div>' +
      '<div class="field"><label for="ap-time">الوقت</label><input class="input" id="ap-time" type="time" dir="ltr" value="09:00"></div></div>' +
      '<div class="field"><label for="ap-rep">تكرار (للتحاليل الدورية)</label><select class="input" id="ap-rep"><option value="">مرة واحدة</option><option value="1">كل شهر</option><option value="3">كل 3 شهور</option><option value="6">كل 6 شهور</option><option value="12">كل سنة</option></select></div>' +
      '<div class="field"><label for="ap-place">المكان</label><input class="input" id="ap-place" type="text" maxlength="80"></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="appt-add">أضف الميعاد</button>' +
      '<div class="tool-list">' + rows + '</div>' +
      '<p class="field-hint">ملف .ics بيتفتح في تقويم الموبايل ويرن تذكير قبلها بيوم وبساعة حتى والتطبيق مقفول.</p></div>';
    open(html, 'مواعيد');
  }

  /* ---------- QR (إصدارات 1-10، تصحيح L، وضع بايت) ---------- */
  var QR_DATA = [19, 34, 55, 80, 108, 136, 156, 194, 232, 274];
  var QR_ECC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
  var QR_BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4];
  var QR_ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  function gfMul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function rsDiv(deg) {
    var r = []; for (var i = 0; i < deg - 1; i++) r.push(0); r.push(1);
    var root = 1;
    for (i = 0; i < deg; i++) { for (var j = 0; j < deg; j++) { r[j] = gfMul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = gfMul(root, 2); }
    return r;
  }
  function rsRem(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= gfMul(c, f); }); });
    return r;
  }
  function utf8(str) { return Array.prototype.slice.call(new TextEncoder().encode(str)); }
  function qrVersionFor(n) {
    for (var v = 1; v <= 10; v++) { var cap = QR_DATA[v - 1] - (v < 10 ? 2 : 3); if (n <= cap) return v; }
    return 0;
  }
  function qrMaxBytes() { return QR_DATA[9] - 3; }
  function qrMatrix(bytes) {
    var ver = qrVersionFor(bytes.length); if (!ver) return null;
    var size = ver * 4 + 17, bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    var cap = QR_DATA[ver - 1] * 8;
    put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
    var cw = []; for (var i = 0; i < bits.length; i += 8) { var v = 0; for (var k = 0; k < 8; k++) v = (v << 1) | bits[i + k]; cw.push(v); }
    for (var pad = 0xEC; cw.length < QR_DATA[ver - 1]; pad ^= 0xEC ^ 0x11) cw.push(pad);
    var nb = QR_BLOCKS[ver - 1], eccLen = QR_ECC[ver - 1], total = QR_DATA[ver - 1];
    var short = nb - total % nb, shortLen = Math.floor(total / nb), div = rsDiv(eccLen), blocks = [], pos = 0;
    for (i = 0; i < nb; i++) {
      var len = shortLen + (i < short ? 0 : 1), d = cw.slice(pos, pos + len); pos += len;
      blocks.push({ d: d, e: rsRem(d, div) });
    }
    var out = [];
    for (i = 0; i <= shortLen; i++) blocks.forEach(function (b) { if (i < b.d.length) out.push(b.d[i]); });
    for (i = 0; i < eccLen; i++) blocks.forEach(function (b) { out.push(b.e[i]); });
    var m = [], fn = [];
    for (i = 0; i < size; i++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function setF(x, y, dark) { m[y][x] = dark; fn[y][x] = true; }
    for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var xx = c[0] + dx, yy = c[1] + dy; if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        var dist = Math.max(Math.abs(dx), Math.abs(dy)); setF(xx, yy, dist !== 2 && dist !== 4);
      }
    });
    var ap = QR_ALIGN[ver - 1];
    ap.forEach(function (cy, a) { ap.forEach(function (cx, b) {
      if ((a === 0 && b === 0) || (a === 0 && b === ap.length - 1) || (a === ap.length - 1 && b === 0)) return;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setF(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }); });
    function fmt(mask) {
      var data = (1 << 3) | mask, rem = data;
      for (var q = 0; q < 10; q++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var bt = ((data << 10) | rem) ^ 0x5412, g = function (n) { return ((bt >>> n) & 1) !== 0; };
      for (q = 0; q <= 5; q++) setF(8, q, g(q));
      setF(8, 7, g(6)); setF(8, 8, g(7)); setF(7, 8, g(8));
      for (q = 9; q < 15; q++) setF(14 - q, 8, g(q));
      for (q = 0; q < 8; q++) setF(size - 1 - q, 8, g(q));
      for (q = 8; q < 15; q++) setF(8, size - 15 + q, g(q));
      setF(8, size - 8, true);
    }
    fmt(0);
    if (ver >= 7) {
      var rem2 = ver; for (i = 0; i < 12; i++) rem2 = (rem2 << 1) ^ ((rem2 >>> 11) * 0x1F25);
      var vb = (ver << 12) | rem2;
      for (i = 0; i < 18; i++) { var col = ((vb >>> i) & 1) !== 0, a2 = size - 11 + i % 3, b2 = Math.floor(i / 3); setF(a2, b2, col); setF(b2, a2, col); }
    }
    var bi = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var j = 0; j < 2; j++) {
        var x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? size - 1 - vert : vert;
        if (!fn[y][x] && bi < out.length * 8) { m[y][x] = ((out[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
      }
    }
    for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++) if (!fn[yy][xx] && (xx + yy) % 2 === 0) m[yy][xx] = !m[yy][xx];
    return m;
  }
  function qrSvg(text) {
    var m = qrMatrix(utf8(text)); if (!m) return '';
    var n = m.length, q = 4, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    var s = n + q * 2;
    return '<svg class="qr-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" shape-rendering="crispEdges" role="img" aria-label="QR قائمة الأدوية"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  function qrListText() {
    var st = S.getState(), head = 'أدويتي (دوائي):', lines = [], used = utf8(head).length, skipped = 0;
    st.medicines.forEach(function (m) {
      var line = '\n' + m.name + ' ' + (m.times || []).join(',');
      if (used + utf8(line).length + 14 <= qrMaxBytes()) { lines.push(line); used += utf8(line).length; } else skipped++;
    });
    return { text: head + lines.join('') + (skipped ? '\n+' + skipped : ''), skipped: skipped, shown: lines.length };
  }
  function openQr() {
    var r = qrListText(), st = S.getState();
    var html = head('QR لقائمة الأدوية', 'بيتفتح بأي كاميرا بدون إنترنت') + '<div class="modal-body">' + backBtn() +
      (st.medicines.length ? '<div class="qr-box" id="qr-box">' + qrSvg(r.text) + '</div>' +
        '<p class="muted small" style="text-align:center">' + r.shown + ' دوا في الكود' + (r.skipped ? ' (و' + r.skipped + ' مش داخلين لضيق المساحة، استخدم بطاقة الطوارئ أو واتساب)' : '') + '</p>' : '<p class="muted small">ضيف أدويتك الأول.</p>') +
      '<p class="field-hint">الكود فيه اسم كل دوا ومواعيده كنص عادي، ومبيتحفظش في أي مكان. اعرضه للدكتور أو الصيدلي عشان يقراه بكاميرته.</p></div>';
    open(html, 'QR');
  }

  /* ---------- المخزون ---------- */
  function perDay(m) {
    var n = (m.times || []).length, t = m.scheduleType || 'daily';
    if (t === 'weekdays') return n * ((m.weekdays || []).length / 7);
    if (t === 'alternate') return n / 2;
    return n;
  }
  function openStock() {
    var st = S.getState(), rows = '';
    st.medicines.forEach(function (m) {
      if ((m.scheduleType || 'daily') === 'prn') return;
      var pd = perDay(m), left = m.stockQty, info = '';
      if (pd > 0) {
        var days = Math.floor(left / pd);
        info = '<span class="stock-days' + (days <= 5 ? ' low' : '') + '">فاضل حوالي ' + days + ' يوم' + (days <= 5 ? ' — اطلب علاجك من الصيدلية' : '') + '</span>';
      }
      rows += '<div class="tool-row stock-row"><div><strong>' + esc(m.name) + '</strong><br>' + info + '</div>' +
        '<div class="stock-in"><label>المتبقي (جرعات)<input class="input" type="number" min="0" inputmode="numeric" dir="ltr" data-stock-left="' + esc(m.id) + '" value="' + esc(left) + '"></label></div></div>';
    });
    if (!rows) rows = '<p class="muted small">ضيف أدويتك الأول.</p>';
    var html = head('المخزون', 'عدد الجرعات المتبقية وبيكفي كام يوم') + '<div class="modal-body">' + backBtn() +
      '<div class="tool-list">' + rows + '</div><button type="button" class="btn btn-primary btn-block" data-tool="stock-save">حفظ</button>' +
      '<p class="field-hint">الرقم بينقص لوحده كل ما تسجل جرعة. لو الدوا نص قرص، احسب المتبقي بعدد الجرعات (قرص = جرعتين). الحساب تقريبي ومش بديل لنصيحة الصيدلي.</p></div>';
    open(html, 'مخزون');
  }

  /* ---------- جرعات في نفس الوقت ---------- */
  function groupBarHtml(doses, statusOf, now) {
    var by = {};
    doses.forEach(function (d) { var s = statusOf(d); if (s === 'pending' || s === 'overdue') (by[d.time] = by[d.time] || []).push(d); });
    var nowMin = now.getHours() * 60 + now.getMinutes(), out = '';
    Object.keys(by).sort().forEach(function (tm) {
      if (by[tm].length < 2 || mins(tm) > nowMin) return;
      out += '<button type="button" class="btn btn-primary btn-block group-btn" data-action="take-group" data-time="' + esc(tm) + '">' + S.ICONS.check + ' خدت كل جرعات ' + esc(S.fmtTime(tm)) + ' (' + by[tm].length + ')</button>';
    });
    return out ? '<div class="group-bar">' + out + '</div>' : '';
  }
  function takeGroup(tm) {
    var key = S.todayKey(), now = new Date(), prev = [];
    S.dosesForDate(key).forEach(function (d) {
      if (d.time !== tm) return;
      var s = S.doseStatus(d, now);
      if (s !== 'pending' && s !== 'overdue') return;
      var lg = S.getLog(d); prev.push([d, lg ? lg.status : null]);
      S.setDoseStatus(d, 'taken');
    });
    S.renderAll();
    S.toast('اتسجلت ' + prev.length + ' جرعات', { type: 'success', duration: 10000, actionLabel: 'تراجع', onAction: function () {
      prev.forEach(function (p) { S.setDoseStatus(p[0], p[1]); }); S.renderAll();
    } });
  }

  /* ---------- أفراد العيلة (بروفايلات على نفس الجهاز) ---------- */
  var DEFAULT_KEY = 'med_reminder_v2';
  function profiles() {
    var list; try { list = JSON.parse(localStorage.getItem('dawaei_profiles') || 'null'); } catch (e) { list = null; }
    if (!Array.isArray(list) || !list.length) list = [{ id: 'me', name: 'أنا', key: DEFAULT_KEY }];
    return list;
  }
  function saveProfiles(l) { try { localStorage.setItem('dawaei_profiles', JSON.stringify(l)); } catch (e) {} }
  function activeKey() { try { return localStorage.getItem('dawaei_active_key') || DEFAULT_KEY; } catch (e) { return DEFAULT_KEY; } }
  function openProfiles() {
    var list = profiles(), cur = activeKey();
    var rows = list.map(function (p) {
      var on = p.key === cur;
      return '<div class="tool-row"><div><strong>' + esc(p.name) + '</strong>' + (on ? ' <span>(المفتوح)</span>' : '') + '</div><div class="btn-row">' +
        (on ? '' : '<button type="button" class="btn btn-primary btn-sm" data-tool="prof-switch" data-id="' + esc(p.id) + '">افتح</button>') +
        (p.id === 'me' || on ? '' : '<button type="button" class="btn btn-danger-ghost btn-sm" data-tool="prof-del" data-id="' + esc(p.id) + '" aria-label="امسح">' + S.ICONS.trash + '</button>') +
        '</div></div>';
    }).join('');
    var html = head('أفراد العيلة', 'أدوية كل شخص منفصلة على نفس الجهاز') + '<div class="modal-body">' + backBtn() +
      '<div class="tool-list">' + rows + '</div>' +
      '<div class="field"><label for="pf-name">اسم شخص جديد</label><input class="input" id="pf-name" type="text" maxlength="30" placeholder="مثلاً: ماما"></div>' +
      '<button type="button" class="btn btn-primary btn-block" data-tool="prof-add">أضف شخص</button>' +
      '<p class="field-hint">كل شخص ليه أدويته وسجله لوحده. تنبيه والتطبيق مقفول بيوصل لكل الأشخاص (الاسم بيظهر في التنبيه)، أما نغمة التطبيق نفسها فبتشتغل للشخص المفتوح. مسح شخص بيمسح أدويته من الجهاز.</p></div>';
    open(html, 'عيلة');
  }
  function switchTo(key) { try { localStorage.setItem('dawaei_active_key', key); } catch (e) {} location.reload(); }
  function profileBadge() {
    var cur = activeKey(); if (cur === DEFAULT_KEY) return;
    var p = profiles().filter(function (x) { return x.key === cur; })[0]; if (!p) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'prof-badge'; b.setAttribute('data-action', 'open-tools');
    b.textContent = 'البروفايل: ' + p.name; document.body.appendChild(b);
  }
  setTimeout(profileBadge, 0);

  /* ---------- الأحداث ---------- */
  function val(modal, id) { var el = S.$('#' + id, modal); return el ? el.value.trim() : ''; }
  function handle(tool, el, modal) {
    var e = ex(), id = el.getAttribute('data-id');
    if (MORE && MORE.handle(tool, el, modal, id)) return;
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
      var dsel = val(modal, 'nt-dose'), dparts = dsel ? dsel.split('|') : [];
      if (dparts.length === 2 && !val(modal, 'nt-med')) modal.querySelector('#nt-med').value = dparts[0];
      var mid = val(modal, 'nt-med'), med = S.getState().medicines.filter(function (m) { return m.id === mid; })[0];
      e.notes.unshift({ id: 'n' + Date.now().toString(36), date: S.todayKey(), medId: mid, medName: med ? med.name : '', doseTime: dparts[1] || '', text: text.slice(0, 300) });
      e.notes = e.notes.slice(0, 300); S.save(); S.toast('الملاحظة اتحفظت', { type: 'success' }); openNotes();
    }
    else if (tool === 'note-del') { e.notes = e.notes.filter(function (n) { return n.id !== id; }); S.save(); openNotes(); }
    else if (tool === 'appts') openAppts();
    else if (tool === 'qr') openQr();
    else if (tool === 'stock') openStock();
    else if (tool === 'prof') openProfiles();
    else if (tool === 'prof-switch') { var pf = profiles().filter(function (p) { return p.id === id; })[0]; if (pf) switchTo(pf.key); }
    else if (tool === 'prof-add') {
      var nm = val(modal, 'pf-name'); if (!nm) { S.toast('اكتب الاسم', { type: 'danger' }); return; }
      var l = profiles(), np = { id: 'p' + Date.now().toString(36), name: nm.slice(0, 30), key: '' };
      np.key = DEFAULT_KEY + '_' + np.id; l.push(np); saveProfiles(l);
      try { localStorage.setItem(np.key, JSON.stringify({ schemaVersion: 2, medicines: [], logs: [], onboardingDone: true })); } catch (er) {}
      switchTo(np.key);
    }
    else if (tool === 'prof-del') {
      var l2 = profiles(), tg = l2.filter(function (p) { return p.id === id; })[0];
      if (tg && tg.key !== activeKey() && window.confirm('تمسح ' + tg.name + ' وكل أدويته؟')) {
        try { localStorage.removeItem(tg.key); } catch (er2) {}
        saveProfiles(l2.filter(function (p) { return p.id !== id; })); openProfiles();
      }
    }
    else if (tool === 'stock-save') {
      S.$$('[data-stock-left]', modal).forEach(function (inp) {
        var m = S.getMed(inp.getAttribute('data-stock-left')); if (m) m.stockQty = Math.max(0, Math.min(9999, Math.round(parseFloat(inp.value) || 0)));
      });
      S.save(); S.renderAll(); S.toast('المخزون اتحفظ', { type: 'success' }); openStock();
    }
    else if (tool === 'prof') openProfiles();
    else if (tool === 'prof-switch') { var pf = profiles().filter(function (p) { return p.id === id; })[0]; if (pf) switchTo(pf.key); }
    else if (tool === 'prof-add') {
      var nm = val(modal, 'pf-name'); if (!nm) { S.toast('اكتب الاسم', { type: 'danger' }); return; }
      var l = profiles(), np = { id: 'p' + Date.now().toString(36), name: nm.slice(0, 30), key: '' };
      np.key = DEFAULT_KEY + '_' + np.id; l.push(np); saveProfiles(l);
      try { localStorage.setItem(np.key, JSON.stringify({ schemaVersion: 2, medicines: [], logs: [], onboardingDone: true })); } catch (er) {}
      switchTo(np.key);
    }
    else if (tool === 'prof-del') {
      var l2 = profiles(), tg = l2.filter(function (p) { return p.id === id; })[0];
      if (tg && tg.key !== activeKey() && window.confirm('تمسح ' + tg.name + ' وكل أدويته؟')) {
        try { localStorage.removeItem(tg.key); } catch (er2) {}
        saveProfiles(l2.filter(function (p) { return p.id !== id; })); openProfiles();
      }
    }
    else if (tool === 'stock-save') {
      S.$$('[data-stock-left]', modal).forEach(function (inp) {
        var mid = inp.getAttribute('data-stock-left'), perEl = S.$('[data-stock-per="' + mid + '"]', modal), v = inp.value.trim();
        if (v === '') { delete e.stock[mid]; return; }
        e.stock[mid] = { left: Math.max(0, Math.min(9999, parseFloat(v) || 0)), per: Math.max(0.25, Math.min(20, parseFloat(perEl && perEl.value) || 1)) };
      });
      S.save(); S.toast('المخزون اتحفظ', { type: 'success' }); openStock();
    }
    else if (tool === 'appt-add') {
      var title = val(modal, 'ap-title'), date = val(modal, 'ap-date');
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { S.toast('اكتب اسم الميعاد وتاريخه', { type: 'danger' }); return; }
      e.appts.push({ id: 'a' + Date.now().toString(36), title: title.slice(0, 80), date: date, time: val(modal, 'ap-time') || '09:00', place: val(modal, 'ap-place').slice(0, 80), repeat: parseInt(val(modal, 'ap-rep'), 10) || 0 });
      e.appts = e.appts.slice(-200); S.save(); S.toast('الميعاد اتضاف', { type: 'success' }); openAppts();
    }
    else if (tool === 'appt-del') { e.appts = e.appts.filter(function (a) { return a.id !== id; }); S.save(); openAppts(); }
    else if (tool === 'appt-ics') {
      var a = e.appts.filter(function (x) { return x.id === id; })[0];
      if (a) downloadText('dawaei-appointment-' + a.date + '.ics', apptIcs(a), 'text/calendar');
    }
  }

  var H = { ex: ex, head: head, backBtn: backBtn, open: open, esc: esc, waLink: waLink, val: val };
  if (window.DAWMore) MORE = window.DAWMore(S, H);
  return { badgesHtml: function (m) { return MORE ? MORE.badgesHtml(m) : ''; }, vibe: function () { return MORE ? MORE.vibe() : undefined; }, bigAlert: function (a, b, c, d) { if (MORE) MORE.bigAlert(a, b, c, d); }, groupBarHtml: groupBarHtml, takeGroup: takeGroup, qrMatrix: qrMatrix, utf8: utf8, openHub: openHub, hubButtonHtml: hubButtonHtml, ramadanSlot: ramadanSlot };
};
