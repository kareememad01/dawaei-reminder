/* دوائي — closed-app reminders via Web Push (v1.8.0). Sends only the push address and upcoming dose titles to the reminder server. */
(function () {
'use strict';
var SERVER = 'https://dawaei-push.kareememad12007925.workers.dev';
var VAPID_PUBLIC = 'BDN7MdK3GN6Ix2G6POSOFFKA80uhr_7QIimrNcm2HT9k4aoIDqfZUp731B5d64fupp0wJjlb_lAP7Os26AH7Xpw';
var DAYS = 5;
var timer = null, lastSig = '', lastAt = 0, busy = false;
var P = { status: 'idle', detail: '' };

function supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function toKey(b64) {
var pad = '='.repeat((4 - b64.length % 4) % 4);
var raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
var out = new Uint8Array(raw.length);
for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
return out;
}
function getSub(create) {
return navigator.serviceWorker.ready.then(function (reg) {
return reg.pushManager.getSubscription().then(function (s) {
if (s || !create) return s;
return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(VAPID_PUBLIC) });
});
});
}
function post(sub, events) {
return fetch(SERVER + '/sync', {
method: 'POST',
headers: { 'content-type': 'application/json' },
body: JSON.stringify({ sub: sub.toJSON(), events: events })
}).then(function (r) { if (!r.ok) throw new Error('server ' + r.status); return r.json(); });
}
function sync(force, extra) {
if (!supported() || busy) return Promise.resolve(false);
if (Notification.permission !== 'granted') { P.status = 'no-permission'; return Promise.resolve(false); }
var provider = window.DawaeiPushProvider;
if (!provider) return Promise.resolve(false);
var events = [];
try { events = provider(DAYS) || []; } catch (e) { events = []; }
if (extra) events = events.concat(extra);
var sig = JSON.stringify(events);
if (!force && sig === lastSig && Date.now() - lastAt < 6 * 3600 * 1000) return Promise.resolve(true);
busy = true;
return getSub(true).then(function (sub) { return post(sub, events); }).then(function (res) {
lastSig = sig; lastAt = Date.now(); P.status = 'ok'; P.detail = res.queued + ''; busy = false; return true;
}).catch(function (e) { busy = false; P.status = 'error'; P.detail = String(e && e.message || e); return false; });
}
function changed() {
clearTimeout(timer);
timer = setTimeout(function () { sync(false); }, 2500);
}
function testClosed(seconds) {
var t = Date.now() + (seconds || 75) * 1000;
return sync(true, [{ id: 'test|' + t, t: t, title: 'تجربة دوائي', body: 'التنبيه وصل والتطبيق مقفول. كده هتوصلك جرعاتك في ميعادها.' }]).then(function (ok) { return { ok: ok, status: P.status, detail: P.detail }; });
}

/* ---------- شاشة الموافقة الكبيرة (v1.11.1): ضغطة واحدة تفعّل التنبيهات ---------- */
function gate() {
var ov = document.getElementById('pushGate'); if (ov) return ov;
ov = document.createElement('div'); ov.id = 'pushGate'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.dir = 'rtl';
ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f7f5ef;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;font-family:inherit;color:#1c2b24;overflow:auto';
document.body.appendChild(ov); return ov;
}
function gateHtml(icon, title, text, btn, id, color) {
return '<div style="font-size:84px;line-height:1">' + icon + '</div>' +
'<h1 style="font-size:32px;margin:18px 0 10px;line-height:1.4">' + title + '</h1>' +
'<p style="font-size:22px;line-height:1.7;margin:0 0 26px;max-width:420px">' + text + '</p>' +
(btn ? '<button type="button" id="' + id + '" style="font-size:28px;font-weight:700;padding:22px 20px;width:100%;max-width:420px;border:0;border-radius:20px;background:' + (color || '#0b6b4d') + ';color:#fff;cursor:pointer">' + btn + '</button>' : '');
}
function closeGate(remember) {
var ov = document.getElementById('pushGate'); if (ov) ov.remove();
if (remember) { try { localStorage.setItem('dawaei_gate', remember); } catch (e) {} }
}
function skipLink(ov) {
var b = document.createElement('button'); b.type = 'button'; b.textContent = 'مش دلوقتي'; b.id = 'pushGateSkip';
b.style.cssText = 'margin-top:22px;font-size:18px;background:none;border:0;color:#5a6b63;text-decoration:underline;padding:10px;cursor:pointer';
b.onclick = function () { closeGate('skip:' + new Date().toISOString().slice(0, 10)); };
ov.appendChild(b);
}
function showSuccess() {
var ov = gate();
ov.innerHTML = gateHtml('<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#0b6b4d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8 12.5 3 3 5-6"/></svg>', 'تمام! التنبيهات اشتغلت', 'هيجيلك تنبيه في ميعاد الدوا حتى لو التطبيق مقفول. لو ماخدتش الدوا، التنبيه هيتكرر لحد ما تفتح التطبيق وتضغط «خدت».', 'تمام', 'pushGateOk');
ov.querySelector('#pushGateOk').onclick = function () { closeGate('done'); };
}
function showDenied() {
var ov = gate();
ov.innerHTML = gateHtml('<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#8a5a00" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>', 'التنبيهات مقفولة', 'الموبايل منع التنبيهات. افتح إعدادات المتصفح أو التطبيق، دوس على «الإشعارات» واختار «سماح»، وبعدين افتح التطبيق تاني.', 'حاضر', 'pushGateOk', '#8a5a00');
ov.querySelector('#pushGateOk').onclick = function () { closeGate('denied:' + new Date().toISOString().slice(0, 10)); };
}
function showUnsupported() {
var ov = gate();
var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
ov.innerHTML = gateHtml('<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#8a5a00" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>', 'خطوة صغيرة الأول', ios ? 'على الآيفون: دوس على زرار المشاركة في سفاري، واختار «إضافة إلى الشاشة الرئيسية»، وبعدين افتح التطبيق من الأيقونة.' : 'افتح الموقع من متصفح كروم وثبّت التطبيق: دوس على النقط التلاتة فوق واختار «تثبيت التطبيق».', 'حاضر', 'pushGateOk', '#8a5a00');
ov.querySelector('#pushGateOk').onclick = function () { closeGate('unsup:' + new Date().toISOString().slice(0, 10)); };
}
function showAsk() {
var ov = gate();
ov.innerHTML = gateHtml('<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#0b6b4d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>', 'عشان الدوا يفكّرك', 'دوس على الزرار الكبير وبعدين اختار «سماح». كده هيجيلك تنبيه في ميعاد الدوا حتى لو التطبيق مقفول.', 'اضغط هنا لتفعيل التنبيهات', 'pushGateGo');
skipLink(ov);
ov.querySelector('#pushGateGo').onclick = function () {
var btn = ov.querySelector('#pushGateGo'); btn.disabled = true; btn.textContent = 'ثانية واحدة...';
Notification.requestPermission().then(function (perm) {
if (perm !== 'granted') { showDenied(); return; }
return getSub(true).then(function () { return sync(true); }).then(function (ok) {
if (ok) showSuccess();
else { var o2 = gate(); o2.innerHTML = gateHtml('<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#8a5a00" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>', 'محتاجين نت', 'التنبيهات اتسمح بيها بس معرفتش أوصل للسيرفر. اتأكد إن النت شغال وجرّب تاني.', 'جرّب تاني', 'pushGateGo2', '#8a5a00'); o2.querySelector('#pushGateGo2').onclick = function () { showAsk(); }; }
});
}).catch(function () { showUnsupported(); });
};
}
function maybeGate() {
var g = ''; try { g = localStorage.getItem('dawaei_gate') || ''; } catch (e) {}
var today = new Date().toISOString().slice(0, 10);
if (g === 'done') {
if (supported() && Notification.permission === 'granted') return;
}
if (/^(skip|denied|unsup):/.test(g) && g.split(':')[1] === today) return;
if (!supported()) { if (!/^unsup:/.test(g) || g.split(':')[1] !== today) showUnsupported(); return; }
if (Notification.permission === 'denied') { showDenied(); return; }
if (Notification.permission === 'granted') {
getSub(false).then(function (s) { if (s) { try { localStorage.setItem('dawaei_gate', 'done'); } catch (e) {} sync(false); } else showAsk(); });
return;
}
showAsk();
}
window.DawaeiPushGate = { show: maybeGate, ask: showAsk, success: showSuccess, denied: showDenied };
window.addEventListener('load', function () { setTimeout(maybeGate, 1200); });

window.DawaeiPush = { sync: sync, changed: changed, testClosed: testClosed, state: P, supported: supported };
window.addEventListener('load', function () { setTimeout(function () { sync(false); }, 3000); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') sync(false); });
setInterval(function () { sync(false); }, 10 * 60 * 1000);
})();
