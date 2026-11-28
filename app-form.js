/* دوائي — نموذج إضافة وتعديل الدوا (منفصل عن app.js لحجم الملف) */
window.DAWForm = function (S) {
'use strict';
function openMedicineForm(medId) {
var editing = medId ? S.getMed(medId) : null;
var m = editing ? JSON.parse(JSON.stringify(editing)) : {
name: '', doseAmount: '', doseUnit: 'مجم', form: 'pills', timesPerDay: 1,
times: ['08:00'], startDate: S.todayKey(), endDate: '', notes: '',
stockQty: 30, lowStockThreshold: 5
};
if (!m.times || !m.times.length) m.times = S.DEFAULT_TIMES[m.timesPerDay] || ['08:00'];

var modal = S.showModal(
'<div class="modal-head"><div><h2>' + (editing ? 'تعديل الدوا' : 'دوا جديد') + '</h2>' +
'<p>' + (editing ? 'غيّر أي تفصيلة وهنحدّث الجدول على طول' : 'املأ البيانات مرة واحدة وهنفكرك بكل جرعة') + '</p></div>' +
'<button type="button" class="modal-close" data-close-modal aria-label="إغلاق">' + S.ICONS.close + '</button></div>' +
'<form id="medForm" class="modal-body" novalidate>' +
'<div class="field"><label for="f-name">اسم الدوا <span class="req">*</span></label>' +
'<div class="ac-wrap">' +
'<input class="input" id="f-name" name="name" type="text" autocomplete="off" placeholder="مثال: أوجمنتين أو Augmentin" value="' + S.escapeHtml(m.name) + '">' +
'<div class="ac-list" id="acList" role="listbox" aria-label="اقتراحات أسماء الأدوية" hidden></div>' +
'</div>' +
'<p class="field-hint">مش متأكد من الاسم؟ اكتب أول حرفين وهنقترح عليك أسماء أدوية مسجلة في مصر. الاقتراح بيتملى بس لما تدوس عليه.</p>' +
'<p class="field-error" id="err-name" hidden></p></div>' +

'<div class="row-2">' +
'<div class="field"><label for="f-amount">الجرعة</label>' +
'<input class="input" id="f-amount" name="doseAmount" type="number" inputmode="decimal" min="0" step="0.25" placeholder="1" value="' + S.escapeHtml(m.doseAmount) + '"></div>' +
'<div class="field"><label for="f-unit">الوحدة</label>' +
'<select class="select" id="f-unit" name="doseUnit">' +
S.UNITS.map(function (u) { return '<option value="' + u + '"' + (m.doseUnit === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') +
'</select></div></div>' +

'<div class="field"><span class="lbl">شكل الدوا</span><div class="form-chips" role="group" aria-label="شكل الدوا">' +
Object.keys(S.FORM_LABELS).map(function (f) {
return '<button type="button" class="form-chip' + (m.form === f ? ' is-active' : '') + '" data-form="' + f + '" aria-pressed="' + (m.form === f) + '">' +
S.ICONS[f] + '<span>' + S.FORM_LABELS[f] + '</span></button>';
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
'<input class="input" id="f-start" name="startDate" type="date" value="' + S.escapeHtml(m.startDate) + '"></div>' +
'<div class="field"><label for="f-end">تاريخ النهاية (اختياري)</label>' +
'<input class="input" id="f-end" name="endDate" type="date" value="' + S.escapeHtml(m.endDate || '') + '"></div></div>' +
'<p class="field-error" id="err-dates" hidden></p>' +

'<div class="row-2">' +
'<div class="field"><label for="f-low">تنبيه المخزون عند</label>' +
'<input class="input" id="f-low" name="lowStockThreshold" type="number" inputmode="numeric" min="0" step="1" value="' + m.lowStockThreshold + '"></div>' +
'<div class="field"><label for="f-notes">ملاحظات (اختياري)</label>' +
'<input class="input" id="f-notes" name="notes" type="text" placeholder="مثال: بعد الأكل" value="' + S.escapeHtml(m.notes) + '"></div></div>' +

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
'<input class="input" id="f-expiry" name="expiryDate" type="date" value="' + S.escapeHtml(m.expiryDate || '') + '"></div></div>' +

'<div class="field"><label for="f-tone">نغمة التنبيه للدوا ده</label>' +
'<select class="select" id="f-tone" name="toneId">' +
[['', 'زي الإعدادات (الافتراضية)']].concat(S.TONES.map(function (t) { return [t.id, t.name]; })).concat([['custom', 'الملف الصوتي بتاعي']]).map(function (o) {
return '<option value="' + o[0] + '"' + ((m.toneId || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
}).join('') + '</select>' +
'<span class="field-hint">ينفع تغيّر نغمة دوا معيّن لوحده، والباقي يفضل على نغمة الإعدادات.</span></div>' +

'<div class="field"><span class="lbl">صورة علبة الدوا (اختياري)</span>' +
'<div class="photo-row">' +
'<div class="photo-preview" id="f-photo-preview" data-photo-id="' + S.escapeHtml(m.photoId || '') + '"></div>' +
'<div class="photo-btns">' +
'<button type="button" class="btn btn-ghost btn-sm" data-action="pick-photo">' + S.ICONS.upload + ' صوّر العلبة أو اختار صورة</button>' +
'<input type="file" id="f-photo" accept="image/*" capture="environment" hidden>' +
'<span class="field-hint" style="margin:0">بتتحفظ مضغوطة على جهازك بس.</span>' +
'</div></div></div>' +

'<div class="modal-foot">' +
'<button type="button" class="btn btn-ghost" data-close-modal>إلغاء</button>' +
'<button type="submit" class="btn btn-primary">' + (editing ? 'حفظ التعديلات' : 'حفظ الدوا') + '</button>' +
'</div></form>', { label: editing ? 'تعديل الدوا' : 'دوا جديد', onClose: null });

var form = S.$('#medForm', modal);
S.setupDrugAutocomplete(modal);
var timesWrap = S.$('#f-times', modal);
var tpd = S.$('#f-tpd', modal);
var chosenForm = m.form;
var timeValues = m.times.slice();
var chosenSchedule = m.scheduleType || 'daily';
var weekdaysSel = (m.weekdays || []).slice();
var pendingPhotoBlob = null;
var pendingPhotoId = m.photoId || null;

function renderTimes() {
var n = Number(tpd.value);
while (timeValues.length < n) timeValues.push((S.DEFAULT_TIMES[n] || ['08:00'])[timeValues.length] || '08:00');
timeValues = timeValues.slice(0, n);
timesWrap.innerHTML = timeValues.map(function (t, i) {
return '<label class="sr-only" for="f-time-' + i + '">موعد الجرعة ' + (i + 1) + '</label>' +
'<input class="input" id="f-time-' + i + '" type="time" data-time-index="' + i + '" value="' + t + '" required>';
}).join('');
S.$$('input[type=time]', timesWrap).forEach(function (inp) {
inp.addEventListener('input', function () {
timeValues[Number(inp.getAttribute('data-time-index'))] = inp.value;
inp.classList.remove('invalid');
S.$('#err-times', modal).hidden = true;
});
});
}
renderTimes();

tpd.addEventListener('change', renderTimes);

S.$$('.form-chip', modal).forEach(function (chip) {
chip.addEventListener('click', function () {
chosenForm = chip.getAttribute('data-form');
S.$$('.form-chip', modal).forEach(function (c) {
var on = c === chip;
c.classList.toggle('is-active', on);
c.setAttribute('aria-pressed', String(on));
});
});
});

function showErr(id, msg) {
var el = S.$('#' + id, modal);
if (!el) return;
el.textContent = msg;
el.hidden = false;
}
function clearErrs() {
S.$$('.field-error', modal).forEach(function (e) { e.hidden = true; e.textContent = ''; });
S.$$('.invalid', modal).forEach(function (e) { e.classList.remove('invalid'); });
}

var schedSel = S.$('#f-schedule', modal);
var wdWrap = S.$('#f-weekdays-wrap', modal);
function syncScheduleUI() {
chosenSchedule = schedSel.value;
wdWrap.hidden = chosenSchedule !== 'weekdays';
var timesField = S.$('#f-times', modal) ? S.$('#f-times', modal).closest('.field') : null;
if (timesField) timesField.style.display = chosenSchedule === 'prn' ? 'none' : '';
}
schedSel.addEventListener('change', syncScheduleUI);
syncScheduleUI();
S.$$('.weekday-chip', modal).forEach(function (b) {
b.addEventListener('click', function () {
var d = Number(b.getAttribute('data-weekday'));
var i = weekdaysSel.indexOf(d);
if (i >= 0) weekdaysSel.splice(i, 1); else weekdaysSel.push(d);
b.classList.toggle('is-active', weekdaysSel.indexOf(d) >= 0);
b.setAttribute('aria-pressed', String(weekdaysSel.indexOf(d) >= 0));
});
});
var photoInput = S.$('#f-photo', modal);
if (photoInput) photoInput.addEventListener('change', function (e) {
var f = e.target.files && e.target.files[0];
e.target.value = '';
if (!f) return;
S.compressImage(f, 720, 0.72).then(function (blob) {
pendingPhotoBlob = blob;
pendingPhotoId = 'ph_' + S.uid();
var prev = S.$('#f-photo-preview', modal);
if (prev) {
if (prev.dataset.url) URL.revokeObjectURL(prev.dataset.url);
var u = URL.createObjectURL(blob);
prev.dataset.url = u;
prev.style.backgroundImage = 'url("' + u + '")';
prev.classList.add('has-photo');
}
S.toast('صورة العلبة اتجهزت (' + Math.round(blob.size / 1024) + ' كيلو)', { type: 'success' });
}).catch(function () { S.toast('مقدرتش أقرا الصورة. جرّب صورة تانية.', { type: 'danger' }); });
});
S.hydratePhotos(modal);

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

if (!name) { showErr('err-name', 'اكتب اسم الدوا'); S.$('#f-name', modal).classList.add('invalid'); ok = false; }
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
else if (end && end < start) { showErr('err-dates', 'تاريخ النهاية مينفعش يكون قبل البداية'); S.$('#f-end', modal).classList.add('invalid'); ok = false; }
if (!(stock >= 0) || !(low >= 0)) {
showErr('err-dates', '');
S.$('#f-stock', modal).classList.add('invalid');
S.toast('الكمية لازم تكون صفر أو أكتر', { type: 'danger' });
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
times: times.slice().sort(function (a, b) { return S.minutesOf(a) - S.minutesOf(b); }),
startDate: start,
endDate: end || null,
notes: form.notes.value.trim(),
stockQty: Math.max(0, Math.round(stock)),
lowStockThreshold: Math.max(0, Math.round(low)),
scheduleType: chosenSchedule,
weekdays: chosenSchedule === 'weekdays' ? weekdaysSel.slice() : [],
anchorDate: chosenSchedule === 'alternate' ? start : null,
foodRel: form.foodRel ? form.foodRel.value : '',
toneId: form.toneId ? (form.toneId.value || '') : '',
expiryDate: form.expiryDate ? (form.expiryDate.value || null) : null,
photoId: pendingPhotoId
};

var photoSave = pendingPhotoBlob ? S.idbPutStore('photos', pendingPhotoId, { blob: pendingPhotoBlob, addedAt: new Date().toISOString() }).catch(function () {}) : Promise.resolve();
photoSave.then(function () {});
var isNew = !editing;
if (editing) {
Object.keys(payload).forEach(function (k) { editing[k] = payload[k]; });
editing = S.normalizeMedicine(editing);
var idx = S.getState().medicines.findIndex(function (x) { return x.id === editing.id; });
if (idx >= 0) S.getState().medicines[idx] = editing;
} else {
var created = S.normalizeMedicine(Object.assign({ id: S.uid(), createdAt: new Date().toISOString(), active: true }, payload));
S.getState().medicines.push(created);
}
S.save();
S.closeModal();
S.toast(isNew ? 'تمت إضافة ' + name : 'تم حفظ التعديلات', { type: 'success' });
S.renderAll();
if (isNew && 'Notification' in window && Notification.permission === 'default') {
setTimeout(function () { S.askNotifications('first-dose'); }, 500);
}
});
}

return { openMedicineForm: openMedicineForm };
};
