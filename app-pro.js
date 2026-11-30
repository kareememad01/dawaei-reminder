/* دوائي — الحزمة الاحترافية 1: مظهر وإمكانية وصول، تنقل واكتشاف، مساعدة. كلها محلية بدون أي اتصال. */
window.DAWPro = function (S, H) {
  'use strict';
  var esc = H.esc, head = H.head, backBtn = H.backBtn, open = H.open;
  var KEY = 'dawaei_pro_v1';
  var root = document.documentElement;

  function P() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function setP(o) { var p = P(); for (var k in o) p[k] = o[k]; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} return p; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- 1-6: المظهر وإمكانية الوصول ---------- */
  var ACCENTS = [['', 'أخضر (الأصلي)', '#0B6B4F'], ['blue', 'أزرق', '#1D5FA8'], ['purple', 'بنفسجي', '#6A3FA0'], ['rose', 'وردي غامق', '#B03A5B'], ['amber', 'برتقالي', '#B45309']];
  var FS = [['0', 'صغير'], ['1', 'عادي'], ['2', 'كبير'], ['3', 'كبير جدًا']];
  function applyPrefs() {
    var p = P();
    root.setAttribute('data-fs', p.fs == null ? '1' : String(p.fs));
    if (p.accent) root.setAttribute('data-accent', p.accent); else root.removeAttribute('data-accent');
    root.toggleAttribute('data-spacing', !!p.spacing);
    root.toggleAttribute('data-bigtouch', !!p.bigtouch);
    root.setAttribute('data-motion', p.motion ? 'off' : 'on');
    root.toggleAttribute('data-focus', p.focus !== false);
  }
  function openLook() {
    var p = P(), fs = p.fs == null ? '1' : String(p.fs);
    var html = head('المظهر وسهولة الاستخدام', 'خلّي التطبيق مريح لعينك') + '<div class="modal-body">' + backBtn() +
      '<h3 class="small-h">حجم الخط</h3><div class="pro-seg" role="group" aria-label="حجم الخط">' + FS.map(function (f) {
        return '<button type="button" class="pro-chip' + (fs === f[0] ? ' on' : '') + '" data-tool="pro-fs" data-id="' + f[0] + '" aria-pressed="' + (fs === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<h3 class="small-h">لون التطبيق</h3><div class="pro-seg" role="group" aria-label="لون التطبيق">' + ACCENTS.map(function (a) {
        var on = (p.accent || '') === a[0];
        return '<button type="button" class="pro-chip' + (on ? ' on' : '') + '" data-tool="pro-accent" data-id="' + a[0] + '" aria-pressed="' + on + '"><i class="pro-dot" style="background:' + a[2] + '"></i>' + a[1] + '</button>'; }).join('') + '</div>' +
      toggle('spacing', 'مسافات أوسع بين السطور', 'قراءة أريح لو عندك صعوبة في القراءة', !!p.spacing) +
      toggle('bigtouch', 'أزرار أكبر', 'مساحة لمس أكبر للأصابع', !!p.bigtouch) +
      toggle('motion', 'تقليل الحركة', 'يوقف الحركات والانتقالات', !!p.motion) +
      toggle('focus', 'إطار واضح للتنقل بلوحة المفاتيح', 'يبان مكانك لما تتنقل بزرار Tab', p.focus !== false) +
      toggle('haptic', 'اهتزاز خفيف عند الضغط', 'بيشتغل على الموبايلات اللي بتدعمه', !!p.haptic) +
      '</div>';
    open(html, 'المظهر');
  }
  function toggle(k, t, d, on) {
    return '<label class="tool-row pro-row"><span><strong>' + t + '</strong><small>' + d + '</small></span><input type="checkbox" data-tool="pro-flag" data-id="' + k + '"' + (on ? ' checked' : '') + '></label>';
  }

  /* ---------- 7: رسالة تشجيع يومية + 9: تحية وتاريخ هجري + 10: احتفال ---------- */
  var MSGS = ['خطوة صغيرة كل يوم بتعمل فرق كبير.', 'التزامك بدوائك هدية لنفسك.', 'ما شاء الله، كمّل على نفس الخطة.', 'يوم جديد وفرصة جديدة للانتظام.', 'الانتظام أهم من الكمال.', 'اشرب مياه واتحرك شوية لو دكتورك سمح.', 'بالتوفيق، ربنا يديك الصحة والعافية.', 'منبّه صغير النهاردة يريّحك بكرة.', 'اسأل دكتورك أو الصيدلي لو في أي حاجة مش واضحة.', 'دوّن أي ملاحظة تحكيها لدكتورك في الزيارة الجاية.', 'ريّح نفسك وخلّي أدويتك قدام عينك.', 'كل جرعة في ميعادها طمأنينة ليك ولأهلك.'];
  function dayOfYear() { var n = new Date(); return Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 864e5); }
  function hijri() {
    try { return new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) { return ''; }
  }
  function greet() {
    var h = new Date().getHours();
    return h >= 5 && h < 12 ? 'صباح الخير' : h < 17 && h >= 12 ? 'نهارك سعيد' : h >= 17 && h < 21 ? 'مساء الخير' : 'ليلة سعيدة';
  }
  function todayStats() {
    var now = new Date(), d = S.dosesForDate(S.todayKey()), t = 0, m = 0;
    d.forEach(function (x) { var s = S.doseStatus(x, now); if (s === 'taken') t++; else if (s === 'missed') m++; });
    return { total: d.length, taken: t, missed: m };
  }
  function ensureToday() {
    var view = $('#view-today'), body = $('#todayBody'); if (!view || !body) return;
    var box = $('#proToday');
    if (!box) { box = document.createElement('div'); box.id = 'proToday'; body.parentNode.insertBefore(box, body); }
    var st = todayStats(), h = hijri();
    var html = '<div class="pro-greet"><strong>' + greet() + '</strong>' + (h ? '<span>' + esc(h) + '</span>' : '') + '</div>';
    if (st.total > 0 && st.taken === st.total) html += '<div class="pro-done" role="status"><span class="pro-confetti" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><strong>كل جرعات النهاردة اتاخدت</strong><span>ما شاء الله عليك، يوم منتظم.</span></div>';
    else html += '<div class="pro-msg">' + esc(MSGS[dayOfYear() % MSGS.length]) + '</div>';
    if (box.getAttribute('data-h') !== html) { box.innerHTML = html; box.setAttribute('data-h', html); }
  }

  /* ---------- 11-13: بحث الأدوات + المفضلة + الأخيرة ---------- */
  function decorateHub(m) {
    if (!m) return;
    var body = $('.modal-body', m), grid = $('.tool-grid', m); if (!grid) return;
    var p = P(), favs = p.favs || [], rec = p.recent || [], editing = false;
    var tiles = $$('.tool-tile', grid);
    var byId = {}; tiles.forEach(function (t) { byId[t.getAttribute('data-tool')] = t; });
    function labelOf(id) { var t = byId[id]; return t ? $('strong', t).textContent : id; }
    var bar = document.createElement('div'); bar.className = 'pro-hubbar';
    bar.innerHTML = '<input type="search" id="proHubQ" placeholder="دوّر في الأدوات..." aria-label="بحث في الأدوات" autocomplete="off"><button type="button" class="btn btn-ghost btn-sm" id="proHubEdit" aria-pressed="false">★ المفضلة</button>';
    body.insertBefore(bar, grid);
    var recBox = document.createElement('div'); recBox.className = 'pro-recent'; body.insertBefore(recBox, grid);
    function order() {
      var f = (P().favs || []);
      tiles.forEach(function (t) {
        var id = t.getAttribute('data-tool'), isF = f.indexOf(id) >= 0;
        t.classList.toggle('is-fav', isF);
        if (isF) grid.insertBefore(t, grid.firstChild);
      });
      f.slice().reverse().forEach(function (id) { if (byId[id]) grid.insertBefore(byId[id], grid.firstChild); });
    }
    function paintRecent() {
      var r = (P().recent || []).filter(function (id) { return byId[id]; }).slice(0, 4);
      recBox.innerHTML = r.length ? '<span>آخر استخدام:</span>' + r.map(function (id) { return '<button type="button" class="pro-chip" data-tool="' + id + '">' + esc(labelOf(id)) + '</button>'; }).join('') : '';
    }
    function filter(q) {
      q = (q || '').trim().toLowerCase(); var n = 0;
      tiles.forEach(function (t) { var ok = !q || t.textContent.toLowerCase().indexOf(q) >= 0; t.hidden = !ok; if (ok) n++; });
      var no = $('#proHubNo', m);
      if (!n) { if (!no) { no = document.createElement('p'); no.id = 'proHubNo'; no.className = 'muted'; no.textContent = 'مفيش أداة بالاسم ده.'; grid.parentNode.appendChild(no); } }
      else if (no) no.remove();
    }
    order(); paintRecent();
    $('#proHubQ', m).addEventListener('input', function (e) { filter(e.target.value); });
    $('#proHubEdit', m).addEventListener('click', function () {
      editing = !editing; grid.classList.toggle('pro-editing', editing);
      this.setAttribute('aria-pressed', String(editing)); this.textContent = editing ? 'تم' : '★ المفضلة';
      if (editing) S.toast('دوس على أي أداة عشان تثبّتها أو تشيلها من المفضلة');
    });
    grid.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.tool-tile'); if (!t || !editing) return;
      e.stopPropagation(); e.preventDefault();
      var id = t.getAttribute('data-tool'), f = (P().favs || []).slice(), i = f.indexOf(id);
      if (i >= 0) f.splice(i, 1); else f.unshift(id);
      setP({ favs: f.slice(0, 8) }); order();
    }, true);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.tool-tile'); if (!t) return;
    var id = t.getAttribute('data-tool'); if (!id || id === 'hub') return;
    var m = t.closest('.modal'); if (m && m.querySelector('.pro-editing')) return;
    var r = (P().recent || []).filter(function (x) { return x !== id; }); r.unshift(id); setP({ recent: r.slice(0, 8) });
  }, true);

  /* ---------- 14: جولة سريعة ---------- */
  var TOUR = [
    ['[data-tab="today"]', 'النهاردة', 'هنا جرعات اليوم. دوس "خدتها" لما تاخد الدوا.'],
    ['[data-tab="meds"]', 'أدويتي', 'أضف أدويتك وأوقاتها من هنا. الإضافة بتاخد دقيقة.'],
    ['[data-tab="history"]', 'السجل', 'تابع التزامك على مدار الأيام والأسابيع.'],
    ['[data-tab="settings"]', 'الإعدادات', 'التنبيهات والنسخ الاحتياطي، ومنها بتفتح الأدوات المفيدة.']
  ];
  function startTour(i) {
    i = i || 0; var old = $('#proTour'); if (old) old.remove();
    if (i >= TOUR.length) { setP({ tourDone: true }); S.toast('خلصت الجولة', { type: 'success' }); return; }
    var s = TOUR[i], tg = $(s[0]); if (!tg) { startTour(i + 1); return; }
    var r = tg.getBoundingClientRect();
    var o = document.createElement('div'); o.id = 'proTour'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'جولة سريعة');
    o.innerHTML = '<div class="pro-spot" style="top:' + (r.top - 6) + 'px;left:' + (r.left - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px"></div>' +
      '<div class="pro-tcard"><small>' + (i + 1) + ' من ' + TOUR.length + '</small><strong>' + s[1] + '</strong><p>' + s[2] + '</p>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" id="proTNext">' + (i === TOUR.length - 1 ? 'خلصنا' : 'التالي') + '</button><button type="button" class="btn btn-ghost btn-sm" id="proTSkip">تخطي</button></div></div>';
    document.body.appendChild(o);
    $('#proTNext').addEventListener('click', function () { startTour(i + 1); });
    $('#proTSkip').addEventListener('click', function () { o.remove(); setP({ tourDone: true }); });
    $('#proTNext').focus();
  }

  /* ---------- 15: خطوات البداية ---------- */
  function openStart() {
    var p = P(), st = S.getState();
    var items = [
      ['meds', 'أضف أول دوا', (st.medicines || []).length > 0, true],
      ['notif', 'فعّل الإشعارات', typeof Notification !== 'undefined' && Notification.permission === 'granted', true],
      ['pwa', 'ثبّت التطبيق على الشاشة الرئيسية', (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || !!p.pwa, false],
      ['tour', 'خد الجولة السريعة', !!p.tourDone, true],
      ['backup', 'اعمل نسخة احتياطية من الإعدادات', !!p.backup, false],
      ['privacy', 'اقرا سياسة الخصوصية', !!p.privacy, false]
    ];
    var done = items.filter(function (x) { return x[2]; }).length, pct = Math.round(done / items.length * 100);
    var html = head('ابدأ من هنا', 'خطوات تجهّز التطبيق في دقايق') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div><p class="muted">' + done + ' من ' + items.length + ' خلصت</p>' +
      items.map(function (x) {
        var manual = !x[3];
        return '<div class="pro-step' + (x[2] ? ' ok' : '') + '"><span class="pro-tick" aria-hidden="true">' + (x[2] ? '✓' : '') + '</span><span>' + x[1] + '</span>' +
          (manual ? '<button type="button" class="btn btn-ghost btn-sm" data-tool="pro-tick" data-id="' + x[0] + '">' + (x[2] ? 'إلغاء' : 'تم') + '</button>' : '') +
          (x[0] === 'tour' && !x[2] ? '<button type="button" class="btn btn-ghost btn-sm" data-tool="tour">ابدأ</button>' : '') +
          (x[0] === 'privacy' ? '<button type="button" class="btn btn-ghost btn-sm" data-tool="privacy">افتح</button>' : '') + '</div>';
      }).join('') + '</div>';
    open(html, 'ابدأ من هنا');
  }

  /* ---------- 16: الأسئلة الشائعة ---------- */
  var FAQ = [
    ['إزاي أضيف دوا جديد؟', 'من تبويب "أدويتي" دوس على زرار الإضافة، اكتب الاسم والجرعة واختار المواعيد واحفظ.'],
    ['إزاي أعرف إن التنبيه هيوصلني؟', 'فعّل الإشعارات من الإعدادات، وسيب التطبيق متثبت على الشاشة الرئيسية. في بعض الموبايلات لازم تسمح للتطبيق يشتغل في الخلفية.'],
    ['بياناتي فين؟', 'كل بياناتك على جهازك بس ومفيش حساب. الاستثناء الوحيد: لو فعّلت التنبيه والتطبيق مقفول، بيتبعت لسيرفر التنبيهات عنوان الإشعار وأسماء ومواعيد الجرعات الجاية بس.'],
    ['لو غيرت الموبايل أعمل إيه؟', 'اعمل نسخة احتياطية من الإعدادات واحفظ الملف، وبعدين استرجعها على الموبايل الجديد.'],
    ['لو نسيت جرعة؟', 'التطبيق بيفكّرك بس. لو فاتتك جرعة اسأل الدكتور أو الصيدلي، ومتضاعفش الجرعة الجاية من نفسك.'],
    ['إزاي أشارك الجدول مع حد من العيلة؟', 'من الأدوات: "طمّن العيلة" أو "صورة جدولي". المشاركة يدوية عن طريق واتساب أو أي تطبيق.'],
    ['هل التطبيق بيدّيني جرعات؟', 'لا. التطبيق للتذكير والمتابعة بس. الجرعة والمواعيد من عند دكتورك أو الصيدلي.'],
    ['إزاي أثبّت التطبيق؟', 'افتح "كيفية التثبيت" من الأدوات وهتلاقي الخطوات لموبايلك.'],
    ['إزاي أدوّر على دوا؟', 'وأنت بتضيف دوا اكتب أول حروفه بالعربي أو الإنجليزي، والبحث بيتحمل الغلطات الإملائية.'],
    ['إزاي أطبع جدول؟', 'من الأدوات: "ورقة اليوم" أو "تقويم الشهر" وبعدين اختار طباعة.'],
    ['إزاي أكبّر الخط؟', 'من الأدوات: "المظهر وسهولة الاستخدام" تختار حجم الخط واللون.'],
    ['إزاي أتواصل للدعم؟', 'من الأدوات: "إبلاغ عن مشكلة" بيجهّز لك رسالة واتساب بمعلومات التطبيق بدون أي بيانات طبية.']
  ];
  function openFaq() {
    var html = head('الأسئلة الشائعة', 'إجابات سريعة عن استخدام التطبيق') + '<div class="modal-body">' + backBtn() +
      '<input type="search" id="proFaqQ" class="pro-q" placeholder="دوّر في الأسئلة..." aria-label="بحث في الأسئلة" autocomplete="off"><div id="proFaqList">' + faqHtml('') + '</div></div>';
    var m = open(html, 'أسئلة');
    $('#proFaqQ', m).addEventListener('input', function (e) { $('#proFaqList', m).innerHTML = faqHtml(e.target.value); });
  }
  function faqHtml(q) {
    q = q.trim();
    var r = FAQ.filter(function (f) { return !q || (f[0] + f[1]).indexOf(q) >= 0; });
    return r.length ? r.map(function (f) { return '<details class="pro-faq"><summary>' + esc(f[0]) + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') : '<p class="muted">مفيش نتيجة. جرّب كلمة تانية.</p>';
  }

  /* ---------- 17: بحث شامل ---------- */
  function openGSearch(q) {
    var html = head('بحث شامل', 'في أدويتك وملاحظاتك ومواعيدك') + '<div class="modal-body">' + backBtn() +
      '<input type="search" id="proGQ" class="pro-q" placeholder="اكتب اسم دوا أو كلمة..." aria-label="بحث شامل" autocomplete="off" value="' + esc(q || '') + '"><div id="proGList">' + gsHtml(q || '') + '</div></div>';
    var m = open(html, 'بحث'), inp = $('#proGQ', m);
    inp.addEventListener('input', function () { $('#proGList', m).innerHTML = gsHtml(inp.value); });
    setTimeout(function () { inp.focus(); }, 80);
  }
  function gsHtml(q) {
    q = q.trim().toLowerCase(); if (!q) return '<p class="muted">اكتب حاجة تدوّر عليها.</p>';
    var st = S.getState(), e = H.ex(), out = [];
    (st.medicines || []).forEach(function (m) { if ((m.name + ' ' + (m.notes || '')).toLowerCase().indexOf(q) >= 0) out.push(['دوا', m.name, S.medDoseText(m) + ' • ' + (m.times || []).map(S.fmtTime).join(' / ')]); });
    (e.notes || []).forEach(function (n) { var t = String(n.text || n.note || n.title || ''); if (JSON.stringify(n).toLowerCase().indexOf(q) >= 0) out.push(['ملاحظة', t.slice(0, 60) || 'ملاحظة', n.date || '']); });
    (e.appts || []).forEach(function (a) { if (JSON.stringify(a).toLowerCase().indexOf(q) >= 0) out.push(['ميعاد', a.title, (a.date || '') + ' ' + (a.time || '')]); });
    return out.length ? out.slice(0, 40).map(function (r) { return '<div class="pro-hit"><small>' + r[0] + '</small><strong>' + esc(r[1]) + '</strong><span>' + esc(r[2]) + '</span></div>'; }).join('') : '<p class="muted">مفيش نتيجة.</p>';
  }

  /* ---------- 18: اختصارات لوحة المفاتيح ---------- */
  var KEYS = [['T', 'النهاردة'], ['M', 'أدويتي'], ['H', 'السجل'], ['S', 'الإعدادات'], ['N', 'إضافة دوا جديد'], ['U', 'الأدوات المفيدة'], ['/', 'بحث شامل'], ['?', 'قائمة الاختصارات']];
  function openKeys() {
    var html = head('اختصارات لوحة المفاتيح', 'للي بيستخدم التطبيق من الكمبيوتر') + '<div class="modal-body">' + backBtn() +
      KEYS.map(function (k) { return '<div class="pro-key"><kbd>' + k[0] + '</kbd><span>' + k[1] + '</span></div>'; }).join('') +
      '<p class="field-hint">الاختصارات بتشتغل لما مفيش خانة كتابة مفتوحة.</p></div>';
    open(html, 'اختصارات');
  }
  function goTab(t) { var b = $('[data-tab="' + t + '"]'); if (b) b.click(); }
  function openTools() { goTab('settings'); setTimeout(function () { var b = $('[data-action="open-tools"]'); if (b) b.click(); }, 120); }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tg = e.target, tn = tg && tg.tagName;
    if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT' || (tg && tg.isContentEditable)) return;
    if ($('#modalRoot') && !$('#modalRoot').hidden) return;
    if ($('#onboarding') && !$('#onboarding').hidden) return;
    var c = e.code, k = e.key;
    if (c === 'KeyT') goTab('today');
    else if (c === 'KeyM') goTab('meds');
    else if (c === 'KeyH') goTab('history');
    else if (c === 'KeyS') goTab('settings');
    else if (c === 'KeyN') { goTab('meds'); setTimeout(function () { var b = $('[data-action="add-medicine"]'); if (b) b.click(); }, 150); }
    else if (c === 'KeyU') openTools();
    else if (k === '/' || c === 'Slash') { e.preventDefault(); openGSearch(''); }
    else if (k === '?') openKeys();
  });

  /* ---------- 20: الجديد ---------- */
  var NEW = [
    ['1.12.0', 'مبدّل الأشخاص على الشاشة الرئيسية: دوس على اسم الشخص فوق، اختار أي شخص، أو اكتب أي اسم جديد وأضفه من نفس المكان.'],
    ['1.11.2', 'تنبيهات والتطبيق مقفول بقت بتوصل بنص الجرعة نفسه، والسيرفر بقى أثبت.'],
    ['1.11.1', 'أيقونة جديدة وشاشة بداية خفيفة، وتصحيح نص الخصوصية ليوضّح إن سيرفر التنبيهات هو الاستثناء الوحيد، وتحسينات في الصياغة.'],
    ['1.11.0', 'شاشة كبيرة وواضحة بتفعّل التنبيهات بضغطة واحدة، والتنبيه بيتكرر (3 مرات كل 5 دقايق، وتقدر تغيّرهم من الأدوات > تكرار التنبيه) لحد ما تفتح التطبيق وتضغط «خدت» والنت شغال.'],
    ['1.10.0', 'سجلاتي الصحية (لكل شخص): تحاليل، تطعيمات، حساسية، دكاترة، صيدليات، وزن، حرارة، ألم، مشي، تاريخ مرضي، تأمين، طوارئ، عادات، يوميات. وكمان حاسبة نص القرص، تغيير المواعيد مع السفر، ملف صحي كامل، وتذكير بالنسخة الاحتياطية.'],
    ['1.9.0', 'أفراد العيلة: تنبيه والتطبيق مقفول بقى بيوصل لكل الأشخاص مش الشخص المفتوح بس، واسم الشخص بيظهر في التنبيه (مثلاً: وقت دوا بنادول (ماما)).'],
    ['1.8.0', 'تنبيهات توصلك والتطبيق مقفول خالص (سيرفر Cloudflare مجاني بيبعت التنبيه بس). جرّب من الإعدادات: «جرّب تنبيه والتطبيق مقفول».'],
    ['1.7.0', 'الحزمة الاحترافية: 50 ميزة جديدة، منها تقويم الشهر، إحصائيات، تصدير واستيراد CSV، صلاحية الأدوية، وسهولة الاستخدام.'],
    ['1.6.3', 'ألوان واضحة لسطر الاعتماد وشاشة التنبيه في الوضع الليلي.'],
    ['1.6.2', 'إصلاح ألوان الكروت والأدوات في الوضع الليلي والتباين العالي.'],
    ['1.6.1', 'أرقام الطوارئ المصرية الكاملة، الإسعافات الأولية بدون إنترنت، وبحث ذكي عن الأدوية يتحمل الغلط الإملائي.']
  ];
  function openNew() {
    open(head('الجديد في التطبيق', 'آخر التحديثات') + '<div class="modal-body">' + backBtn() +
      NEW.map(function (n) { return '<div class="pro-new"><strong>' + n[0] + '</strong><p>' + esc(n[1]) + '</p></div>'; }).join('') + '</div>', 'الجديد');
  }

  /* ---------- 19: اختصارات الأيقونة (روابط) ---------- */
  function handleUrl() {
    try {
      var q = new URLSearchParams(location.search), tab = q.get('tab');
      if (tab && /^(today|meds|history|settings)$/.test(tab)) setTimeout(function () { goTab(tab); if (q.get('add') === '1') setTimeout(function () { var b = $('[data-action="add-medicine"]'); if (b) b.click(); }, 200); }, 400);
      if (q.get('tools') === '1') setTimeout(openTools, 500);
      if (q.get('search') === '1') setTimeout(function () { openGSearch(''); }, 500);
    } catch (e) {}
  }

  /* ---------- 8: اهتزاز ---------- */
  document.addEventListener('click', function (e) {
    if (!P().haptic || !navigator.vibrate) return;
    if (e.target.closest && e.target.closest('button,.tab,[data-tool]')) navigator.vibrate(8);
  }, true);

  /* ---------- skip link ---------- */
  function addSkip() {
    if ($('.skip-link')) return;
    var a = document.createElement('a'); a.className = 'skip-link'; a.href = '#appMain'; a.textContent = 'تخطّى للمحتوى';
    a.addEventListener('click', function (e) { e.preventDefault(); var m = $('#appMain'); if (m) m.focus(); });
    document.body.insertBefore(a, document.body.firstChild);
  }

  /* ---------- init ---------- */
  applyPrefs();
  function init() {
    addSkip(); ensureToday(); handleUrl();
    var tb = $('#todayBody'); if (tb && window.MutationObserver) new MutationObserver(function () { ensureToday(); }).observe(tb, { childList: true, subtree: false });
    setInterval(ensureToday, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 300); }); else setTimeout(init, 300);

  var TILES = [
    ['look', 'المظهر وسهولة الاستخدام', 'حجم الخط، اللون، حركة أقل، أزرار أكبر'],
    ['start', 'ابدأ من هنا', 'خطوات تجهّز التطبيق مع شريط تقدم'],
    ['tour', 'جولة سريعة', 'تعريف بالتبويبات في نص دقيقة'],
    ['faq', 'الأسئلة الشائعة', 'إجابات سريعة وبحث'],
    ['gsearch', 'بحث شامل', 'في الأدوية والملاحظات والمواعيد'],
    ['keys', 'اختصارات لوحة المفاتيح', 'للاستخدام من الكمبيوتر'],
    ['whatsnew', 'الجديد في التطبيق', 'آخر التحديثات']
  ];
  function handle(tool, el, modal, id) {
    switch (tool) {
      case 'look': openLook(); return true;
      case 'start': openStart(); return true;
      case 'tour': S.closeModal(); setTimeout(function () { startTour(0); }, 250); return true;
      case 'faq': openFaq(); return true;
      case 'gsearch': openGSearch(''); return true;
      case 'keys': openKeys(); return true;
      case 'whatsnew': openNew(); return true;
      case 'pro-fs': setP({ fs: id }); applyPrefs(); openLook(); return true;
      case 'pro-accent': setP({ accent: id }); applyPrefs(); openLook(); return true;
      case 'pro-flag': var o = {}; o[id] = el.checked; setP(o); applyPrefs(); if (id === 'haptic' && el.checked && navigator.vibrate) navigator.vibrate(30); return true;
      case 'pro-tick': var t = {}; t[id] = !P()[id]; setP(t); openStart(); return true;
    }
    return false;
  }
  return { tiles: TILES, handle: handle, decorateHub: decorateHub, P: P, setP: setP, openGSearch: openGSearch, openTools: openTools };
};
