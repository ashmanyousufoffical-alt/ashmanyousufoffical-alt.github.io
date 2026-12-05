/* Main interactions: loader, theme, menu, scroll effects, counters, FAQ, project filters + gallery, contact form. */
(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var snd = function (n) { if (window.Sound) window.Sound.play(n); };

  /* ---------- small public API used by the command menu and chatbot ---------- */
  var Site = window.Site = {
    toggleTheme: function () { applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); },
    scrollToId: function (id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); },
    openGallery: function (i) { openGallery(i); },
    openChat: function () { if (Site._openChat) Site._openChat(); }
  };

  /* ---------- LOADER ---------- */
  var loader = $('#loader'), pctEl = $('#loaderPct'), ring = $('.loader-ring circle');
  document.body.classList.add('is-loading');
  var pct = 0, loaded = document.readyState === 'complete', finished = false;
  var started = Date.now();
  function paint() {
    if (pctEl) pctEl.textContent = Math.round(pct);
    if (ring) ring.style.strokeDashoffset = String(100 - pct);
  }
  function finish() {
    if (finished) return; finished = true;
    pct = 100; paint();
    setTimeout(function () {
      if (loader) loader.classList.add('done');
      document.body.classList.remove('is-loading');
    }, 220);
  }
  window.addEventListener('load', function () { loaded = true; });
  var tick = setInterval(function () {
    var minTime = Date.now() - started > (reduceMotion ? 0 : 650);
    pct += loaded ? 12 : Math.max(0.6, (88 - pct) * 0.07);
    if (!loaded && pct > 90) pct = 90;
    if (pct >= 100 && minTime) { clearInterval(tick); finish(); } else { if (pct > 99) pct = 99; paint(); }
  }, 40);
  setTimeout(function () { clearInterval(tick); finish(); }, 3500); // never trap the visitor behind the loader
  paint();

  /* ---------- THEME (dark / light, both use the original palette) ---------- */
  var themeMeta = $('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    if (themeMeta) themeMeta.setAttribute('content', t === 'dark' ? '#0a0a0b' : '#f4f0ea');
    var b = $('#themeToggle');
    if (b) b.setAttribute('aria-label', 'Switch to ' + (t === 'dark' ? 'light' : 'dark') + ' theme');
    try { localStorage.setItem('theme', t); } catch (e) {}
  }
  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  $('#themeToggle').addEventListener('click', Site.toggleTheme);

  /* ---------- MOBILE MENU ---------- */
  var menuBtn = $('#menuToggle'), navLinks = $('#navLinks');
  function setMenu(open) {
    navLinks.classList.toggle('open', open);
    menuBtn.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(!navLinks.classList.contains('open')); });
  $$('a', navLinks).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

  /* ---------- SCROLL: progress bar, nav state, back-to-top ---------- */
  var bar = $('#progress'), topbar = $('#topbar'), toTop = $('#toTop'), ticking = false;
  function onScroll() {
    var y = window.scrollY || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    topbar.classList.toggle('scrolled', y > 24);
    toTop.classList.toggle('show', y > 700);
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });

  // highlight the nav link of the section in view
  var links = $$('.nav-links a');
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['work', 'capabilities', 'process', 'about', 'contact'].forEach(function (id) { var s = document.getElementById(id); if (s) secObs.observe(s); });
  }

  /* ---------- SCROLL REVEAL ---------- */
  if ('IntersectionObserver' in window) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('show'); revObs.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
    $$('.reveal').forEach(function (el) { revObs.observe(el); });

    var proc = $('#processList');
    if (proc) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { proc.classList.add('drawn'); o.disconnect(); } }, { threshold: 0.35 }).observe(proc);

    // pause the orbit while it is off screen (saves battery and CPU)
    var orbit = $('#orbit');
    if (orbit) new IntersectionObserver(function (en) { orbit.classList.toggle('is-paused', !en[0].isIntersecting); }, { threshold: 0.02 }).observe(orbit);
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('show'); });
  }

  /* ---------- COUNT-UP STATS ---------- */
  function countUp(el) {
    var target = parseFloat(el.dataset.count), dec = target % 1 !== 0, dur = 1400, t0 = null;
    if (reduceMotion) { el.textContent = dec ? target.toFixed(1) : target; return; }
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3), v = target * e;
      el.textContent = dec ? v.toFixed(1) : Math.round(v);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var cObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); cObs.unobserve(en.target); } });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach(function (el) { el.textContent = '0'; cObs.observe(el); });
  }

  /* ---------- FAQ ACCORDION ---------- */
  $$('.faq-item').forEach(function (item) {
    var q = $('.faq-q', item), a = $('.faq-a', item);
    q.addEventListener('click', function () {
      var wasOpen = item.classList.contains('open');
      $$('.faq-item').forEach(function (o) {
        o.classList.remove('open'); $('.faq-a', o).style.maxHeight = null; $('.faq-q', o).setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) { item.classList.add('open'); a.style.maxHeight = a.scrollHeight + 'px'; q.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- PROJECT FILTERS ---------- */
  var cards = $$('.pcard'), emptyNote = $('#emptyNote');
  $$('.filters .chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.dataset.filter, shown = 0;
      $$('.filters .chip').forEach(function (c) { var on = c === chip; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', String(on)); });
      cards.forEach(function (card) {
        var match = f === 'all' || card.dataset.cat === f;
        card.classList.toggle('is-hidden', !match);
        card.classList.remove('is-in');
        if (match) { shown++; void card.offsetWidth; card.classList.add('is-in', 'show'); }
      });
      emptyNote.hidden = shown > 0;
    });
  });

  /* ---------- PROJECT GALLERY (dialog) ---------- */
  var gal = $('#gallery'), gStage = $('#gStage'), gIndex = 0, gPreviewOn = false;
  var gPreviewBtn = $('#gPreviewBtn');
  function renderGallery() {
    var card = cards[gIndex]; if (!card) return;
    var d = card.dataset;
    gPreviewOn = false;
    gStage.innerHTML = '';
    var src = $('.thumb', card), clone = document.createElement('div');
    clone.className = src.className; clone.innerHTML = src.innerHTML; clone.setAttribute('role', 'img'); clone.setAttribute('aria-label', d.title + ' preview');
    gStage.appendChild(clone);
    $('#gCount').textContent = 'Project ' + String(gIndex + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
    $('#gTitle').textContent = d.title;
    $('#gKind').textContent = d.kind;
    $('#gDesc').textContent = d.desc;
    $('#gTags').innerHTML = $('.tags', card).innerHTML;
    $('#gVisit').href = d.url;
    gPreviewBtn.hidden = d.preview !== 'true';
    gPreviewBtn.textContent = 'Live preview';
  }
  function openGallery(i) {
    gIndex = (i + cards.length) % cards.length;
    renderGallery();
    if (!gal.open) { gal.showModal(); snd('open'); }
  }
  gPreviewBtn.addEventListener('click', function () {
    var d = cards[gIndex].dataset;
    gPreviewOn = !gPreviewOn;
    if (gPreviewOn) {
      var f = document.createElement('iframe');
      f.src = d.url; f.title = d.title + ' live preview'; f.loading = 'lazy';
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms');
      f.referrerPolicy = 'no-referrer';
      gStage.appendChild(f);
      gPreviewBtn.textContent = 'Show screenshot';
    } else {
      var fr = $('iframe', gStage); if (fr) fr.remove();
      gPreviewBtn.textContent = 'Live preview';
    }
  });
  $$('[data-open-gallery]').forEach(function (b) { b.addEventListener('click', function () { openGallery(parseInt(b.dataset.openGallery, 10)); }); });
  $('#gPrev').addEventListener('click', function () { openGallery(gIndex - 1); });
  $('#gNext').addEventListener('click', function () { openGallery(gIndex + 1); });
  $('#gClose').addEventListener('click', function () { gal.close(); });
  gal.addEventListener('close', function () { var f = $('iframe', gStage); if (f) f.remove(); snd('close'); });
  gal.addEventListener('click', function (e) { if (e.target === gal) gal.close(); }); // click on backdrop
  gal.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') openGallery(gIndex - 1);
    if (e.key === 'ArrowRight') openGallery(gIndex + 1);
  });
  // whole card thumbnail click also opens the live site (it is a link); keep keyboard users on the buttons

  /* ---------- CONTACT FORM ---------- */
  var form = $('#contactForm'), statusEl = $('#formStatus'), sendBtn = $('#sendBtn');
  var rules = {
    name: function (v) {
      if (!v) return 'Please enter your name.';
      if (v.length < 2) return 'Your name is too short.';
      if (!/^[A-Za-zÀ-ɏ؀-ۿ .'-]+$/.test(v)) return 'Use letters only in your name.';
      return '';
    },
    email: function (v) {
      if (!v) return 'Please enter your email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email, like name@example.com.';
      return '';
    },
    service: function (v) { return v ? '' : 'Please choose a service.'; },
    budget: function () { return ''; },
    message: function (v) {
      if (!v) return 'Please describe your project.';
      if (v.length < 15) return 'Please write at least 15 characters so I understand your idea.';
      if (v.length > 1000) return 'Please keep the message under 1000 characters.';
      return '';
    }
  };
  function checkField(input) {
    var field = input.closest('.field'), msg = rules[input.name](input.value.trim());
    field.classList.toggle('invalid', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    $('.err', field).textContent = msg;
    return !msg;
  }
  function setStatus(kind, text) { statusEl.className = 'form-status' + (kind ? ' ' + kind : ''); statusEl.textContent = text; }

  if (form) {
    var inputs = $$('input[name]:not(.hp), select, textarea', form);
    inputs.forEach(function (i) {
      i.addEventListener('blur', function () { checkField(i); });
      i.addEventListener('input', function () { if (i.closest('.field').classList.contains('invalid')) checkField(i); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setStatus('', '');
      var results = inputs.map(checkField);
      if (results.indexOf(false) !== -1) {
        setStatus('bad', 'Please fix the highlighted fields and try again.');
        snd('error');
        inputs[results.indexOf(false)].focus();
        return;
      }
      var data = {};
      inputs.forEach(function (i) { data[i.name] = i.value.trim(); });
      var first = data.name.split(' ')[0];
      if (form.botcheck.value) { setStatus('ok', 'Thank you!'); return; } // honeypot: bots fill this hidden field

      if (cfg.WEB3FORMS_ACCESS_KEY) {
        sendBtn.disabled = true; sendBtn.firstElementChild.textContent = 'Sending…';
        fetch('https://api.web3forms.com/submit', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: cfg.WEB3FORMS_ACCESS_KEY,
            subject: 'Portfolio enquiry: ' + data.service + ' (' + data.name + ')',
            from_name: 'Portfolio website',
            name: data.name, email: data.email, service: data.service, budget: data.budget || 'Not given', message: data.message
          })
        }).then(function (r) { return r.json(); }).then(function (j) {
          if (!j.success) throw new Error(j.message || 'failed');
          setStatus('ok', 'Thank you, ' + first + '! Your message was sent. I will reply by email.');
          snd('success'); form.reset(); inputs.forEach(function (i) { i.removeAttribute('aria-invalid'); });
        }).catch(function () {
          setStatus('bad', 'Sorry, the message could not be sent. Please email me directly at ' + cfg.EMAIL + '.');
          snd('error');
        }).finally(function () { sendBtn.disabled = false; sendBtn.firstElementChild.textContent = 'Send message'; });
      } else {
        // no email service connected yet: open the visitor's email app with everything filled in
        var body = 'Name: ' + data.name + '\nEmail: ' + data.email + '\nService: ' + data.service + '\nBudget: ' + (data.budget || 'Not given') + '\n\n' + data.message;
        window.location.href = 'mailto:' + cfg.EMAIL + '?subject=' + encodeURIComponent('Portfolio enquiry: ' + data.service) + '&body=' + encodeURIComponent(body);
        setStatus('ok', 'Thank you, ' + first + '! Your email app is opening. Press send there to finish.');
        snd('success');
      }
    });
  }

  /* ---------- FOOTER YEAR ---------- */
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
