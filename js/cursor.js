/* Custom desktop cursor: dot + trailing ring, magnetic buttons, labelled states for project cards.
   Only runs on devices with a real mouse. Touch devices keep the normal interface. */
(function () {
  'use strict';
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine) return;

  var root = document.documentElement;
  var dot = document.getElementById('cursorDot'), ring = document.getElementById('cursorRing'), label = document.getElementById('cursorLabel');
  if (!dot || !ring) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('has-cursor');

  // Put the cursor in the browser's top layer so it also shows above open dialogs (gallery, command menu).
  var canPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
  function toFront() {
    if (!canPopover) return;
    [dot, ring].forEach(function (el) { try { el.hidePopover(); } catch (e) {} try { el.showPopover(); } catch (e) {} });
  }
  if (canPopover) {
    [dot, ring].forEach(function (el) { el.setAttribute('popover', 'manual'); });
    toFront();
    var mo = new MutationObserver(toFront);
    document.querySelectorAll('dialog').forEach(function (d) { mo.observe(d, { attributes: true, attributeFilter: ['open'] }); });
  }

  var mx = -100, my = -100, rx = -100, ry = -100, raf = 0, shown = false;
  function loop() {
    var k = reduce ? 1 : 0.2;
    rx += (mx - rx) * k; ry += (my - ry) * k;
    ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    if (Math.abs(mx - rx) > 0.15 || Math.abs(my - ry) > 0.15) raf = requestAnimationFrame(loop); else raf = 0;
  }
  window.addEventListener('mousemove', function (e) {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
    if (!shown) { shown = true; rx = mx; ry = my; root.classList.add('cursor-on'); }
    if (!raf) raf = requestAnimationFrame(loop);
    magnet(e);
  }, { passive: true });
  document.addEventListener('mouseleave', function () { root.classList.remove('cursor-on'); shown = false; });
  window.addEventListener('mousedown', function () { ring.classList.add('is-down'); });
  window.addEventListener('mouseup', function () { ring.classList.remove('is-down'); });

  /* ---- hover states ---- */
  var cls = ['is-link', 'is-btn', 'is-label', 'is-text'];
  function setState(state, text) {
    cls.forEach(function (c) { ring.classList.toggle(c, c === state); });
    label.textContent = text || '';
  }
  document.addEventListener('mouseover', function (e) {
    var t = e.target; if (!t.closest) return;
    var lab = t.closest('[data-cursor]');
    if (lab) return setState('is-label', lab.getAttribute('data-cursor'));           // VIEW / EXPLORE / OPEN
    if (t.closest('input, textarea')) return setState('is-text');
    if (t.closest('[data-magnetic], .btn, .chip, .chat-fab')) return setState('is-btn');
    if (t.closest('a, button, select, label, summary, .faq-q, .cmd-item')) return setState('is-link');
    if (t.closest('.pcard')) return setState('is-link');                              // soft ring over the rest of a project card
    setState(null);
  }, { passive: true });

  /* ---- magnetic effect ---- */
  var magEl = null;
  function resetMag(el) { if (el) { el.style.transform = ''; el.style.transition = 'transform 0.5s cubic-bezier(.22,1,.36,1), background .25s, color .25s, border-color .25s, box-shadow .25s'; } }
  function magnet(e) {
    if (reduce) return;
    var el = e.target.closest ? e.target.closest('[data-magnetic]') : null;
    if (magEl && magEl !== el) { resetMag(magEl); magEl = null; }
    if (!el) return;
    magEl = el;
    var r = el.getBoundingClientRect();
    var dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    el.style.transition = 'transform 0.15s linear, background .25s, color .25s, border-color .25s, box-shadow .25s';
    el.style.transform = 'translate(' + (dx * 14).toFixed(1) + 'px,' + (dy * 12).toFixed(1) + 'px)';
  }
  document.addEventListener('mouseout', function (e) {
    var el = e.target.closest ? e.target.closest('[data-magnetic]') : null;
    if (el && !el.contains(e.relatedTarget)) { resetMag(el); if (magEl === el) magEl = null; }
  });
})();
