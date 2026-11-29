/* دوائي — محرّك النغمات والصور واقتراحات الأسماء والنطق (منفصل عن app.js لحجم الملف) */
window.DAWExtra = function (S) {
  'use strict';
  /* ---------------- alert tones ---------------- */
  var MEDIA_DB = 'dawaei_media';
  var MEDIA_STORE = 'tones';
  var audioCtx = null;
  var customBlob = null;
  var customUrl = null;

  function getAudioCtx() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume().catch(function () {});
      return audioCtx;
    } catch (e) { return null; }
  }
  function unlockAudio() { getAudioCtx(); }

  function mediaDB() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no-idb')); return; }
      var req = indexedDB.open(MEDIA_DB, 2);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE);
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('idb')); };
    });
  }
  function idbPut(key, value) {
    return mediaDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).put(value, key);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }
  function idbGet(key) {
    return mediaDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(MEDIA_STORE, 'readonly');
        var r = tx.objectStore(MEDIA_STORE).get(key);
        r.onsuccess = function () { db.close(); resolve(r.result || null); };
        r.onerror = function () { db.close(); reject(r.error); };
      });
    });
  }
  function idbDel(key) {
    return mediaDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(MEDIA_STORE, 'readwrite');
        tx.objectStore(MEDIA_STORE).delete(key);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }

  function idbPutStore(store, key, value) {
    return mediaDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(value, key);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }
  function idbGetStore(store, key) {
    return mediaDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, 'readonly');
        var r = tx.objectStore(store).get(key);
        r.onsuccess = function () { db.close(); resolve(r.result || null); };
        r.onerror = function () { db.close(); reject(r.error); };
      });
    });
  }

  var photoUrlCache = {};
  function loadPhotoUrl(id) {
    if (!id) return Promise.resolve(null);
    if (photoUrlCache[id]) return Promise.resolve(photoUrlCache[id]);
    return idbGetStore('photos', id).then(function (rec) {
      if (!rec || !rec.blob) return null;
      var u = URL.createObjectURL(rec.blob);
      photoUrlCache[id] = u;
      return u;
    }).catch(function () { return null; });
  }
  function hydratePhotos(root) {
    S.$$('[data-photo-id]', root || document).forEach(function (el) {
      var id = el.getAttribute('data-photo-id');
      if (!id) return;
      loadPhotoUrl(id).then(function (u) {
        if (!u) return;
        el.style.backgroundImage = 'url("' + u + '")';
        el.classList.add('has-photo');
        el.setAttribute('aria-label', 'صورة علبة الدوا');
      });
    });
  }
  function compressImage(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        try {
          var scale = Math.min(1, (maxSide || 640) / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          c.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('blob')); }, 'image/jpeg', quality || 0.72);
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  function playBuiltInTone(id, vol) {
    var ctx = getAudioCtx();
    if (!ctx) return 0.9;
    var now = ctx.currentTime;
    var master = ctx.createGain();
    master.gain.value = Math.max(0.0001, vol);
    master.connect(ctx.destination);
    function note(freq, start, dur, type, peak) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now + start);
      g.gain.exponentialRampToValueAtTime(peak || 0.3, now + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(g).connect(master);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    }
    var len = 0.9;
    if (id === 'bell') {
      len = 1.7;
      [1046.5, 1318.5, 1568].forEach(function (f, i) {
        note(f, i * 0.16, 0.95, 'triangle', 0.28);
        note(f * 2, i * 0.16, 0.5, 'sine', 0.07);
      });
    } else if (id === 'alarm') {
      len = 1.0;
      [0, 0.22, 0.44, 0.66].forEach(function (t) {
        note(760, t, 0.15, 'square', 0.16);
        note(1010, t, 0.15, 'square', 0.08);
      });
    } else if (id === 'marimba') {
      len = 1.0;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { note(f, i * 0.14, 0.45, 'sine', 0.34); });
    } else if (id === 'pulse') {
      len = 1.1;
      [0, 0.5].forEach(function (t) { note(392, t, 0.3, 'sine', 0.38); note(196, t, 0.32, 'sine', 0.18); });
    } else {
      len = 0.8;
      [880, 1174].forEach(function (f, i) { note(f, i * 0.18, 0.2, 'sine', 0.3); });
    }
    return len;
  }

  function loadCustomBlob() {
    if (customBlob) return Promise.resolve(customBlob);
    return idbGet('custom').then(function (rec) {
      if (rec && rec.blob) { customBlob = rec.blob; return customBlob; }
      return null;
    }).catch(function () { return null; });
  }

  function playCustomTone(vol) {
    return loadCustomBlob().then(function (blob) {
      if (!blob) return false;
      try {
        if (customUrl) URL.revokeObjectURL(customUrl);
        customUrl = URL.createObjectURL(blob);
        var a = new Audio(customUrl);
        a.volume = Math.max(0, Math.min(1, vol));
        var pr = a.play();
        if (pr && pr.catch) pr.catch(function () {});
        return true;
      } catch (e) { return false; }
    }).catch(function () { return false; });
  }

  function playAlertTone(opts) {
    opts = opts || {};
    if (!opts.force && !S.getState().settings.sound) return;
    var vol = S.clamp(S.num(S.getState().settings.volume, 0.8), 0, 1);
    if (vol <= 0.001) return;
    var reps = Math.max(1, Math.min(3, opts.repeats || 1));
    var id = opts.toneId || S.getState().settings.toneId || 'chime';
    if (id === 'custom') {
      playCustomTone(vol).then(function (ok) {
        if (!ok && !opts.quiet) playBuiltInTone('chime', vol);
      });
      return;
    }
    var played = 0;
    function once() {
      var len = playBuiltInTone(id, vol);
      played++;
      if (played < reps) setTimeout(once, (len + 0.35) * 1000);
    }
    once();
  }

  function saveCustomTone(file) {
    if (!file) return;
    if (!/^audio\//.test(file.type) && !/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|amr)$/i.test(file.name)) {
      S.toast('الملف ده مش ملف صوتي. اختار MP3 أو M4A أو WAV.', { type: 'danger' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      S.toast('الملف كبير أوي (أكبر من ٨ ميجا). اختار ملف أصغر.', { type: 'danger', duration: 6000 });
      return;
    }
    idbPut('custom', { blob: file, name: file.name, type: file.type, size: file.size, addedAt: new Date().toISOString() })
      .then(function () {
        customBlob = file;
        S.getState().settings.toneId = 'custom';
        S.getState().settings.customToneName = String(file.name).slice(0, 120);
        S.save();
        if (S.getActiveTab() === 'settings') S.renderSettings();
        S.toast('نغمة التنبيه بقت: ' + file.name, { type: 'success' });
        playAlertTone({ force: true });
      })
      .catch(function () {
        S.toast('مقدرتش أحفظ الملف على الجهاز. جرّب ملف تاني.', { type: 'danger' });
      });
  }

  function resetCustomTone() {
    customBlob = null;
    if (customUrl) { try { URL.revokeObjectURL(customUrl); } catch (e) {} customUrl = null; }
  }

  /* ---------------- drug name suggestions ---------------- */
  var drugReady = null;
  var drugIndex = { built: false, en: [], ar: [], enKey: [], arKey: [] };

  function normArabic(str) {
    return String(str)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىئ]/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  function normLatin(str) {
    return String(str).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function isArabic(str) { return /[\u0621-\u064A]/.test(String(str)); }

  function drugSource() {
    if (window.DRUG_DB) return window.DRUG_DB;
    var parts = window.DRUG_DB_PARTS;
    if (!parts || !parts.length) return null;
    var en = [], ar = [];
    parts.forEach(function (p) {
      if (p && p.en) en.push(p.en);
      if (p && p.ar) ar.push(p.ar);
    });
    window.DRUG_DB = { en: en.join('\n'), ar: ar.join('\n') };
    return window.DRUG_DB;
  }

  /* مفتاح صوتي: بيشيل الحروف المتحركة ويوحّد الحروف المتشابهة في النطق (عربي وإنجليزي) عشان الغلط الإملائي واختلاف الكتابة */
  var AR_SK = { 'ب': 'B', 'ت': 'T', 'ط': 'T', 'ث': 'S', 'ج': 'K', 'خ': 'K', 'د': 'T', 'ض': 'T', 'ذ': 'S', 'ظ': 'S', 'ز': 'S', 'ر': 'R', 'س': 'S', 'ص': 'S', 'ش': 'S', 'غ': 'K', 'ق': 'K', 'ك': 'K', 'ف': 'F', 'ل': 'L', 'م': 'M', 'ن': 'N' };
  function skel(str, ar) {
    var out = '', i, c, p = '', t = String(str).toLowerCase();
    if (ar) {
      t = normArabic(t);
      for (i = 0; i < t.length; i++) {
        c = AR_SK[t.charAt(i)] || (/[a-z]/.test(t.charAt(i)) ? skelLatinChar(t, i) : '');
        if (c && c !== p) out += c;
        if (c) p = c;
      }
      return out;
    }
    t = t.replace(/ph/g, 'f').replace(/sh/g, 's').replace(/ch/g, 'k').replace(/kh/g, 'k').replace(/th/g, 't').replace(/gh/g, 'g').replace(/x/g, 'ks').replace(/ck/g, 'k').replace(/qu/g, 'k');
    for (i = 0; i < t.length; i++) {
      c = skelLatinChar(t, i);
      if (c && c !== p) out += c;
      if (c) p = c;
    }
    return out;
  }
  function skelLatinChar(t, i) {
    var ch = t.charAt(i), nx = t.charAt(i + 1);
    if (ch === 'b' || ch === 'p') return 'B';
    if (ch === 'f' || ch === 'v') return 'F';
    if (ch === 'c') return /[eiy]/.test(nx) ? 'S' : 'K';
    if (ch === 'k' || ch === 'q' || ch === 'g' || ch === 'j') return 'K';
    if (ch === 's' || ch === 'z') return 'S';
    if (ch === 't' || ch === 'd') return 'T';
    if (ch === 'l') return 'L';
    if (ch === 'm') return 'M';
    if (ch === 'n') return 'N';
    if (ch === 'r') return 'R';
    return '';
  }
  function phoneScore(qs, ns) {
    if (!ns || ns.length < 2) return -1;
    if (ns === qs) return 50;
    if (ns.indexOf(qs) === 0 && qs.length >= 3) return 47 - Math.min(8, ns.length - qs.length);
    var max = qs.length <= 4 ? 0 : qs.length <= 6 ? 1 : 2;
    if (!max || Math.abs(ns.length - qs.length) > max) return -1;
    var d = editDistance(qs, ns, max);
    return d <= max ? 45 - d * 6 : -1;
  }

  function buildDrugIndex() {
    if (drugIndex.built) return;
    var db = drugSource();
    if (!db) return;
    drugIndex.en = String(db.en || '').split('\n').filter(Boolean);
    drugIndex.ar = String(db.ar || '').split('\n').filter(Boolean);
    drugIndex.enKey = drugIndex.en.map(normLatin);
    drugIndex.arKey = drugIndex.ar.map(normArabic);
    drugIndex.enSk = drugIndex.enKey.map(function (k) { return skel(k.split(' ')[0], false); });
    drugIndex.arSk = drugIndex.arKey.map(function (k) { return skel(k.split(' ')[0], true); });
    drugIndex.built = true;
  }

  function loadDrugDB() {
    if (drugReady) return drugReady;
    drugReady = new Promise(function (resolve) {
      if (drugSource()) { buildDrugIndex(); resolve(true); return; }
      var files = ['./drugs-1.js', './drugs-2.js', './drugs-3.js', './drugs-4.js', './drugs-5.js', './drugs-6.js'];
      var i = 0;
      function next() {
        if (i >= files.length) { try { buildDrugIndex(); } catch (e) {} resolve(!!window.DRUG_DB); return; }
        var sc = document.createElement('script');
        sc.src = files[i++];
        sc.async = true;
        sc.onload = next;
        sc.onerror = next;
        document.head.appendChild(sc);
      }
      next();
    });
    return drugReady;
  }

  function maxEdit(q) { return q.length <= 4 ? 1 : q.length <= 7 ? 2 : 3; }

  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      var best = cur[0];
      var ac = a.charCodeAt(i - 1);
      for (j = 1; j <= b.length; j++) {
        var cost = ac === b.charCodeAt(j - 1) ? 0 : 1;
        var v = prev[j] + 1;
        if (cur[j - 1] + 1 < v) v = cur[j - 1] + 1;
        if (prev[j - 1] + cost < v) v = prev[j - 1] + cost;
        cur[j] = v;
        if (v < best) best = v;
      }
      if (best > max) return max + 1;
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[b.length];
  }

  function isSubsequence(q, key) {
    var i = 0, j = 0;
    while (i < q.length && j < key.length) {
      if (q.charCodeAt(i) === key.charCodeAt(j)) i++;
      j++;
    }
    return i === q.length;
  }

  function scoreName(q, key) {
    if (!key) return -1;
    if (key === q) return 120;
    if (key.indexOf(q) === 0) return 100 - Math.min(20, key.length - q.length);
    var idx = key.indexOf(' ' + q);
    if (idx > 0) return 80 - Math.min(15, idx);
    if (key.indexOf(q) > 0) return 70 - Math.min(15, key.indexOf(q));
    if (q.length < 3) return -1;
    var max = maxEdit(q);
    var head = key.split(' ')[0];
    if (Math.abs(head.length - q.length) <= max) {
      var hd = editDistance(q, head, max);
      if (hd <= max) return 65 - hd * 7 - Math.min(10, Math.abs(head.length - q.length));
    }
    if (key.length - q.length <= 4 && isSubsequence(q, key)) return 45 - Math.min(10, key.length - q.length);
    if (key.charAt(0) !== q.charAt(0) && q.length > 3) return -1;
    var d = editDistance(q, key, max);
    return d <= max ? 50 - d * 8 : -1;
  }

  function suggestDrugNames(query, limit) {
    if (!drugIndex.built) return [];
    var raw = String(query || '').trim();
    if (raw.length < 2) return [];
    var arabic = isArabic(raw);
    var q = arabic ? normArabic(raw) : normLatin(raw);
    if (q.length < 2) return [];
    var list = arabic ? drugIndex.ar : drugIndex.en;
    var keys = arabic ? drugIndex.arKey : drugIndex.enKey;
    var hits = [];
    var qs = skel(q.split(' ')[0], arabic), usePh = qs.length >= 3;
    var sks = arabic ? drugIndex.arSk : drugIndex.enSk, i, sc;
    for (i = 0; i < list.length; i++) {
      sc = scoreName(q, keys[i]);
      if (usePh && sc < 50) { var ps = phoneScore(qs, sks[i]); if (ps > sc) sc = ps; }
      if (sc > 0) hits.push({ name: list[i], score: sc });
    }
    if (arabic && usePh) {
      /* اسم عربي مكتوب بالنطق: دور كمان في الأسماء الإنجليزي */
      for (i = 0; i < drugIndex.en.length; i++) {
        sc = phoneScore(qs, drugIndex.enSk[i]);
        if (sc > 0) hits.push({ name: drugIndex.en[i], score: sc - 4 });
      }
    }
    hits.sort(function (a, b) { return b.score - a.score || a.name.length - b.name.length; });
    var seen = {}, out = [];
    for (var k = 0; k < hits.length && out.length < limit; k++) {
      var low = hits[k].name.toLowerCase();
      if (seen[low]) continue;
      seen[low] = 1;
      out.push(hits[k].name);
    }
    return out;
  }

  function setupDrugAutocomplete(root) {
    var input = S.$('#f-name', root);
    var list = S.$('#acList', root);
    if (!input || !list) return;
    var items = [];
    var activeIdx = -1;
    var timer = null;

    function close() {
      list.hidden = true;
      list.innerHTML = '';
      items = [];
      activeIdx = -1;
      input.setAttribute('aria-expanded', 'false');
    }
    function highlight(i) {
      activeIdx = i;
      S.$$('.ac-item', list).forEach(function (b, idx) {
        b.classList.toggle('is-active', idx === i);
        b.setAttribute('aria-selected', String(idx === i));
      });
    }
    function open(names) {
      items = names;
      if (!names.length) { close(); return; }
      list.innerHTML = names.map(function (n) {
        return '<button type="button" class="ac-item" role="option" aria-selected="false" data-ac="' + S.escapeHtml(n) + '">' +
          '<span class="ac-ic">' + S.ICONS.pills + '</span><span class="ac-name">' + S.escapeHtml(n) + '</span></button>';
      }).join('');
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      highlight(-1);
    }
    function pick(name) {
      input.value = name;
      close();
      input.focus();
      var err = S.$('#err-name', root);
      if (err) err.hidden = true;
    }

    input.setAttribute('autocomplete', 'off');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', 'acList');

    input.addEventListener('input', function () {
      clearTimeout(timer);
      var v = input.value.trim();
      if (v.length < 2) { close(); return; }
      timer = setTimeout(function () {
        loadDrugDB().then(function (ok) {
          if (!ok) { close(); return; }
          if (input.value.trim() !== v) return;
          open(suggestDrugNames(v, 6));
        });
      }, 120);
    });
    input.addEventListener('keydown', function (e) {
      if (list.hidden || !items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); highlight(Math.min(items.length - 1, activeIdx + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(Math.max(0, activeIdx - 1)); }
      else if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); pick(items[activeIdx]); }
      else if (e.key === 'Escape') { close(); }
    });
    input.addEventListener('blur', function () { setTimeout(close, 150); });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-ac]') : null;
      if (!btn) return;
      pick(btn.getAttribute('data-ac'));
    });
  }

  /* ---------------- elderly mode + speech ---------------- */
  function applyElderly() {
    document.documentElement.setAttribute('data-elderly', S.getState().settings.elderly ? 'on' : 'off');
    var btn = S.$('#elderlyToggle');
    if (btn) btn.setAttribute('aria-pressed', String(!!S.getState().settings.elderly));
  }

  var voiceList = [];
  function loadVoices() {
    try { voiceList = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; } catch (e) { voiceList = []; }
    return voiceList;
  }
  function arabicVoice() {
    var vs = voiceList.length ? voiceList : loadVoices();
    for (var i = 0; i < vs.length; i++) { if (/^ar/i.test(vs[i].lang)) return vs[i]; }
    return null;
  }
  function speechSupported() { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }

  function speakText(text) {
    if (!speechSupported()) { S.toast('المتصفح ده مش بيدعم النطق.', { type: 'danger' }); return false; }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      var v = arabicVoice();
      if (v) u.voice = v;
      u.lang = v ? v.lang : 'ar-EG';
      u.rate = 0.92;
      u.pitch = 1;
      u.volume = S.clamp(S.num(S.getState().settings.volume, 0.9), 0.1, 1);
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  function speakDose(dose) {
    var med = dose.med || S.getMed(dose.medicineId);
    if (!med) return;
    var parts = ['وقت دوا ' + med.name];
    if (med.doseAmount) parts.push('الجرعة ' + med.doseAmount + ' ' + med.doseUnit);
    parts.push('الساعة ' + S.fmtTime(dose.time));
    if (med.notes) parts.push(med.notes);
    var ok = speakText(parts.join('. '));
    if (ok && !arabicVoice()) {
      S.toast('جهازك ملقاش صوت عربي مثبت — بننطق بالصوت المتاح. تقدر تنزّل صوت عربي من إعدادات الموبايل.', { duration: 7000 });
    }
  }

  function speakSummary() {
    var meds = S.getState().medicines.filter(function (m) { return m.active; });
    if (!meds.length) { S.toast('مفيش أدوية ننطقها'); return; }
    var lines = meds.slice(0, 8).map(function (m) {
      return m.name + '، ' + (m.doseAmount ? m.doseAmount + ' ' + m.doseUnit + '، ' : '') + S.scheduleLabel(m) + (m.times.length ? ' الساعة ' + m.times.map(function(t){return S.fmtTime(t);}).join(' و ') : '');
    });
    speakText('أدويتك الحالية. ' + lines.join('. '));
  }


  return {
    playAlertTone: playAlertTone,
    saveCustomTone: saveCustomTone,
    resetCustomTone: resetCustomTone,
    setupDrugAutocomplete: setupDrugAutocomplete,
    hydratePhotos: hydratePhotos,
    compressImage: compressImage,
    idbPutStore: idbPutStore,
    idbGetStore: idbGetStore,
    idbDel: idbDel,
    applyElderly: applyElderly,
    speakText: speakText,
    speakDose: speakDose,
    speakSummary: speakSummary,
    speechSupported: speechSupported,
    loadVoices: loadVoices,
    unlockAudio: unlockAudio,
    suggestDrugNames: suggestDrugNames,
    loadDrugDB: loadDrugDB
  };
};
