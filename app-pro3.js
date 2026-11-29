/* دوائي — الحزمة الاحترافية 3: معلومات وخصوصية وأدوات مساعدة. كلها محلية بدون اتصال. */
window.DAWPro3 = function (S, H) {
  'use strict';
  var esc = H.esc, head = H.head, backBtn = H.backBtn, open = H.open;
  var KEY = 'dawaei_pro_v1';
  function $(s, r) { return (r || document).querySelector(s); }
  function P() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function setP(o) { var p = P(); for (var k in o) p[k] = o[k]; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  function sec(t, p) { return '<h3 class="small-h">' + t + '</h3><p class="pro-p">' + p + '</p>'; }

  /* ---------- 41: الخصوصية ---------- */
  function openPrivacy() {
    setP({ privacy: true });
    open(head('سياسة الخصوصية', 'بياناتك ملكك') + '<div class="modal-body">' + backBtn() +
      sec('إيه اللي بيتخزن؟', 'أسماء أدويتك ومواعيدها وسجل الجرعات والملاحظات والصور اللي تضيفها. كل ده بيتخزن على جهازك بس، في مخزن المتصفح.') +
      sec('هل بيتبعت لأي مكان؟', 'بياناتك على جهازك ومفيش حسابات ولا إعلانات ولا أدوات تتبع. الاستثناء الوحيد هو التنبيه والتطبيق مقفول: لو فعّلته، بيتبعت لسيرفر التنبيهات (Cloudflare) عنوان الإشعار الخاص بجهازك وأسماء ومواعيد الجرعات الجاية بس.') +
      sec('المشاركة', 'أي مشاركة (واتساب، طباعة، ملف) بتتم بإرادتك أنت وبتختار بتبعت لمين. التطبيق ما بيبعتش حاجة لوحده.') +
      sec('الإشعارات', 'التنبيه والتطبيق مفتوح بيتجهّز على جهازك. التنبيه والتطبيق مقفول محتاج سيرفر التنبيهات (اختياري) وبتفعّله إنت، وتقدر توقفه من إعدادات الإشعارات في الموبايل.') +
      sec('مسح البيانات', 'تقدر تمسح كل بياناتك من الإعدادات في أي وقت. لو مسحت بيانات المتصفح أو فككت التطبيق، بياناتك هتتمسح، فاعمل نسخة احتياطية.') +
      sec('الاستخدام بدون إنترنت', 'التطبيق بيحفظ ملفاته على الجهاز عشان يشتغل بدون إنترنت.') + '</div>', 'الخصوصية');
  }

  /* ---------- 42: الشروط وإخلاء المسؤولية ---------- */
  function openTerms() {
    open(head('الشروط وإخلاء المسؤولية', 'اقراها قبل الاعتماد على التطبيق') + '<div class="modal-body">' + backBtn() +
      sec('التطبيق للتذكير', 'دوائي بيفكّرك بمواعيد أدويتك وبيساعدك تتابع التزامك. هو مش بديل عن الدكتور أو الصيدلي.') +
      sec('مفيش نصيحة طبية', 'التطبيق ما بيحددش جرعات ولا بيشخّص ولا بيقترح علاج. الجرعة والمواعيد من عند دكتورك أو الصيدلي، وأنت اللي بتدخلها.') +
      sec('الطوارئ', 'في حالات الخطر على الحياة اتصل بالإسعاف 123 فورًا.') +
      sec('التنبيهات', 'وصول التنبيهات بيعتمد على إعدادات موبايلك وبطاريته. متعتمدش على التطبيق وحده في الأدوية الحرجة.') +
      sec('المسؤولية', 'التطبيق بيتقدّم كما هو، ومسؤولية الاستخدام والمراجعة مع المختصين على المستخدم.') + '</div>', 'الشروط');
  }

  /* ---------- 43: دليل التثبيت ---------- */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { deferred = e; });
  function openInstall() {
    var standalone = window.matchMedia && matchMedia('(display-mode: standalone)').matches;
    open(head('تثبيت التطبيق', 'استخدمه زي أي تطبيق على موبايلك') + '<div class="modal-body">' + backBtn() +
      (standalone ? '<p class="pro-ok">التطبيق متثبت وشغّال دلوقتي.</p>' : (deferred ? '<button type="button" class="btn btn-primary btn-block" data-tool="inst-go">ثبّت دلوقتي</button>' : '')) +
      '<h3 class="small-h">أندرويد (كروم)</h3><ol class="pro-ol"><li>دوس على النقط التلاتة فوق.</li><li>اختار "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".</li><li>أكّد، والأيقونة هتظهر على الشاشة.</li></ol>' +
      '<h3 class="small-h">آيفون (سفاري)</h3><ol class="pro-ol"><li>دوس على زرار المشاركة تحت.</li><li>اختار "إضافة إلى الشاشة الرئيسية".</li><li>دوس "إضافة".</li></ol>' +
      '<h3 class="small-h">كمبيوتر (كروم أو إيدج)</h3><ol class="pro-ol"><li>دوّر على أيقونة التثبيت في شريط العنوان.</li><li>دوس عليها وأكّد.</li></ol>' +
      '<p class="field-hint">بعد التثبيت اسمح بالإشعارات من الإعدادات عشان التنبيهات توصل.</p></div>', 'تثبيت');
    setP({ pwa: true });
  }

  /* ---------- 44: شريط عدم الاتصال + 45: إشعار التحديث ---------- */
  function chip() {
    var c = document.getElementById('proNet');
    if (!c) { c = document.createElement('div'); c.id = 'proNet'; c.setAttribute('role', 'status'); c.hidden = true; document.body.appendChild(c); }
    if (navigator.onLine === false) { c.textContent = 'مفيش إنترنت. التطبيق شغّال عادي وبياناتك محفوظة.'; c.hidden = false; }
    else if (!c.hidden) { c.textContent = 'رجع الإنترنت'; setTimeout(function () { c.hidden = true; }, 2500); }
  }
  window.addEventListener('offline', chip); window.addEventListener('online', chip);
  setTimeout(function () { if (navigator.onLine === false) chip(); }, 800);
  (function () {
    if (!('serviceWorker' in navigator)) return;
    var had = !!navigator.serviceWorker.controller, told = false;
    function tell() { if (told) return; told = true; try { S.toast('فيه نسخة جديدة من التطبيق. اقفله وافتحه تاني عشان تتفعّل.'); } catch (e) {} }
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (had) tell(); });
    navigator.serviceWorker.getRegistration().then(function (r) {
      if (!r) return;
      r.addEventListener('updatefound', function () { var w = r.installing; if (w) w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) tell(); }); });
    }).catch(function () {});
  })();

  /* ---------- 46: قاموس ---------- */
  var GLOSS = [
    ['قبل الأكل', 'تاخد الدوا قبل الوجبة، ودايمًا اسأل الصيدلي عن الفترة بالظبط.'],
    ['بعد الأكل', 'تاخد الدوا بعد الوجبة.'],
    ['على الريق', 'والمعدة فاضية، يعني من غير أكل.'],
    ['عند اللزوم', 'مش بميعاد ثابت، تاخده وقت ما تحتاجه حسب كلام الدكتور.'],
    ['مرتين يوميًا', 'جرعتين في اليوم، عادة صبح ومساء.'],
    ['كل 8 ساعات', 'جرعة كل 8 ساعات، يعني 3 جرعات في اليوم بفاصل متساوي.'],
    ['شراب', 'دوا سائل بيتاخد بالملعقة أو المحقنة المرفقة.'],
    ['كبسولة', 'دوا في غلاف، بيتبلع كامل غالبًا.'],
    ['فوار', 'قرص بيدوب في كوباية مية قبل ما يتشرب.'],
    ['تحت اللسان', 'بيتحط تحت اللسان ويدوب، ومش بيتبلع.'],
    ['لبوس', 'دوا بيتاخد عن طريق الشرج حسب تعليمات الدكتور.'],
    ['نقط', 'نقط للعين أو الأنف أو الودن، والنشرة بتوضح نوعها.'],
    ['مرهم أو كريم', 'بيتدهن على الجلد في المكان المطلوب.'],
    ['مدة العلاج', 'عدد الأيام اللي الدكتور حددها، وكمّلها حتى لو حسيت بتحسن إلا لو قال غير كده.'],
    ['تاريخ الصلاحية', 'التاريخ المطبوع على العلبة، وبعده الدوا ما يتاخدش.'],
    ['نشرة الدوا', 'الورقة جوه العلبة فيها طريقة الاستخدام والتحذيرات.']
  ];
  function openGloss() {
    var m = open(head('قاموس كلمات الروشتة', 'معنى الكلمات الشائعة على العلب') + '<div class="modal-body">' + backBtn() +
      '<input type="search" id="proGl" class="pro-q" placeholder="دوّر عن كلمة..." aria-label="بحث في القاموس" autocomplete="off"><div id="proGlL">' + glHtml('') + '</div>' +
      '<p class="field-hint">الشرح عام. التفاصيل الدقيقة اسأل عنها الدكتور أو الصيدلي.</p></div>', 'قاموس');
    $('#proGl', m).addEventListener('input', function (e) { $('#proGlL', m).innerHTML = glHtml(e.target.value); });
  }
  function glHtml(q) {
    q = q.trim(); var r = GLOSS.filter(function (g) { return !q || (g[0] + g[1]).indexOf(q) >= 0; });
    return r.length ? r.map(function (g) { return '<details class="pro-faq"><summary>' + esc(g[0]) + '</summary><p>' + esc(g[1]) + '</p></details>'; }).join('') : '<p class="muted">مفيش نتيجة.</p>';
  }

  /* ---------- 47: محوّل وحدات ---------- */
  var UNITS = { mass: [['mcg', 'ميكروجرام', 1e-6], ['mg', 'ملّيجرام', 1e-3], ['g', 'جرام', 1]], vol: [['ml', 'مللي', 1e-3], ['l', 'لتر', 1]] };
  function fmtN(v) { return (Math.round(v * 1e6) / 1e6).toString(); }
  function openUnits() {
    var m = open(head('محوّل الوحدات', 'ميكروجرام، ملّيجرام، جرام، مللي، لتر') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-form"><input id="un-v" type="number" step="any" inputmode="decimal" class="pro-q" placeholder="الرقم" aria-label="الرقم"><select id="un-u" class="pro-q" aria-label="الوحدة"><option value="mass:mcg">ميكروجرام</option><option value="mass:mg" selected>ملّيجرام</option><option value="mass:g">جرام</option><option value="vol:ml">مللي</option><option value="vol:l">لتر</option></select></div>' +
      '<div id="un-out" class="muted">اكتب رقم عشان يظهر التحويل.</div><p class="field-hint">تحويل حسابي بس. مش لتحديد جرعة، الجرعة من دكتورك أو الصيدلي.</p></div>', 'محوّل');
    function upd() {
      var v = parseFloat($('#un-v', m).value), u = $('#un-u', m).value.split(':'), out = $('#un-out', m);
      if (!(v >= 0)) { out.innerHTML = 'اكتب رقم عشان يظهر التحويل.'; return; }
      var list = UNITS[u[0]], base = v * list.filter(function (x) { return x[0] === u[1]; })[0][2];
      out.innerHTML = list.map(function (x) { return '<div class="pro-hit"><strong dir="ltr">' + fmtN(base / x[2]) + ' ' + x[0] + '</strong><span>' + x[1] + '</span></div>'; }).join('');
    }
    $('#un-v', m).addEventListener('input', upd); $('#un-u', m).addEventListener('change', upd);
  }

  /* ---------- 48: مؤشر كتلة الجسم ---------- */
  function openBmi() {
    var m = open(head('مؤشر كتلة الجسم', 'للكبار 19 سنة فأكتر') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-form"><input id="bm-w" type="number" step="0.1" inputmode="decimal" class="pro-q" placeholder="الوزن بالكيلو" aria-label="الوزن بالكيلو"><input id="bm-h" type="number" step="1" inputmode="numeric" class="pro-q" placeholder="الطول بالسنتي" aria-label="الطول بالسنتي"></div>' +
      '<div id="bm-out" class="muted">اكتب الوزن والطول.</div><p class="field-hint">المقياس تقريبي ومش بيشخّص حاجة، وما بينفعش للأطفال والحوامل. الأحسن تسأل دكتورك عن النتيجة.</p></div>', 'BMI');
    function upd() {
      var w = parseFloat($('#bm-w', m).value), h = parseFloat($('#bm-h', m).value) / 100, out = $('#bm-out', m);
      if (!(w > 20 && w < 300 && h > 1 && h < 2.5)) { out.textContent = 'اكتب الوزن والطول.'; return; }
      var b = w / (h * h), c = b < 18.5 ? 'أقل من المعدل الطبيعي' : b < 25 ? 'في المعدل الطبيعي' : b < 30 ? 'أعلى من المعدل الطبيعي' : 'في نطاق السمنة';
      out.innerHTML = '<div class="pro-stat"><strong>' + b.toFixed(1) + '</strong><span>' + c + '</span></div>';
    }
    $('#bm-w', m).addEventListener('input', upd); $('#bm-h', m).addEventListener('input', upd);
  }

  /* ---------- 49: تنفّس هادي ---------- */
  var breathT = null;
  function openBreath() {
    var m = open(head('تنفّس هادي', 'للاسترخاء بس') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-breath" id="proBr"><div class="pro-orb" id="proOrb"></div><strong id="proBrT">جاهز؟</strong></div>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary" data-tool="br-go">ابدأ</button><button type="button" class="btn btn-ghost" data-tool="br-stop">وقّف</button></div>' +
      '<p class="field-hint">شهيق 4 ثواني وزفير 6 ثواني. تمرين استرخاء عام، مش علاج. لو حسيت بدوخة وقّف.</p></div>', 'تنفس');
    return m;
  }
  function stopBreath() { if (breathT) { clearInterval(breathT); breathT = null; } var t = $('#proBrT'), o = $('#proOrb'); if (t) t.textContent = 'جاهز؟'; if (o) o.className = 'pro-orb'; }
  function startBreath() {
    stopBreath(); var s = 0, t = $('#proBrT'), o = $('#proOrb');
    function tick() {
      if (!$('#proBrT')) { stopBreath(); return; }
      var p = s % 10, inh = p < 4; t.textContent = (inh ? 'شهيق ' : 'زفير ') + (inh ? 4 - p : 10 - p); o.className = 'pro-orb ' + (inh ? 'in' : 'out'); s++;
    }
    tick(); breathT = setInterval(tick, 1000);
  }

  /* ---------- 50: مؤقت ---------- */
  var timerEnd = 0, timerH = null;
  function beep() {
    try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), i = 0; (function b() { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g); g.connect(c.destination); o.start(); setTimeout(function () { o.stop(); if (++i < 3) setTimeout(b, 200); else c.close(); }, 250); })(); } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) {}
  }
  function left() { return Math.max(0, Math.round((timerEnd - Date.now()) / 1000)); }
  function fmtT(s) { return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function openTimer() {
    var m = open(head('مؤقت', 'مثلاً للانتظار بعد الأكل أو بين خطوتين') + '<div class="modal-body">' + backBtn() +
      '<div class="pro-clock" id="proClk" role="timer" aria-live="off">' + (timerEnd > Date.now() ? fmtT(left()) : '0:00') + '</div>' +
      '<div class="pro-seg">' + [5, 10, 15, 30, 60].map(function (n) { return '<button type="button" class="pro-chip" data-tool="tm-go" data-id="' + n + '">' + n + ' دقيقة</button>'; }).join('') + '</div>' +
      '<div class="btn-row"><button type="button" class="btn btn-ghost" data-tool="tm-stop">وقّف المؤقت</button></div></div>', 'مؤقت');
    return m;
  }
  function startTimer(min) {
    timerEnd = Date.now() + min * 60000; if (timerH) clearInterval(timerH);
    timerH = setInterval(function () {
      var l = left(), c = $('#proClk'); if (c) c.textContent = fmtT(l);
      if (l <= 0) { clearInterval(timerH); timerH = null; timerEnd = 0; beep(); try { S.toast('خلص المؤقت', { type: 'success' }); } catch (e) {} }
    }, 500);
    var c = $('#proClk'); if (c) c.textContent = fmtT(left());
  }

  var TILES = [
    ['privacy', 'سياسة الخصوصية', 'بياناتك على جهازك بس'],
    ['terms', 'الشروط وإخلاء المسؤولية', 'تذكير فقط ومفيش نصيحة طبية'],
    ['install', 'كيفية التثبيت', 'خطوات أندرويد وآيفون وكمبيوتر'],
    ['gloss', 'قاموس كلمات الروشتة', 'قبل الأكل، على الريق، وغيره'],
    ['units', 'محوّل الوحدات', 'ملّيجرام وجرام ومللي ولتر'],
    ['bmi', 'مؤشر كتلة الجسم', 'حساب سريع للكبار'],
    ['breathe', 'تنفّس هادي', 'تمرين استرخاء بسيط'],
    ['timer', 'مؤقت', 'عدّاد تنازلي بتنبيه']
  ];
  function handle(tool, el, modal, id) {
    switch (tool) {
      case 'privacy': openPrivacy(); return true;
      case 'terms': openTerms(); return true;
      case 'install': openInstall(); return true;
      case 'inst-go': if (deferred) { deferred.prompt(); } return true;
      case 'gloss': openGloss(); return true;
      case 'units': openUnits(); return true;
      case 'bmi': openBmi(); return true;
      case 'breathe': openBreath(); return true;
      case 'br-go': startBreath(); return true;
      case 'br-stop': stopBreath(); return true;
      case 'timer': openTimer(); return true;
      case 'tm-go': startTimer(+id); return true;
      case 'tm-stop': if (timerH) clearInterval(timerH); timerH = null; timerEnd = 0; var c = $('#proClk'); if (c) c.textContent = '0:00'; return true;
      case 'hub': stopBreath(); return false;
    }
    return false;
  }
  return { tiles: TILES, handle: handle };
};
