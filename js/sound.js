/* Subtle UI sounds, generated with the Web Audio API (no audio files to load).
   Starts only after the visitor interacts (browser rule). Mute button in the nav, choice is remembered. */
(function () {
  'use strict';
  var ctx = null;
  var enabled = true;
  var unlocked = false; // browsers only allow audio after the visitor has clicked or pressed a key
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { unlocked = true; }, { once: true, passive: true });
  });
  try { enabled = localStorage.getItem('sound') !== 'off'; } catch (e) {}

  function getCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    var c = getCtx(); if (!c) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  var sounds = {
    hover:   function () { tone(1500, 0.05, 'sine', 0.012); },
    click:   function () { tone(520, 0.09, 'triangle', 0.04, 900); },
    open:    function () { tone(420, 0.14, 'sine', 0.04, 760); },
    close:   function () { tone(760, 0.12, 'sine', 0.035, 380); },
    send:    function () { tone(660, 0.08, 'triangle', 0.035, 990); },
    receive: function () { tone(880, 0.07, 'sine', 0.03); tone(1175, 0.09, 'sine', 0.03, null, 0.07); },
    success: function () { tone(660, 0.1, 'sine', 0.04); tone(880, 0.1, 'sine', 0.04, null, 0.1); tone(1320, 0.16, 'sine', 0.04, null, 0.2); },
    error:   function () { tone(240, 0.18, 'sawtooth', 0.02, 180); }
  };

  window.Sound = {
    get enabled() { return enabled; },
    play: function (name) { if (enabled && unlocked && sounds[name]) sounds[name](); },
    set: function (on) {
      enabled = !!on;
      try { localStorage.setItem('sound', enabled ? 'on' : 'off'); } catch (e) {}
      var btn = document.getElementById('soundToggle');
      if (btn) {
        btn.setAttribute('aria-pressed', String(enabled));
        btn.setAttribute('aria-label', 'Sound effects: ' + (enabled ? 'on' : 'off'));
      }
      if (enabled) { unlocked = true; sounds.click(); }
    },
    toggle: function () { this.set(!enabled); return enabled; }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('soundToggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', 'Sound effects: ' + (enabled ? 'on' : 'off'));
      btn.addEventListener('click', function () { window.Sound.toggle(); });
    }
    // gentle tick when hovering interactive things (mouse only), click sound on buttons and links
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var sel = 'a, button, .chip, [data-magnetic]';
    var last = null;
    if (fine) {
      document.addEventListener('mouseover', function (e) {
        var el = e.target.closest && e.target.closest(sel);
        if (el && el !== last) window.Sound.play('hover');
        last = el;
      }, { passive: true });
    }
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest(sel);
      if (el && el.id !== 'soundToggle' && !el.closest('.chat')) window.Sound.play('click');
    }, { passive: true });
  });
})();
