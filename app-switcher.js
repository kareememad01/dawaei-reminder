/* دوائي — مبدّل الأشخاص على الشاشة الرئيسية (v1.12.0) */
(function () {
'use strict';
var DEFAULT_KEY = 'med_reminder_v2';
function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function profiles() {
var l; try { l = JSON.parse(ls('dawaei_profiles') || 'null'); } catch (e) { l = null; }
if (!Array.isArray(l) || !l.length) l = [{ id: 'me', name: 'أنا', key: DEFAULT_KEY }];
return l;
}
function activeKey() { return ls('dawaei_active_key') || DEFAULT_KEY; }
function current() { var k = activeKey(); return profiles().filter(function (p) { return p.key === k; })[0] || profiles()[0]; }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var ICON_USER = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>';
var ICON_DOWN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
var ICON_CHECK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>';
var ICON_PLUS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

function switchTo(key) { lsSet('dawaei_active_key', key); location.reload(); }
function addProfile(name) {
name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
if (!name) return false;
var l = profiles(), id = 'p' + Date.now().toString(36), np = { id: id, name: name, key: DEFAULT_KEY + '_' + id };
l.push(np); lsSet('dawaei_profiles', JSON.stringify(l));
lsSet(np.key, JSON.stringify({ schemaVersion: 2, medicines: [], logs: [], onboardingDone: true }));
switchTo(np.key); return true;
}

var lastFocus = null;
function closeSheet() {
var o = document.getElementById('profSheet'); if (o) o.remove();
document.removeEventListener('keydown', onKey, true);
if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {}
}
function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); } }
function openSheet() {
if (document.getElementById('profSheet')) return;
lastFocus = document.activeElement;
var cur = current(), rows = profiles().map(function (p) {
var on = p.key === cur.key;
return '<button type="button" class="ps-row' + (on ? ' on' : '') + '" data-key="' + esc(p.key) + '"' + (on ? ' aria-current="true"' : '') + '><span class="ps-av">' + esc((p.name || '؟').trim().charAt(0)) + '</span><span class="ps-name">' + esc(p.name) + '</span><span class="ps-tick">' + (on ? ICON_CHECK : '') + '</span></button>';
}).join('');
var o = document.createElement('div'); o.id = 'profSheet'; o.className = 'ps-overlay'; o.dir = 'rtl';
o.innerHTML = '<div class="ps-backdrop" data-close="1"></div><div class="ps-sheet" role="dialog" aria-modal="true" aria-labelledby="psTitle">' +
'<div class="ps-grab" aria-hidden="true"></div><h2 id="psTitle">مين بياخد الدوا؟</h2><p class="ps-sub">اختار الشخص عشان تشوف أدويته وجرعاته.</p>' +
'<div class="ps-list">' + rows + '</div>' +
'<form class="ps-add" id="psAdd" autocomplete="off"><label for="psName">إضافة شخص جديد</label><div class="ps-add-row"><input id="psName" class="input" type="text" maxlength="30" placeholder="اكتب أي اسم، مثلاً: ماما" enterkeyhint="done"><button type="submit" class="btn btn-primary ps-add-btn">' + ICON_PLUS + '<span>أضف</span></button></div></form>' +
'<button type="button" class="btn btn-ghost ps-close" data-close="1">إغلاق</button></div>';
document.body.appendChild(o);
o.addEventListener('click', function (e) {
var t = e.target.closest ? e.target.closest('[data-close],[data-key]') : null; if (!t) return;
if (t.hasAttribute('data-close')) { closeSheet(); return; }
var k = t.getAttribute('data-key'); if (k === cur.key) { closeSheet(); return; } switchTo(k);
});
o.querySelector('#psAdd').addEventListener('submit', function (e) {
e.preventDefault();
var inp = o.querySelector('#psName');
if (!inp.value.trim()) { inp.focus(); inp.classList.add('ps-bad'); return; }
addProfile(inp.value);
});
document.addEventListener('keydown', onKey, true);
var first = o.querySelector('.ps-row.on') || o.querySelector('.ps-row'); if (first) first.focus();
}
function render() {
var bar = document.getElementById('profBar');
var cur = current();
if (!bar) {
var header = document.getElementById('appHeader'); if (!header || !header.parentNode) return;
bar = document.createElement('div'); bar.id = 'profBar'; bar.className = 'prof-bar';
bar.innerHTML = '<button type="button" class="prof-pill" id="profPill" aria-haspopup="dialog"></button>';
header.parentNode.insertBefore(bar, header.nextSibling);
bar.querySelector('#profPill').addEventListener('click', openSheet);
}
bar.querySelector('#profPill').innerHTML = '<span class="pp-ic">' + ICON_USER + '</span><span class="pp-txt"><small>الشخص الحالي</small><strong>' + esc(cur.name) + '</strong></span><span class="pp-act">تغيير ' + ICON_DOWN + '</span>';
bar.querySelector('#profPill').setAttribute('aria-label', 'الشخص الحالي: ' + cur.name + '. اضغط لتغيير الشخص أو إضافة شخص جديد');
}
window.DawaeiSwitcher = { open: openSheet, render: render };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
window.addEventListener('storage', function (e) { if (e.key === 'dawaei_profiles' || e.key === 'dawaei_active_key') render(); });
})();
