/* دوائي — شاشات السجل والإعدادات (منفصلة عن app-main.js لحجم الملف) */
window.DAWSettings = function (S) {
  'use strict';
/* ---------------- HISTORY ---------------- */
var historyUI = { days: 7 };

function setHistoryDays(n) { historyUI.days = n === 30 ? 30 : 7; }

function renderHistory() {
var body = S.$('#historyBody');
var now = new Date();
var days = historyUI.days;
var from = S.addDays(S.todayKey(), -(days - 1));
var doses = S.dosesInRange(from, S.todayKey());
var overall = S.adherenceFor(doses, now);
var streak = S.computeStreak();

var html = '';
html += '<div class="seg" role="group" aria-label="مدة العرض">' +
'<button type="button" data-days="7" class="' + (days === 7 ? 'is-active' : '') + '">آخر 7 أيام</button>' +
'<button type="button" data-days="30" class="' + (days === 30 ? 'is-active' : '') + '">آخر 30 يوم</button>' +
'</div>';

if (!S.getState().medicines.length) {
body.innerHTML = html + vitalsSectionHtml() + S.emptyState('chartEmpty', 'مفيش بيانات لسه',
'لما تبدأ تسجل جرعاتك، هتلاقي هنا نسبة الالتزام والرسم البياني والسجل الكامل.',
'<button type="button" class="btn btn-primary" data-action="add-medicine">' + S.ICONS.plus + ' أضف دوا</button>');
return;
}

html += '<div class="card"><div class="adherence-hero">' +
'<div><div class="adherence-num ' + S.adherenceClass(overall.pct) + '">' + (overall.pct == null ? '—' : overall.pct + '%') + '</div>' +
'<div class="adherence-label">الالتزام في آخر ' + days + ' يوم — ' + overall.taken + ' من ' + S.doseWord(overall.due) + ' مستحقة</div></div>' +
'<span class="badge ' + (overall.pct == null ? 'badge-muted' : overall.pct >= 90 ? 'badge-taken' : overall.pct >= 70 ? 'badge-low' : 'badge-missed') + '">' +
(overall.pct == null ? 'لسه' : overall.pct >= 90 ? 'ممتاز' : overall.pct >= 70 ? 'كويس' : 'محتاج متابعة') + '</span></div>' +
chartHtml(days, now) +
'<div class="chart-legend"><span><i class="legend-dot" style="background:var(--success)"></i> اتاخدت</span>' +
'<span><i class="legend-dot" style="background:var(--danger)"></i> فاتت</span></div></div>';

html += '<div class="card streak-card"><div class="streak-flame" aria-hidden="true">' + S.ICONS.flame + '</div>' +
'<div><div class="streak-num">' + streak + ' يوم</div><div class="muted small">' +
(streak ? 'متواصلين من غير جرعة فايتة' : 'ابدأ سلسلة النهاردة — خد جرعاتك كلها') + '</div></div></div>';

html += '<div class="card"><div class="card-title"><h3>الالتزام لكل دوا</h3><span class="muted small">آخر ' + days + ' يوم</span></div>' +
S.getState().medicines.map(function (m) {
var a = S.medAdherence(m, days, now);
var cls = S.adherenceColorClass(a.pct);
return '<div style="margin-bottom:14px"><div class="stock-top"><span>' + S.escapeHtml(m.name) + '</span><b>' + (a.pct == null ? '—' : a.pct + '%') + '</b></div>' +
'<div class="mini-bar ' + cls + '" style="width:100%;height:8px"><i style="width:' + (a.pct || 0) + '%"></i></div>' +
'<div class="muted tiny" style="margin-top:4px">' + a.taken + ' من ' + a.due + ' جرعة</div></div>';
}).join('') + '</div>';

var logDays = [];
var k = S.todayKey();
for (var i = 0; i < days; i++) {
var entries = S.getState().logs.filter(function (l) { return l.date === k; });
if (entries.length) logDays.push({ date: k, entries: entries });
k = S.addDays(k, -1);
}

html += '<div class="card"><div class="card-title"><h3>سجل الجرعات</h3>' +
(logDays.length ? '<span class="muted small">' + S.getState().logs.length + ' تسجيل</span>' : '') + '</div>';
if (!logDays.length) {
html += '<p class="muted small">لسه مفيش جرعات متسجلة في الفترة دي. سجل جرعاتك من تبويب النهاردة.</p>';
} else {
logDays.forEach(function (day) {
html += '<div class="log-day"><h3>' + S.fmtFullDate(day.date) + '</h3>';
day.entries.slice().sort(function (a, b) { return S.minutesOf(b.time) - S.minutesOf(a.time); }).forEach(function (l) {
var med = S.getMed(l.medicineId);
if (!med) return;
var key = l.date + '|' + l.medicineId + '|' + l.time;
html += '<div class="log-item"><span class="time">' + S.fmtTime(l.time) + '</span>' +
'<span class="nm">' + S.escapeHtml(med.name) + '</span>' + S.statusBadge(l.status) +
'<button type="button" class="btn btn-ghost" data-dose-edit="' + key + '">تصحيح</button></div>';
});
html += '</div>';
});
}
html += '</div>';

body.innerHTML = html + vitalsSectionHtml() + S.prnSectionHtml();
S.hydratePhotos(body);
S.animateAdherence();
}

function chartHtml(days, now) {
var cols = [];
var max = 1;
var k = S.addDays(S.todayKey(), -(days - 1));
for (var i = 0; i < days; i++) {
var doses = S.dosesForDate(k).filter(function (d) { return S.doseDate(d.date, d.time) <= now; });
var taken = 0, missed = 0;
doses.forEach(function (d) {
var st = S.doseStatus(d, now);
if (st === 'taken') taken++;
else if (st === 'missed' || st === 'overdue') missed++;
});
cols.push({ key: k, taken: taken, missed: missed, total: taken + missed });
max = Math.max(max, taken + missed);
k = S.addDays(k, 1);
}
var bars = cols.map(function (c, idx) {
var h = c.total ? Math.round((c.total / max) * 100) : 0;
var takenH = c.total ? Math.round((c.taken / c.total) * 100) : 0;
var missedH = c.total ? 100 - takenH : 0;
var label = days === 7 ? S.fmtShortDate(c.key) : (idx % 5 === 0 || idx === cols.length - 1 ? String(S.parseDateKey(c.key).getDate()) : '');
return '<div class="chart-col" title="' + S.fmtFullDate(c.key) + ': ' + c.taken + ' اتاخدت، ' + c.missed + ' فاتت">' +
'<div class="chart-bars' + (c.total ? '' : ' empty') + '" style="height:' + Math.max(h, 3) + '%">' +
(c.total ? '<i class="b-missed" style="height:' + missedH + '%"></i><i class="b-taken" style="height:' + takenH + '%"></i>' : '') +
'</div><span class="chart-day">' + label + '</span></div>';
}).join('');
return '<div class="chart" role="img" aria-label="رسم بياني للجرعات المتاخدة والفايتة في آخر ' + days + ' يوم">' + bars + '</div>';
}

var TONE_IDS = ['chime', 'bell', 'alarm', 'marimba', 'pulse', 'custom'];
var TONES = S.TONES;
/* ---------------- notifications helpers ---------------- */
var NOTIF_STORE = 'med_reminder_notified';
var CATCHUP_MS = 45 * 60 * 1000;

function loadNotified() {
try {
var raw = JSON.parse(localStorage.getItem(NOTIF_STORE) || '{}') || {};
var cutoff = Date.now() - 3 * 24 * 3600 * 1000;
var out = {};
Object.keys(raw).forEach(function (k) { if (Number(raw[k]) > cutoff) out[k] = raw[k]; });
return out;
} catch (e) { return {}; }
}
function saveNotified() {
try { localStorage.setItem(NOTIF_STORE, JSON.stringify(S.notifiedKeys())); } catch (e) {}
}





function renderSettings() {
var body = S.$('#settingsBody');
var s = S.getState().settings;
var notifPerm = ('Notification' in window) ? Notification.permission : 'unsupported';

var prefsGroup = '<div class="settings-group"><h2>التفضيلات</h2><div class="card">' +
settingSwitch('set-theme', 'الوضع الليلي', 'خلفية داكنة مريحة للعين بالليل', s.theme === 'dark') +
settingSwitch('set-sound', 'صوت التنبيه', 'نغمة قصيرة مع كل تنبيه جرعة', s.sound) +
settingSwitch('set-elderly', 'وضع كبار السن', 'خط وأزرار أكبر لكل الشاشات', s.elderly) +
settingSwitch('set-speak', 'نطق اسم الدوا والجرعة', S.speechSupported() ? 'بيقرأ التنبيه بصوت عربي عند ميعاد الجرعة' : 'المتصفح ده مش بيدعم النطق', s.speak) +
settingSwitch('set-notif', 'إشعارات الجرعات', notifPerm === 'granted' ? 'مفعّلة — هيوصلك تنبيه في ميعاد كل جرعة' : notifPerm === 'denied' ? 'مقفولة من المتصفح — فعّلها من إعدادات الموقع' : 'محتاجة إذن من المتصفح', s.notifications) +
'<div class="setting-row" style="border-bottom:0;padding-bottom:6px"><span class="txt"><strong>حجم الخط</strong><span>كبّر الكلام لو محتاج تقراه أوضح</span></span></div>' +
'<div class="fontsize-seg" role="group" aria-label="حجم الخط">' +
[['normal', 'عادي', 1], ['large', 'كبير', 1.12], ['xlarge', 'كبير جدًا', 1.25]].map(function (f) {
return '<button type="button" data-font="' + f[0] + '" data-scale="' + f[2] + '" class="' + (Math.abs(Number(s.fontScale) - f[2]) < 0.01 ? 'is-active' : '') + '" aria-pressed="' + (Math.abs(Number(s.fontScale) - f[2]) < 0.01) + '">' + f[1] + '</button>';
}).join('') + '</div>' +
'</div></div>';

var vol = Math.round(S.clamp(S.num(s.volume, 1), 0, 1) * 100);
var toneId = s.toneId || 'chime';
var toneGroup = '<div class="settings-group is-priority"><h2>نغمة التنبيه وعلو الصوت</h2><div class="card">' +
'<p class="muted small" style="margin-bottom:10px">اختار الصوت اللي ينبهك، وخلي الصوت على الآخر. جرّبه قبل ما تعتمد عليه.</p>' +
'<button type="button" class="btn btn-loud btn-block" data-action="max-volume">' + S.ICONS.sound + ' أعلى صوت (100%)</button>' +
'<div class="tone-list" role="radiogroup" aria-label="نغمة التنبيه">' +
TONES.map(function (t) {
var on = toneId === t.id;
return '<button type="button" class="tone-opt' + (on ? ' is-active' : '') + '" role="radio" aria-checked="' + on + '" data-tone="' + t.id + '">' +
'<span class="tone-ic">' + (S.ICONS[t.icon] || S.ICONS.sound) + '</span>' +
'<span class="tone-txt"><strong>' + S.escapeHtml(t.name) + '</strong><small>' + S.escapeHtml(t.desc) + '</small></span>' +
'<span class="tone-check">' + (on ? S.ICONS.check : '') + '</span></button>';
}).join('') +
'<button type="button" class="tone-opt' + (toneId === 'custom' ? ' is-active' : '') + '" role="radio" aria-checked="' + (toneId === 'custom') + '" data-tone="custom">' +
'<span class="tone-ic">' + S.ICONS.upload + '</span>' +
'<span class="tone-txt"><strong>ملف من الموبايل</strong><small>' + (s.customToneName ? S.escapeHtml(s.customToneName) : 'اختار أي ملف صوتي: MP3 / M4A / WAV') + '</small></span>' +
'<span class="tone-check">' + (toneId === 'custom' ? S.ICONS.check : '') + '</span></button>' +
'</div>' +
'<input type="file" id="toneFile" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac" hidden>' +
'<div class="tone-actions">' +
'<button type="button" class="btn btn-ghost btn-sm" data-action="pick-tone">' + S.ICONS.upload + ' ' + (s.customToneName ? 'غيّر الملف' : 'اختار ملف صوتي') + '</button>' +
(s.customToneName ? '<button type="button" class="btn btn-danger-ghost btn-sm" data-action="remove-tone">' + S.ICONS.trash + ' امسح الملف</button>' : '') +
'</div>' +
'<div class="vol-row"><span class="vol-lbl">علو الصوت</span><span class="vol-val" id="volVal">' + (vol >= 100 ? 'أعلى صوت' : vol + '%') + '</span></div>' +
'<input type="range" id="volRange" class="vol-range" min="0" max="100" step="5" value="' + vol + '" aria-label="علو صوت التنبيه">' +
'<div class="tone-actions" style="margin-top:12px">' +
'<button type="button" class="btn btn-primary btn-block" data-action="preview-tone">' + S.ICONS.sound + ' جرّب النغمة</button>' +
'</div>' +
'<div class="tone-actions" style="margin-top:8px">' +
'<button type="button" class="btn btn-ghost btn-block" data-action="test-notif">' + S.ICONS.clock + ' جرّب تنبيه كامل دلوقتي</button>' +
'<button type="button" class="btn btn-ghost btn-block" data-action="test-closed">' + S.ICONS.bell + ' جرّب تنبيه والتطبيق مقفول</button>' +
'</div>' +
'<p class="field-hint">النغمة بتشتغل والتطبيق مفتوح (أو مثبت على الشاشة). صوت إشعار النظام نفسه بيتظبط من إعدادات الموبايل، مش من التطبيق. ولو نقلت بياناتك لموبايل جديد، هتختار ملفك الصوتي تاني لأنه محفوظ على الجهاز ده بس.</p>' +
'</div></div>';

var html = toneGroup + prefsGroup;

var standalone = false;
try { standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
html += '<div class="settings-group"><h2>تثبيت التطبيق</h2><div class="card install-card">' +
'<div style="flex:1;min-width:0"><strong style="display:block;font-size:.96rem">حطه على الشاشة الرئيسية</strong>' +
'<span class="muted small">يفتح زي أي تطبيق، ويشتغل من غير إنترنت.</span></div>' +
(standalone ? '<span class="badge badge-taken">مثبت</span>' :
S.getDeferredPrompt() ? '<button type="button" class="btn btn-primary btn-sm" data-action="install">ثبّت</button>' :
'<span class="badge badge-muted">من قائمة المتصفح</span>') +
'</div></div>';

html += '<div class="settings-group"><h2>النقل لموبايل جديد</h2><div class="card">' +
'<p class="muted small" style="margin-bottom:10px">غيّرت الموبايل؟ انقل كل حاجة — الأدوية والسجل والإعدادات — بضغطة واحدة.</p>' +
'<button type="button" class="btn btn-primary btn-block" data-action="transfer">' + S.ICONS.shield + ' انقل بياناتي</button>' +
'<p class="field-hint">بتفتح مشاركة الملف (واتساب/درايف) أو كود تنقله وتلصقه على الموبايل الجديد.</p></div></div>';

html += '<div class="settings-group"><h2>النسخ الاحتياطي</h2><div class="card">' +
'<div class="stack">' +
'<button type="button" class="btn btn-soft" data-action="export">' + S.ICONS.download + ' تصدير البيانات (JSON)</button>' +
'<button type="button" class="btn btn-ghost" data-action="import">' + S.ICONS.upload + ' استيراد نسخة احتياطية</button>' +
'<input type="file" id="importFile" accept="application/json,.json" hidden>' +
'<button type="button" class="btn btn-ghost" data-action="export-csv">' + S.ICONS.download + ' تصدير السجل (CSV) للدكتور</button>' +
'<button type="button" class="btn btn-primary" data-action="ics-all" style="margin-top:8px">' + S.ICONS.clock + ' أضف كل الأدوية لتقويم الموبايل (.ics)</button>' +
'<p class="field-hint">ده اللي بيخلي المنبه يرن والتطبيق مقفول: التقويم بيتولى التنبيه بنغمة الموبايل. لو عايز نغمة الدوا، حطها من إعدادات التنبيه في التقويم.</p>' +
'<button type="button" class="btn btn-ghost" data-action="print">' + S.ICONS.upload + ' اطبع جدول الأدوية</button>' +
'</div>' +
'<p class="field-hint">الملف فيه كل الأدوية والسجل. احتفظ بيه في مكان آمن، وتقدر ترجّع بيه بياناتك على أي جهاز.</p>' +
S.backupNoteHtml() + '</div></div>';

html += '<div class="settings-group"><h2>بيانات تجريبية</h2><div class="card">' +
(S.getState().medicines.some(function (m) { return m.demo; })
? '<button type="button" class="btn btn-danger-ghost btn-block" data-action="clear-sample">' + S.ICONS.trash + ' امسح البيانات التجريبية</button>' +
'<p class="field-hint">البيانات التجريبية متميزة إنها محذوفة بضغطة واحدة من غير ما تلمس أدويتك الحقيقية.</p>'
: '<button type="button" class="btn btn-ghost btn-block" data-action="load-sample">' + S.ICONS.sparkle + ' حمّل أدوية تجريبية للتجربة</button>' +
'<p class="field-hint">3 أدوية بمواعيد وسجل أسبوع، عشان تشوف التطبيق شغال. تقدر تمسحها في أي وقت.</p>') +
'</div></div>';

html += '<div class="settings-group"><h2>أدوات مفيدة</h2><div class="card">' + S.toolsButtonHtml() + '</div></div>';

html += '<div class="settings-group"><h2>بطاقة الطوارئ</h2><div class="card">' +
'<p class="muted small" style="margin-bottom:10px">بطاقة تطلع في ثانية لو حد احتاج يعرف أدويتك أو يكلم حد عنك — تنفع تتطبع أو تتحفظ PDF وتتحط في المحفظة.</p>' +
'<button type="button" class="btn btn-primary btn-block" data-action="emergency-card">' + S.ICONS.shield + ' افتح بطاقة الطوارئ</button>' +
'<p class="field-hint">فصيلة الدم والحساسية وجهة الاتصال في الطوارئ بتتكتب مرة واحدة وتفضل محفوظة على جهازك.</p></div></div>';

var waSchedule = 'جدول أدويتي:\n' + (S.getState().medicines.length
? S.getState().medicines.map(function (m) { return '• ' + m.name + ' — ' + S.medDoseText(m) + ' — ' + m.times.map(function(t){return S.fmtTime(t);}).join(' / '); }).join('\n')
: 'لسه مفيش أدوية مسجلة.');
html += '<div class="settings-group"><h2>مشاركة</h2><div class="card">' +
'<a class="btn btn-ghost btn-block" href="https://wa.me/?text=' + encodeURIComponent(waSchedule) + '" target="_blank" rel="noopener">' + S.ICONS.whatsapp + ' ابعت جدول الأدوية على واتساب</a>' +
'<p class="field-hint">بيفتح واتساب برسالة جاهزة، وانت تختار الشخص. التطبيق نفسه مش بيبعت الرسالة، إنت اللي بتبعتها.</p></div></div>';

html += '<div class="settings-group"><h2>قفل بكود</h2><div class="card">' +
(pinSet()
? '<div class="stack">' +
'<button type="button" class="btn btn-primary btn-block" data-action="lock-now">' + S.ICONS.shield + ' اقفل دلوقتي</button>' +
'<button type="button" class="btn btn-ghost btn-block" data-action="set-pin">غيّر الكود</button>' +
'<button type="button" class="btn btn-danger-ghost btn-block" data-action="remove-pin">شيل القفل</button>' +
'</div><p class="field-hint">التطبيق بيتقفل لما تفتحه من جديد. لو نسيت الكود مفيش استرجاع — البيانات على جهازك بس، فخلي عندك نسخة احتياطية.</p>'
: '<button type="button" class="btn btn-primary btn-block" data-action="set-pin">' + S.ICONS.shield + ' فعّل قفل بكود</button>' +
'<p class="field-hint">4 أرقام تحمي أدويتك لو حد فتح الموبايل. الكود بيتحفظ مشفّر على جهازك، ومفيش سيرفر يرجّعه لو نسيته.</p>') +
'</div></div>';

html += '<div class="settings-group"><h2>منطقة الخطر</h2><div class="card">' +
'<button type="button" class="btn btn-danger-ghost btn-block" data-action="delete-all">' + S.ICONS.trash + ' حذف كل البيانات</button>' +
'</div></div>';

html += '<div class="settings-group"><h2>عن التطبيق</h2><div class="card">' +
'<div class="about"><strong>دوائي</strong> — نسخة ' + S.APP_VERSION + '<br>' +
'تطبيق تذكير أدوية بسيط: جدول جرعات، تنبيهات، متابعة التزام، ونسخة احتياطية. كل البيانات محفوظة على جهازك في متصفحك، ومفيش حسابات ولا تتبع. السيرفر الوحيد هو سيرفر التنبيهات الاختياري للتنبيه والتطبيق مقفول.</div>' +
'<div class="credit">فكرة وإشراف: كريم عماد</div>' +
'<a class="btn btn-whatsapp btn-block" style="margin-top:10px" href="https://wa.me/' + S.SUPPORT_WA + '?text=' + encodeURIComponent('مرحباً، عندي سؤال/مشكلة في تطبيق دوائي') + '" target="_blank" rel="noopener">' + S.ICONS.whatsapp + ' للدعم والمشاكل: تواصل واتساب</a>' +
'<div class="support-num" style="margin-top:10px">' +
'<span>أو كلّمني على الرقم:</span>' +
'<a href="tel:+' + S.SUPPORT_WA + '" dir="ltr">01129847667</a>' +
'</div>' +
'<div class="disclaimer"><b>تنبيه طبي:</b> هذا التطبيق للتذكير فقط ولا يغني عن استشارة الطبيب أو الصيدلي.</div>' +
'<p class="field-hint" style="margin-top:10px">الإشعارات بتشتغل والتطبيق مفتوح في المتصفح (أو في الخلفية). لو قفلته خالص، مش هيجيلك تنبيه لحد ما تفتحه تاني.</p>' +
'</div></div>';

body.innerHTML = html;

S.$$('.fontsize-seg button').forEach(function (b) {
b.addEventListener('click', function () {
S.getState().settings.fontScale = Number(b.getAttribute('data-scale'));
S.save();
S.applyFontScale();
renderSettings();
S.toast('حجم الخط اتغير', { type: 'success' });
});
});
S.$('#set-theme').addEventListener('change', function (e) { S.setTheme(e.target.checked ? 'dark' : 'light'); });
S.$('#set-elderly').addEventListener('change', function (e) {
S.getState().settings.elderly = e.target.checked; S.save(); S.applyElderly();
S.toast(S.getState().settings.elderly ? 'وضع كبار السن اتفعّل' : 'وضع كبار السن اتقفل', { type: 'success' });
});
S.$('#set-speak').addEventListener('change', function (e) {
S.getState().settings.speak = e.target.checked; S.save();
if (S.getState().settings.speak) {
var ok = S.speakText('تم تفعيل النطق. هنقرا اسم الدوا والجرعة عند كل تنبيه.');
if (!ok) S.toast('النطق مش متاح على الجهاز ده.', { type: 'danger' });
} else { try { window.speechSynthesis.cancel(); } catch (err) {} }
S.toast(S.getState().settings.speak ? 'النطق اتفعّل' : 'النطق اتقفل');
});
S.$('#set-sound').addEventListener('change', function (e) {
S.getState().settings.sound = e.target.checked; S.save(); S.toast(S.getState().settings.sound ? 'صوت التنبيه اتفتح' : 'صوت التنبيه اتقفل');
});
S.$('#set-notif').addEventListener('change', function (e) {
var on = e.target.checked;
S.getState().settings.notifications = on;
S.save();
if (on) S.askNotifications('settings'); else S.toast('إشعارات الجرعات اتقفلت');
S.renderNotifBanner();
});
S.$$('.tone-opt').forEach(function (b) {
b.addEventListener('click', function () {
var id = b.getAttribute('data-tone');
if (id === 'custom' && !S.getState().settings.customToneName) {
var picker = S.$('#toneFile');
if (picker) picker.click();
return;
}
S.getState().settings.toneId = id;
S.save();
renderSettings();
S.playAlertTone({ force: true });
S.toast(id === 'custom' ? 'هتستخدم ملفك الصوتي في التنبيه' : 'نغمة التنبيه اتغيرت', { type: 'success' });
});
});
var volRange = S.$('#volRange');
if (volRange) {
volRange.addEventListener('input', function () {
var lbl = S.$('#volVal');
if (lbl) lbl.textContent = volRange.value + '%';
});
volRange.addEventListener('change', function () {
S.getState().settings.volume = S.clamp(Number(volRange.value) / 100, 0, 1);
S.save();
var lbl = S.$('#volVal');
if (lbl) lbl.textContent = volRange.value + '%';
S.playAlertTone({ force: true });
});
}
var toneFile = S.$('#toneFile');
if (toneFile) toneFile.addEventListener('change', function (e) {
var f = e.target.files && e.target.files[0];
if (f) S.saveCustomTone(f);
e.target.value = '';
});
S.$('#importFile').addEventListener('change', function (e) {
var f = e.target.files && e.target.files[0];
if (f) S.importFile(f);
e.target.value = '';
});
}

function settingSwitch(id, title, sub, checked) {
return '<div class="setting-row"><span class="txt"><strong>' + S.escapeHtml(title) + '</strong><span>' + S.escapeHtml(sub) + '</span></span>' +
'<span class="switch"><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + ' aria-label="' + S.escapeHtml(title) + '">' +
'<span class="track"></span><span class="thumb"></span></span></div>';
}


function ecValue(id, val, ph) {
return '<div class="field"><label for="' + id + '">' + S.escapeHtml(ph) + '</label>' +
'<input class="input" id="' + id + '" value="' + S.escapeHtml(val || '') + '" autocomplete="off"></div>';
}

function emergencyCardHtml() {
var pr = S.getState().profile || {};
var meds = S.getState().medicines.filter(function (m) { return m.active; });
var medsHtml = meds.length
? meds.map(function (m) {
return '<li><strong>' + S.escapeHtml(m.name) + '</strong><span>' + S.escapeHtml(S.medDoseText(m)) + ' — ' + m.times.map(function (t) { return S.fmtTime(t); }).join(' / ') + '</span></li>';
}).join('')
: '<li class="muted">مفيش أدوية مسجلة.</li>';
return '<div class="modal-head"><div><h2>بطاقة الطوارئ</h2><p>اللي أي حد محتاج يعرفه لو حصل حاجة — دقيقة وتكون جاهزة.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="اقفل">✕</button></div>' +
'<div class="modal-body">' +
ecValue('ec-name', pr.name, 'الاسم') +
ecValue('ec-blood', pr.blood, 'فصيلة الدم') +
ecValue('ec-allergies', pr.allergies, 'حساسية من إيه؟') +
ecValue('ec-conditions', pr.conditions, 'أمراض مزمنة / ملاحظات مهمة') +
ecValue('ec-cname', pr.contactName, 'اسم شخص للطوارئ') +
ecValue('ec-cphone', pr.contactPhone, 'رقم شخص للطوارئ') +
'<div class="ec-preview"><strong>الأدوية الحالية (' + meds.length + ')</strong><ul class="ec-meds">' + medsHtml + '</ul></div>' +
'<p class="field-hint">البطاقة بتتحفظ على جهازك بس. الطباعة بتطلع نسخة نظيفة تنفع تتطبع أو تتحفظ PDF.</p>' +
'</div>' +
'<div class="modal-foot"><button type="button" class="btn btn-primary" id="ec-print">اطبع / احفظ PDF</button>' +
'<button type="button" class="btn btn-ghost" id="ec-save">حفظ</button></div>';
}

function emergencyPrintHtml() {
var pr = S.getState().profile || {};
var meds = S.getState().medicines.filter(function (m) { return m.active; });
function row(label, val) {
return '<tr><th>' + label + '</th><td>' + (val ? S.escapeHtml(val) : '—') + '</td></tr>';
}
var rows = meds.map(function (m) {
return '<tr><td>' + S.escapeHtml(m.name) + '</td><td>' + S.escapeHtml(S.medDoseText(m)) + '</td><td>' + m.times.map(function (t) { return S.fmtTime(t); }).join(' / ') + '</td></tr>';
}).join('');
return '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>بطاقة الطوارئ — دوائي</title>' +
'<style>body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#111;padding:28px;max-width:720px;margin:auto}' +
'h1{font-size:22px;margin:0 0 2px}h2{font-size:16px;margin:22px 0 8px;color:#0f766e}' +
'.sub{color:#666;font-size:12px;margin-bottom:18px}' +
'table{width:100%;border-collapse:collapse;font-size:14px}th,td{border:1px solid #ddd;padding:8px;text-align:right;vertical-align:top}' +
'th{background:#f3f6f5;width:38%;font-weight:600}table.meds th{width:auto}' +
'footer{margin-top:26px;font-size:11px;color:#777;border-top:1px solid #eee;padding-top:10px}</style></head><body>' +
'<h1>بطاقة الطوارئ</h1><div class="sub">دوائي — ' + new Date().toLocaleDateString('ar-EG') + '</div>' +
'<table>' + row('الاسم', pr.name) + row('فصيلة الدم', pr.blood) + row('حساسية', pr.allergies) +
row('أمراض مزمنة', pr.conditions) + row('شخص للطوارئ', pr.contactName) + row('رقم الطوارئ', pr.contactPhone) + '</table>' +
'<h2>الأدوية الحالية</h2>' +
(meds.length ? '<table class="meds"><thead><tr><th>الدوا</th><th>الجرعة</th><th>المواعيد</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p>مفيش أدوية مسجلة.</p>') +
'<footer>التطبيق للتذكير والتسجيل فقط، ومش بديل عن استشارة الطبيب أو الصيدلي.</footer></body></html>';
}

function printEmergencyCard() {
var f = document.createElement('iframe');
f.setAttribute('aria-hidden', 'true');
f.style.cssText = 'position:fixed;left:-10000px;top:0;width:760px;height:1000px;border:0';
document.body.appendChild(f);
try {
var d = f.contentDocument;
d.open(); d.write(emergencyPrintHtml()); d.close();
setTimeout(function () {
try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { S.toast('الطباعة مش متاحة على الجهاز ده', { type: 'danger' }); }
setTimeout(function () { f.remove(); }, 2000);
}, 300);
} catch (e) { f.remove(); S.toast('الطباعة مش متاحة على الجهاز ده', { type: 'danger' }); }
}

function openEmergencyCard() {
var modal = S.showModal(emergencyCardHtml(), { label: 'بطاقة الطوارئ' });
if (!modal) return;
function grab(id) { var el = S.$('#' + id); return el ? el.value.trim() : ''; }
var saveBtn = S.$('#ec-save', modal);
if (saveBtn) saveBtn.addEventListener('click', function () {
var st = S.getState();
st.profile = { name: grab('ec-name'), blood: grab('ec-blood'), allergies: grab('ec-allergies'), conditions: grab('ec-conditions'), contactName: grab('ec-cname'), contactPhone: grab('ec-cphone') };
S.save();
S.toast('بطاقة الطوارئ اتحفظت', { type: 'success' });
S.closeModal();
});
var printBtn = S.$('#ec-print', modal);
if (printBtn) printBtn.addEventListener('click', function () {
var st = S.getState();
st.profile = { name: grab('ec-name'), blood: grab('ec-blood'), allergies: grab('ec-allergies'), conditions: grab('ec-conditions'), contactName: grab('ec-cname'), contactPhone: grab('ec-cphone') };
S.save();
printEmergencyCard();
});
}

var VITAL_TYPES = { bp: 'ضغط الدم', sugar: 'سكر الدم', weight: 'الوزن' };

function vitalLabel(v) {
if (v.type === 'bp') return v.sys + '/' + v.dia + ' mmHg';
if (v.type === 'sugar') return v.val + ' mg/dL' + (v.when ? ' — ' + v.when : '');
return v.val + ' كجم';
}

function vitalsSorted() {
var list = (S.getState().vitals || []).slice();
list.sort(function (a, b) { return a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : (a.date < b.date ? 1 : -1); });
return list;
}

function vitalsSparkHtml(type, list) {
var pts = list.filter(function (v) { return v.type === type; }).slice(0, 14).reverse();
if (pts.length < 2) return '';
var vals = pts.map(function (v) { return type === 'bp' ? Number(v.sys) : Number(v.val); });
var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
var span = Math.max(1, max - min);
var W = 280, H = 54, step = W / (pts.length - 1);
var d = vals.map(function (n, i) {
var x = i * step, y = H - 6 - ((n - min) / span) * (H - 12);
return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
}).join(' ');
var color = type === 'bp' ? 'var(--emerald)' : type === 'sugar' ? '#b45309' : '#2563eb';
return '<svg class="vital-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
'<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function vitalsSectionHtml() {
var all = vitalsSorted();
var recent = all.slice(0, 4);
var rows = recent.map(function (v) {
return '<div class="vital-row"><span class="vital-type">' + S.escapeHtml(VITAL_TYPES[v.type] || '') + '</span>' +
'<span class="vital-val">' + S.escapeHtml(vitalLabel(v)) + '</span>' +
'<span class="vital-date">' + (S.fmtShortDate ? S.fmtShortDate(v.date) : S.fmtFullDate(v.date)) + '</span>' +
'<button type="button" class="icon-btn vital-del" data-action="del-vital" data-vital-id="' + S.escapeHtml(v.id) + '" aria-label="امسح القياس">' + S.ICONS.trash + '</button></div>';
}).join('');
return '<div class="card vitals-card"><div class="card-title"><h3>القياسات</h3>' +
'<button type="button" class="btn btn-ghost btn-sm" data-action="add-vital">' + S.ICONS.plus + ' أضف قياس</button></div>' +
(all.length ? vitalsSparkHtml('bp', all) + rows +
'<p class="field-hint">القياسات بتتسجل على جهازك بس، وتنفع تعرضها للدكتور.</p>'
: '<p class="muted small">لسه مفيش قياسات. سجّل الضغط أو السكر أو الوزن هنا، وهتلاقي الاتجاه قدامك.</p>') +
'</div>';
}

function vitalFieldHtml(type, name, label, ph) {
return '<div class="field"><label for="' + name + '">' + label + '</label>' +
'<input class="input" id="' + name + '" inputmode="decimal" placeholder="' + S.escapeHtml(ph || '') + '"></div>';
}

function openVitalsForm() {
var today = S.todayKey();
var html = '<div class="modal-head"><div><h2>قياس جديد</h2><p>سجّل القراءة عشان تشوف الاتجاه مع الوقت.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="اقفل">✕</button></div>' +
'<div class="modal-body">' +
'<div class="seg vital-seg" role="group" aria-label="نوع القياس">' +
'<button type="button" class="is-active" data-vtype="bp">ضغط</button>' +
'<button type="button" data-vtype="sugar">سكر</button>' +
'<button type="button" data-vtype="weight">وزن</button></div>' +
'<div class="vital-fields" data-vf="bp">' + vitalFieldHtml('bp', 'v-sys', 'الضغط العالي (الانقباضي)', '120') + vitalFieldHtml('bp', 'v-dia', 'الضغط الواطي (الانبساطي)', '80') + '</div>' +
'<div class="vital-fields" data-vf="sugar" hidden>' + vitalFieldHtml('sugar', 'v-val', 'السكر (mg/dL)', '110') +
'<div class="field"><label for="v-when">وقت القياس</label><select class="input" id="v-when"><option value="">مش محدد</option><option>قبل الأكل</option><option>بعد الأكل</option><option>صايم</option></select></div></div>' +
'<div class="vital-fields" data-vf="weight" hidden>' + vitalFieldHtml('weight', 'v-w', 'الوزن (كجم)', '70') + '</div>' +
'<div class="field"><label for="v-date">التاريخ</label><input class="input" id="v-date" type="date" value="' + today + '"></div>' +
'<p class="field-hint">الأرقام دي للتوثيق بس. لو القياس غريب أو متكرر، كلّم الدكتور.</p>' +
'</div>' +
'<div class="modal-foot"><button type="button" class="btn btn-primary" id="v-save">حفظ القياس</button></div>';
var modal = S.showModal(html, { label: 'قياس جديد' });
if (!modal) return;
var type = 'bp';
S.$$('.vital-seg button', modal).forEach(function (b) {
b.addEventListener('click', function () {
type = b.getAttribute('data-vtype');
S.$$('.vital-seg button', modal).forEach(function (x) { x.classList.toggle('is-active', x === b); });
S.$$('.vital-fields', modal).forEach(function (f) { f.hidden = f.getAttribute('data-vf') !== type; });
});
});
var saveBtn = S.$('#v-save', modal);
if (saveBtn) saveBtn.addEventListener('click', function () {
function val(id) { var el = S.$('#' + id, modal); return el ? el.value.trim() : ''; }
var rec = { id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: type, date: val('v-date') || today, createdAt: new Date().toISOString() };
if (type === 'bp') {
rec.sys = Number(val('v-sys')); rec.dia = Number(val('v-dia'));
if (!rec.sys || !rec.dia) { S.toast('اكتب الضغط العالي والواطي', { type: 'danger' }); return; }
} else if (type === 'sugar') {
rec.val = Number(val('v-val')); rec.when = val('v-when');
if (!rec.val) { S.toast('اكتب قراءة السكر', { type: 'danger' }); return; }
} else {
rec.val = Number(val('v-w'));
if (!rec.val) { S.toast('اكتب الوزن', { type: 'danger' }); return; }
}
var st = S.getState();
if (!Array.isArray(st.vitals)) st.vitals = [];
st.vitals.unshift(rec);
S.save();
S.closeModal();
renderHistory();
S.toast('القياس اتسجل', { type: 'success' });
});
}

var LOCK_SESSION_KEY = 'dawaei_unlocked';

function pinHash(pin) {
var text = 'dawaei-lock|' + pin;
if (window.crypto && window.crypto.subtle && window.TextEncoder) {
try {
var data = new TextEncoder().encode(text);
return window.crypto.subtle.digest('SHA-256', data).then(function (buf) {
return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('00' + b.toString(16)).slice(-2); }).join('');
});
} catch (e) { /* fall through */ }
}
var h = 5381;
for (var i = 0; i < text.length; i++) { h = ((h << 5) + h + text.charCodeAt(i)) >>> 0; }
return Promise.resolve('fnv:' + h.toString(16));
}

function pinSet() { var st = S.getState().security || {}; return !!st.pinHash; }

function lockScreenHtml() {
return '<div class="lock-screen" id="lockScreen" role="dialog" aria-modal="true" aria-label="التطبيق مقفول">' +
'<div class="lock-inner">' +
'<div class="lock-icon" aria-hidden="true">' + S.ICONS.shield + '</div>' +
'<h2>دوائي مقفول</h2>' +
'<p class="lock-sub">اكتب الكود بتاعك عشان تفتح</p>' +
'<div class="lock-dots" id="lockDots" aria-live="polite"><i></i><i></i><i></i><i></i></div>' +
'<p class="lock-error" id="lockError" role="alert"></p>' +
'<div class="lock-pad" id="lockPad">' +
[1,2,3,4,5,6,7,8,9].map(function (n) { return '<button type="button" class="lock-key" data-lock-key="' + n + '">' + n + '</button>'; }).join('') +
'<button type="button" class="lock-key lock-key-ghost" data-lock-key="back" aria-label="امسح رقم">⌫</button>' +
'<button type="button" class="lock-key" data-lock-key="0">0</button>' +
'<button type="button" class="lock-key lock-key-ghost" data-lock-key="clear" aria-label="امسح الكل">C</button>' +
'</div>' +
'</div></div>';
}

function mountLockScreen() {
if (document.getElementById('lockScreen')) return;
var wrap = document.createElement('div');
wrap.innerHTML = lockScreenHtml();
document.body.appendChild(wrap.firstElementChild);
document.body.style.overflow = 'hidden';
var entered = '';
var dots = S.$('#lockDots');
var errEl = S.$('#lockError');
var pad = S.$('#lockPad');
function paint() {
S.$$('i', dots).forEach(function (d, i) { d.classList.toggle('on', i < entered.length); });
}
function fail(msg) {
errEl.textContent = msg;
dots.classList.remove('shake');
void dots.offsetWidth;
dots.classList.add('shake');
entered = '';
paint();
}
function attempt() {
var sec = S.getState().security || {};
pinHash(entered).then(function (h) {
if (h === sec.pinHash) {
try { sessionStorage.setItem(LOCK_SESSION_KEY, '1'); } catch (e) {}
var el = document.getElementById('lockScreen');
if (el) el.remove();
document.body.style.overflow = '';
S.toast('اتفتح', { type: 'success' });
} else {
var st = S.getState();
st.security = st.security || {};
st.security.fails = (st.security.fails || 0) + 1;
if (st.security.fails >= 5) {
st.security.lockUntil = Date.now() + 30000;
st.security.fails = 0;
S.save();
fail('جرّبت كتير. استنى 30 ثانية.');
} else {
S.save();
fail('الكود غلط — جرّب تاني (' + (5 - st.security.fails) + ' محاولات فاضلة)');
}
}
});
}
pad.addEventListener('click', function (e) {
var b = e.target.closest ? e.target.closest('[data-lock-key]') : null;
if (!b) return;
var k = b.getAttribute('data-lock-key');
var sec = S.getState().security || {};
if (sec.lockUntil && Date.now() < sec.lockUntil) {
errEl.textContent = 'استنى ' + Math.ceil((sec.lockUntil - Date.now()) / 1000) + ' ثانية';
return;
}
if (k === 'back') { entered = entered.slice(0, -1); paint(); return; }
if (k === 'clear') { entered = ''; paint(); errEl.textContent = ''; return; }
if (entered.length >= 4) return;
entered += k;
paint();
if (entered.length === 4) setTimeout(attempt, 120);
});
paint();
}

function maybeLock() {
if (!pinSet()) return false;
var unlocked = null;
try { unlocked = sessionStorage.getItem(LOCK_SESSION_KEY); } catch (e) { unlocked = null; }
if (unlocked === '1') return false;
mountLockScreen();
return true;
}

function lockNow() {
if (!pinSet()) { S.toast('مفيش كود متظبط', { type: 'danger' }); return; }
try { sessionStorage.removeItem(LOCK_SESSION_KEY); } catch (e) {}
mountLockScreen();
}

function openPinSetup() {
var changing = pinSet();
var html = '<div class="modal-head"><div><h2>' + (changing ? 'غيّر الكود' : 'فعّل قفل بكود') + '</h2><p>4 أرقام تحمي أدويتك لو حد فتح الموبايل.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="اقفل">✕</button></div>' +
'<div class="modal-body">' +
'<div class="field"><label for="pin-a">الكود الجديد (4 أرقام)</label><input class="input" id="pin-a" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></div>' +
'<div class="field"><label for="pin-b">أكد الكود</label><input class="input" id="pin-b" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></div>' +
(changing ? '<div class="field"><label for="pin-old">الكود الحالي</label><input class="input" id="pin-old" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password"></div>' : '') +
'<p class="field-hint">مهم: لو نسيت الكود مفيش طريقة نرجّعه — البيانات محفوظة على جهازك بس. اعمل نسخة احتياطية من الإعدادات قبل ما تظبطه.</p>' +
'</div>' +
'<div class="modal-foot"><button type="button" class="btn btn-primary" id="pin-save">حفظ الكود</button></div>';
var modal = S.showModal(html, { label: 'قفل بكود' });
if (!modal) return;
var saveBtn = S.$('#pin-save', modal);
if (!saveBtn) return;
saveBtn.addEventListener('click', function () {
function val(id) { var el = S.$('#' + id, modal); return el ? el.value.replace(/\D/g, '') : ''; }
var a = val('pin-a'), b = val('pin-b');
if (!/^\d{4}$/.test(a)) { S.toast('الكود لازم 4 أرقام', { type: 'danger' }); return; }
if (a !== b) { S.toast('الكودين مش زي بعض', { type: 'danger' }); return; }
var go = function () {
pinHash(a).then(function (h) {
var st = S.getState();
st.security = st.security || {};
st.security.pinHash = h;
st.security.fails = 0;
st.security.lockUntil = 0;
S.save();
try { sessionStorage.setItem(LOCK_SESSION_KEY, '1'); } catch (e) {}
S.closeModal();
renderSettings();
S.toast(changing ? 'الكود اتغير' : 'القفل اتفعّل', { type: 'success' });
});
};
if (changing) {
var old = val('pin-old');
var sec = S.getState().security || {};
pinHash(old).then(function (h) {
if (h !== sec.pinHash) { S.toast('الكود الحالي غلط', { type: 'danger' }); return; }
go();
});
} else { go(); }
});
}

function removePin() {
var html = '<div class="modal-head"><div><h2>شيل القفل؟</h2><p>هيفضل مفتوح لأي حد يفتح الموبايل.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="اقفل">✕</button></div>' +
'<div class="modal-body"><div class="field"><label for="pin-now">اكتب الكود الحالي</label><input class="input" id="pin-now" type="password" inputmode="numeric" maxlength="4"></div></div>' +
'<div class="modal-foot"><button type="button" class="btn btn-danger-ghost" id="pin-off">شيل القفل</button></div>';
var modal = S.showModal(html, { label: 'شيل القفل' });
if (!modal) return;
var btn = S.$('#pin-off', modal);
if (!btn) return;
btn.addEventListener('click', function () {
var el = S.$('#pin-now', modal);
var code = el ? el.value.replace(/\D/g, '') : '';
var sec = S.getState().security || {};
pinHash(code).then(function (h) {
if (h !== sec.pinHash) { S.toast('الكود غلط', { type: 'danger' }); return; }
var st = S.getState();
st.security = { pinHash: null, fails: 0, lockUntil: 0 };
S.save();
try { sessionStorage.removeItem(LOCK_SESSION_KEY); } catch (e) {}
S.closeModal();
renderSettings();
S.toast('القفل اتشال', { type: 'success' });
});
});
}

function pharmacyRowHtml(ph) {
var tel = (ph.phone || '').replace(/[^\d+]/g, '');
var wa = tel.replace(/^\+/, '').replace(/^0/, '20');
return '<div class="pharmacy-row">' +
'<div class="pharmacy-main"><strong>' + S.escapeHtml(ph.name) + '</strong>' +
'<span>' + S.escapeHtml([ph.area, ph.hours].filter(Boolean).join(' · ')) + '</span>' +
(ph.note ? '<span class="pharmacy-note">' + S.escapeHtml(ph.note) + '</span>' : '') + '</div>' +
'<div class="pharmacy-actions">' +
(tel ? '<a class="icon-btn pharm-call" href="tel:' + S.escapeHtml(tel) + '" aria-label="اتصل بـ ' + S.escapeHtml(ph.name) + '">' + S.ICONS.phone + '</a>' : '') +
(tel ? '<a class="icon-btn pharm-wa" href="https://wa.me/' + S.escapeHtml(wa) + '?text=' + encodeURIComponent('مساء الخير، عايز أستفسر عن دوا') + '" target="_blank" rel="noopener" aria-label="واتساب ' + S.escapeHtml(ph.name) + '">' + S.ICONS.whatsapp + '</a>' : '') +
'<button type="button" class="icon-btn" data-action="edit-pharmacy" data-pharmacy-id="' + S.escapeHtml(ph.id) + '" aria-label="تعديل">' + S.ICONS.edit + '</button>' +
'<button type="button" class="icon-btn pharm-del" data-action="del-pharmacy" data-pharmacy-id="' + S.escapeHtml(ph.id) + '" aria-label="امسح">' + S.ICONS.trash + '</button>' +
'</div></div>';
}

function pharmacyListHtml() {
var list = (S.getState().pharmacies || []);
return '<div class="modal-head"><div><h2>صيدلياتي</h2><p>أرقام الصيدليات اللي بتتعامل معاها — بضغطة تتصل أو تبعت واتساب.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="اقفل">✕</button></div>' +
'<div class="modal-body">' +
(list.length ? '<div class="pharmacy-list">' + list.map(pharmacyRowHtml).join('') + '</div>'
: '<p class="muted small">لسه مفيش صيدليات. ضيف صيدليتك المعتادة ورقمها، وهتلاقيها هنا في أي وقت.</p>') +
'<button type="button" class="btn btn-primary btn-block" data-action="add-pharmacy">' + S.ICONS.plus + ' أضف صيدلية</button>' +
'<p class="field-hint">الأرقام محفوظة على جهازك بس.</p>' +
'</div>';
}

function openPharmacyList() {
S.showModal(pharmacyListHtml(), { label: 'صيدلياتي' });
}

function openPharmacyForm(id) {
var ph = (S.getState().pharmacies || []).filter(function (x) { return x.id === id; })[0] || { name: '', area: '', phone: '', hours: '', note: '' };
function field(key, label, ph2, type) {
return '<div class="field"><label for="ph-' + key + '">' + label + '</label>' +
'<input class="input" id="ph-' + key + '" type="' + (type || 'text') + '" value="' + S.escapeHtml(ph[key] || '') + '"' + (type === 'tel' ? ' inputmode="tel" dir="ltr"' : '') + '></div>';
}
var html = '<div class="modal-head"><div><h2>' + (id ? 'تعديل صيدلية' : 'صيدلية جديدة') + '</h2><p>الاسم ورقم التليفون على الأقل.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="اقفل">✕</button></div>' +
'<div class="modal-body">' +
field('name', 'اسم الصيدلية') + field('phone', 'رقم التليفون', null, 'tel') +
field('area', 'المنطقة / العنوان') + field('hours', 'مواعيد العمل') + field('note', 'ملاحظة') +
'</div>' +
'<div class="modal-foot"><button type="button" class="btn btn-primary" id="ph-save">حفظ</button></div>';
var modal = S.showModal(html, { label: 'صيدلية' });
if (!modal) return;
var btn = S.$('#ph-save', modal);
if (!btn) return;
btn.addEventListener('click', function () {
function v(k) { var el = S.$('#ph-' + k, modal); return el ? el.value.trim() : ''; }
var name = v('name');
if (!name) { S.toast('اكتب اسم الصيدلية', { type: 'danger' }); return; }
var st = S.getState();
if (!Array.isArray(st.pharmacies)) st.pharmacies = [];
var rec = { id: id || ('ph' + Date.now().toString(36)), name: name, phone: v('phone'), area: v('area'), hours: v('hours'), note: v('note'), createdAt: new Date().toISOString() };
var idx = st.pharmacies.findIndex(function (x) { return x.id === rec.id; });
if (idx >= 0) st.pharmacies[idx] = Object.assign({}, st.pharmacies[idx], rec); else st.pharmacies.push(rec);
S.save();
S.closeModal();
S.toast(idx >= 0 ? 'الصيدلية اتعدلت' : 'الصيدلية اتضافت', { type: 'success' });
openPharmacyList();
if (S.getActiveTab() === 'today') S.renderToday && S.renderToday();
});
}

  return {
    chartHtml: chartHtml,
    loadNotified: loadNotified,
    renderHistory: renderHistory,
    lockNow: lockNow,
    maybeLock: maybeLock,
    openEmergencyCard: openEmergencyCard,
    openPharmacyForm: openPharmacyForm,
    openPharmacyList: openPharmacyList,
    openPinSetup: openPinSetup,
    removePin: removePin,
    pinSet: pinSet,
    openVitalsForm: openVitalsForm,
    vitalsSectionHtml: vitalsSectionHtml,
    renderSettings: renderSettings,
    saveNotified: saveNotified,
    settingSwitch: settingSwitch,
    setHistoryDays: setHistoryDays
  };
};
