/* دوائي — الحزمة الاحترافية 2: إحصائيات وتقويم وطباعة، تصدير واستيراد، أدوات بيانات. كلها محلية بدون اتصال. */
window.DAWPro2 = function (S, H) {
  'use strict';
  var esc = H.esc, head = H.head, backBtn = H.backBtn, open = H.open, ex = H.ex;
  var SUPPORT = '201129847667';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function key(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function dl(name, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 600);
  }
  function wa(t) { return 'https://wa.me/?text=' + encodeURIComponent(t); }
  function version() { var s = $('script[src*="app.js"]'); var m = s && s.src.match(/v=([\d.]+)/); return m ? m[1] : ''; }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DOW = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];
  var STATUS_AR = { taken: 'اتاخدت', missed: 'فاتت', overdue: 'متأخرة', pending: 'لسه' };
  function dayInfo(k, now) {
    var d = S.dosesForDate(k), t = 0, m = 0, due = 0;
    d.forEach(function (x) { var s = S.doseStatus(x, now); if (s === 'taken') t++; else if (s === 'missed' || s === 'overdue') m++; if (s !== 'pending') due++; });
    return { total: d.length, taken: t, bad: m, due: due, doses: d };
  }
  function addD(k, n) { return S.addDays(k, n); }

  /* ---------- 21: تقويم الشهر ---------- */
  var calMonth = null;
  function openCal(ym, sel) {
    var now = new Date(), y, mo;
    if (ym) { y = +ym.slice(0, 4); mo = +ym.slice(5, 7) - 1; } else { y = now.getFullYear(); mo = now.getMonth(); }
    calMonth = y + '-' + pad(mo + 1);
    var first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate(), lead = (first.getDay() + 1) % 7, today = S.todayKey();
    var prev = new Date(y, mo - 1, 1), next = new Date(y, mo + 1, 1);
    var cells = '';
    DOW.forEach(function (d) { cells += '<b class="pro-dow">' + d + '</b>'; });
    for (var i = 0; i < lead; i++) cells += '<i></i>';
    for (var d = 1; d <= days; d++) {
      var k = key(y, mo, d), cls = 'none', inf = dayInfo(k, now);
      if (inf.total && k <= today && inf.due) { var pct = inf.taken / inf.due; cls = pct >= .9 ? 'good' : pct >= .7 ? 'mid' : 'bad'; }
      else if (inf.total && k > today) cls = 'future';
      cells += '<button type="button" class="pro-day ' + cls + (k === today ? ' is-today' : '') + (k === sel ? ' is-sel' : '') + '" data-tool="cal-day" data-id="' + k + '" aria-label="' + d + ' ' + MONTHS[mo] + '">' + d + '</button>';
    }
    var detail = '';
    if (sel) {
      var si = dayInfo(sel, now);
      detail = '<div class="pro-detail"><strong>' + esc(S.fmtFullDate ? S.fmtFullDate(sel) : sel) + '</strong>' + (si.doses.length ? si.doses.map(function (x) {
        return '<div class="pro-hit"><strong>' + esc(x.med.name) + '</strong><span>' + esc(S.fmtTime(x.time)) + ' • ' + STATUS_AR[S.doseStatus(x, now)] + '</span></div>'; }).join('') : '<p class="muted">مفيش جرعات في اليوم ده.</p>') + '</div>';
    }
    var html = head('تقويم الشهر', 'لون كل يوم حسب الالتزام') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-calnav"><button type="button" class="btn btn-ghost btn-sm" data-tool="cal-go" data-id="' + prev.getFullYear() + '-' + pad(prev.getMonth() + 1) + '">‹ ' + MONTHS[prev.getMonth()] + '</button><strong>' + MONTHS[mo] + ' ' + y + '</strong>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-tool="cal-go" data-id="' + next.getFullYear() + '-' + pad(next.getMonth() + 1) + '">' + MONTHS[next.getMonth()] + ' ›</button></div>' +
      '<div class="pro-cal">' + cells + '</div>' +
      '<div class="pro-legend"><span><i class="pro-day good"></i>90% فأكتر</span><span><i class="pro-day mid"></i>70 لـ 89%</span><span><i class="pro-day bad"></i>أقل من 70%</span></div>' + detail + '</div>';
    open(html, 'تقويم');
  }

  /* ---------- 22: إحصائيات ---------- */
  function bestStreak(from, to, now) {
    var best = 0, cur = 0, k = from;
    while (k <= to) { var i = dayInfo(k, now); if (i.total && i.due) { if (i.taken === i.total) { cur++; if (cur > best) best = cur; } else cur = 0; } k = addD(k, 1); }
    return best;
  }
  function firstDay() {
    var st = S.getState(), m = (st.medicines || []).map(function (x) { return x.startDate; }).concat((st.logs || []).map(function (l) { return l.date; })).filter(Boolean).sort();
    return m[0] || S.todayKey();
  }
  function openStats() {
    var now = new Date(), today = S.todayKey(), from = firstDay(), min90 = addD(today, -89); if (from < min90) from = min90;
    var tot = 0, taken = 0, bad = 0, dow = [0, 0, 0, 0, 0, 0, 0], dowT = [0, 0, 0, 0, 0, 0, 0], k = from, days = 0;
    while (k <= today) { var i = dayInfo(k, now); if (i.total) { days++; tot += i.due; taken += i.taken; bad += i.bad; var w = S.parseDateKey(k).getDay(); dow[w] += i.taken; dowT[w] += i.due; } k = addD(k, 1); }
    var rate = tot ? Math.round(taken / tot * 100) : 0, st = S.getState(), best = bestStreak(from, today, now), cur = S.computeStreak();
    var bestD = -1, bestR = -1; for (var d = 0; d < 7; d++) { if (dowT[d] >= 3) { var r = dow[d] / dowT[d]; if (r > bestR) { bestR = r; bestD = d; } } }
    var name = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    function c(v, l) { return '<div class="pro-stat"><strong>' + v + '</strong><span>' + l + '</span></div>'; }
    var html = head('إحصائياتك', 'آخر 90 يوم أو من أول استخدام') + '<div class="modal-body">' + backBtn() + '<div class="pro-stats">' +
      c(rate + '%', 'نسبة الالتزام') + c(taken, 'جرعة اتاخدت') + c(bad, 'جرعة فاتت أو اتأخرت') + c(cur, 'أيام متتالية حاليًا') + c(best, 'أطول التزام متتالي (أيام)') + c((st.medicines || []).length, 'دوا مسجّل') +
      c(days, 'يوم عليه جرعات') + c(bestD >= 0 ? name[bestD] : '—', 'أفضل يوم في الأسبوع') + '</div>' +
      '<div class="pro-bar" role="progressbar" aria-valuenow="' + rate + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + rate + '%"></i></div>' +
      '<p class="field-hint">الأرقام للمتابعة الشخصية فقط. مناقشة الأرقام مع دكتورك أفضل من أي استنتاج.</p></div>';
    open(html, 'إحصائيات');
  }

  /* ---------- 23: جدول اليوم حسب الفترة ---------- */
  function openTod() {
    var now = new Date(), d = S.dosesForDate(S.todayKey());
    var groups = [['الصبح (5 لـ 11)', 5, 11], ['الضهر (11 لـ 15)', 11, 15], ['العصر والمغرب (15 لـ 20)', 15, 20], ['الليل (20 لـ 5)', 20, 29]];
    var html = head('جدول النهاردة', 'الجرعات حسب فترات اليوم') + '<div class="modal-body">' + backBtn();
    groups.forEach(function (g) {
      var l = d.filter(function (x) { var h = +x.time.slice(0, 2) + (+x.time.slice(3) / 60); if (h < 5) h += 24; return h >= g[1] && h < g[2]; });
      html += '<h3 class="small-h">' + g[0] + '</h3>' + (l.length ? l.map(function (x) { var s = S.doseStatus(x, now);
        return '<div class="pro-hit pro-' + s + '"><strong>' + esc(x.med.name) + '</strong><span>' + esc(S.fmtTime(x.time)) + ' • ' + esc(S.medDoseText(x.med)) + ' • ' + STATUS_AR[s] + '</span></div>'; }).join('') : '<p class="muted">مفيش جرعات.</p>');
    });
    open(html + '</div>', 'جدول اليوم');
  }

  /* ---------- 24: ملخص الأسبوع ---------- */
  function weekText() {
    var now = new Date(), today = S.todayKey(), lines = ['ملخص أسبوعي من دوائي'], tt = 0, tk = 0;
    for (var i = 6; i >= 0; i--) { var k = addD(today, -i), inf = dayInfo(k, now); if (inf.total) { tt += inf.due; tk += inf.taken; lines.push(S.fmtShortDate(k) + ': ' + inf.taken + ' من ' + inf.due); } }
    lines.splice(1, 0, 'الالتزام: ' + (tt ? Math.round(tk / tt * 100) : 0) + '%');
    return lines.join('\n');
  }
  function openWeek() {
    var now = new Date(), today = S.todayKey(), bars = '';
    for (var i = 6; i >= 0; i--) { var k = addD(today, -i), inf = dayInfo(k, now), p = inf.due ? Math.round(inf.taken / inf.due * 100) : 0;
      bars += '<div class="pro-wk"><span>' + esc(S.fmtShortDate(k)) + '</span><div class="pro-bar"><i style="width:' + p + '%"></i></div><b>' + (inf.total ? inf.taken + '/' + inf.due : '—') + '</b></div>'; }
    var t = weekText();
    open(head('ملخص الأسبوع', 'آخر 7 أيام') + '<div class="modal-body">' + backBtn() + bars +
      '<div class="btn-row"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' + wa(t) + '">شارك على واتساب</a><button type="button" class="btn btn-ghost" data-tool="copy-week">انسخ النص</button></div></div>', 'ملخص أسبوع');
  }

  /* ---------- 25: صورة الجدول ---------- */
  function scheduleCanvas() {
    var d = S.dosesForDate(S.todayKey()).slice(0, 14), rows = Math.max(d.length, 1), W = 1080, Hh = 300 + rows * 96 + 80;
    var c = document.createElement('canvas'); c.width = W; c.height = Hh; var g = c.getContext('2d');
    g.fillStyle = '#F7F5EF'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#0B6B4F'; g.fillRect(0, 0, W, 190);
    g.direction = 'rtl'; g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '700 64px Tahoma, Arial, sans-serif'; g.fillText('دوائي', W - 60, 90);
    g.font = '400 34px Tahoma, Arial, sans-serif'; g.fillText('جدول جرعات ' + (S.fmtFullDate ? S.fmtFullDate(S.todayKey()) : S.todayKey()), W - 60, 150);
    g.fillStyle = '#14201B';
    if (!d.length) { g.font = '400 36px Tahoma, Arial, sans-serif'; g.fillText('مفيش جرعات النهاردة', W - 60, 290); }
    d.forEach(function (x, i) {
      var y = 230 + i * 96; g.fillStyle = i % 2 ? '#fff' : '#EFEBDD'; g.fillRect(40, y, W - 80, 86);
      g.fillStyle = '#0B6B4F'; g.font = '700 38px Tahoma, Arial, sans-serif'; g.textAlign = 'left'; g.direction = 'ltr'; g.fillText(S.fmtTime(x.time), 70, y + 56);
      g.fillStyle = '#14201B'; g.textAlign = 'right'; g.direction = 'rtl'; g.font = '700 36px Tahoma, Arial, sans-serif'; g.fillText(x.med.name, W - 70, y + 40);
      g.fillStyle = '#5b6b63'; g.font = '400 28px Tahoma, Arial, sans-serif'; g.fillText(S.medDoseText(x.med), W - 70, y + 76);
    });
    g.fillStyle = '#6b7a72'; g.font = '400 26px Tahoma, Arial, sans-serif'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('للتذكير فقط. الجرعات من عند دكتورك.', W / 2, Hh - 30);
    return c;
  }
  function openImg() {
    var c = scheduleCanvas(), url = c.toDataURL('image/png');
    open(head('صورة الجدول', 'صورة جاهزة للمشاركة') + '<div class="modal-body">' + backBtn() + '<img class="pro-img" alt="جدول جرعات النهاردة" src="' + url + '"><div class="btn-row"><button type="button" class="btn btn-primary" data-tool="img-save">نزّل الصورة</button></div><p class="field-hint">بعد التنزيل شاركها من معرض الصور على واتساب أو غيره.</p></div>', 'صورة');
  }

  /* ---------- 26-27: طباعة ---------- */
  function printHtml(inner) {
    var old = $('#proPrint'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'proPrint'; d.innerHTML = inner; document.body.appendChild(d);
    document.documentElement.classList.add('pro-printing');
    function done() { document.documentElement.classList.remove('pro-printing'); var x = $('#proPrint'); if (x) x.remove(); window.removeEventListener('afterprint', done); }
    window.addEventListener('afterprint', done);
    setTimeout(function () { try { window.print(); } catch (e) { done(); } }, 150);
    return d;
  }
  function printDay() {
    var d = S.dosesForDate(S.todayKey());
    printHtml('<h1>دوائي — جدول اليوم</h1><p>' + esc(S.fmtFullDate ? S.fmtFullDate(S.todayKey()) : S.todayKey()) + '</p><table><thead><tr><th>الوقت</th><th>الدوا</th><th>الجرعة</th><th>اتاخد</th></tr></thead><tbody>' +
      d.map(function (x) { return '<tr><td>' + esc(S.fmtTime(x.time)) + '</td><td>' + esc(x.med.name) + '</td><td>' + esc(S.medDoseText(x.med)) + '</td><td class="box">☐</td></tr>'; }).join('') + '</tbody></table><p class="note">للتذكير والمتابعة فقط. الجرعات من عند دكتورك أو الصيدلي.</p>');
  }
  function printMonth() {
    var now = new Date(), y = now.getFullYear(), mo = now.getMonth(), days = new Date(y, mo + 1, 0).getDate(), lead = (new Date(y, mo, 1).getDay() + 1) % 7, cells = '';
    DOW.forEach(function (n) { cells += '<th>' + n + '</th>'; }); cells = '<tr>' + cells + '</tr><tr>';
    for (var i = 0; i < lead; i++) cells += '<td></td>';
    for (var d = 1; d <= days; d++) {
      var k = key(y, mo, d), inf = dayInfo(k, now);
      cells += '<td><b>' + d + '</b><br><small>' + (inf.total ? inf.total + ' جرعة' : '') + '</small></td>';
      if ((lead + d) % 7 === 0 && d < days) cells += '</tr><tr>';
    }
    printHtml('<h1>دوائي — ' + MONTHS[mo] + ' ' + y + '</h1><table class="cal">' + cells + '</tr></table><p class="note">للتذكير والمتابعة فقط.</p>');
  }

  /* ---------- 28-29: مزاج ونوم ---------- */
  var MOODS = ['وحش', 'مش كويس', 'عادي', 'كويس', 'ممتاز'];
  function openMood() {
    var e = ex(); if (!e.mood) e.mood = {}; var t = S.todayKey(), cur = e.mood[t], bars = '';
    for (var i = 13; i >= 0; i--) { var k = addD(t, -i), v = e.mood[k]; bars += '<div class="pro-mb" title="' + k + '"><i style="height:' + (v ? v * 18 : 3) + 'px" class="' + (v ? 'v' + v : '') + '"></i><small>' + (+k.slice(8)) + '</small></div>'; }
    open(head('المزاج', 'سجّل إحساسك النهاردة') + '<div class="modal-body">' + backBtn() + '<div class="pro-seg">' + MOODS.map(function (m, i) {
      return '<button type="button" class="pro-chip' + (cur === i + 1 ? ' on' : '') + '" data-tool="mood-set" data-id="' + (i + 1) + '" aria-pressed="' + (cur === i + 1) + '">' + m + '</button>'; }).join('') + '</div>' +
      '<h3 class="small-h">آخر 14 يوم</h3><div class="pro-mbars">' + bars + '</div><p class="field-hint">للمتابعة الشخصية، وتقدر تحكيها لدكتورك.</p></div>', 'مزاج');
  }
  function openSleep() {
    var e = ex(); if (!e.sleep) e.sleep = {}; var t = S.todayKey(), bars = '', sum = 0, n = 0;
    for (var i = 13; i >= 0; i--) { var k = addD(t, -i), v = e.sleep[k]; if (v) { sum += v; n++; } bars += '<div class="pro-mb" title="' + k + '"><i style="height:' + (v ? Math.min(v, 12) * 9 : 3) + 'px" class="' + (v ? 'v3' : '') + '"></i><small>' + (+k.slice(8)) + '</small></div>'; }
    open(head('ساعات النوم', 'سجّل نومك امبارح') + '<div class="modal-body">' + backBtn() + '<label class="field-label" for="sl-h">ساعات النوم الليلة اللي فاتت</label>' +
      '<div class="btn-row"><input id="sl-h" type="number" inputmode="decimal" min="0" max="24" step="0.5" class="pro-q" value="' + (e.sleep[t] || '') + '" placeholder="مثلاً 7.5"><button type="button" class="btn btn-primary" data-tool="sleep-set">احفظ</button></div>' +
      '<h3 class="small-h">آخر 14 يوم</h3><div class="pro-mbars">' + bars + '</div><p class="muted">' + (n ? 'المتوسط: ' + (sum / n).toFixed(1) + ' ساعة' : 'مفيش تسجيلات لسه') + '</p></div>', 'نوم');
  }

  /* ---------- 30-32: CSV ---------- */
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function csvRow(a) { return a.map(csvCell).join(','); }
  function exportHist() {
    var st = S.getState(), meds = {}; (st.medicines || []).forEach(function (m) { meds[m.id] = m; });
    var rows = [csvRow(['التاريخ', 'الوقت', 'الدوا', 'الجرعة', 'الحالة'])];
    (st.logs || []).slice().sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; }).forEach(function (l) {
      var m = meds[l.medicineId]; rows.push(csvRow([l.date, l.time, m ? m.name : '(دوا محذوف)', m ? S.medDoseText(m) : '', l.status === 'taken' ? 'اتاخدت' : l.status === 'missed' ? 'فاتت' : l.status]));
    });
    dl('dawaei-history-' + S.todayKey() + '.csv', '\ufeff' + rows.join('\r\n'), 'text/csv;charset=utf-8'); S.toast('اتنزّل سجل الجرعات', { type: 'success' });
  }
  function exportMeds() {
    var rows = [csvRow(['name', 'doseAmount', 'doseUnit', 'form', 'times', 'startDate', 'endDate', 'notes', 'stockQty'])];
    (S.getState().medicines || []).forEach(function (m) { rows.push(csvRow([m.name, m.doseAmount, m.doseUnit, m.form, (m.times || []).join(';'), m.startDate, m.endDate || '', m.notes || '', m.stockQty])); });
    dl('dawaei-medicines-' + S.todayKey() + '.csv', '\ufeff' + rows.join('\r\n'), 'text/csv;charset=utf-8'); S.toast('اتنزّلت قائمة الأدوية', { type: 'success' });
  }
  function parseCsv(t) {
    t = t.replace(/^\ufeff/, ''); var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; }
      else cur += ch;
    }
    row.push(cur); if (row.length > 1 || row[0]) rows.push(row); return rows;
  }
  var importRows = [];
  function openImport() {
    importRows = [];
    var m = open(head('استيراد أدوية من CSV', 'من ملف صدّرته من التطبيق') + '<div class="modal-body">' + backBtn() +
      '<p class="muted">اختار ملف CSV بنفس شكل "تصدير قائمة الأدوية". الأدوية الموجودة بنفس الاسم والمواعيد مش هتتكرر.</p>' +
      '<input type="file" id="proCsvFile" accept=".csv,text/csv" class="pro-q"><div id="proCsvPrev"></div></div>', 'استيراد');
    $('#proCsvFile', m).addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0]; if (!f) return;
      var r = new FileReader(); r.onload = function () {
        var rows = parseCsv(String(r.result)), hd = rows.shift() || [], ix = {}; hd.forEach(function (h, i) { ix[h.trim()] = i; });
        if (ix.name == null) { $('#proCsvPrev', m).innerHTML = '<p class="muted">الملف مش بالشكل المطلوب (محتاج عمود name).</p>'; return; }
        importRows = rows.filter(function (x) { return (x[ix.name] || '').trim(); }).slice(0, 300).map(function (x) {
          function g(k) { return ix[k] == null ? '' : (x[ix[k]] || '').trim(); }
          return { name: g('name'), doseAmount: g('doseAmount'), doseUnit: g('doseUnit') || 'قرص', form: g('form'), times: g('times').split(';').filter(function (t) { return /^\d{2}:\d{2}$/.test(t); }), startDate: g('startDate'), endDate: g('endDate') || null, notes: g('notes'), stockQty: g('stockQty') };
        });
        $('#proCsvPrev', m).innerHTML = '<p><strong>' + importRows.length + '</strong> دوا جاهزين للاستيراد.</p>' + importRows.slice(0, 8).map(function (x) { return '<div class="pro-hit"><strong>' + esc(x.name) + '</strong><span>' + esc(x.times.join(' / ') || 'من غير مواعيد') + '</span></div>'; }).join('') +
          (importRows.length ? '<button type="button" class="btn btn-primary btn-block" data-tool="csv-do">استورد</button>' : '');
      }; r.readAsText(f);
    });
  }
  function doImport() {
    var st = S.getState(), added = 0;
    importRows.forEach(function (x) {
      var dup = (st.medicines || []).some(function (m) { return m.name === x.name && (m.times || []).join() === x.times.slice().sort().join(); });
      if (dup) return; st.medicines.push(S.normalizeMedicine(x)); added++;
    });
    S.save(); if (S.renderAll) S.renderAll(); S.toast('اتضاف ' + added + ' دوا', { type: 'success' }); S.closeModal();
  }

  /* ---------- 33: نسخ دوا ---------- */
  function openDup() {
    var meds = S.getState().medicines || [];
    open(head('نسخ دوا', 'اعمل نسخة من دوا بمواعيده') + '<div class="modal-body">' + backBtn() + (meds.length ? meds.map(function (m) {
      return '<div class="pro-step"><span>' + esc(m.name) + '<small class="muted"> ' + esc((m.times || []).map(S.fmtTime).join(' / ')) + '</small></span><button type="button" class="btn btn-ghost btn-sm" data-tool="dup-do" data-id="' + esc(m.id) + '">انسخ</button></div>'; }).join('') : '<p class="muted">مفيش أدوية لسه.</p>') + '</div>', 'نسخ');
  }

  /* ---------- 34: صلاحية الأدوية ---------- */
  function openExpiry() {
    var e = ex(); if (!Array.isArray(e.expiry)) e.expiry = []; var today = S.todayKey();
    var list = e.expiry.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    function days(k) { return Math.round((S.parseDateKey(k) - S.parseDateKey(today)) / 864e5); }
    var html = head('صلاحية الأدوية', 'اعرف إيه اللي قرّب ينتهي') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-form"><input id="ex-name" class="pro-q" placeholder="اسم الدوا أو العلبة" maxlength="60"><input id="ex-date" type="date" class="pro-q" aria-label="تاريخ الانتهاء"><button type="button" class="btn btn-primary" data-tool="exp-add">أضف</button></div>' +
      (list.length ? list.map(function (x) { var dd = days(x.date), c = dd < 0 ? 'bad' : dd <= 30 ? 'mid' : 'good', t = dd < 0 ? 'منتهي من ' + (-dd) + ' يوم' : dd === 0 ? 'بينتهي النهاردة' : 'باقي ' + dd + ' يوم';
        return '<div class="pro-step"><span><strong>' + esc(x.name) + '</strong><small class="muted"> ' + esc(x.date) + '</small></span><b class="pro-tag ' + c + '">' + t + '</b><button type="button" class="btn btn-ghost btn-sm" data-tool="exp-del" data-id="' + esc(x.id) + '" aria-label="احذف">✕</button></div>'; }).join('') : '<p class="muted">مفيش أدوية مسجّلة. اكتب تاريخ الانتهاء المطبوع على العلبة.</p>') +
      '<p class="field-hint">التاريخ من عندك. الدوا المنتهي ما يتاخدش، اسأل الصيدلي.</p></div>';
    open(html, 'صلاحية');
  }

  /* ---------- 35: قائمة مشتريات الصيدلية ---------- */
  function openShop() {
    var e = ex(); if (!Array.isArray(e.shop)) e.shop = [];
    var html = head('قايمة الصيدلية', 'اللي هتشتريه المرة الجاية') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-form"><input id="sh-t" class="pro-q" placeholder="اكتب اسم الدوا أو المستلزم" maxlength="80"><button type="button" class="btn btn-primary" data-tool="shop-add">أضف</button></div>' +
      (e.shop.length ? e.shop.map(function (x) { return '<label class="pro-step"><input type="checkbox" data-tool="shop-tick" data-id="' + esc(x.id) + '"' + (x.done ? ' checked' : '') + '><span class="' + (x.done ? 'pro-strike' : '') + '">' + esc(x.text) + '</span><button type="button" class="btn btn-ghost btn-sm" data-tool="shop-del" data-id="' + esc(x.id) + '" aria-label="احذف">✕</button></label>'; }).join('') : '<p class="muted">القايمة فاضية.</p>') +
      '<div class="btn-row"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' + wa('قايمة الصيدلية:\n' + e.shop.filter(function (x) { return !x.done; }).map(function (x) { return '• ' + x.text; }).join('\n')) + '">ابعتها واتساب</a><button type="button" class="btn btn-ghost" data-tool="shop-clear">امسح اللي اتشترى</button></div></div>';
    open(html, 'صيدلية');
  }

  /* ---------- 36-38: فحص التطبيق (مساحة، حماية، سلامة البيانات) ---------- */
  function usageKb() { var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } } catch (e) {} return Math.round(n / 1024); }
  function checks() {
    var st = S.getState(), out = [], meds = st.medicines || [], ids = {}, names = {};
    meds.forEach(function (m) { ids[m.id] = 1; if (!(m.times || []).length) out.push('"' + m.name + '" من غير مواعيد'); var k = m.name + '|' + (m.times || []).join(); if (names[k]) out.push('"' + m.name + '" مكرر بنفس المواعيد'); names[k] = 1; if (m.endDate && m.endDate < m.startDate) out.push('"' + m.name + '" تاريخ النهاية قبل البداية'); });
    var orphan = (st.logs || []).filter(function (l) { return !ids[l.medicineId]; }).length; if (orphan) out.push(orphan + ' سجل لدوا اتمسح');
    return out;
  }
  function openHealth() {
    var kb = usageKb(), issues = checks(), m = open(head('فحص التطبيق', 'مساحة وحماية وسلامة بياناتك') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-stats"><div class="pro-stat"><strong>' + version() + '</strong><span>إصدار التطبيق</span></div><div class="pro-stat"><strong>' + kb + ' ك.ب</strong><span>المساحة المستخدمة</span></div></div>' +
      '<div id="proHealthAsync" class="muted">بنفحص...</div>' +
      '<h3 class="small-h">سلامة البيانات</h3>' + (issues.length ? '<ul class="pro-issues">' + issues.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' : '<p class="pro-ok">كل حاجة سليمة، مفيش مشاكل.</p>') + '<div id="proErrs"></div></div>', 'فحص');
    var out = [];
    var tasks = [];
    if (navigator.storage && navigator.storage.estimate) tasks.push(navigator.storage.estimate().then(function (e) { var p = e.quota ? (e.usage / e.quota * 100) : 0; out.push('<div class="pro-hit"><strong>مساحة المتصفح</strong><span>' + (e.usage / 1048576).toFixed(1) + ' م.ب من ' + Math.round(e.quota / 1048576) + ' م.ب (' + p.toFixed(1) + '%)</span><div class="pro-bar"><i style="width:' + Math.max(1, Math.min(100, p)) + '%"></i></div></div>'); }));
    if (navigator.storage && navigator.storage.persisted) tasks.push(navigator.storage.persisted().then(function (v) { out.push('<div class="pro-hit"><strong>حماية البيانات من المسح التلقائي</strong><span>' + (v ? 'مفعّلة' : 'مش مفعّلة') + '</span>' + (v ? '' : '<button type="button" class="btn btn-ghost btn-sm" data-tool="persist-do">فعّلها</button>') + '</div>'); }));
    if (window.caches) tasks.push(caches.keys().then(function (k) { out.push('<div class="pro-hit"><strong>الاستخدام بدون إنترنت</strong><span>' + (k.length ? 'جاهز' : 'لسه بيتجهّز') + '</span></div>'); }));
    Promise.all(tasks).then(function () { var b = $('#proHealthAsync', m); if (b) b.innerHTML = out.join(''); });
    var errs = []; try { errs = JSON.parse(localStorage.getItem('dawaei_errlog') || '[]'); } catch (e) {}
    $('#proErrs', m).innerHTML = '<h3 class="small-h">آخر أخطاء التطبيق</h3>' + (errs.length ? errs.slice(-5).reverse().map(function (x) { return '<div class="pro-hit"><span>' + esc(x.t + ' • ' + x.m) + '</span></div>'; }).join('') + '<button type="button" class="btn btn-ghost btn-sm" data-tool="errs-clear">امسح السجل</button>' : '<p class="muted">مفيش أخطاء متسجلة.</p>');
  }

  /* ---------- 39: التقاط الأخطاء ---------- */
  var toasted = false;
  function logErr(msg, src) {
    try {
      var a = JSON.parse(localStorage.getItem('dawaei_errlog') || '[]'); a.push({ t: new Date().toLocaleString('ar-EG'), m: String(msg).slice(0, 140) + (src ? ' @' + String(src).split('/').pop().slice(0, 30) : '') });
      localStorage.setItem('dawaei_errlog', JSON.stringify(a.slice(-20)));
    } catch (e) {}
    if (!toasted) { toasted = true; try { S.toast('حصلت مشكلة بسيطة. لو اتكررت ابعتلنا من أداة إبلاغ عن مشكلة.'); } catch (e) {} }
  }
  window.addEventListener('error', function (e) { if (e && e.message) logErr(e.message, e.filename); });
  window.addEventListener('unhandledrejection', function (e) { logErr((e && e.reason && e.reason.message) || 'خطأ غير متوقع'); });
  try { if (navigator.storage && navigator.storage.persist && navigator.storage.persisted) navigator.storage.persisted().then(function (v) { if (!v) navigator.storage.persist(); }); } catch (e) {}

  /* ---------- 40: إبلاغ عن مشكلة ---------- */
  function openBug() {
    open(head('إبلاغ عن مشكلة', 'بنجهّز رسالة بدون أي بيانات طبية') + '<div class="modal-body">' + backBtn() +
      '<label class="field-label" for="bg-t">إيه اللي حصل؟</label><textarea id="bg-t" class="pro-q" rows="4" maxlength="500" placeholder="اوصف المشكلة بالتفصيل"></textarea>' +
      '<p class="field-hint">الرسالة هتتضمن رقم الإصدار ونوع المتصفح وآخر خطأ تقني. مش هتتضمن أدويتك ولا سجلك.</p><div class="btn-row"><button type="button" class="btn btn-whatsapp" data-tool="bug-send">ابعت على واتساب</button></div></div>', 'إبلاغ');
  }
  function bugText(desc) {
    var last = ''; try { var a = JSON.parse(localStorage.getItem('dawaei_errlog') || '[]'); if (a.length) last = a[a.length - 1].m; } catch (e) {}
    var ua = (navigator.userAgent.match(/(Chrome|Firefox|Safari|Edg)\/[\d.]+/) || [''])[0] + ' ' + (/Android/.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/.test(navigator.userAgent) ? 'iOS' : 'Desktop');
    return 'إبلاغ عن مشكلة في دوائي\nالإصدار: ' + version() + '\nالمتصفح: ' + ua + '\nالوصف: ' + desc + (last ? '\nآخر خطأ تقني: ' + last : '');
  }

  var TILES = [
    ['cal', 'تقويم الشهر', 'لون كل يوم حسب التزامك'],
    ['stats', 'إحصائياتك', 'نسبة الالتزام وأطول سلسلة'],
    ['tod', 'جدول النهاردة حسب الفترة', 'صبح وضهر وعصر وليل'],
    ['week', 'ملخص الأسبوع', 'آخر 7 أيام للمشاركة'],
    ['img', 'صورة الجدول', 'صورة جاهزة للمشاركة'],
    ['printday', 'ورقة اليوم للطباعة', 'جدول بمربعات تأشير'],
    ['printmonth', 'تقويم الشهر للطباعة', 'عدد الجرعات كل يوم'],
    ['mood', 'المزاج', 'سجّل إحساسك كل يوم'],
    ['sleep', 'ساعات النوم', 'سجّل نومك ومتوسطه'],
    ['csvh', 'تصدير السجل CSV', 'يتفتح في إكسل'],
    ['csvm', 'تصدير الأدوية CSV', 'قائمة أدويتك كملف'],
    ['csvi', 'استيراد أدوية CSV', 'من ملف صدّرته قبل كده'],
    ['dup', 'نسخ دوا', 'نسخة بنفس المواعيد'],
    ['expiry', 'صلاحية الأدوية', 'تنبيه بالمنتهي والقريب'],
    ['shop', 'قايمة الصيدلية', 'اللي هتشتريه وبعتها واتساب'],
    ['health', 'فحص التطبيق', 'مساحة، حماية، سلامة البيانات'],
    ['bug', 'إبلاغ عن مشكلة', 'رسالة واتساب بدون بيانات طبية']
  ];
  function handle(tool, el, modal, id) {
    var e;
    switch (tool) {
      case 'cal': openCal(); return true;
      case 'cal-go': openCal(id); return true;
      case 'cal-day': openCal(calMonth, id); return true;
      case 'stats': openStats(); return true;
      case 'tod': openTod(); return true;
      case 'week': openWeek(); return true;
      case 'copy-week': if (navigator.clipboard) navigator.clipboard.writeText(weekText()).then(function () { S.toast('اتنسخ الملخص', { type: 'success' }); }); return true;
      case 'img': openImg(); return true;
      case 'img-save': var c = scheduleCanvas(); c.toBlob(function (b) { var u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'dawaei-' + S.todayKey() + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 600); }); return true;
      case 'printday': printDay(); return true;
      case 'printmonth': printMonth(); return true;
      case 'mood': openMood(); return true;
      case 'mood-set': e = ex(); if (!e.mood) e.mood = {}; e.mood[S.todayKey()] = +id; S.save(); openMood(); return true;
      case 'sleep': openSleep(); return true;
      case 'sleep-set': e = ex(); if (!e.sleep) e.sleep = {}; var v = parseFloat($('#sl-h', modal).value); if (!(v > 0 && v <= 24)) { S.toast('اكتب رقم من 0 لـ 24', { type: 'danger' }); return true; } e.sleep[S.todayKey()] = v; S.save(); openSleep(); return true;
      case 'csvh': exportHist(); return true;
      case 'csvm': exportMeds(); return true;
      case 'csvi': openImport(); return true;
      case 'csv-do': doImport(); return true;
      case 'dup': openDup(); return true;
      case 'dup-do': var med = S.getMed(id); if (med) { var cp = JSON.parse(JSON.stringify(med)); delete cp.id; cp.name = med.name + ' (نسخة)'; S.getState().medicines.push(S.normalizeMedicine(cp)); S.save(); if (S.renderAll) S.renderAll(); S.toast('اتعملت نسخة', { type: 'success' }); openDup(); } return true;
      case 'expiry': openExpiry(); return true;
      case 'exp-add': e = ex(); var n = $('#ex-name', modal).value.trim(), d = $('#ex-date', modal).value; if (!n || !/^\d{4}-\d{2}-\d{2}$/.test(d)) { S.toast('اكتب الاسم والتاريخ', { type: 'danger' }); return true; } e.expiry.push({ id: 'x' + Date.now().toString(36), name: n.slice(0, 60), date: d }); e.expiry = e.expiry.slice(-100); S.save(); openExpiry(); return true;
      case 'exp-del': e = ex(); e.expiry = (e.expiry || []).filter(function (x) { return x.id !== id; }); S.save(); openExpiry(); return true;
      case 'shop': openShop(); return true;
      case 'shop-add': e = ex(); var t = $('#sh-t', modal).value.trim(); if (!t) return true; e.shop.push({ id: 's' + Date.now().toString(36), text: t.slice(0, 80), done: false }); e.shop = e.shop.slice(-150); S.save(); openShop(); return true;
      case 'shop-tick': e = ex(); e.shop.forEach(function (x) { if (x.id === id) x.done = el.checked; }); S.save(); openShop(); return true;
      case 'shop-del': e = ex(); e.shop = e.shop.filter(function (x) { return x.id !== id; }); S.save(); openShop(); return true;
      case 'shop-clear': e = ex(); e.shop = e.shop.filter(function (x) { return !x.done; }); S.save(); openShop(); return true;
      case 'health': openHealth(); return true;
      case 'persist-do': navigator.storage.persist().then(function (g) { S.toast(g ? 'اتفعّلت الحماية' : 'المتصفح رفض الطلب دلوقتي', { type: g ? 'success' : 'danger' }); openHealth(); }); return true;
      case 'errs-clear': try { localStorage.removeItem('dawaei_errlog'); } catch (er) {} openHealth(); return true;
      case 'bug': openBug(); return true;
      case 'bug-send': var ds = $('#bg-t', modal).value.trim(); if (!ds) { S.toast('اكتب وصف المشكلة', { type: 'danger' }); return true; } window.open('https://wa.me/' + SUPPORT + '?text=' + encodeURIComponent(bugText(ds)), '_blank', 'noopener'); return true;
    }
    return false;
  }
  return { tiles: TILES, handle: handle };
};
