/* ============================================================
دوائي — Medicine Reminder  v1.2.0
Single-page, offline-first, no backend. All data in localStorage.
============================================================ */
(function () {
'use strict';

var APP_VERSION = '1.2.0';
var STORAGE_KEY = 'med_reminder_v2';
var LEGACY_KEYS = ['med_reminder_v1', 'medReminderV1'];
var SCHEMA_VERSION = 2;
var MAX_DAYS = 400;
var SUPPORT_WA = '201129847667';

var $ = function (sel, root) { return (root || document).querySelector(sel); };
var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

/* ---------------- utils ---------------- */
function escapeHtml(str) {
return String(str == null ? '' : str)
.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function uid() {
return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function pad2(n) { return String(n).padStart(2, '0'); }
function fmtDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseDateKey(k) {
var p = String(k).split('-').map(Number);
return new Date(p[0], p[1] - 1, p[2], 0, 0, 0, 0);
}
function addDays(key, n) {
var d = parseDateKey(key);
d.setDate(d.getDate() + n);
return fmtDate(d);
}
function todayKey() { return fmtDate(new Date()); }
function minutesOf(hhmm) {
var p = String(hhmm).split(':').map(Number);
return (p[0] || 0) * 60 + (p[1] || 0);
}
function doseDate(dateKey, time) {
var d = parseDateKey(dateKey);
var p = String(time).split(':').map(Number);
d.setHours(p[0] || 0, p[1] || 0, 0, 0);
return d;
}
function fmtTime(hhmm) {
var p = String(hhmm).split(':').map(Number);
var h = p[0] || 0, m = p[1] || 0;
var ap = h < 12 ? 'ص' : 'م';
var h12 = h % 12 === 0 ? 12 : h % 12;
return h12 + ':' + pad2(m) + ' ' + ap;
}
var AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function fmtFullDate(key) {
var d = parseDateKey(key);
return AR_DAYS[d.getDay()] + '، ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}
function fmtShortDate(key) {
var d = parseDateKey(key);
return AR_DAYS[d.getDay()].replace('ال', '') + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
}
function humanDelta(ms) {
var t = Math.max(0, Math.round(ms / 1000));
var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
if (h > 0) return 'بعد ' + h + ' ساعة و' + m + ' دقيقة';
if (m > 0) return 'بعد ' + m + ' دقيقة';
if (s > 5) return 'بعد ' + s + ' ثانية';
return 'دلوقتي';
}
function humanAgo(ms) {
var t = Math.max(0, Math.round(ms / 60000));
if (t < 60) return t + ' دقيقة';
var h = Math.floor(t / 60);
if (h < 24) return h + ' ساعة';
return Math.floor(h / 24) + ' يوم';
}
function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
function doseWord(n) {
if (n === 1) return 'جرعة واحدة';
if (n === 2) return 'جرعتين';
if (n >= 3 && n <= 10) return n + ' جرعات';
return n + ' جرعة';
}
function applyFontScale() {
var f = Number(state.settings.fontScale) || 1;
document.documentElement.setAttribute('data-font', f >= 1.25 ? 'xlarge' : f >= 1.1 ? 'large' : 'normal');
}
function num(v, dflt) { var n = Number(v); return isFinite(n) ? n : (dflt || 0); }

/* ---------------- state ---------------- */
var DEFAULT_SETTINGS = { theme: 'light', sound: true, notifications: true };

function defaultState() {
var prefersDark = false;
try { prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
return {
schemaVersion: SCHEMA_VERSION,
medicines: [],
logs: [],
settings: { theme: prefersDark ? 'dark' : 'light', sound: true, notifications: true, fontScale: 1, toneId: 'chime', volume: 0.8, customToneName: '', elderly: false, speak: false },
onboardingDone: false,
lastBackupAt: null,
snoozes: {},
createdAt: new Date().toISOString(),
updatedAt: new Date().toISOString()
};
}

function normalizeMedicine(m) {
m = m || {};
var times = Array.isArray(m.times) ? m.times.filter(function (t) { return /^\d{2}:\d{2}$/.test(t); }) : [];
times.sort(function (a, b) { return minutesOf(a) - minutesOf(b); });
return {
id: m.id || uid(),
name: String(m.name || '').trim(),
doseAmount: m.doseAmount === '' || m.doseAmount == null ? '' : String(m.doseAmount),
doseUnit: String(m.doseUnit || 'قرص'),
form: ['pills', 'syrup', 'injection', 'drops', 'inhaler', 'cream'].indexOf(m.form) >= 0 ? m.form : 'pills',
timesPerDay: times.length || clamp(num(m.timesPerDay, 1), 1, 6),
times: times,
startDate: /^\d{4}-\d{2}-\d{2}$/.test(m.startDate || '') ? m.startDate : todayKey(),
endDate: /^\d{4}-\d{2}-\d{2}$/.test(m.endDate || '') ? m.endDate : null,
notes: String(m.notes || ''),
stockQty: Math.max(0, Math.round(num(m.stockQty, 0))),
lowStockThreshold: Math.max(0, Math.round(num(m.lowStockThreshold, 5))),
scheduleType: ['daily', 'weekdays', 'alternate', 'prn'].indexOf(m.scheduleType) >= 0 ? m.scheduleType : 'daily',
weekdays: Array.isArray(m.weekdays) ? m.weekdays.map(Number).filter(function (d) { return d >= 0 && d <= 6; }) : [],
anchorDate: /^\d{4}-\d{2}-\d{2}$/.test(m.anchorDate || '') ? m.anchorDate : null,
expiryDate: /^\d{4}-\d{2}-\d{2}$/.test(m.expiryDate || '') ? m.expiryDate : null,
photoId: typeof m.photoId === 'string' && m.photoId ? m.photoId : null,
foodRel: ['before', 'after', 'with', 'empty'].indexOf(m.foodRel) >= 0 ? m.foodRel : '',
createdAt: m.createdAt || new Date().toISOString(),
active: m.active !== false,
demo: !!m.demo
};
}

function normalizeLog(l) {
l = l || {};
if (!l.medicineId || !l.date || !l.time) return null;
return {
date: l.date,
medicineId: l.medicineId,
time: l.time,
status: ['taken', 'missed', 'pending'].indexOf(l.status) >= 0 ? l.status : 'pending',
updatedAt: l.updatedAt || new Date().toISOString()
};
}

function normalize(raw) {
var base = defaultState();
if (!raw || typeof raw !== 'object') return base;
var meds = Array.isArray(raw.medicines) ? raw.medicines.map(normalizeMedicine).filter(function (m) { return m.name; }) : [];
var logs = Array.isArray(raw.logs) ? raw.logs.map(normalizeLog).filter(Boolean) : [];
var s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
return {
schemaVersion: SCHEMA_VERSION,
medicines: meds,
logs: logs,
settings: {
theme: s.theme === 'dark' || s.theme === 'light' ? s.theme : base.settings.theme,
sound: s.sound !== false,
notifications: s.notifications !== false,
fontScale: [1, 1.12, 1.25].indexOf(Number(s.fontScale)) >= 0 ? Number(s.fontScale) : 1,
toneId: TONE_IDS.indexOf(s.toneId) >= 0 ? s.toneId : 'chime',
volume: isFinite(Number(s.volume)) ? clamp(Number(s.volume), 0, 1) : 0.8,
customToneName: typeof s.customToneName === 'string' ? s.customToneName.slice(0, 120) : '',
elderly: s.elderly === true,
speak: s.speak === true
},
onboardingDone: !!raw.onboardingDone,
lastBackupAt: typeof raw.lastBackupAt === 'string' ? raw.lastBackupAt : null,
snoozes: raw.snoozes && typeof raw.snoozes === 'object' ? raw.snoozes : {},
createdAt: raw.createdAt || base.createdAt,
updatedAt: raw.updatedAt || base.updatedAt,
migratedFrom: raw.migratedFrom || null
};
}

var state = defaultState();

function loadState() {
var raw = null;
try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
if (raw) {
try { return normalize(JSON.parse(raw)); } catch (e) { /* corrupt: fall through to legacy/default */ }
}
for (var i = 0; i < LEGACY_KEYS.length; i++) {
var legacy = null;
try { legacy = localStorage.getItem(LEGACY_KEYS[i]); } catch (e) { legacy = null; }
if (legacy) {
try {
var migrated = normalize(JSON.parse(legacy));
migrated.migratedFrom = LEGACY_KEYS[i];
return migrated;
} catch (e2) { /* ignore broken legacy */ }
}
}
return defaultState();
}

function save(opts) {
state.updatedAt = new Date().toISOString();
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
return true;
} catch (e) {
toast('مقدرتش أحفظ البيانات. المساحة على الجهاز ممكن تكون مليانة.', { type: 'danger', duration: 6000 });
return false;
}
}

/* ---------------- dose model ---------------- */
function getMed(id) {
for (var i = 0; i < state.medicines.length; i++) if (state.medicines[i].id === id) return state.medicines[i];
return null;
}

function isActiveOn(med, dateKey) {
if (med.startDate && dateKey < med.startDate) return false;
if (med.endDate && dateKey > med.endDate) return false;
var type = med.scheduleType || 'daily';
if (type === 'prn') return false;
if (type === 'weekdays') {
if (!med.weekdays || !med.weekdays.length) return false;
return med.weekdays.indexOf(parseDateKey(dateKey).getDay()) >= 0;
}
if (type === 'alternate') {
var anchor = med.anchorDate || med.startDate || dateKey;
var diff = Math.round((parseDateKey(dateKey) - parseDateKey(anchor)) / 86400000);
return diff >= 0 && diff % 2 === 0;
}
return true;
}

function prnMedicines() {
return state.medicines.filter(function (m) {
if ((m.scheduleType || 'daily') !== 'prn') return false;
if (!m.active) return false;
var key = todayKey();
if (m.startDate && key < m.startDate) return false;
if (m.endDate && key > m.endDate) return false;
return true;
});
}

function scheduleLabel(med) {
var type = med.scheduleType || 'daily';
if (type === 'prn') return 'عند اللزوم';
if (type === 'alternate') return 'يوم بعد يوم';
if (type === 'weekdays') {
var names = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
if (!med.weekdays || !med.weekdays.length) return 'أيام محددة';
return med.weekdays.slice().sort().map(function (d) { return names[d]; }).join('، ');
}
return 'كل يوم';
}

function daysUntil(dateKey) {
if (!dateKey) return null;
var d = parseDateKey(dateKey);
var today = parseDateKey(todayKey());
return Math.round((d - today) / 86400000);
}

function dosesForDate(dateKey) {
var out = [];
state.medicines.forEach(function (med) {
if (!isActiveOn(med, dateKey)) return;
med.times.forEach(function (t) {
out.push({ medicineId: med.id, time: t, date: dateKey, med: med, key: dateKey + '|' + med.id + '|' + t });
});
});
out.sort(function (a, b) { return minutesOf(a.time) - minutesOf(b.time); });
return out;
}

function logIndex() {
var map = {};
state.logs.forEach(function (l) { map[l.date + '|' + l.medicineId + '|' + l.time] = l; });
return map;
}

function getLog(dose) {
var k = dose.date + '|' + dose.medicineId + '|' + dose.time;
for (var i = 0; i < state.logs.length; i++) {
var l = state.logs[i];
if (l.date + '|' + l.medicineId + '|' + l.time === k) return l;
}
return null;
}

function doseStatus(dose, now) {
var log = getLog(dose);
if (log && log.status === 'taken') return 'taken';
if (log && log.status === 'missed') return 'missed';
var when = doseDate(dose.date, dose.time).getTime();
if ((now || new Date()).getTime() - when > 30 * 60000) return 'overdue';
return 'pending';
}

function setDoseStatus(dose, status) {
var med = getMed(dose.medicineId);
var prev = getLog(dose);
var k = dose.date + '|' + dose.medicineId + '|' + dose.time;
state.logs = state.logs.filter(function (l) { return (l.date + '|' + l.medicineId + '|' + l.time) !== k; });
if (status) {
state.logs.push({
date: dose.date, medicineId: dose.medicineId, time: dose.time,
status: status, updatedAt: new Date().toISOString()
});
}
if (state.snoozes && state.snoozes[k]) { delete state.snoozes[k]; }
if (med) {
var wasTaken = prev && prev.status === 'taken';
var nowTaken = status === 'taken';
if (nowTaken && !wasTaken) med.stockQty = Math.max(0, med.stockQty - 1);
if (!nowTaken && wasTaken) med.stockQty = med.stockQty + 1;
}
save();
return prev ? { status: prev.status } : null;
}

function adherenceFor(doses, now) {
var taken = 0, due = 0, missed = 0;
var n = now || new Date();
doses.forEach(function (d) {
if (doseDate(d.date, d.time).getTime() > n.getTime()) return;
due++;
var st = doseStatus(d, n);
if (st === 'taken') taken++;
else if (st === 'missed' || st === 'overdue') missed++;
});
return { taken: taken, due: due, missed: missed, pct: due ? Math.round((taken / due) * 100) : null };
}

function dosesInRange(fromKey, toKey) {
var out = [];
var k = fromKey;
var guard = 0;
while (k <= toKey && guard++ < MAX_DAYS) {
dosesForDate(k).forEach(function (d) { out.push(d); });
k = addDays(k, 1);
}
return out;
}

function adherenceClass(pct) {
if (pct == null) return 'mid';
if (pct >= 90) return 'good';
if (pct >= 70) return 'mid';
return 'bad';
}
function adherenceColorClass(pct) {
if (pct == null) return '';
if (pct >= 90) return '';
if (pct >= 70) return 'warn';
return 'bad';
}

function computeStreak() {
var today = todayKey();
var now = new Date();
var streak = 0;
var todayDoses = dosesForDate(today).filter(function (d) { return doseDate(d.date, d.time) <= now; });
if (todayDoses.length) {
var allToday = todayDoses.every(function (d) { return doseStatus(d, now) === 'taken'; });
if (allToday) streak++;
}
var k = addDays(today, -1);
for (var i = 0; i < MAX_DAYS; i++) {
var ds = dosesForDate(k);
if (ds.length) {
var all = ds.every(function (d) { return doseStatus(d, now) === 'taken'; });
if (!all) break;
streak++;
}
k = addDays(k, -1);
}
return streak;
}

function nextDoseAfter(now) {
var best = null;
for (var i = 0; i < 14; i++) {
var key = addDays(todayKey(), i);
var doses = dosesForDate(key);
for (var j = 0; j < doses.length; j++) {
var d = doses[j];
var when = doseDate(d.date, d.time);
if (when.getTime() <= now.getTime()) continue;
if (doseStatus(d, now) === 'taken' || doseStatus(d, now) === 'missed') continue;
if (!best || when < best.when) best = { dose: d, when: when };
}
if (best) break;
}
return best;
}

function nextDoseTimeFor(med, now) {
var n = now || new Date();
for (var i = 0; i < 14; i++) {
var key = addDays(todayKey(), i);
if (!isActiveOn(med, key)) continue;
var times = med.times.slice().sort(function (a, b) { return minutesOf(a) - minutesOf(b); });
for (var j = 0; j < times.length; j++) {
var when = doseDate(key, times[j]);
if (when.getTime() > n.getTime()) {
var d = { date: key, time: times[j], medicineId: med.id, med: med };
if (doseStatus(d, n) !== 'taken') return when;
}
}
}
return null;
}

/* ---------------- icons ---------------- */
var FORM_LABELS = { pills: 'أقراص', syrup: 'شراب', injection: 'حقن', drops: 'قطرة', inhaler: 'بخاخ', cream: 'كريم' };
var ICONS = window.DAW_ICONS;

/* ---------------- toast ---------------- */
var toastTimers = [];
function toast(message, opts) {
opts = opts || {};
var root = $('#toastRoot');
if (!root) return null;
while (root.children.length >= 3) root.removeChild(root.firstElementChild);
var node = document.createElement('div');
node.className = 'toast' + (opts.type ? ' ' + opts.type : '');
var icon = opts.type === 'success' ? ICONS.check : opts.type === 'danger' ? ICONS.info : '';
node.innerHTML = (icon ? '<span class="t-icon">' + icon + '</span>' : '') +
'<span class="msg">' + escapeHtml(message) + '</span>' +
(opts.actionLabel ? '<button type="button" class="t-btn">' + escapeHtml(opts.actionLabel) + '</button>' : '');
root.appendChild(node);

var duration = opts.duration == null ? 3000 : opts.duration;
var closed = false;
function close() {
if (closed) return;
closed = true;
node.classList.add('out');
setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 260);
}
var timer = null;
if (duration > 0) timer = setTimeout(close, duration);
toastTimers.push(timer);

if (opts.actionLabel) {
var btn = node.querySelector('.t-btn');
btn.addEventListener('click', function () {
if (timer) clearTimeout(timer);
close();
if (typeof opts.onAction === 'function') opts.onAction();
});
}
return { close: close, node: node };
}

/* ---------------- modal ---------------- */
var modalState = { onClose: null, lastFocus: null };

function showModal(html, opts) {
opts = opts || {};
var root = $('#modalRoot');
modalState.lastFocus = document.activeElement;
root.innerHTML = '<div class="modal-overlay"><div class="modal" role="dialog" aria-modal="true" aria-label="' +
escapeHtml(opts.label || 'نافذة') + '">' + (opts.sheet !== false ? '<div class="grabber" aria-hidden="true"></div>' : '') + html + '</div></div>';
root.hidden = false;
document.body.style.overflow = 'hidden';
var overlay = root.firstElementChild;
var modal = overlay.firstElementChild;
modalState.onClose = opts.onClose || null;

overlay.addEventListener('click', function (e) {
if (e.target === overlay && opts.dismissible !== false) closeModal();
});
$$('[data-close-modal]', modal).forEach(function (b) {
b.addEventListener('click', function () { closeModal(); });
});
var focusable = modal.querySelector('input:not([type=hidden]), select, textarea, button');
if (focusable) setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) {} }, 60);
document.addEventListener('keydown', modalKeydown);
return modal;
}

function modalKeydown(e) {
if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
if (e.key !== 'Tab') return;
var root = $('#modalRoot');
var modal = root && root.querySelector('.modal');
if (!modal) return;
var items = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
.filter(function (n) { return !n.disabled && n.offsetParent !== null; });
if (!items.length) return;
var first = items[0], last = items[items.length - 1];
if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function closeModal() {
var root = $('#modalRoot');
if (!root || root.hidden) return;
root.hidden = true;
root.innerHTML = '';
document.body.style.overflow = '';
document.removeEventListener('keydown', modalKeydown);
var cb = modalState.onClose;
modalState.onClose = null;
if (modalState.lastFocus && modalState.lastFocus.focus) {
try { modalState.lastFocus.focus({ preventScroll: true }); } catch (e) {}
}
if (typeof cb === 'function') cb();
}

function confirmDialog(opts) {
return new Promise(function (resolve) {
var modal = showModal(
'<div class="modal-head"><div><h2 id="cfmTitle">' + escapeHtml(opts.title) + '</h2>' +
(opts.message ? '<p>' + escapeHtml(opts.message) + '</p>' : '') + '</div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="إغلاق">' + ICONS.close + '</button></div>' +
'<div class="modal-foot">' +
'<button type="button" class="btn btn-ghost" data-cfm="0">' + escapeHtml(opts.cancelLabel || 'إلغاء') + '</button>' +
'<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-cfm="1">' + escapeHtml(opts.confirmLabel || 'تأكيد') + '</button>' +
'</div>', { label: opts.title, onClose: function () { resolve(false); } });

$$('[data-cfm]', modal).forEach(function (b) {
b.addEventListener('click', function () {
var ok = b.getAttribute('data-cfm') === '1';
modalState.onClose = null;
closeModal();
resolve(ok);
});
});
});
}

/* ---------------- shared bits ---------------- */
function parseDoseKey(key) {
var p = String(key).split('|');
var med = getMed(p[1]);
return { date: p[0], medicineId: p[1], time: p[2], med: med, key: key };
}
function medDoseText(med) {
var amount = med.doseAmount ? med.doseAmount + ' ' + med.doseUnit : med.doseUnit;
return amount + ' · ' + FORM_LABELS[med.form];
}
function statusBadge(st) {
if (st === 'taken') return '<span class="badge badge-taken">اتاخدت</span>';
if (st === 'missed') return '<span class="badge badge-missed">فاتت</span>';
if (st === 'overdue') return '<span class="badge badge-overdue">متأخرة</span>';
return '<span class="badge badge-pending">منتظرة</span>';
}
var FOOD_LABELS = { before: 'قبل الأكل', after: 'بعد الأكل', with: 'مع الأكل', empty: 'على معدة فاضية' };
function foodBadge(med) {
if (!med || !med.foodRel) return '';
return '<span class="badge food-' + med.foodRel + '">' + FOOD_LABELS[med.foodRel] + '</span>';
}
function expiryBadge(med) {
if (!med || !med.expiryDate) return '';
var d = daysUntil(med.expiryDate);
if (d === null) return '';
if (d < 0) return '<span class="badge badge-missed">منتهي الصلاحية</span>';
if (d <= 30) return '<span class="badge badge-overdue">بينتهي بعد ' + d + ' يوم</span>';
return '';
}
function isLowStock(med) {
return med.stockQty <= med.lowStockThreshold;
}
function medAdherence(med, days, now) {
var from = addDays(todayKey(), -(days - 1));
var doses = [];
var k = from;
var guard = 0;
while (k <= todayKey() && guard++ < MAX_DAYS) {
if (isActiveOn(med, k)) {
med.times.forEach(function (t) { doses.push({ date: k, time: t, medicineId: med.id, med: med }); });
}
k = addDays(k, 1);
}
return adherenceFor(doses, now || new Date());
}

/* ---------------- TODAY ---------------- */
var todayDoseMap = {};

function renderToday() {
var body = $('#todayBody');
var dateEl = $('#todayDate');
var now = new Date();
var key = todayKey();
if (dateEl) dateEl.textContent = fmtFullDate(key);
$('#todayHeading').textContent = 'النهاردة';

var meds = state.medicines;
if (!meds.length) {
body.innerHTML = emptyState('pillEmpty', 'لسه مفيش أدوية مسجلة',
'ابدأ بإضافة أول دوا ومواعيده، وهنفضل نفكرك بكل جرعة في وقتها.',
'<button type="button" class="btn btn-primary" data-action="add-medicine">' + ICONS.plus + ' أضف دوا</button>' +
'<button type="button" class="btn btn-ghost" data-action="load-sample" style="margin-inline-start:8px">جرّب بيانات تجريبية</button>');
return;
}

var doses = dosesForDate(key);
todayDoseMap = {};
doses.forEach(function (d) { todayDoseMap[d.key] = d; });

if (!doses.length) {
body.innerHTML = emptyState('calendarEmpty', 'مفيش جرعات النهاردة',
'كل الأدوية المسجلة بره فترة العلاج النهاردة. تقدر تعدّل التواريخ من تبويب أدويتي.',
'<button type="button" class="btn btn-ghost" data-tab-link="meds">افتح أدويتي</button>');
return;
}

var taken = doses.filter(function (d) { return doseStatus(d, now) === 'taken'; }).length;
var total = doses.length;
var pct = total ? Math.round((taken / total) * 100) : 0;
var next = nextDoseAfter(now);

var html = '';
html += '<div class="card progress-card">' +
'<div class="ring' + (taken === total ? ' done' : '') + '" role="img" aria-label="' + taken + ' من ' + total + ' جرعات اتاخدت النهاردة">' +
'<svg viewBox="0 0 96 96" aria-hidden="true"><circle class="ring-bg" cx="48" cy="48" r="44"/><circle class="ring-fg" cx="48" cy="48" r="44" style="stroke-dashoffset:' + (276 - (276 * pct) / 100) + '"/></svg>' +
'<span class="ring-label"><strong>' + taken + '/' + total + '</strong><small>جرعات</small></span></div>' +
'<div class="progress-copy">' +
'<p class="count">' + (taken === total ? 'خلصت جرعات النهاردة كلها' : 'فاضل ' + doseWord(total - taken) + ' النهاردة') + '</p>' +
(next
? '<div class="next"><span>الجرعة الجاية: <b>' + escapeHtml(next.dose.med.name) + '</b> الساعة ' + fmtTime(next.dose.time) + '</span>' +
'<span class="countdown"><span class="dot-pulse"></span><span id="countdownText">' + humanDelta(next.when - now) + '</span></span></div>'
: '<div class="next"><span>مفيش جرعات جاية النهاردة.</span><span class="muted small">بكرة هتلاقي الجدول الجديد هنا.</span></div>') +
'</div></div>';

html += '<ol class="timeline">';
doses.forEach(function (d, i) {
var st = doseStatus(d, now);
html += doseRowHtml(d, st, i);
});
html += '</ol>';
html += tomorrowCardHtml();
body.innerHTML = html;
}

function doseRowHtml(d, st, i) {
var med = d.med || getMed(d.medicineId) || {};
var waMsg = st === 'taken'
? 'خدت ' + (med.name || '') + ' — ' + medDoseText(med) + ' الساعة ' + fmtTime(d.time) + ' ✅'
: st === 'missed'
? 'الجرعة دي فاتتني: ' + (med.name || '') + ' الساعة ' + fmtTime(d.time) + ' ⚠️'
: 'تذكير: ' + (med.name || '') + ' — ' + medDoseText(med) + ' الساعة ' + fmtTime(d.time) + ' (' + fmtFullDate(d.date) + ')';
var waHref = 'https://wa.me/?text=' + encodeURIComponent(waMsg);
var parts = d.time.split(':');
var cls = st === 'pending' ? 'pending' : st;
var actions = '';
var snoozeAt = state.snoozes && state.snoozes[d.key];
if (st === 'pending' || st === 'overdue') {
actions = '<div class="dose-actions">' +
'<button type="button" class="btn btn-primary" data-dose-taken="' + d.key + '">' + ICONS.check + ' خدتها</button>' +
'<button type="button" class="btn btn-ghost" data-dose-missed="' + d.key + '">فاتتني</button>' +
'<button type="button" class="btn btn-ghost btn-snooze" data-dose-snooze="' + d.key + '" data-min="15" aria-label="فكّرني بعد 15 دقيقة">بعد 15 د</button>' +
'<button type="button" class="btn btn-ghost btn-snooze" data-dose-snooze="' + d.key + '" data-min="30" aria-label="فكّرني بعد 30 دقيقة">بعد 30 د</button>' +
'</div>';
} else {
actions = '<div class="dose-done">' + (st === 'taken' ? ICONS.check : ICONS.info) +
'<span>' + (st === 'taken' ? 'اتسجلت في الميعاد' : 'اتسجلت إنها فاتت') + '</span>' +
'<button type="button" class="btn btn-ghost btn-sm" data-dose-edit="' + d.key + '">تعديل</button></div>';
}
return '<li class="dose-row ' + cls + '" style="animation-delay:' + Math.min(i * 45, 320) + 'ms">' +
'<div class="dose-time"><span class="hh">' + parts[0] + ':' + parts[1] + '</span>' +
'<span class="ap">' + (Number(parts[0]) < 12 ? 'ص' : 'م') + '</span><span class="pin" aria-hidden="true"></span></div>' +
'<div class="dose-card">' +
'<div class="dose-top">' +
'<span class="form-icon" aria-hidden="true">' + (ICONS[med.form] || ICONS.pills) + '</span>' +
'<span class="dose-name"><strong>' + escapeHtml(med.name || '') + '</strong><span>' + escapeHtml(medDoseText(med)) + '</span></span>' +
statusBadge(st) + foodBadge(med) +
'<button type="button" class="icon-btn" data-speak="' + d.key + '" aria-label="اسمع تفاصيل الجرعة" title="اسمع تفاصيل الجرعة">' + ICONS.sound + '</button>' +
'<a class="icon-btn wa-btn" href="' + waHref + '" target="_blank" rel="noopener" aria-label="ابعت على واتساب" title="ابعت على واتساب">' + ICONS.whatsapp + '</a>' +
'</div>' +
(expiryBadge(med) ? '<div class="note-line">' + ICONS.clock + '<span>' + expiryBadge(med).replace(/<[^>]+>/g, '') + ' — ' + fmtFullDate(med.expiryDate) + '</span></div>' : '') +
(med.notes ? '<div class="note-line">' + ICONS.info + '<span>' + escapeHtml(med.notes) + '</span></div>' : '') +
(snoozeAt ? '<div class="snooze-badge">' + ICONS.clock + 'مؤجلة لحد ' + fmtTime(fmtTimeKey(new Date(snoozeAt))) + '</div>' : '') +
actions + '</div></li>';
}

function prnSectionHtml() {
var list = prnMedicines();
if (!list.length) return '';
return '<div class="prn-card">' +
'<div class="prn-head">' + ICONS.pills + '<div><strong>عند اللزوم</strong><span>أدوية بتاخدها وقت الحاجة — مش بتنبّه، بتتسجل لما تاخدها.</span></div></div>' +
list.map(function (m) {
var taken = state.logs.filter(function (l) { return l.date === todayKey() && l.medicineId === m.id; }).length;
return '<div class="prn-row"><span class="prn-name">' + escapeHtml(m.name) + (m.doseAmount ? ' <small>' + escapeHtml(m.doseAmount + ' ' + m.doseUnit) + '</small>' : '') +
(taken ? ' <span class="badge badge-taken">' + taken + ' النهاردة</span>' : '') + '</span>' +
'<button type="button" class="btn btn-soft btn-sm" data-prn-take="' + m.id + '">' + ICONS.check + ' خدت جرعة</button></div>';
}).join('') + '</div>';
}

function emptyState(icon, title, text, actions) {
return '<div class="empty"><div class="empty-art" aria-hidden="true">' + (ICONS[icon] || ICONS.pillEmpty) + '</div>' +
'<h3>' + escapeHtml(title) + '</h3><p>' + escapeHtml(text) + '</p>' + (actions || '') + '</div>';
}

/* ---------------- MEDICINES ---------------- */
var medsUI = { q: '', filter: 'all', sort: 'name' };

function renderMeds() {
var body = $('#medsBody');
var now = new Date();
var all = state.medicines.slice();
$('#medsCount').textContent = all.length ? (all.length === 1 ? 'دوا واحد مسجل' : all.length + ' أدوية مسجلة') : 'مفيش أدوية';

var html = '';
html += '<div class="toolbar">' +
'<div class="search-wrap">' + ICONS.search +
'<input class="input" type="search" id="medSearch" placeholder="دوّر باسم الدوا…" aria-label="بحث باسم الدوا" value="' + escapeHtml(medsUI.q) + '"></div>' +
'<div class="chips" role="group" aria-label="تصفية">' +
['all|الكل', 'active|نشط', 'finished|خلص', 'low|مخزون قليل'].map(function (p) {
var v = p.split('|')[0];
return '<button type="button" class="chip' + (medsUI.filter === v ? ' is-active' : '') + '" data-filter="' + v + '">' + p.split('|')[1] + '</button>';
}).join('') +
'</div>' +
'<select class="select" id="medSort" aria-label="ترتيب">' +
'<option value="name"' + (medsUI.sort === 'name' ? ' selected' : '') + '>الترتيب: الاسم</option>' +
'<option value="next"' + (medsUI.sort === 'next' ? ' selected' : '') + '>الترتيب: الجرعة الجاية</option>' +
'<option value="stock"' + (medsUI.sort === 'stock' ? ' selected' : '') + '>الترتيب: المخزون</option>' +
'</select></div>';

if (!all.length) {
body.innerHTML = html + emptyState('pillEmpty', 'مفيش أدوية لسه',
'ضيف أدويتك مرة واحدة، وهنرتبلك المواعيد ونحسب الالتزام لوحدنا.',
'<button type="button" class="btn btn-primary" data-action="add-medicine">' + ICONS.plus + ' أضف دوا</button>');
bindMedsToolbar();
return;
}

var list = all.filter(function (m) {
if (medsUI.q && m.name.toLowerCase().indexOf(medsUI.q.toLowerCase()) < 0) return false;
if (medsUI.filter === 'active') return m.active && !(m.endDate && m.endDate < todayKey());
if (medsUI.filter === 'finished') return !!(m.endDate && m.endDate < todayKey());
if (medsUI.filter === 'low') return isLowStock(m);
return true;
});

list.sort(function (a, b) {
if (medsUI.sort === 'stock') return a.stockQty - b.stockQty;
if (medsUI.sort === 'next') {
var na = nextDoseTimeFor(a, now), nb = nextDoseTimeFor(b, now);
if (!na && !nb) return 0;
if (!na) return 1;
if (!nb) return -1;
return na - nb;
}
return a.name.localeCompare(b.name, 'ar');
});

if (!list.length) {
html += emptyState('pillEmpty', 'مفيش نتائج',
'مفيش دوا مطابق للبحث أو الفلتر اللي اخترته.',
'<button type="button" class="btn btn-ghost" data-clear-filters>مسح الفلاتر</button>');
} else {
list.forEach(function (m, i) { html += medCardHtml(m, now, i); });
}
html += refillListHtml();
body.innerHTML = html;
bindMedsToolbar();
}

function medCardHtml(med, now, i) {
var low = isLowStock(med);
var stockPct = clamp(Math.round((med.stockQty / Math.max(med.lowStockThreshold * 3, 1)) * 100), 0, 100);
var next = nextDoseTimeFor(med, now);
var adh = medAdherence(med, 30, now);
var finished = !!(med.endDate && med.endDate < todayKey());
var stockCls = med.stockQty === 0 ? 'empty' : low ? 'low' : '';
var adhCls = adherenceColorClass(adh.pct);

return '<article class="card med-card' + (med.active ? '' : ' is-paused') + '" style="animation-delay:' + Math.min(i * 45, 300) + 'ms">' +
'<div class="med-head">' +
'<span class="form-icon" aria-hidden="true">' + (ICONS[med.form] || ICONS.pills) + '</span>' +
'<span class="dose-name"><strong>' + escapeHtml(med.name) + '</strong><span>' + escapeHtml(medDoseText(med)) + '</span></span>' +
(!med.active ? '<span class="badge badge-muted">متوقف</span>' : finished ? '<span class="badge badge-muted">خلص</span>' : low ? '<span class="badge badge-low">مخزون قليل</span>' : '') +
'</div>' +
'<div class="med-meta">' +
'<span class="meta-pill">' + ICONS.clock + med.times.map(fmtTime).join(' · ') + '</span>' +
'<span class="meta-pill">' + (med.timesPerDay === 1 ? 'جرعة واحدة/يوم' : med.timesPerDay + ' جرعات/يوم') + '</span>' +
(next ? '<span class="meta-pill">' + ICONS.bell + 'الجاية ' + fmtTime(fmtTimeKey(next)) + '</span>' : '') +
'</div>' +
'<div class="stock-row"><div class="stock-top"><span>المخزون</span><b>' + med.stockQty + ' ' + escapeHtml(med.doseUnit || 'وحدة') + '</b></div>' +
'<div class="stock-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + stockPct + '" aria-label="المخزون"><span class="stock-fill ' + stockCls + '" style="width:' + stockPct + '%"></span></div></div>' +
'<div class="med-foot">' +
'<span class="adherence-mini"><span class="mini-bar ' + adhCls + '"><i style="width:' + (adh.pct == null ? 0 : adh.pct) + '%"></i></span>' +
(adh.pct == null ? 'مفيش جرعات فاتت' : adh.pct + '% التزام (30 يوم)') + '</span>' +
'<span class="med-actions">' +
'<button type="button" class="icon-btn" data-med-edit="' + med.id + '" aria-label="تعديل ' + escapeHtml(med.name) + '" title="تعديل">' + ICONS.edit + '</button>' +
'<button type="button" class="icon-btn" data-med-pause="' + med.id + '" aria-label="' + (med.active ? 'إيقاف' : 'تشغيل') + ' ' + escapeHtml(med.name) + '" title="' + (med.active ? 'إيقاف مؤقت' : 'تشغيل') + '">' + (med.active ? ICONS.pause : ICONS.play) + '</button>' +
'<button type="button" class="icon-btn" data-med-refill="' + med.id + '" aria-label="تعبئة مخزون ' + escapeHtml(med.name) + '" title="تعبئة">' + ICONS.refill + '</button>' +
'<button type="button" class="icon-btn danger" data-med-delete="' + med.id + '" aria-label="حذف ' + escapeHtml(med.name) + '" title="حذف">' + ICONS.trash + '</button>' +
'</span></div></article>';
}

function fmtTimeKey(d) {
return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}

function tomorrowCardHtml() {
var key = addDays(todayKey(), 1);
var doses = dosesForDate(key);
if (!doses.length) {
return '<div class="card tomorrow-card"><span class="tomorrow-icon">' + ICONS.clock + '</span>' +
'<div class="tomorrow-body"><strong>بكرة</strong><span>مفيش جرعات متسجلة بكرة</span></div></div>';
}
var summary = doses.map(function (d) { return fmtTime(d.time) + ' · ' + d.med.name; }).join('، ');
return '<div class="card tomorrow-card"><span class="tomorrow-icon">' + ICONS.clock + '</span>' +
'<div class="tomorrow-body"><strong>بكرة: ' + doseWord(doses.length) + '</strong>' +
'<span>' + escapeHtml(summary) + '</span></div></div>';
}

function refillListHtml() {
var low = state.medicines.filter(isLowStock);
if (!low.length) return '';
return '<div class="card refill-card"><h3>' + ICONS.refill + ' محتاج تجيب من الصيدلية</h3>' +
'<ul class="refill-list">' + low.map(function (m) {
return '<li><span>' + escapeHtml(m.name) + '</span><b>فاضل ' + m.stockQty + ' ' + escapeHtml(m.doseUnit) + '</b></li>';
}).join('') + '</ul>' +
'<button type="button" class="btn btn-ghost btn-sm btn-block" data-copy-refill style="margin-top:12px">انسخ القائمة</button></div>';
}

function copyRefillList() {
var low = state.medicines.filter(isLowStock);
if (!low.length) return;
var text = 'محتاج أجيب من الصيدلية:\n' + low.map(function (m) {
return '• ' + m.name + ' — فاضل ' + m.stockQty + ' ' + m.doseUnit;
}).join('\n');
function done() { toast('اتنسخت قائمة المشتريات', { type: 'success' }); }
function fallback() {
try {
var ta = document.createElement('textarea');
ta.value = text;
ta.setAttribute('readonly', '');
ta.style.position = 'fixed';
ta.style.opacity = '0';
document.body.appendChild(ta);
ta.select();
document.execCommand('copy');
document.body.removeChild(ta);
done();
} catch (e) {
toast('مقدرتش أنسخ. اكتب الأسماء من القائمة.', { type: 'danger' });
}
}
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(done).catch(fallback);
} else fallback();
}

function bindMedsToolbar() {
var search = $('#medSearch');
if (search) {
search.addEventListener('input', function () {
medsUI.q = search.value;
renderMeds();
var s2 = $('#medSearch');
if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); }
});
}
var sort = $('#medSort');
if (sort) sort.addEventListener('change', function () { medsUI.sort = sort.value; renderMeds(); });
}

/* ---------------- medicine form ---------------- */
var UNITS = ['مجم', 'جم', 'مل', 'قطرة', 'بخة', 'وحدة', 'قرص', 'كبسولة'];
var DEFAULT_TIMES = {
1: ['08:00'],
2: ['08:00', '20:00'],
3: ['08:00', '14:00', '20:00'],
4: ['08:00', '12:00', '16:00', '20:00'],
5: ['07:00', '11:00', '14:00', '18:00', '21:00'],
6: ['06:00', '10:00', '13:00', '16:00', '19:00', '22:00']
};

function openMedicineForm(medId) {
var editing = medId ? getMed(medId) : null;
var m = editing ? JSON.parse(JSON.stringify(editing)) : {
name: '', doseAmount: '', doseUnit: 'مجم', form: 'pills', timesPerDay: 1,
times: ['08:00'], startDate: todayKey(), endDate: '', notes: '',
stockQty: 30, lowStockThreshold: 5
};
if (!m.times || !m.times.length) m.times = DEFAULT_TIMES[m.timesPerDay] || ['08:00'];

var modal = showModal(
'<div class="modal-head"><div><h2>' + (editing ? 'تعديل الدوا' : 'دوا جديد') + '</h2>' +
'<p>' + (editing ? 'غيّر أي تفصيلة وهنحدّث الجدول على طول' : 'املأ البيانات مرة واحدة وهنفكرك بكل جرعة') + '</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="إغلاق">' + ICONS.close + '</button></div>' +
'<form id="medForm" class="modal-body" novalidate>' +
'<div class="field"><label for="f-name">اسم الدوا <span class="req">*</span></label>' +
'<div class="ac-wrap">' +
'<input class="input" id="f-name" name="name" type="text" autocomplete="off" placeholder="مثال: أوجمنتين أو Augmentin" value="' + escapeHtml(m.name) + '">' +
'<div class="ac-list" id="acList" role="listbox" aria-label="اقتراحات أسماء الأدوية" hidden></div>' +
'</div>' +
'<p class="field-hint">مش متأكد من الاسم؟ اكتب أول حرفين وهنقترح عليك أسماء أدوية مسجلة في مصر. الاقتراح بيتملى بس لما تدوس عليه.</p>' +
'<p class="field-error" id="err-name" hidden></p></div>' +

'<div class="row-2">' +
'<div class="field"><label for="f-amount">الجرعة</label>' +
'<input class="input" id="f-amount" name="doseAmount" type="number" inputmode="decimal" min="0" step="0.25" placeholder="1" value="' + escapeHtml(m.doseAmount) + '"></div>' +
'<div class="field"><label for="f-unit">الوحدة</label>' +
'<select class="select" id="f-unit" name="doseUnit">' +
UNITS.map(function (u) { return '<option value="' + u + '"' + (m.doseUnit === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') +
'</select></div></div>' +

'<div class="field"><span class="lbl">شكل الدوا</span><div class="form-chips" role="group" aria-label="شكل الدوا">' +
Object.keys(FORM_LABELS).map(function (f) {
return '<button type="button" class="form-chip' + (m.form === f ? ' is-active' : '') + '" data-form="' + f + '" aria-pressed="' + (m.form === f) + '">' +
ICONS[f] + '<span>' + FORM_LABELS[f] + '</span></button>';
}).join('') + '</div></div>' +

'<div class="row-2">' +
'<div class="field"><label for="f-tpd">عدد الجرعات في اليوم</label>' +
'<select class="select" id="f-tpd" name="timesPerDay">' +
[1, 2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (Number(m.timesPerDay) === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') +
'</select></div>' +
'<div class="field"><label for="f-stock">الكمية في العلبة</label>' +
'<input class="input" id="f-stock" name="stockQty" type="number" inputmode="numeric" min="0" step="1" value="' + m.stockQty + '"></div></div>' +

'<div class="field"><span class="lbl">مواعيد الجرعات <span class="req">*</span></span>' +
'<div class="time-inputs" id="f-times"></div><p class="field-error" id="err-times" hidden></p></div>' +

'<div class="row-2">' +
'<div class="field"><label for="f-start">تاريخ البداية</label>' +
'<input class="input" id="f-start" name="startDate" type="date" value="' + escapeHtml(m.startDate) + '"></div>' +
'<div class="field"><label for="f-end">تاريخ النهاية (اختياري)</label>' +
'<input class="input" id="f-end" name="endDate" type="date" value="' + escapeHtml(m.endDate || '') + '"></div></div>' +
'<p class="field-error" id="err-dates" hidden></p>' +

'<div class="row-2">' +
'<div class="field"><label for="f-low">تنبيه المخزون عند</label>' +
'<input class="input" id="f-low" name="lowStockThreshold" type="number" inputmode="numeric" min="0" step="1" value="' + m.lowStockThreshold + '"></div>' +
'<div class="field"><label for="f-notes">ملاحظات (اختياري)</label>' +
'<input class="input" id="f-notes" name="notes" type="text" placeholder="مثال: بعد الأكل" value="' + escapeHtml(m.notes) + '"></div></div>' +

'<div class="field"><label for="f-schedule">نظام الجرعات</label>' +
'<select class="select" id="f-schedule" name="scheduleType">' +
[['daily', 'كل يوم'], ['weekdays', 'أيام محددة في الأسبوع'], ['alternate', 'يوم بعد يوم'], ['prn', 'عند اللزوم (مش بتنبّه)']].map(function (o) {
return '<option value="' + o[0] + '"' + ((m.scheduleType || 'daily') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
}).join('') + '</select></div>' +
'<div class="field" id="f-weekdays-wrap" hidden><span class="lbl">أيام الأسبوع</span>' +
'<div class="weekday-chips" role="group" aria-label="أيام الأسبوع">' +
[['السبت', 6], ['الأحد', 0], ['الاثنين', 1], ['الثلاثاء', 2], ['الأربعاء', 3], ['الخميس', 4], ['الجمعة', 5]].map(function (d) {
var on = (m.weekdays || []).indexOf(d[1]) >= 0;
return '<button type="button" class="weekday-chip' + (on ? ' is-active' : '') + '" data-weekday="' + d[1] + '" aria-pressed="' + on + '">' + d[0] + '</button>';
}).join('') + '</div><p class="field-error" id="err-weekdays" hidden></p></div>' +

'<div class="row-2">' +
'<div class="field"><label for="f-food">علاقة الدوا بالأكل</label>' +
'<select class="select" id="f-food" name="foodRel">' +
[['', 'مش محدد'], ['before', 'قبل الأكل'], ['after', 'بعد الأكل'], ['with', 'مع الأكل'], ['empty', 'على معدة فاضية']].map(function (o) {
return '<option value="' + o[0] + '"' + ((m.foodRel || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
}).join('') + '</select></div>' +
'<div class="field"><label for="f-expiry">تاريخ الصلاحية (اختياري)</label>' +
'<input class="input" id="f-expiry" name="expiryDate" type="date" value="' + escapeHtml(m.expiryDate || '') + '"></div></div>' +

'<div class="field"><span class="lbl">صورة علبة الدوا (اختياري)</span>' +
'<div class="photo-row">' +
'<div class="photo-preview" id="f-photo-preview" data-photo-id="' + escapeHtml(m.photoId || '') + '"></div>' +
'<div class="photo-btns">' +
'<button type="button" class="btn btn-ghost btn-sm" data-action="pick-photo">' + ICONS.upload + ' صوّر العلبة أو اختار صورة</button>' +
'<input type="file" id="f-photo" accept="image/*" capture="environment" hidden>' +
'<span class="field-hint" style="margin:0">بتتحفظ مضغوطة على جهازك بس.</span>' +
'</div></div></div>' +

'<div class="modal-foot">' +
'<button type="button" class="btn btn-ghost" data-close-modal>إلغاء</button>' +
'<button type="submit" class="btn btn-primary">' + (editing ? 'حفظ التعديلات' : 'حفظ الدوا') + '</button>' +
'</div></form>', { label: editing ? 'تعديل الدوا' : 'دوا جديد', onClose: null });

var form = $('#medForm', modal);
setupDrugAutocomplete(modal);
var timesWrap = $('#f-times', modal);
var tpd = $('#f-tpd', modal);
var chosenForm = m.form;
var timeValues = m.times.slice();
var chosenSchedule = m.scheduleType || 'daily';
var weekdaysSel = (m.weekdays || []).slice();
var pendingPhotoBlob = null;
var pendingPhotoId = m.photoId || null;

function renderTimes() {
var n = Number(tpd.value);
while (timeValues.length < n) timeValues.push((DEFAULT_TIMES[n] || ['08:00'])[timeValues.length] || '08:00');
timeValues = timeValues.slice(0, n);
timesWrap.innerHTML = timeValues.map(function (t, i) {
return '<label class="sr-only" for="f-time-' + i + '">موعد الجرعة ' + (i + 1) + '</label>' +
'<input class="input" id="f-time-' + i + '" type="time" data-time-index="' + i + '" value="' + t + '" required>';
}).join('');
$$('input[type=time]', timesWrap).forEach(function (inp) {
inp.addEventListener('input', function () {
timeValues[Number(inp.getAttribute('data-time-index'))] = inp.value;
inp.classList.remove('invalid');
$('#err-times', modal).hidden = true;
});
});
}
renderTimes();

tpd.addEventListener('change', renderTimes);

$$('.form-chip', modal).forEach(function (chip) {
chip.addEventListener('click', function () {
chosenForm = chip.getAttribute('data-form');
$$('.form-chip', modal).forEach(function (c) {
var on = c === chip;
c.classList.toggle('is-active', on);
c.setAttribute('aria-pressed', String(on));
});
});
});

function showErr(id, msg) {
var el = $('#' + id, modal);
if (!el) return;
el.textContent = msg;
el.hidden = false;
}
function clearErrs() {
$$('.field-error', modal).forEach(function (e) { e.hidden = true; e.textContent = ''; });
$$('.invalid', modal).forEach(function (e) { e.classList.remove('invalid'); });
}

var schedSel = $('#f-schedule', modal);
var wdWrap = $('#f-weekdays-wrap', modal);
function syncScheduleUI() {
chosenSchedule = schedSel.value;
wdWrap.hidden = chosenSchedule !== 'weekdays';
var timesField = $('#f-times', modal) ? $('#f-times', modal).closest('.field') : null;
if (timesField) timesField.style.display = chosenSchedule === 'prn' ? 'none' : '';
}
schedSel.addEventListener('change', syncScheduleUI);
syncScheduleUI();
$$('.weekday-chip', modal).forEach(function (b) {
b.addEventListener('click', function () {
var d = Number(b.getAttribute('data-weekday'));
var i = weekdaysSel.indexOf(d);
if (i >= 0) weekdaysSel.splice(i, 1); else weekdaysSel.push(d);
b.classList.toggle('is-active', weekdaysSel.indexOf(d) >= 0);
b.setAttribute('aria-pressed', String(weekdaysSel.indexOf(d) >= 0));
});
});
var photoInput = $('#f-photo', modal);
if (photoInput) photoInput.addEventListener('change', function (e) {
var f = e.target.files && e.target.files[0];
e.target.value = '';
if (!f) return;
compressImage(f, 720, 0.72).then(function (blob) {
pendingPhotoBlob = blob;
pendingPhotoId = 'ph_' + uid();
var prev = $('#f-photo-preview', modal);
if (prev) {
if (prev.dataset.url) URL.revokeObjectURL(prev.dataset.url);
var u = URL.createObjectURL(blob);
prev.dataset.url = u;
prev.style.backgroundImage = 'url("' + u + '")';
prev.classList.add('has-photo');
}
toast('صورة العلبة اتجهزت (' + Math.round(blob.size / 1024) + ' كيلو)', { type: 'success' });
}).catch(function () { toast('مقدرتش أقرا الصورة. جرّب صورة تانية.', { type: 'danger' }); });
});
hydratePhotos(modal);

form.addEventListener('submit', function (e) {
e.preventDefault();
clearErrs();
var name = form.name.value.trim();
var amount = form.doseAmount.value.trim();
var stock = Number(form.stockQty.value);
var low = Number(form.lowStockThreshold.value);
var start = form.startDate.value;
var end = form.endDate.value;
var times = timeValues.slice(0, Number(tpd.value));
var ok = true;

if (!name) { showErr('err-name', 'اكتب اسم الدوا'); $('#f-name', modal).classList.add('invalid'); ok = false; }
if (times.some(function (t) { return !t; })) {
showErr('err-times', 'كل جرعة لازم يكون لها ميعاد');
ok = false;
}
if (times.some(function (t, i) { return times.indexOf(t) !== i; })) {
showErr('err-times', 'في جرعتين بنفس الميعاد. خلي كل جرعة في وقت مختلف.');
ok = false;
}
if (chosenSchedule === 'weekdays' && !weekdaysSel.length) { showErr('err-weekdays', 'اختار يوم واحد على الأقل'); ok = false; }
if (!start) { showErr('err-dates', 'تاريخ البداية مطلوب'); ok = false; }
else if (end && end < start) { showErr('err-dates', 'تاريخ النهاية مينفعش يكون قبل البداية'); $('#f-end', modal).classList.add('invalid'); ok = false; }
if (!(stock >= 0) || !(low >= 0)) {
showErr('err-dates', '');
$('#f-stock', modal).classList.add('invalid');
toast('الكمية لازم تكون صفر أو أكتر', { type: 'danger' });
ok = false;
}
if (!ok) {
var firstBad = modal.querySelector('.invalid, .field-error:not([hidden])');
if (firstBad) firstBad.scrollIntoView({ block: 'center', behavior: 'smooth' });
return;
}

var payload = {
name: name,
doseAmount: amount,
doseUnit: form.doseUnit.value,
form: chosenForm,
timesPerDay: times.length,
times: times.slice().sort(function (a, b) { return minutesOf(a) - minutesOf(b); }),
startDate: start,
endDate: end || null,
notes: form.notes.value.trim(),
stockQty: Math.max(0, Math.round(stock)),
lowStockThreshold: Math.max(0, Math.round(low)),
scheduleType: chosenSchedule,
weekdays: chosenSchedule === 'weekdays' ? weekdaysSel.slice() : [],
anchorDate: chosenSchedule === 'alternate' ? start : null,
foodRel: form.foodRel ? form.foodRel.value : '',
expiryDate: form.expiryDate ? (form.expiryDate.value || null) : null,
photoId: pendingPhotoId
};

var photoSave = pendingPhotoBlob ? idbPutStore('photos', pendingPhotoId, { blob: pendingPhotoBlob, addedAt: new Date().toISOString() }).catch(function () {}) : Promise.resolve();
photoSave.then(function () {});
var isNew = !editing;
if (editing) {
Object.keys(payload).forEach(function (k) { editing[k] = payload[k]; });
editing = normalizeMedicine(editing);
var idx = state.medicines.findIndex(function (x) { return x.id === editing.id; });
if (idx >= 0) state.medicines[idx] = editing;
} else {
var created = normalizeMedicine(Object.assign({ id: uid(), createdAt: new Date().toISOString(), active: true }, payload));
state.medicines.push(created);
}
save();
closeModal();
toast(isNew ? 'تمت إضافة ' + name : 'تم حفظ التعديلات', { type: 'success' });
renderAll();
if (isNew && 'Notification' in window && Notification.permission === 'default') {
setTimeout(function () { askNotifications('first-dose'); }, 500);
}
});
}

/* ---------------- refill / correct / delete ---------------- */
function openRefill(medId) {
var med = getMed(medId);
if (!med) return;
var modal = showModal(
'<div class="modal-head"><div><h2>تعبئة مخزون ' + escapeHtml(med.name) + '</h2>' +
'<p>المخزون الحالي: ' + med.stockQty + ' ' + escapeHtml(med.doseUnit) + '</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="إغلاق">' + ICONS.close + '</button></div>' +
'<form id="refillForm" class="modal-body">' +
'<div class="field"><label for="f-add">الكمية اللي هتضيفها</label>' +
'<input class="input" id="f-add" type="number" inputmode="numeric" min="1" step="1" value="' + Math.max(med.lowStockThreshold * 3, 10) + '"></div>' +
'<div class="modal-foot"><button type="button" class="btn btn-ghost" data-close-modal>إلغاء</button>' +
'<button type="submit" class="btn btn-primary">أضف للمخزون</button></div></form>',
{ label: 'تعبئة المخزون' });

$('#refillForm', modal).addEventListener('submit', function (e) {
e.preventDefault();
var add = Math.round(Number($('#f-add', modal).value));
if (!(add > 0)) { toast('اكتب كمية أكبر من صفر', { type: 'danger' }); return; }
med.stockQty += add;
save();
closeModal();
toast('اتضاف ' + add + ' ' + med.doseUnit + ' لمخزون ' + med.name, { type: 'success' });
renderAll();
});
}

function openCorrect(key) {
var dose = parseDoseKey(key);
if (!dose.med) return;
var current = getLog(dose);
var cur = current ? current.status : 'pending';
var modal = showModal(
'<div class="modal-head"><div><h2>تصحيح الجرعة</h2>' +
'<p>' + escapeHtml(dose.med.name) + ' — ' + fmtTime(dose.time) + ' — ' + fmtFullDate(dose.date) + '</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="إغلاق">' + ICONS.close + '</button></div>' +
'<form id="corrForm" class="modal-body">' +
'<div class="field"><span class="lbl">حالة الجرعة</span>' +
'<div class="stack">' +
['taken|اتاخدت', 'missed|فاتت', 'pending|لسه منتظرة'].map(function (p) {
var v = p.split('|')[0];
return '<label class="setting-row" style="border:1px solid var(--line);border-radius:12px;padding:12px;cursor:pointer">' +
'<input type="radio" name="status" value="' + v + '"' + (cur === v ? ' checked' : '') + ' style="width:20px;height:20px;accent-color:var(--emerald)">' +
'<span class="txt"><strong>' + p.split('|')[1] + '</strong></span></label>';
}).join('') + '</div></div>' +
'<div class="modal-foot"><button type="button" class="btn btn-ghost" data-close-modal>إلغاء</button>' +
'<button type="submit" class="btn btn-primary">حفظ التصحيح</button></div></form>',
{ label: 'تصحيح الجرعة' });

$('#corrForm', modal).addEventListener('submit', function (e) {
e.preventDefault();
var picked = modal.querySelector('input[name=status]:checked');
if (!picked) return;
setDoseStatus(dose, picked.value === 'pending' ? null : picked.value);
closeModal();
toast('اتحدثت حالة الجرعة', { type: 'success' });
renderAll();
});
}

function deleteMedicine(medId) {
var med = getMed(medId);
if (!med) return;
confirmDialog({
title: 'حذف ' + med.name + '؟',
message: 'هيتحذف الدوا وكل سجل الجرعات بتاعه. الخطوة دي مينفعش ترجع.',
confirmLabel: 'احذف نهائي',
danger: true
}).then(function (ok) {
if (!ok) return;
var removedMed = med;
var removedLogs = state.logs.filter(function (l) { return l.medicineId === medId; });
state.medicines = state.medicines.filter(function (m) { return m.id !== medId; });
state.logs = state.logs.filter(function (l) { return l.medicineId !== medId; });
save();
renderAll();
toast('اتحذف ' + med.name, {
type: 'success', duration: 10000, actionLabel: 'تراجع',
onAction: function () {
state.medicines.push(removedMed);
state.logs = state.logs.concat(removedLogs);
save();
renderAll();
toast('رجّعنا ' + removedMed.name, { type: 'success' });
}
});
});
}

/* ---------------- dose actions ---------------- */
function markDose(key, status) {
var dose = todayDoseMap[key] || parseDoseKey(key);
if (!dose || !dose.medicineId) return;
var prev = setDoseStatus(dose, status);
var med = getMed(dose.medicineId);
renderAll();

var msg = status === 'taken' ? 'تمام، اتسجلت ' + (med ? med.name : 'الجرعة') : 'اتسجل إن الجرعة فاتت';
toast(msg, {
type: status === 'taken' ? 'success' : undefined,
duration: 10000,
actionLabel: 'تراجع',
onAction: function () {
setDoseStatus(dose, prev ? prev.status : null);
renderAll();
toast('رجعت الحالة زي ما كانت');
}
});

if (status === 'taken' && med) {
if (med.stockQty === 0) {
setTimeout(function () {
toast('مخزون ' + med.name + ' خلص. متنساش تجيب علبة جديدة.', { type: 'danger', duration: 6000 });
}, 700);
} else if (isLowStock(med)) {
setTimeout(function () {
toast('مخزون ' + med.name + ' قرب يخلص (' + med.stockQty + ' فاضل).', { type: 'danger', duration: 5000 });
}, 700);
}
}
}

/* ---------------- HISTORY ---------------- */
var historyUI = { days: 7 };

function renderHistory() {
var body = $('#historyBody');
var now = new Date();
var days = historyUI.days;
var from = addDays(todayKey(), -(days - 1));
var doses = dosesInRange(from, todayKey());
var overall = adherenceFor(doses, now);
var streak = computeStreak();

var html = '';
html += '<div class="seg" role="group" aria-label="مدة العرض">' +
'<button type="button" data-days="7" class="' + (days === 7 ? 'is-active' : '') + '">آخر 7 أيام</button>' +
'<button type="button" data-days="30" class="' + (days === 30 ? 'is-active' : '') + '">آخر 30 يوم</button>' +
'</div>';

if (!state.medicines.length) {
body.innerHTML = html + emptyState('chartEmpty', 'مفيش بيانات لسه',
'لما تبدأ تسجل جرعاتك، هتلاقي هنا نسبة الالتزام والرسم البياني والسجل الكامل.',
'<button type="button" class="btn btn-primary" data-action="add-medicine">' + ICONS.plus + ' أضف دوا</button>');
return;
}

html += '<div class="card"><div class="adherence-hero">' +
'<div><div class="adherence-num ' + adherenceClass(overall.pct) + '">' + (overall.pct == null ? '—' : overall.pct + '%') + '</div>' +
'<div class="adherence-label">الالتزام في آخر ' + days + ' يوم — ' + overall.taken + ' من ' + doseWord(overall.due) + ' مستحقة</div></div>' +
'<span class="badge ' + (overall.pct == null ? 'badge-muted' : overall.pct >= 90 ? 'badge-taken' : overall.pct >= 70 ? 'badge-low' : 'badge-missed') + '">' +
(overall.pct == null ? 'لسه' : overall.pct >= 90 ? 'ممتاز' : overall.pct >= 70 ? 'كويس' : 'محتاج متابعة') + '</span></div>' +
chartHtml(days, now) +
'<div class="chart-legend"><span><i class="legend-dot" style="background:var(--success)"></i> اتاخدت</span>' +
'<span><i class="legend-dot" style="background:var(--danger)"></i> فاتت</span></div></div>';

html += '<div class="card streak-card"><div class="streak-flame" aria-hidden="true">' + ICONS.flame + '</div>' +
'<div><div class="streak-num">' + streak + ' يوم</div><div class="muted small">' +
(streak ? 'متواصلين من غير جرعة فايتة' : 'ابدأ سلسلة النهاردة — خد جرعاتك كلها') + '</div></div></div>';

html += '<div class="card"><div class="card-title"><h3>الالتزام لكل دوا</h3><span class="muted small">آخر ' + days + ' يوم</span></div>' +
state.medicines.map(function (m) {
var a = medAdherence(m, days, now);
var cls = adherenceColorClass(a.pct);
return '<div style="margin-bottom:14px"><div class="stock-top"><span>' + escapeHtml(m.name) + '</span><b>' + (a.pct == null ? '—' : a.pct + '%') + '</b></div>' +
'<div class="mini-bar ' + cls + '" style="width:100%;height:8px"><i style="width:' + (a.pct || 0) + '%"></i></div>' +
'<div class="muted tiny" style="margin-top:4px">' + a.taken + ' من ' + a.due + ' جرعة</div></div>';
}).join('') + '</div>';

var logDays = [];
var k = todayKey();
for (var i = 0; i < days; i++) {
var entries = state.logs.filter(function (l) { return l.date === k; });
if (entries.length) logDays.push({ date: k, entries: entries });
k = addDays(k, -1);
}

html += '<div class="card"><div class="card-title"><h3>سجل الجرعات</h3>' +
(logDays.length ? '<span class="muted small">' + state.logs.length + ' تسجيل</span>' : '') + '</div>';
if (!logDays.length) {
html += '<p class="muted small">لسه مفيش جرعات متسجلة في الفترة دي. سجل جرعاتك من تبويب النهاردة.</p>';
} else {
logDays.forEach(function (day) {
html += '<div class="log-day"><h3>' + fmtFullDate(day.date) + '</h3>';
day.entries.slice().sort(function (a, b) { return minutesOf(b.time) - minutesOf(a.time); }).forEach(function (l) {
var med = getMed(l.medicineId);
if (!med) return;
var key = l.date + '|' + l.medicineId + '|' + l.time;
html += '<div class="log-item"><span class="time">' + fmtTime(l.time) + '</span>' +
'<span class="nm">' + escapeHtml(med.name) + '</span>' + statusBadge(l.status) +
'<button type="button" class="btn btn-ghost" data-dose-edit="' + key + '">تصحيح</button></div>';
});
html += '</div>';
});
}
html += '</div>';

body.innerHTML = html + prnSectionHtml();
hydratePhotos(body);
animateAdherence();
}

function chartHtml(days, now) {
var cols = [];
var max = 1;
var k = addDays(todayKey(), -(days - 1));
for (var i = 0; i < days; i++) {
var doses = dosesForDate(k).filter(function (d) { return doseDate(d.date, d.time) <= now; });
var taken = 0, missed = 0;
doses.forEach(function (d) {
var st = doseStatus(d, now);
if (st === 'taken') taken++;
else if (st === 'missed' || st === 'overdue') missed++;
});
cols.push({ key: k, taken: taken, missed: missed, total: taken + missed });
max = Math.max(max, taken + missed);
k = addDays(k, 1);
}
var bars = cols.map(function (c, idx) {
var h = c.total ? Math.round((c.total / max) * 100) : 0;
var takenH = c.total ? Math.round((c.taken / c.total) * 100) : 0;
var missedH = c.total ? 100 - takenH : 0;
var label = days === 7 ? fmtShortDate(c.key) : (idx % 5 === 0 || idx === cols.length - 1 ? String(parseDateKey(c.key).getDate()) : '');
return '<div class="chart-col" title="' + fmtFullDate(c.key) + ': ' + c.taken + ' اتاخدت، ' + c.missed + ' فاتت">' +
'<div class="chart-bars' + (c.total ? '' : ' empty') + '" style="height:' + Math.max(h, 3) + '%">' +
(c.total ? '<i class="b-missed" style="height:' + missedH + '%"></i><i class="b-taken" style="height:' + takenH + '%"></i>' : '') +
'</div><span class="chart-day">' + label + '</span></div>';
}).join('');
return '<div class="chart" role="img" aria-label="رسم بياني للجرعات المتاخدة والفايتة في آخر ' + days + ' يوم">' + bars + '</div>';
}

var TONE_IDS = ['chime', 'bell', 'alarm', 'marimba', 'pulse', 'custom'];
var TONES = [
{ id: 'chime', name: 'جرس هادئ', desc: 'نغمة ناعمة من درجتين' },
{ id: 'bell', name: 'رنين', desc: 'رنة واضحة بتفضل في الودان' },
{ id: 'alarm', name: 'تنبيه قوي', desc: 'بيبات حادة تنبّهك في أي مكان' },
{ id: 'marimba', name: 'نغمة خشبية', desc: 'أربع نغمات صاعدة لطيفة' },
{ id: 'pulse', name: 'نبض', desc: 'نبضتين غميقين' }
];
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
try { localStorage.setItem(NOTIF_STORE, JSON.stringify(notifiedKeys)); } catch (e) {}
}


var EX = window.DAWExtra({
$: $, $$: $$, escapeHtml: escapeHtml, clamp: clamp, num: num, toast: toast, save: save,
ICONS: ICONS,
renderSettings: function () { return renderSettings(); },
getState: function () { return state; },
getActiveTab: function () { return activeTab; },
notificationsSupported: notificationsSupported,
getMed: function (id) { return getMed(id); },
fmtTime: fmtTime, pad2: pad2,
scheduleLabel: function (m) { return scheduleLabel(m); }
});
function playAlertTone(o) { return EX.playAlertTone(o); }
function saveCustomTone(f) { return EX.saveCustomTone(f); }
function setupDrugAutocomplete(r) { return EX.setupDrugAutocomplete(r); }
function hydratePhotos(r) { return EX.hydratePhotos(r); }
function compressImage(f, m, q) { return EX.compressImage(f, m, q); }
function idbPutStore(st, k, v) { return EX.idbPutStore(st, k, v); }
function idbGetStore(st, k) { return EX.idbGetStore(st, k); }
function idbDel(k) { return EX.idbDel(k); }
function applyElderly() { return EX.applyElderly(); }
function speakText(t) { return EX.speakText(t); }
function speakDose(d) { return EX.speakDose(d); }
function speakSummary() { return EX.speakSummary(); }
function speechSupported() { return EX.speechSupported(); }
function loadVoices() { return EX.loadVoices(); }
function unlockAudio() { return EX.unlockAudio(); }

/* ---------------- SETTINGS ---------------- */
function renderSettings() {
var body = $('#settingsBody');
var s = state.settings;
var notifPerm = ('Notification' in window) ? Notification.permission : 'unsupported';

var html = '';
html += '<div class="settings-group"><h2>التفضيلات</h2><div class="card">' +
settingSwitch('set-theme', 'الوضع الليلي', 'خلفية داكنة مريحة للعين بالليل', s.theme === 'dark') +
settingSwitch('set-sound', 'صوت التنبيه', 'نغمة قصيرة مع كل تنبيه جرعة', s.sound) +
settingSwitch('set-elderly', 'وضع كبار السن', 'خط وأزرار أكبر لكل الشاشات', s.elderly) +
settingSwitch('set-speak', 'نطق اسم الدوا والجرعة', speechSupported() ? 'بيقرأ التنبيه بصوت عربي عند ميعاد الجرعة' : 'المتصفح ده مش بيدعم النطق', s.speak) +
settingSwitch('set-notif', 'إشعارات الجرعات', notifPerm === 'granted' ? 'مفعّلة — هيوصلك تنبيه في ميعاد كل جرعة' : notifPerm === 'denied' ? 'مقفولة من المتصفح — فعّلها من إعدادات الموقع' : 'محتاجة إذن من المتصفح', s.notifications) +
'<div class="setting-row" style="border-bottom:0;padding-bottom:6px"><span class="txt"><strong>حجم الخط</strong><span>كبّر الكلام لو محتاج تقراه أوضح</span></span></div>' +
'<div class="fontsize-seg" role="group" aria-label="حجم الخط">' +
[['normal', 'عادي', 1], ['large', 'كبير', 1.12], ['xlarge', 'كبير جدًا', 1.25]].map(function (f) {
return '<button type="button" data-font="' + f[0] + '" data-scale="' + f[2] + '" class="' + (Math.abs(Number(s.fontScale) - f[2]) < 0.01 ? 'is-active' : '') + '" aria-pressed="' + (Math.abs(Number(s.fontScale) - f[2]) < 0.01) + '">' + f[1] + '</button>';
}).join('') + '</div>' +
'</div></div>';

var vol = Math.round(clamp(num(s.volume, 0.8), 0, 1) * 100);
var toneId = s.toneId || 'chime';
html += '<div class="settings-group"><h2>نغمة التنبيه</h2><div class="card">' +
'<p class="muted small" style="margin-bottom:10px">اختار الصوت اللي ينبهك وظبط علوّه. النغمة بتشتغل والتطبيق مفتوح أو مثبت على الشاشة.</p>' +
'<div class="tone-list" role="radiogroup" aria-label="نغمة التنبيه">' +
TONES.map(function (t) {
var on = toneId === t.id;
return '<button type="button" class="tone-opt' + (on ? ' is-active' : '') + '" role="radio" aria-checked="' + on + '" data-tone="' + t.id + '">' +
'<span class="tone-ic">' + ICONS.sound + '</span>' +
'<span class="tone-txt"><strong>' + escapeHtml(t.name) + '</strong><small>' + escapeHtml(t.desc) + '</small></span>' +
'<span class="tone-check">' + (on ? ICONS.check : '') + '</span></button>';
}).join('') +
'<button type="button" class="tone-opt' + (toneId === 'custom' ? ' is-active' : '') + '" role="radio" aria-checked="' + (toneId === 'custom') + '" data-tone="custom">' +
'<span class="tone-ic">' + ICONS.upload + '</span>' +
'<span class="tone-txt"><strong>ملف من الموبايل</strong><small>' + (s.customToneName ? escapeHtml(s.customToneName) : 'اختار أي ملف صوتي: MP3 / M4A / WAV') + '</small></span>' +
'<span class="tone-check">' + (toneId === 'custom' ? ICONS.check : '') + '</span></button>' +
'</div>' +
'<input type="file" id="toneFile" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac" hidden>' +
'<div class="tone-actions">' +
'<button type="button" class="btn btn-ghost btn-sm" data-action="pick-tone">' + ICONS.upload + ' ' + (s.customToneName ? 'غيّر الملف' : 'اختار ملف صوتي') + '</button>' +
(s.customToneName ? '<button type="button" class="btn btn-danger-ghost btn-sm" data-action="remove-tone">' + ICONS.trash + ' امسح الملف</button>' : '') +
'</div>' +
'<div class="vol-row"><span class="vol-lbl">علو الصوت</span><span class="vol-val" id="volVal">' + vol + '%</span></div>' +
'<input type="range" id="volRange" class="vol-range" min="0" max="100" step="5" value="' + vol + '" aria-label="علو صوت التنبيه">' +
'<div class="tone-actions" style="margin-top:12px">' +
'<button type="button" class="btn btn-primary btn-block" data-action="preview-tone">' + ICONS.sound + ' جرّب النغمة</button>' +
'</div>' +
'<div class="tone-actions" style="margin-top:8px">' +
'<button type="button" class="btn btn-ghost btn-block" data-action="test-notif">' + ICONS.clock + ' جرّب تنبيه كامل دلوقتي</button>' +
'</div>' +
'<p class="field-hint">النغمة بتشتغل والتطبيق مفتوح (أو مثبت على الشاشة). صوت إشعار النظام نفسه بيتظبط من إعدادات الموبايل، مش من التطبيق. ولو نقلت بياناتك لموبايل جديد، هتختار ملفك الصوتي تاني لأنه محفوظ على الجهاز ده بس.</p>' +
'</div></div>';

var standalone = false;
try { standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
html += '<div class="settings-group"><h2>تثبيت التطبيق</h2><div class="card install-card">' +
'<div style="flex:1;min-width:0"><strong style="display:block;font-size:.96rem">حطه على الشاشة الرئيسية</strong>' +
'<span class="muted small">يفتح زي أي تطبيق، ويشتغل من غير إنترنت.</span></div>' +
(standalone ? '<span class="badge badge-taken">مثبت</span>' :
deferredPrompt ? '<button type="button" class="btn btn-primary btn-sm" data-action="install">ثبّت</button>' :
'<span class="badge badge-muted">من قائمة المتصفح</span>') +
'</div></div>';

html += '<div class="settings-group"><h2>النقل لموبايل جديد</h2><div class="card">' +
'<p class="muted small" style="margin-bottom:10px">غيّرت الموبايل؟ انقل كل حاجة — الأدوية والسجل والإعدادات — بضغطة واحدة.</p>' +
'<button type="button" class="btn btn-primary btn-block" data-action="transfer">' + ICONS.shield + ' انقل بياناتي</button>' +
'<p class="field-hint">بتفتح مشاركة الملف (واتساب/درايف) أو كود تنقله وتلصقه على الموبايل الجديد.</p></div></div>';

html += '<div class="settings-group"><h2>النسخ الاحتياطي</h2><div class="card">' +
'<div class="stack">' +
'<button type="button" class="btn btn-soft" data-action="export">' + ICONS.download + ' تصدير البيانات (JSON)</button>' +
'<button type="button" class="btn btn-ghost" data-action="import">' + ICONS.upload + ' استيراد نسخة احتياطية</button>' +
'<input type="file" id="importFile" accept="application/json,.json" hidden>' +
'<button type="button" class="btn btn-ghost" data-action="export-csv">' + ICONS.download + ' تصدير السجل (CSV) للدكتور</button>' +
'<button type="button" class="btn btn-ghost" data-action="print">' + ICONS.upload + ' اطبع جدول الأدوية</button>' +
'</div>' +
'<p class="field-hint">الملف فيه كل الأدوية والسجل. احتفظ بيه في مكان آمن، وتقدر ترجّع بيه بياناتك على أي جهاز.</p>' +
backupNoteHtml() + '</div></div>';

html += '<div class="settings-group"><h2>بيانات تجريبية</h2><div class="card">' +
(state.medicines.some(function (m) { return m.demo; })
? '<button type="button" class="btn btn-danger-ghost btn-block" data-action="clear-sample">' + ICONS.trash + ' امسح البيانات التجريبية</button>' +
'<p class="field-hint">البيانات التجريبية متميزة إنها محذوفة بضغطة واحدة من غير ما تلمس أدويتك الحقيقية.</p>'
: '<button type="button" class="btn btn-ghost btn-block" data-action="load-sample">' + ICONS.sparkle + ' حمّل أدوية تجريبية للتجربة</button>' +
'<p class="field-hint">3 أدوية بمواعيد وسجل أسبوع، عشان تشوف التطبيق شغال. تقدر تمسحها في أي وقت.</p>') +
'</div></div>';

var waSchedule = 'جدول أدويتي:\n' + (state.medicines.length
? state.medicines.map(function (m) { return '• ' + m.name + ' — ' + medDoseText(m) + ' — ' + m.times.map(fmtTime).join(' / '); }).join('\n')
: 'لسه مفيش أدوية مسجلة.');
html += '<div class="settings-group"><h2>مشاركة</h2><div class="card">' +
'<a class="btn btn-ghost btn-block" href="https://wa.me/?text=' + encodeURIComponent(waSchedule) + '" target="_blank" rel="noopener">' + ICONS.whatsapp + ' ابعت جدول الأدوية على واتساب</a>' +
'<p class="field-hint">بيفتح واتساب برسالة جاهزة، وانت تختار الشخص. التطبيق نفسه مش بيبعت حاجة ولا بيكلم أي سيرفر.</p></div></div>';

html += '<div class="settings-group"><h2>منطقة الخطر</h2><div class="card">' +
'<button type="button" class="btn btn-danger-ghost btn-block" data-action="delete-all">' + ICONS.trash + ' حذف كل البيانات</button>' +
'</div></div>';

html += '<div class="settings-group"><h2>عن التطبيق</h2><div class="card">' +
'<div class="about"><strong>دوائي</strong> — نسخة ' + APP_VERSION + '<br>' +
'تطبيق تذكير أدوية بسيط: جدول جرعات، تنبيهات، متابعة التزام، ونسخة احتياطية. كل البيانات محفوظة على جهازك في متصفحك بس، ومفيش حسابات ولا سيرفرات ولا تتبع.</div>' +
'<div class="credit">فكرة وإشراف: كريم عماد</div>' +
'<a class="btn btn-ghost btn-block" style="margin-top:10px" href="https://wa.me/' + SUPPORT_WA + '?text=' + encodeURIComponent('مرحباً، عندي سؤال/مشكلة في تطبيق دوائي') + '" target="_blank" rel="noopener">' + ICONS.whatsapp + ' للدعم والمشاكل: تواصل واتساب</a>' +
'<div class="disclaimer"><b>تنبيه طبي:</b> هذا التطبيق للتذكير فقط ولا يغني عن استشارة الطبيب أو الصيدلي.</div>' +
'<p class="field-hint" style="margin-top:10px">الإشعارات بتشتغل والتطبيق مفتوح في المتصفح (أو في الخلفية). لو قفلته خالص، مش هيجيلك تنبيه لحد ما تفتحه تاني.</p>' +
'</div></div>';

body.innerHTML = html;

$$('.fontsize-seg button').forEach(function (b) {
b.addEventListener('click', function () {
state.settings.fontScale = Number(b.getAttribute('data-scale'));
save();
applyFontScale();
renderSettings();
toast('حجم الخط اتغير', { type: 'success' });
});
});
$('#set-theme').addEventListener('change', function (e) { setTheme(e.target.checked ? 'dark' : 'light'); });
$('#set-elderly').addEventListener('change', function (e) {
state.settings.elderly = e.target.checked; save(); applyElderly();
toast(state.settings.elderly ? 'وضع كبار السن اتفعّل' : 'وضع كبار السن اتقفل', { type: 'success' });
});
$('#set-speak').addEventListener('change', function (e) {
state.settings.speak = e.target.checked; save();
if (state.settings.speak) {
var ok = speakText('تم تفعيل النطق. هنقرا اسم الدوا والجرعة عند كل تنبيه.');
if (!ok) toast('النطق مش متاح على الجهاز ده.', { type: 'danger' });
} else { try { window.speechSynthesis.cancel(); } catch (err) {} }
toast(state.settings.speak ? 'النطق اتفعّل' : 'النطق اتقفل');
});
$('#set-sound').addEventListener('change', function (e) {
state.settings.sound = e.target.checked; save(); toast(state.settings.sound ? 'صوت التنبيه اتفتح' : 'صوت التنبيه اتقفل');
});
$('#set-notif').addEventListener('change', function (e) {
var on = e.target.checked;
state.settings.notifications = on;
save();
if (on) askNotifications('settings'); else toast('إشعارات الجرعات اتقفلت');
renderNotifBanner();
});
$$('.tone-opt').forEach(function (b) {
b.addEventListener('click', function () {
var id = b.getAttribute('data-tone');
if (id === 'custom' && !state.settings.customToneName) {
var picker = $('#toneFile');
if (picker) picker.click();
return;
}
state.settings.toneId = id;
save();
renderSettings();
playAlertTone({ force: true });
toast(id === 'custom' ? 'هتستخدم ملفك الصوتي في التنبيه' : 'نغمة التنبيه اتغيرت', { type: 'success' });
});
});
var volRange = $('#volRange');
if (volRange) {
volRange.addEventListener('input', function () {
var lbl = $('#volVal');
if (lbl) lbl.textContent = volRange.value + '%';
});
volRange.addEventListener('change', function () {
state.settings.volume = clamp(Number(volRange.value) / 100, 0, 1);
save();
var lbl = $('#volVal');
if (lbl) lbl.textContent = volRange.value + '%';
playAlertTone({ force: true });
});
}
var toneFile = $('#toneFile');
if (toneFile) toneFile.addEventListener('change', function (e) {
var f = e.target.files && e.target.files[0];
if (f) saveCustomTone(f);
e.target.value = '';
});
$('#importFile').addEventListener('change', function (e) {
var f = e.target.files && e.target.files[0];
if (f) importFile(f);
e.target.value = '';
});
}

function settingSwitch(id, title, sub, checked) {
return '<div class="setting-row"><span class="txt"><strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(sub) + '</span></span>' +
'<span class="switch"><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + ' aria-label="' + escapeHtml(title) + '">' +
'<span class="track"></span><span class="thumb"></span></span></div>';
}

/* ---------------- theme ---------------- */
function setTheme(theme) {
state.settings.theme = theme === 'dark' ? 'dark' : 'light';
document.documentElement.setAttribute('data-theme', state.settings.theme);
var meta = document.querySelector('meta[name="theme-color"]');
if (meta) meta.setAttribute('content', state.settings.theme === 'dark' ? '#0F1A15' : '#0B6B4F');
var toggle = $('#themeToggle');
if (toggle) toggle.setAttribute('aria-pressed', String(state.settings.theme === 'dark'));
save();
}

/* ---------------- notifications ---------------- */
var notifiedKeys = loadNotified();

function notificationsSupported() { return 'Notification' in window; }

function renderNotifBanner() {
var banner = $('#notifBanner');
if (!banner) return;
var denied = notificationsSupported() && Notification.permission === 'denied';
banner.hidden = !(denied && state.settings.notifications);
}

function showNotifExplainer() {
var modal = showModal(
'<div class="modal-head"><div><h2>فعّل إشعارات الجرعات</h2>' +
'<p>عشان يوصلك تنبيه باسم الدوا والجرعة في ميعادها، التطبيق محتاج إذن الإشعارات من المتصفح.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="إغلاق">' + ICONS.close + '</button></div>' +
'<div class="modal-body"><div class="card" style="background:var(--emerald-tint);border-color:transparent">' +
'<div class="about" style="color:var(--text)">' + ICONS.bell.replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-3px;margin-inline-end:6px"') +
'الإشعارات بتشتغل والتطبيق مفتوح أو في الخلفية. مفيش أي بيانات بتطلع من جهازك، الإشعار بيتولد محليًا.</div></div></div>' +
'<div class="modal-foot"><button type="button" class="btn btn-ghost" data-close-modal>مش دلوقتي</button>' +
'<button type="button" class="btn btn-primary" id="grantNotif">فعّل الإشعارات</button></div>', { label: 'إشعارات الجرعات' });

$('#grantNotif', modal).addEventListener('click', function () {
closeModal();
requestNotifPermission();
});
}

function requestNotifPermission() {
if (!notificationsSupported()) {
toast('المتصفح ده مش بيدعم الإشعارات. التنبيهات هتظهر جوه التطبيق بس.', { type: 'danger', duration: 6000 });
return Promise.resolve('unsupported');
}
if (Notification.permission === 'granted') {
state.settings.notifications = true;
save();
renderNotifBanner();
toast('الإشعارات شغالة', { type: 'success' });
return Promise.resolve('granted');
}
if (Notification.permission === 'denied') {
renderNotifBanner();
toast('الإشعارات مقفولة من إعدادات المتصفح. افتح إعدادات الموقع ← إشعارات ← السماح.', { type: 'danger', duration: 7000 });
return Promise.resolve('denied');
}
return Notification.requestPermission().then(function (res) {
state.settings.notifications = res === 'granted';
save();
renderNotifBanner();
renderSettings();
if (res === 'granted') toast('تمام، هنفكرك في ميعاد كل جرعة', { type: 'success' });
else toast('مفيش إشعارات. التنبيه هيفضل يظهر جوه التطبيق.', { type: 'danger', duration: 6000 });
return res;
}).catch(function () { return 'default'; });
}

function askNotifications() {
if (!notificationsSupported()) {
toast('المتصفح ده مش بيدعم الإشعارات. التنبيهات هتظهر جوه التطبيق بس.', { type: 'danger', duration: 6000 });
return;
}
if (Notification.permission === 'granted') {
state.settings.notifications = true; save(); renderNotifBanner(); return;
}
if (Notification.permission === 'denied') {
renderNotifBanner();
toast('الإشعارات مقفولة من إعدادات المتصفح.', { type: 'danger', duration: 6000 });
return;
}
showNotifExplainer();
}

function showSystemNotification(title, options) {
function fallback() {
try { if (notificationsSupported()) new Notification(title, options); } catch (e) {}
}
try {
if (navigator.serviceWorker && navigator.serviceWorker.ready) {
var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 2500); });
Promise.race([navigator.serviceWorker.ready, timeout]).then(function (reg) {
if (reg && reg.showNotification) {
try { reg.showNotification(title, options); } catch (e) { fallback(); }
} else fallback();
}).catch(fallback);
} else fallback();
} catch (e) { fallback(); }
}

function fireDoseNotification(dose, opts) {
opts = opts || {};
var med = dose.med || getMed(dose.medicineId);
if (!med && !opts.test) return;
var name = opts.test ? 'دوا تجريبي' : med.name;
var title = 'وقت دوا ' + name;
var body = opts.test
? 'ده تنبيه تجريبي — كده شكل التنبيه والنغمة اللي هتوصلك في ميعاد كل جرعة.'
: ((med.doseAmount ? med.doseAmount + ' ' + med.doseUnit + ' — ' : '') + 'الجرعة الساعة ' + fmtTime(dose.time));
var options = {
body: body,
icon: './icon.svg',
badge: './icon.svg',
tag: 'dose-' + (dose.key || 'test'),
dir: 'rtl',
lang: 'ar',
renotify: true,
data: { url: './', key: dose.key || 'test' }
};
playAlertTone({ repeats: 2 });
if (state.settings.speak && !opts.test) speakDose(dose);
showSystemNotification(title, options);
toast('وقت دوا ' + name, {
duration: 12000,
actionLabel: opts.test ? '' : 'خدتها',
onAction: function () { if (!opts.test) markDose(dose.key, 'taken'); }
});
}

function testNotification() {
function run() {
if (notificationsSupported() && Notification.permission === 'granted') {
fireDoseNotification({ key: 'test', medicineId: null, time: '00:00' }, { test: true });
} else {
playAlertTone({ force: true, repeats: 2 });
toast('الإشعارات مش مفعّلة من المتصفح — النغمة اشتغلت، بس محتاجين إذن الإشعارات.', { type: 'danger', duration: 7000 });
renderNotifBanner();
}
}
if (!notificationsSupported() || Notification.permission === 'granted') { run(); return; }
requestNotifPermission().then(run);
}

function checkDoseNotifications() {
if (!state.settings.notifications) return;
var snoozes = state.snoozes || {};
var nowMs = Date.now();
var snoozeChanged = false;
Object.keys(snoozes).forEach(function (k) {
if (nowMs - snoozes[k] > 36 * 3600 * 1000) { delete snoozes[k]; snoozeChanged = true; return; }
if (snoozes[k] <= nowMs) {
var dose = parseDoseKey(k);
if (dose.med && !getLog(dose)) fireDoseNotification(dose);
delete snoozes[k];
snoozeChanged = true;
}
});
if (snoozeChanged) { save(); if (activeTab === 'today') renderToday(); }
if (!notificationsSupported() || Notification.permission !== 'granted') return;
var now = new Date();
var key = todayKey();
var days = [key];
if (now.getHours() === 0 && now.getMinutes() <= 45) days.push(addDays(key, -1));
var changed = false;
days.forEach(function (day) {
dosesForDate(day).forEach(function (dose) {
var when = doseDate(dose.date, dose.time).getTime();
var diff = now.getTime() - when;
if (diff < 0 || diff > CATCHUP_MS) return;
if (notifiedKeys[dose.key]) return;
if (getLog(dose)) return;
notifiedKeys[dose.key] = now.getTime();
changed = true;
fireDoseNotification(dose);
});
});
if (changed) saveNotified();
}

/* ---------------- backup ---------------- */
function buildBackupPayload() {
return {
app: 'dawaei-medicine-reminder',
appVersion: APP_VERSION,
schemaVersion: SCHEMA_VERSION,
exportedAt: new Date().toISOString(),
medicines: state.medicines,
logs: state.logs,
settings: state.settings
};
}

function markBackupDone() {
state.lastBackupAt = new Date().toISOString();
save();
if (activeTab === 'settings') renderSettings();
}

function downloadJson(json, filename) {
var blob = new Blob([json], { type: 'application/json' });
var url = URL.createObjectURL(blob);
var a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
}

function exportData() {
try {
downloadJson(JSON.stringify(buildBackupPayload(), null, 2), 'dawaei-backup-' + todayKey() + '.json');
markBackupDone();
toast('اتعمل ملف النسخة الاحتياطية', { type: 'success' });
} catch (e) {
toast('مقدرتش أعمل الملف على المتصفح ده', { type: 'danger' });
}
}

function shareBackup() {
var json = JSON.stringify(buildBackupPayload(), null, 2);
var name = 'dawaei-backup-' + todayKey() + '.json';
var shared = false;
try {
if (navigator.share && window.File) {
var file = new File([json], name, { type: 'application/json' });
if (!navigator.canShare || navigator.canShare({ files: [file] })) {
shared = true;
navigator.share({
files: [file],
title: 'نسخة احتياطية — دوائي',
text: 'نسخة احتياطية من تطبيق دوائي (أدوية وسجل)'
}).then(function () {
markBackupDone();
toast('اتشاركت النسخة الاحتياطية', { type: 'success' });
}).catch(function (err) {
if (err && err.name === 'AbortError') return;
downloadJson(json, name);
markBackupDone();
toast('مشاركة الملف مش متاحة، نزّلنا الملف بدالها', { type: 'danger', duration: 5000 });
});
}
}
} catch (e) { shared = false; }
if (!shared) {
downloadJson(json, name);
markBackupDone();
toast('نزّلنا ملف النسخة الاحتياطية — ابعته لنفسك على واتساب', { type: 'success', duration: 5000 });
}
}

function makeTransferCode() {
var payload = {
v: SCHEMA_VERSION,
t: new Date().toISOString(),
m: state.medicines,
l: state.logs,
s: state.settings
};
return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

function readTransferCode(code) {
var clean = String(code || '').replace(/\s+/g, '');
if (!clean) return null;
try {
var json = decodeURIComponent(escape(atob(clean)));
var p = JSON.parse(json);
if (!p || !Array.isArray(p.m)) return null;
return { schemaVersion: p.v, exportedAt: p.t, medicines: p.m, logs: p.l || [], settings: p.s || {} };
} catch (e) {
return null;
}
}

function copyText(text, okMsg) {
function done() { toast(okMsg || 'اتنسخ', { type: 'success' }); }
function fallback() {
try {
var ta = document.createElement('textarea');
ta.value = text;
ta.setAttribute('readonly', '');
ta.style.position = 'fixed';
ta.style.opacity = '0';
document.body.appendChild(ta);
ta.select();
document.execCommand('copy');
document.body.removeChild(ta);
done();
} catch (e) {
toast('مقدرتش أنسخ. علّم على الكود وانسخه بإيدك.', { type: 'danger' });
}
}
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(done).catch(fallback);
} else fallback();
}

function applyBackup(data) {
if (!data || !Array.isArray(data.medicines) || !Array.isArray(data.logs)) {
toast('الملف ده مش نسخة احتياطية من التطبيق', { type: 'danger' });
return;
}
if (Number(data.schemaVersion) > SCHEMA_VERSION) {
toast('الملف من نسخة أحدث من التطبيق. حدّث التطبيق الأول.', { type: 'danger', duration: 6000 });
return;
}
var count = data.medicines.length;
confirmDialog({
title: 'استيراد النسخة الاحتياطية؟',
message: 'هيتم استبدال كل البيانات الحالية بـ ' + count + ' دوا من النسخة. البيانات الحالية هتتمسح.',
confirmLabel: 'استورد واستبدل'
}).then(function (ok) {
if (!ok) return;
var next = normalize(data);
next.onboardingDone = true;
state = next;
save();
setTheme(state.settings.theme);
applyFontScale();
renderAll();
toast('تم استيراد ' + state.medicines.length + ' دوا بنجاح', { type: 'success' });
});
}

function importFile(file) {
if (!file) return;
if (file.size > 5 * 1024 * 1024) {
toast('الملف كبير أوي. تأكد إنه ملف نسخة احتياطية من التطبيق.', { type: 'danger' });
return;
}
var reader = new FileReader();
reader.onload = function () {
var data = null;
try { data = JSON.parse(String(reader.result)); } catch (e) {
toast('الملف مش JSON صالح', { type: 'danger' });
return;
}
applyBackup(data);
};
reader.onerror = function () { toast('مقدرتش أقرأ الملف', { type: 'danger' }); };
reader.readAsText(file);
}

function openTransfer() {
var code = makeTransferCode();
var modal = showModal(
'<div class="modal-head"><div><h2>انقل بياناتك لموبايل جديد</h2>' +
'<p>كل الأدوية والسجل والإعدادات. مفيش حسابات — النقل بيتم بملف أو بكود.</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="إغلاق">' + ICONS.close + '</button></div>' +
'<div class="modal-body">' +
'<div class="stack">' +
'<button type="button" class="btn btn-primary" id="shareBackupBtn">' + ICONS.download + ' شارك النسخة (واتساب أو أي تطبيق)</button>' +
'<button type="button" class="btn btn-ghost" id="copyCodeBtn">' + ICONS.upload + ' انسخ كود النقل</button>' +
'</div>' +
'<div class="field"><label for="transferCode">كود النقل</label>' +
'<textarea class="textarea" id="transferCode" rows="4" readonly aria-label="كود النقل">' + escapeHtml(code) + '</textarea>' +
'<p class="field-hint">علّم على الكود كله وانسخه، وابعته لنفسك. على الموبايل الجديد الصقه تحت واضغط استيراد.</p></div>' +
'<div class="field"><label for="transferInput">استيراد كود على الجهاز ده</label>' +
'<textarea class="textarea" id="transferInput" rows="3" placeholder="الصق كود النقل هنا…" aria-label="الصق كود النقل"></textarea>' +
'<p class="field-error" id="transferErr" hidden>الكود مش صالح. تأكد إنك نسخته كله من غير زيادة.</p></div>' +
'<div class="modal-foot"><button type="button" class="btn btn-ghost" data-close-modal>إغلاق</button>' +
'<button type="button" class="btn btn-primary" id="importCodeBtn">استورد الكود</button></div>' +
'</div>', { label: 'نقل البيانات' });

$('#shareBackupBtn', modal).addEventListener('click', function () { shareBackup(); });
$('#copyCodeBtn', modal).addEventListener('click', function () {
copyText(code, 'اتنسخ كود النقل — ابعته لنفسك');
});
$('#importCodeBtn', modal).addEventListener('click', function () {
var raw = $('#transferInput', modal).value;
var data = readTransferCode(raw);
var err = $('#transferErr', modal);
if (!data) { err.hidden = false; return; }
err.hidden = true;
closeModal();
applyBackup(data);
});
}

/* ---------------- sample data ---------------- */
function loadSample() {
var t = todayKey();
var demo = [
{ id: 'demo-' + uid(), name: 'أوجمنتين 1 جم', doseAmount: '1', doseUnit: 'قرص', form: 'pills', times: ['08:00', '20:00'], startDate: addDays(t, -6), endDate: addDays(t, 4), notes: 'بعد الأكل', stockQty: 8, lowStockThreshold: 6, demo: true },
{ id: 'demo-' + uid(), name: 'كونكور 5 مجم', doseAmount: '5', doseUnit: 'مجم', form: 'pills', times: ['09:00'], startDate: addDays(t, -20), endDate: null, notes: 'قبل الفطار', stockQty: 30, lowStockThreshold: 7, demo: true },
{ id: 'demo-' + uid(), name: 'فيتامين د 50000', doseAmount: '1', doseUnit: 'كبسولة', form: 'pills', times: ['21:00'], startDate: addDays(t, -6), endDate: addDays(t, 20), notes: 'أسبوعيًا مش يوميًا', stockQty: 4, lowStockThreshold: 3, demo: true }
].map(normalizeMedicine);

demo.forEach(function (m) { state.medicines.push(m); });

demo.forEach(function (m) {
for (var i = 6; i >= 1; i--) {
var day = addDays(t, -i);
m.times.forEach(function (time, idx) {
var miss = (i === 4 && idx === 1) || (i === 2 && idx === 0);
state.logs.push({ date: day, medicineId: m.id, time: time, status: miss ? 'missed' : 'taken', updatedAt: new Date().toISOString() });
});
}
});
save();
toast('اتضافت 3 أدوية تجريبية — تقدر تمسحها من الإعدادات', { type: 'success', duration: 5000 });
renderAll();
}

function clearSample() {
var ids = state.medicines.filter(function (m) { return m.demo; }).map(function (m) { return m.id; });
state.medicines = state.medicines.filter(function (m) { return !m.demo; });
state.logs = state.logs.filter(function (l) { return ids.indexOf(l.medicineId) < 0; });
save();
toast('اتمسحت البيانات التجريبية', { type: 'success' });
renderAll();
}

function deleteAll() {
confirmDialog({
title: 'حذف كل البيانات؟',
message: 'هتتحذف كل الأدوية وكل سجل الجرعات من الجهاز. مفيش رجوع إلا لو عندك نسخة احتياطية.',
confirmLabel: 'متابعة',
danger: true
}).then(function (ok) {
if (!ok) return;
confirmDialog({
title: 'تأكيد أخير',
message: 'متأكد؟ بعد الحذف مفيش طريقة نرجّع البيانات تاني.',
confirmLabel: 'امسح كل حاجة',
danger: true
}).then(function (ok2) {
if (!ok2) return;
state.medicines = [];
state.logs = [];
save();
toast('اتمسحت كل البيانات', { type: 'success' });
renderAll();
showTab('today');
});
});
}

/* ---------------- extras ---------------- */
var deferredPrompt = null;

function backupNoteHtml() {
if (!state.lastBackupAt) {
return '<div class="backup-note warn">' + ICONS.info + 'لسه ماخدتش نسخة احتياطية. خد واحدة دلوقتي عشان متخسرش بياناتك.</div>';
}
var days = Math.floor((Date.now() - new Date(state.lastBackupAt).getTime()) / 86400000);
var warn = days >= 14;
return '<div class="backup-note' + (warn ? ' warn' : '') + '">' + ICONS.shield +
'آخر نسخة احتياطية: ' + (days <= 0 ? 'النهاردة' : days === 1 ? 'إمبارح' : 'من ' + days + ' يوم') +
(warn ? ' — الأحسن تعمل واحدة جديدة' : '') + '</div>';
}

function downloadBlob(content, mime, filename) {
var blob = new Blob([content], { type: mime });
var url = URL.createObjectURL(blob);
var a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
}

function exportCsv() {
var statusAr = { taken: 'اتاخدت', missed: 'فاتت', pending: 'منتظرة' };
var rows = [['التاريخ', 'الوقت', 'الدوا', 'الجرعة', 'الحالة']];
state.logs.slice().sort(function (a, b) {
return (a.date + a.time) < (b.date + b.time) ? 1 : -1;
}).forEach(function (l) {
var med = getMed(l.medicineId);
rows.push([l.date, l.time, med ? med.name : '—', med ? (med.doseAmount + ' ' + med.doseUnit) : '—', statusAr[l.status] || l.status]);
});
var csv = '\uFEFF' + rows.map(function (r) {
return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
}).join('\r\n');
downloadBlob(csv, 'text/csv;charset=utf-8', 'dawaei-log-' + todayKey() + '.csv');
toast('اتعمل ملف السجل', { type: 'success' });
}

function printSchedule() {
var area = document.getElementById('printArea');
if (!area) {
area = document.createElement('div');
area.id = 'printArea';
document.body.appendChild(area);
}
var rows = state.medicines.map(function (m) {
var period = m.endDate ? (m.startDate + ' ← ' + m.endDate) : ('من ' + m.startDate + ' ومستمر');
return '<tr><td>' + escapeHtml(m.name) + '</td>' +
'<td>' + escapeHtml((m.doseAmount || '') + ' ' + m.doseUnit + ' — ' + FORM_LABELS[m.form]) + '</td>' +
'<td>' + m.times.map(fmtTime).join(' / ') + '</td>' +
'<td>' + period + '</td>' +
'<td>' + (m.notes ? escapeHtml(m.notes) : '—') + '</td>' +
'<td>' + m.stockQty + ' ' + escapeHtml(m.doseUnit) + '</td></tr>';
}).join('');
area.innerHTML = '<h1>جدول الأدوية</h1>' +
'<p class="print-sub">' + fmtFullDate(todayKey()) + ' — من تطبيق دوائي</p>' +
(state.medicines.length
? '<table><thead><tr><th>الدوا</th><th>الجرعة</th><th>المواعيد</th><th>الفترة</th><th>ملاحظات</th><th>المتبقي</th></tr></thead><tbody>' + rows + '</tbody></table>'
: '<p>مفيش أدوية مسجلة.</p>') +
'<div class="print-foot">هذا الجدول للتذكير فقط ولا يغني عن استشارة الطبيب أو الصيدلي.</div>';
window.print();
}

function takePrnDose(medId) {
var med = getMed(medId);
if (!med) return;
var now = new Date();
var hh = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
var dose = { medicineId: med.id, time: hh, date: todayKey(), med: med, key: todayKey() + '|' + med.id + '|' + hh };
setDoseStatus(dose, 'taken');
toast('اتسجلت جرعة ' + med.name + ' الساعة ' + fmtTime(hh), { type: 'success' });
renderAll();
}

function snoozeDose(key, mins) {
var dose = todayDoseMap[key] || parseDoseKey(key);
if (!dose || !dose.medicineId) return;
var wait = clamp(Number(mins) || 15, 5, 120);
state.snoozes = state.snoozes || {};
var at = Date.now() + wait * 60000;
state.snoozes[key] = at;
save();
renderToday();
toast('تمام، هنفكرك تاني الساعة ' + fmtTime(fmtTimeKey(new Date(at))), { duration: 4000 });
}

function animateAdherence() {
var el = document.querySelector('#historyBody .adherence-num');
if (!el) return;
var target = parseInt(el.textContent, 10);
if (isNaN(target)) return;
try {
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
} catch (e) {}
var start = null;
function step(ts) {
if (start === null) start = ts;
var p = Math.min(1, (ts - start) / 650);
var eased = 1 - Math.pow(1 - p, 3);
el.textContent = Math.round(target * eased) + '%';
if (p < 1) requestAnimationFrame(step);
}
requestAnimationFrame(step);
}

/* ---------------- routing ---------------- */
var activeTab = 'today';

function showTab(name) {
activeTab = name;
['today', 'meds', 'history', 'settings'].forEach(function (t) {
var view = $('#view-' + t);
var tab = document.querySelector('.tab[data-tab="' + t + '"]');
var on = t === name;
if (view) { view.classList.toggle('is-active', on); view.hidden = !on; }
if (tab) {
tab.classList.toggle('is-active', on);
if (on) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
}
});
if (name === 'today') renderToday();
if (name === 'meds') renderMeds();
if (name === 'history') renderHistory();
if (name === 'settings') renderSettings();
window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAll() {
renderToday();
renderMeds();
renderHistory();
renderSettings();
renderNotifBanner();
}

/* ---------------- onboarding ---------------- */
var obIndex = 0;

function showOnboarding() {
var root = $('#onboarding');
root.hidden = false;
obIndex = 0;
updateOnboarding();
}

function updateOnboarding() {
$$('.onboarding-slide').forEach(function (s, i) { s.classList.toggle('is-active', i === obIndex); });
$$('#onboardingDots .dot').forEach(function (d, i) { d.classList.toggle('is-active', i === obIndex); });
$('#onboardingNext').textContent = obIndex >= 2 ? 'يلا نبدأ' : 'التالي';
$('#onboardingSkip').hidden = obIndex >= 2;
}

function finishOnboarding() {
state.onboardingDone = true;
save();
$('#onboarding').hidden = true;
renderNotifBanner();
}

/* ---------------- tick ---------------- */
var lastDayKey = todayKey();
var lastSig = '';

function todaySignature() {
var now = new Date();
var key = todayKey();
var doses = dosesForDate(key);
var next = nextDoseAfter(now);
return key + '|' + doses.map(function (d) { return d.key + ':' + doseStatus(d, now); }).join(',') + '|' + (next ? next.dose.key : '');
}

function tick() {
var key = todayKey();
if (key !== lastDayKey) {
lastDayKey = key;
lastSig = '';
notifiedKeys = {};
saveNotified();
renderAll();
toast('يوم جديد — جدول النهاردة اتحدّث', { duration: 4000 });
}
var sig = todaySignature();
if (sig !== lastSig) {
lastSig = sig;
if (activeTab === 'today') renderToday();
} else if (activeTab === 'today') {
var el = $('#countdownText');
if (el) {
var next = nextDoseAfter(new Date());
if (next) el.textContent = humanDelta(next.when - new Date());
}
}
checkDoseNotifications();
}

/* ---------------- events ---------------- */
function handleClick(e) {
var target = e.target.closest ? e.target.closest('[data-action],[data-tab],[data-tab-link],[data-med-edit],[data-med-delete],[data-med-pause],[data-med-refill],[data-dose-taken],[data-dose-missed],[data-dose-edit],[data-dose-snooze],[data-copy-refill],[data-filter],[data-clear-filters],[data-days],[data-speak],[data-prn-take]') : null;
if (!target) return;

var action = target.getAttribute('data-action');
if (action) {
if (action === 'add-medicine') openMedicineForm();
else if (action === 'load-sample') loadSample();
else if (action === 'clear-sample') clearSample();
else if (action === 'export') exportData();
else if (action === 'import') { var f = $('#importFile'); if (f) f.click(); }
else if (action === 'delete-all') deleteAll();
else if (action === 'export-csv') exportCsv();
else if (action === 'transfer') openTransfer();
else if (action === 'share-backup') shareBackup();
else if (action === 'print') printSchedule();
else if (action === 'pick-tone') { var tf = $('#toneFile'); if (tf) tf.click(); }
else if (action === 'preview-tone') playAlertTone({ force: true, repeats: 1 });
else if (action === 'test-notif') testNotification();
else if (action === 'toggle-elderly') {
state.settings.elderly = !state.settings.elderly;
save(); applyElderly();
if (activeTab === 'settings') renderSettings();
toast(state.settings.elderly ? 'وضع كبار السن اتفعّل — خط وأزرار أكبر' : 'وضع كبار السن اتقفل', { type: 'success' });
}
else if (action === 'speak-summary') speakSummary();
else if (action === 'pick-photo') { var pf = $('#f-photo'); if (pf) pf.click(); }
else if (action === 'remove-tone') {
idbDel('custom').catch(function () {}).then(function () {
customBlob = null;
if (customUrl) { try { URL.revokeObjectURL(customUrl); } catch (e) {} customUrl = null; }
state.settings.customToneName = '';
if (state.settings.toneId === 'custom') state.settings.toneId = 'chime';
save();
if (activeTab === 'settings') renderSettings();
toast('الملف الصوتي اتمسح', { type: 'success' });
});
}
else if (action === 'install') {
if (!deferredPrompt) { toast('افتح قائمة المتصفح واختار «إضافة إلى الشاشة الرئيسية»', { duration: 6000 }); return; }
deferredPrompt.prompt();
deferredPrompt.userChoice.then(function () { deferredPrompt = null; renderSettings(); });
}
return;
}
if (target.hasAttribute('data-tab')) { showTab(target.getAttribute('data-tab')); return; }
if (target.hasAttribute('data-tab-link')) { showTab(target.getAttribute('data-tab-link')); return; }
if (target.hasAttribute('data-med-edit')) { openMedicineForm(target.getAttribute('data-med-edit')); return; }
if (target.hasAttribute('data-med-delete')) { deleteMedicine(target.getAttribute('data-med-delete')); return; }
if (target.hasAttribute('data-med-refill')) { openRefill(target.getAttribute('data-med-refill')); return; }
if (target.hasAttribute('data-med-pause')) {
var med = getMed(target.getAttribute('data-med-pause'));
if (!med) return;
med.active = !med.active;
save();
toast(med.active ? 'رجعنا ننبهك على ' + med.name : 'اتوقف التنبيه على ' + med.name + ' مؤقتًا', { type: 'success' });
renderAll();
return;
}
if (target.hasAttribute('data-dose-taken')) { markDose(target.getAttribute('data-dose-taken'), 'taken'); return; }
if (target.hasAttribute('data-dose-missed')) { markDose(target.getAttribute('data-dose-missed'), 'missed'); return; }
if (target.hasAttribute('data-dose-edit')) { openCorrect(target.getAttribute('data-dose-edit')); return; }
if (target.hasAttribute('data-dose-snooze')) { snoozeDose(target.getAttribute('data-dose-snooze'), Number(target.getAttribute('data-min')) || 15); return; }
if (target.hasAttribute('data-speak')) {
var dk = target.getAttribute('data-speak');
speakDose(todayDoseMap[dk] || parseDoseKey(dk));
return;
}
if (target.hasAttribute('data-prn-take')) { takePrnDose(target.getAttribute('data-prn-take')); return; }
if (target.hasAttribute('data-copy-refill')) { copyRefillList(); return; }
if (target.hasAttribute('data-filter')) {
medsUI.filter = target.getAttribute('data-filter');
renderMeds();
return;
}
if (target.hasAttribute('data-clear-filters')) {
medsUI = { q: '', filter: 'all', sort: 'name' };
renderMeds();
return;
}
if (target.hasAttribute('data-days')) {
historyUI.days = Number(target.getAttribute('data-days')) === 30 ? 30 : 7;
renderHistory();
return;
}
}

/* ---------------- init ---------------- */
function init() {
state = loadState();
applyFontScale();
document.documentElement.setAttribute('data-theme', state.settings.theme);
var meta = document.querySelector('meta[name="theme-color"]');
if (meta) meta.setAttribute('content', state.settings.theme === 'dark' ? '#0F1A15' : '#0B6B4F');
var toggle = $('#themeToggle');
if (toggle) toggle.setAttribute('aria-pressed', String(state.settings.theme === 'dark'));

$$('[data-skeleton]').forEach(function (s) { s.remove(); });
['today', 'meds', 'history', 'settings'].forEach(function (t) {
var el = document.getElementById(t + 'Body');
if (el) el.hidden = false;
});

renderAll();
showTab('today');

document.addEventListener('click', handleClick);
if (toggle) {
toggle.addEventListener('click', function () {
setTheme(state.settings.theme === 'dark' ? 'light' : 'dark');
toast(state.settings.theme === 'dark' ? 'الوضع الليلي اتفتح' : 'الوضع النهاري اتفتح');
if (activeTab === 'settings') renderSettings();
});
}

var bannerBtn = $('#notifBannerBtn');
if (bannerBtn) bannerBtn.addEventListener('click', function () { requestNotifPermission(); });

var skip = $('#onboardingSkip');
var next = $('#onboardingNext');
if (skip) skip.addEventListener('click', finishOnboarding);
if (next) next.addEventListener('click', function () {
if (obIndex >= 2) finishOnboarding();
else { obIndex++; updateOnboarding(); }
});
var obNotif = $('#onboardingNotifBtn');
if (obNotif) obNotif.addEventListener('click', function () {
requestNotifPermission().then(function (res) {
var st = $('#onboardingNotifState');
if (!st) return;
st.textContent = res === 'granted' ? 'تم تفعيل الإشعارات ✓' : res === 'denied' ? 'مقفولة من المتصفح — تقدر تفعّلها من الإعدادات' : '';
});
});

if (!state.onboardingDone) showOnboarding();

window.addEventListener('beforeinstallprompt', function (e) {
e.preventDefault();
deferredPrompt = e;
if (activeTab === 'settings') renderSettings();
});
window.addEventListener('appinstalled', function () {
deferredPrompt = null;
toast('اتثبت التطبيق على جهازك', { type: 'success' });
if (activeTab === 'settings') renderSettings();
});

if ('serviceWorker' in navigator) {
window.addEventListener('load', function () {
navigator.serviceWorker.register('./sw.js').catch(function () { /* offline cache unavailable */ });
});
}

applyElderly();
if (window.speechSynthesis) {
loadVoices();
try { window.speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
}

['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
window.addEventListener(ev, unlockAudio, { once: true, passive: true });
});

setInterval(tick, 1000);
checkDoseNotifications();
document.addEventListener('visibilitychange', function () {
if (document.visibilityState === 'visible') {
lastSig = '';
tick();
}
});
window.addEventListener('storage', function (ev) {
if (ev.key === STORAGE_KEY && ev.newValue) {
try {
state = normalize(JSON.parse(ev.newValue));
renderAll();
} catch (e) { /* ignore */ }
}
});
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
