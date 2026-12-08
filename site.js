/* Math 111A final review: shared page behaviour (answers, plan checkboxes, quick-check quizzes). */
(function () {
  'use strict';
  var KEY = 'm111a-';
  /* the show/hide buttons leave the practice sets inside the course notes alone; printing opens everything */
  var all = function (open, every) { document.querySelectorAll('details').forEach(function (d) { if (every || !d.closest('.ptest')) d.open = open; }); };
  var o = document.getElementById('openAll'), c = document.getElementById('closeAll');
  if (o) o.addEventListener('click', function () { all(true); });
  if (c) c.addEventListener('click', function () { all(false); });
  window.addEventListener('beforeprint', function () { all(true, true); });

  /* remembered checkboxes: plan days, diagnostic items, "done" marks */
  document.querySelectorAll('input[type=checkbox][data-keep]').forEach(function (b) {
    var k = KEY + b.getAttribute('data-keep');
    try { if (localStorage.getItem(k) === '1') b.checked = true; } catch (e) {}
    b.addEventListener('change', function () { try { localStorage.setItem(k, b.checked ? '1' : '0'); } catch (e) {} tally(); });
  });
  function tally() {
    document.querySelectorAll('[data-tally]').forEach(function (out) {
      var grp = out.getAttribute('data-tally');
      var bs = (out.closest('[data-tally-root]') || document).querySelectorAll('input[data-keep^="' + grp + '"]');
      var n = 0; bs.forEach(function (b) { if (b.checked) n++; });
      out.textContent = n + ' / ' + bs.length;
    });
  }
  tally();

  /* quick-check quizzes: <div class="tf" data-a="T|F|any-label"> with buttons carrying data-v */
  var score = {};
  document.querySelectorAll('.tf').forEach(function (q) {
    var ans = q.getAttribute('data-a'), grp = q.getAttribute('data-g') || 'q';
    var fb = q.querySelector('.fb');
    q.querySelectorAll('button[data-v]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (q.classList.contains('done')) return;
        var ok = b.getAttribute('data-v') === ans;
        q.classList.add('done', ok ? 'right' : 'wrong');
        b.classList.add('picked');
        q.querySelectorAll('button[data-v]').forEach(function (x) { x.disabled = true; if (x.getAttribute('data-v') === ans) x.classList.add('key'); });
        if (fb) fb.hidden = false;
        score[grp] = score[grp] || { r: 0, n: 0 }; score[grp].n++; if (ok) score[grp].r++;
        var out = document.querySelector('[data-score="' + grp + '"]');
        if (out) out.textContent = score[grp].r + ' right out of ' + score[grp].n + ' answered';
      });
    });
  });
  document.querySelectorAll('button[data-reset]').forEach(function (b) {
    b.addEventListener('click', function () {
      var grp = b.getAttribute('data-reset');
      document.querySelectorAll('.tf[data-g="' + grp + '"]').forEach(function (q) {
        q.classList.remove('done', 'right', 'wrong');
        q.querySelectorAll('button[data-v]').forEach(function (x) { x.disabled = false; x.classList.remove('picked', 'key'); });
        var fb = q.querySelector('.fb'); if (fb) fb.hidden = true;
      });
      score[grp] = { r: 0, n: 0 };
      var out = document.querySelector('[data-score="' + grp + '"]'); if (out) out.textContent = '';
    });
  });

  /* essentials page: quiz mode blurs each breakdown until it is clicked */
  var qb = document.getElementById('quizBtn');
  if (qb) {
    var bds = document.querySelectorAll('.bd');
    var show = function (b) { if (document.body.classList.contains('quiz')) { b.classList.add('shown'); b.removeAttribute('title'); b.removeAttribute('tabindex'); } };
    qb.addEventListener('click', function () {
      var on = document.body.classList.toggle('quiz');
      qb.setAttribute('aria-pressed', on ? 'true' : 'false');
      qb.textContent = on ? 'Quiz mode on: click a blurred breakdown to reveal it' : 'Quiz mode: blur the breakdowns';
      bds.forEach(function (b) {
        b.classList.remove('shown');
        if (on) { b.setAttribute('tabindex', '0'); b.title = 'Click to reveal'; } else { b.removeAttribute('tabindex'); b.removeAttribute('title'); }
      });
    });
    bds.forEach(function (b) {
      b.addEventListener('click', function () { show(b); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(b); } });
    });
  }

  /* mock-exam timer */
  var tb = document.getElementById('timerBtn'), to = document.getElementById('timerOut');
  if (tb && to) {
    var end = null, iv = null;
    var show = function () {
      var s = Math.max(0, Math.round((end - Date.now()) / 1000));
      to.textContent = Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      if (s === 0) { clearInterval(iv); iv = null; tb.textContent = 'Start 2-hour timer'; to.textContent = 'Time. Pens down.'; }
    };
    tb.addEventListener('click', function () {
      if (iv) { clearInterval(iv); iv = null; tb.textContent = 'Start 2-hour timer'; to.textContent = 'stopped'; return; }
      end = Date.now() + 2 * 3600 * 1000; iv = setInterval(show, 1000); show(); tb.textContent = 'Stop timer';
    });
  }
})();
