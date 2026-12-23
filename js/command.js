/* Command menu: press Ctrl+K (or Cmd+K on Mac) anywhere. Arrow keys to move, Enter to run, Esc to close. */
(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {};
  var dlg = document.getElementById('cmd'), input = document.getElementById('cmdInput'), list = document.getElementById('cmdList'), openBtn = document.getElementById('cmdOpen');
  if (!dlg) return;
  var snd = function (n) { if (window.Sound) window.Sound.play(n); };

  var ICON = {
    go: '<svg viewBox="0 0 24 24"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    act: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>'
  };
  function link(url) { return function () { window.open(url, '_blank', 'noopener'); }; }
  function go(id) { return function () { window.Site.scrollToId(id); }; }
  function gallery(i) { return function () { setTimeout(function () { window.Site.openGallery(i); }, 60); }; }

  var items = [
    { g: 'Go to', t: 'Home', i: 'go', run: go('home') },
    { g: 'Go to', t: 'Featured work', i: 'go', run: go('work') },
    { g: 'Go to', t: 'Core capabilities', i: 'go', run: go('capabilities') },
    { g: 'Go to', t: 'My working process', i: 'go', run: go('process') },
    { g: 'Go to', t: 'About me', i: 'go', run: go('about') },
    { g: 'Go to', t: 'FAQ', i: 'go', run: go('faq') },
    { g: 'Go to', t: 'Contact', i: 'go', run: go('contact') },
    { g: 'Projects', t: 'Markezo', s: 'Marketplace', i: 'go', run: gallery(0) },
    { g: 'Projects', t: "Mama's Bake", s: 'E-commerce', i: 'go', run: gallery(1) },
    { g: 'Projects', t: 'NextGen Academy', s: 'Education', i: 'go', run: gallery(2) },
    { g: 'Projects', t: 'Code Canvas', s: 'AI', i: 'go', run: gallery(3) },
    { g: 'Actions', t: 'Ask the AI assistant', s: 'Chat', i: 'act', run: function () { setTimeout(function () { window.Site.openChat(); }, 60); } },
    { g: 'Actions', t: 'Download resume', s: 'PDF', i: 'act', run: function () { var a = document.createElement('a'); a.href = 'assets/Muhammad-Ashman-Khan-Resume.pdf'; a.download = ''; document.body.appendChild(a); a.click(); a.remove(); } },
    { g: 'Actions', t: 'Send an email', s: cfg.EMAIL, i: 'ext', run: function () { window.location.href = 'mailto:' + cfg.EMAIL; } },
    { g: 'Actions', t: 'Toggle dark / light theme', i: 'act', run: function () { window.Site.toggleTheme(); } },
    { g: 'Actions', t: 'Toggle sound effects', i: 'act', run: function () { window.Sound && window.Sound.toggle(); } },
    { g: 'Links', t: 'LinkedIn', i: 'ext', run: link('https://www.linkedin.com/in/ashman-khan/') },
    { g: 'Links', t: 'GitHub', i: 'ext', run: link('https://github.com/ashmanyousufoffical-alt') },
    { g: 'Links', t: 'Blog: Ashman’s Digital Notes', i: 'ext', run: link('https://ashmankhanblog.lovestoblog.com/') }
  ];

  var shown = [], sel = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function render() {
    var q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    shown = items.filter(function (it) {
      var hay = (it.g + ' ' + it.t + ' ' + (it.s || '')).toLowerCase();
      return q.every(function (w) { return hay.indexOf(w) !== -1; });
    });
    if (sel >= shown.length) sel = 0;
    if (!shown.length) { list.innerHTML = '<li class="cmd-empty" role="presentation">No results. Try &ldquo;work&rdquo;, &ldquo;chat&rdquo; or &ldquo;resume&rdquo;.</li>'; input.removeAttribute('aria-activedescendant'); return; }
    var html = '', lastG = '';
    shown.forEach(function (it, n) {
      if (it.g !== lastG) { html += '<li class="cmd-group" role="presentation">' + esc(it.g) + '</li>'; lastG = it.g; }
      html += '<li class="cmd-item" role="option" id="cmd-' + n + '" data-n="' + n + '" aria-selected="' + (n === sel) + '">' + ICON[it.i] + '<span>' + esc(it.t) + '</span>' + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</li>';
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', 'cmd-' + sel);
  }
  function highlight() {
    Array.prototype.forEach.call(list.querySelectorAll('.cmd-item'), function (el) { el.setAttribute('aria-selected', String(+el.dataset.n === sel)); });
    var cur = document.getElementById('cmd-' + sel);
    if (cur) { cur.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', 'cmd-' + sel); }
  }
  function run(n) {
    var it = shown[n]; if (!it) return;
    dlg.close();
    setTimeout(it.run, 30);
  }
  function open() {
    if (dlg.open) return;
    input.value = ''; sel = 0; render();
    dlg.showModal(); snd('open');
    input.focus();
  }

  input.addEventListener('input', function () { sel = 0; render(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(shown.length, 1); highlight(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(shown.length, 1); highlight(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  list.addEventListener('mousemove', function (e) { var el = e.target.closest('.cmd-item'); if (el && +el.dataset.n !== sel) { sel = +el.dataset.n; highlight(); } });
  list.addEventListener('click', function (e) { var el = e.target.closest('.cmd-item'); if (el) run(+el.dataset.n); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { snd('close'); });
  if (openBtn) openBtn.addEventListener('click', open);

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dlg.open) dlg.close(); else open();
    }
  });
})();
