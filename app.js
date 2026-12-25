/* مُرتِّب — ترتيب مهام بقواعد صريحة. بدون أي مورد خارجي. */
(function () {
  'use strict';

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function toLatin(s) {
    return String(s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48); });
  }
  function pad(n) { return String(n).padStart(2, '0'); }

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  var $ = function (id) { return document.getElementById(id); };
  var input = $('input'), errEl = $('err'), out = $('out'), emptyEl = $('empty'), hint = $('hint');

  var KEY = 'murattib-v1';
  var tasks = [];

  function today() {
    var d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function dayNum(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }

  function showErr(msg) {
    if (!msg) { errEl.hidden = true; errEl.textContent = ''; return; }
    errEl.textContent = msg;
    errEl.hidden = false;
  }

  /* تحقق برجوع التقويم — مش بمدى الأرقام */
  function validYMD(y, m, d) {
    if (!(y >= 1000 && y <= 9999) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return null;
    var dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return new Date(y, m - 1, d);
  }

  /* بيرجّع {date: Date|null, rest: string, bad: bool} — التحويل للاتينى للمطابقة بس، والنص بيرجع من السطر الأصلى. */
  function splitDate(line) {
    var orig = String(line || '');
    var t = toLatin(orig);
    var thisYear = new Date().getFullYear();
    function restOf(m) { return orig.slice(0, m[1].length).trim(); }

    var iso = t.match(/^(.*?)\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/);
    if (iso) {
      var d1 = validYMD(+iso[2], +iso[3], +iso[4]);
      return { date: d1, rest: restOf(iso), bad: d1 === null };
    }
    var sl = t.match(/^(.*\s|)(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?\s*$/);
    if (sl) {
      var y2 = sl[4] ? (+sl[4] < 100 ? 2000 + (+sl[4]) : +sl[4]) : thisYear;
      var d2 = validYMD(y2, +sl[3], +sl[2]);
      return { date: d2, rest: restOf(sl), bad: d2 === null };
    }
    var long = t.match(/^(.*\s|)(\d{1,2})\s+([\u0600-\u06FFa-zA-Z]+)(?:\s+(\d{4}))?\s*$/);
    if (long) {
      var mon = long[3];
      var idx = MONTHS.findIndex(function (m) { return m === mon || m.indexOf(mon) === 0; });
      if (idx >= 0) {
        var y3 = long[4] ? +long[4] : thisYear;
        var d3 = validYMD(y3, idx + 1, +long[2]);
        return { date: d3, rest: restOf(long), bad: d3 === null };
      }
    }
    return { date: null, rest: orig.trim(), bad: false };
  }

  function parse(text) {
    var lines = String(text || '').split('\n');
    var list = [], bad = [];
    lines.forEach(function (raw, i) {
      var line = raw.trim();
      if (!line) return;
      var imp = /^!/.test(line);
      if (imp) line = line.slice(1).trim();
      var r = splitDate(line);
      if (r.bad) { bad.push(line); return; }
      list.push({ id: 't' + i + '-' + Math.random().toString(36).slice(2, 7), text: r.rest || line, date: r.date ? dayNum(r.date) : null, imp: imp, done: false, ord: i });
    });
    return { list: list, bad: bad };
  }

  function bucketOf(day) {
    var t = dayNum(today());
    if (day === null) return 'nodate';
    var diff = day - t;
    if (diff < 0) return 'late';
    if (diff === 0) return 'today';
    if (diff === 1) return 'tomorrow';
    if (diff <= 7) return 'week';
    return 'later';
  }

  var SECTIONS = [
    { key: 'late', title: 'متأخر', cls: 'late' },
    { key: 'today', title: 'النهاردة', cls: 'today' },
    { key: 'tomorrow', title: 'بكرة', cls: 'tomorrow' },
    { key: 'week', title: 'الأسبوع', cls: 'week' },
    { key: 'later', title: 'بعد الأسبوع', cls: 'later' },
    { key: 'nodate', title: 'من غير تاريخ', cls: 'nodate' }
  ];

  function reasonOf(t) {
    if (t.date === null) return 'من غير تاريخ — مفيش خانة زمنية';
    var diff = t.date - dayNum(today());
    if (diff < 0) { var k = Math.abs(diff); return k === 1 ? 'متأخر يوم' : 'متأخر ' + ar(k) + ' أيام'; }
    if (diff === 0) return 'النهاردة';
    if (diff === 1) return 'بكرة';
    return 'بعد ' + ar(diff) + (diff === 2 ? ' يومين' : (diff <= 10 ? ' أيام' : ' يوم'));
  }

  function fmtDay(day) {
    var d = new Date(day * 86400000);
    return ar(d.getUTCDate()) + ' ' + MONTHS[d.getUTCMonth()];
  }

  function render() {
    out.innerHTML = '';
    var has = tasks.length > 0;
    emptyEl.hidden = has;
    if (!has) return;

    var groups = {};
    SECTIONS.forEach(function (s) { groups[s.key] = []; });
    tasks.forEach(function (t) { groups[bucketOf(t.date)].push(t); });

    SECTIONS.forEach(function (s) {
      var items = groups[s.key];
      if (!items.length) return;
      items.sort(function (a, b) {
        if (a.imp !== b.imp) return a.imp ? -1 : 1;
        var ad = a.date === null ? Infinity : a.date;
        var bd = b.date === null ? Infinity : b.date;
        if (ad !== bd) return ad - bd;
        return a.ord - b.ord;
      });
      var sec = document.createElement('section');
      sec.className = 'sec ' + s.cls;
      var h = document.createElement('div');
      h.className = 'sec-h';
      var h2 = document.createElement('h2');
      h2.textContent = s.title;
      var c = document.createElement('span');
      c.className = 'count';
      c.textContent = ar(items.length);
      h.appendChild(h2); h.appendChild(c);
      sec.appendChild(h);

      items.forEach(function (t) {
        var row = document.createElement('div');
        row.className = 'task' + (t.done ? ' done' : '');
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !!t.done;
        cb.setAttribute('aria-label', 'تمّت');
        cb.addEventListener('change', function () { t.done = cb.checked; save(); render(); });
        var body = document.createElement('div');
        body.className = 'body';
        var txt = document.createElement('div');
        txt.className = 'txt';
        txt.textContent = t.text;
        var chips = document.createElement('div');
        chips.className = 'chips';
        if (t.imp) { var ci = document.createElement('span'); ci.className = 'chip imp'; ci.textContent = 'مهم'; chips.appendChild(ci); }
        if (t.date !== null) { var cd = document.createElement('span'); cd.className = 'chip'; cd.textContent = fmtDay(t.date); chips.appendChild(cd); }
        var cr = document.createElement('span');
        cr.className = 'chip ' + s.cls;
        cr.textContent = reasonOf(t);
        chips.appendChild(cr);
        body.appendChild(txt); body.appendChild(chips);
        row.appendChild(cb); row.appendChild(body);
        sec.appendChild(row);
      });
      out.appendChild(sec);
    });
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch (e) { console.error(e); }
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return [];
      var v = JSON.parse(raw);
      if (!Array.isArray(v)) return [];
      return v.filter(function (t) { return t && typeof t.text === 'string'; }).map(function (t, i) {
        return { id: t.id || 'r' + i, text: t.text, date: (typeof t.date === 'number' ? t.date : null), imp: !!t.imp, done: !!t.done, ord: typeof t.ord === 'number' ? t.ord : i };
      });
    } catch (e) { console.error(e); return []; }
  }

  function clearOut() {
    out.innerHTML = '';
    emptyEl.hidden = false;
  }

  function go() {
    var res = parse(input.value);
    if (res.bad.length) {
      clearOut();
      showErr('التاريخ ده مش موجود في التقويم: ' + res.bad[0] + ' — راجع اليوم والشهر.');
      return;
    }
    if (!res.list.length) {
      clearOut();
      showErr('مفيش مهام — اكتب مهمة واحدة على الأقل، كل مهمة في سطر.');
      return;
    }
    showErr('');
    tasks = res.list;
    hint.hidden = true;
    save();
    render();
  }

  $('go').addEventListener('click', go);
  $('clearDone').addEventListener('click', function () {
    var before = tasks.length;
    tasks = tasks.filter(function (t) { return !t.done; });
    if (tasks.length === before) { showErr('مفيش مهمة متعلّمة كمنجزة.'); return; }
    showErr(''); save(); render();
  });

  var themeBtn = $('theme');
  var saved = null;
  try { saved = localStorage.getItem('murattib-theme'); } catch (e) { console.error(e); }
  if (saved === 'dark') document.documentElement.classList.add('dark');
  themeBtn.addEventListener('click', function () {
    var dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('murattib-theme', dark ? 'dark' : 'light'); } catch (e) { console.error(e); }
  });

  /* تشغيل */
  tasks = load();
  if (tasks.length) {
    input.value = tasks.map(function (t) {
      var line = (t.imp ? '! ' : '') + t.text;
      if (t.date !== null) { var d = new Date(t.date * 86400000); line += ' ' + ar(d.getUTCDate()) + ' ' + MONTHS[d.getUTCMonth()] + ' ' + ar(d.getUTCFullYear()); }
      return line;
    }).join('\n');
    render();
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (e) { console.error(e); });
    });
  }
})();
