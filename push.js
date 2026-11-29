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
window.DawaeiPush = { sync: sync, changed: changed, testClosed: testClosed, state: P, supported: supported };
window.addEventListener('load', function () { setTimeout(function () { sync(false); }, 3000); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') sync(false); });
setInterval(function () { sync(false); }, 10 * 60 * 1000);
})();
