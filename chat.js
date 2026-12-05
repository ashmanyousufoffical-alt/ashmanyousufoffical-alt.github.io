/* Floating AI chatbot (English, Urdu, Roman Urdu).
   This file contains NO secret keys. It talks to your own chat server (backend/chat-worker),
   which holds the AI key and decides what the AI is allowed to do. See README.md. */
(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {};
  var $ = function (s) { return document.getElementById(s); };
  var fab = $('chatFab'), panel = $('chatPanel'), body = $('chatBody'), form = $('chatForm'), input = $('chatInput'),
      sendBtn = $('chatSend'), suggest = $('chatSuggest');
  if (!fab || !panel) return;
  var snd = function (n) { if (window.Sound) window.Sound.play(n); };
  $('botName').textContent = cfg.BOT_NAME || 'AI Assistant';

  var STORE = 'ak-chat-v1';
  var history = [];        // [{role:'user'|'assistant', content:'...'}] sent to the AI
  var busy = false, controller = null;

  var WELCOME = 'Hello! 👋 I’m Ashman’s AI assistant.\nAsk me about his work, services or how to hire him, or ask me anything else.\n\nAssalam o Alaikum! Aap mujh se English, اردو ya Roman Urdu mein baat kar sakte hain.';
  var SUGGESTIONS = [
    'What services do you offer?',
    'Show me Ashman’s projects',
    'Aap ki services kya hain?',
    'میں آپ سے رابطہ کیسے کروں؟',
    'Explain what an API is'
  ];

  /* ---------- safe mini-markdown (escape first, then add a few tags) ---------- */
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inline(t) {
    return t
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  }
  function render(text) {
    var blocks = [];
    var src = esc(String(text)).replace(/```[a-zA-Z0-9]*\n?([\s\S]*?)```/g, function (_, code) {
      blocks.push('<pre><code>' + code.replace(/\n$/, '') + '</code></pre>');
      return '\u0000' + (blocks.length - 1) + '\u0000';
    });
    var out = '', lines = src.split('\n'), inList = false, para = [];
    function flush() { if (para.length) { out += '<p>' + inline(para.join('<br>')) + '</p>'; para = []; } }
    lines.forEach(function (ln) {
      var li = ln.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (li) { flush(); if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + inline(li[1]) + '</li>'; return; }
      if (inList) { out += '</ul>'; inList = false; }
      if (!ln.trim()) { flush(); return; }
      para.push(ln);
    });
    flush(); if (inList) out += '</ul>';
    return out.replace(/\u0000(\d+)\u0000/g, function (_, n) { return blocks[+n]; }).replace(/<p>(<pre>[\s\S]*?<\/pre>)<\/p>/g, '$1');
  }

  /* ---------- messages ---------- */
  var URDU = /[؀-ۿ]/;
  function addMsg(role, text, opts) {
    var el = document.createElement('div');
    el.className = 'msg ' + (role === 'user' ? 'user' : 'bot') + ((opts && opts.error) ? ' err' : '');
    el.setAttribute('dir', 'auto');
    var ur = (text.match(/[\u0600-\u06FF]/g) || []).length, la = (text.match(/[A-Za-z]/g) || []).length;
    if (ur > la) el.classList.add('has-urdu');
    if (role === 'user') el.textContent = text; else el.innerHTML = render(text);
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }
  function showTyping() {
    var el = document.createElement('div');
    el.className = 'msg bot typing'; el.id = 'typing'; el.setAttribute('aria-label', 'Assistant is typing');
    el.innerHTML = '<i></i><i></i><i></i>';
    body.appendChild(el); body.scrollTop = body.scrollHeight;
  }
  function hideTyping() { var t = $('typing'); if (t) t.remove(); }
  function save() { try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-40))); } catch (e) {} }
  function showSuggest() {
    suggest.innerHTML = '';
    if (history.length) return;
    SUGGESTIONS.forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = s;
      if (URDU.test(s)) b.setAttribute('dir', 'rtl');
      b.addEventListener('click', function () { send(s); });
      suggest.appendChild(b);
    });
  }
  function reset(keepWelcome) {
    if (controller) controller.abort();
    history = []; save(); body.innerHTML = ''; busy = false; sendBtn.disabled = false;
    if (keepWelcome !== false) addMsg('bot', WELCOME);
    showSuggest();
  }
  function restore() {
    var saved = [];
    try { saved = JSON.parse(sessionStorage.getItem(STORE) || '[]'); } catch (e) {}
    body.innerHTML = '';
    addMsg('bot', WELCOME);
    if (Array.isArray(saved) && saved.length) {
      history = saved.filter(function (m) { return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'; });
      history.forEach(function (m) { addMsg(m.role, m.content); });
    }
    showSuggest();
  }

  /* ---------- talking to the backend ---------- */
  function errText(userText, kind) {
    var ur = URDU.test(userText);
    if (kind === 'offline') return ur ? 'معذرت، اس وقت میں جواب نہیں دے سکتا۔ براہ کرم ای میل کریں: ' + cfg.EMAIL : 'Sorry, I can’t reach my AI brain right now. Please try again in a moment, or email Ashman at ' + cfg.EMAIL + '.';
    if (kind === 'limit') return ur ? 'بہت زیادہ پیغامات۔ براہ کرم تھوڑی دیر بعد کوشش کریں۔' : 'You are sending messages very quickly. Please wait a moment and try again.';
    return ur ? 'کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔' : 'Something went wrong. Please try again.';
  }
  function send(text) {
    text = (text || '').trim();
    if (!text || busy) return;
    suggest.innerHTML = '';
    addMsg('user', text); snd('send');
    history.push({ role: 'user', content: text }); save();
    input.value = ''; autosize();

    if (!cfg.CHAT_API_URL) {
      // honest fallback: no backend connected yet
      console.warn('[chat] CHAT_API_URL is empty in js/config.js. See README.md, "Chatbot setup".');
      history.pop(); save();
      setTimeout(function () {
        addMsg('bot', 'My AI brain isn’t switched on yet on this site. Please use the contact form below, or email Ashman at ' + cfg.EMAIL + ' and he will reply.', { error: true });
      }, 500);
      return;
    }

    busy = true; sendBtn.disabled = true; showTyping();
    controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 60000);
    // Retry on network hiccups (QUIC/ISP drops, "Failed to fetch") and temporary server errors (5xx).
    function post(n) {
      return fetch(cfg.CHAT_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ messages: history.slice(-16) })
      }).then(function (r) {
        if (r.status === 429) { var e = new Error('limit'); e.kind = 'limit'; throw e; }
        if (!r.ok) { var e2 = new Error('http ' + r.status); e2.retry = r.status >= 500; throw e2; }
        return r.json();
      }).catch(function (err) {
        var canRetry = n < 3 && err && err.name !== 'AbortError' && err.kind !== 'limit' && err.retry !== false;
        if (!canRetry) throw err;
        console.warn('[chat] attempt ' + n + ' failed (' + (err && err.message) + '), retrying…');
        return new Promise(function (res) { setTimeout(res, 800 * n); }).then(function () { return post(n + 1); });
      });
    }
    post(1).then(function (j) {
      if (!j || typeof j.reply !== 'string' || !j.reply.trim()) throw new Error('empty');
      hideTyping(); addMsg('bot', j.reply); snd('receive');
      history.push({ role: 'assistant', content: j.reply }); save();
    }).catch(function (err) {
      if (err && err.name === 'AbortError' && !busy) return; // cleared by the user
      console.error('[chat] request failed:', err && err.message ? err.message : err);
      hideTyping();
      history.pop(); save();
      addMsg('bot', errText(text, err && err.kind ? err.kind : 'offline'), { error: true });
      snd('error');
    }).finally(function () { clearTimeout(timer); busy = false; sendBtn.disabled = false; if (!panel.hidden) input.focus({ preventScroll: true }); });
  }

  /* ---------- open / minimise / close ---------- */
  function openChat() {
    panel.hidden = false; panel.classList.remove('is-min');
    fab.classList.add('is-hidden'); fab.setAttribute('aria-expanded', 'true');
    document.body.classList.add('chat-open');
    snd('open');
    setTimeout(function () { input.focus({ preventScroll: true }); body.scrollTop = body.scrollHeight; }, 60);
  }
  function closeChat() {
    panel.hidden = true; fab.classList.remove('is-hidden'); fab.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('chat-open'); snd('close'); fab.focus({ preventScroll: true });
  }
  function toggleMin() {
    var m = panel.classList.toggle('is-min');
    $('chatMin').setAttribute('aria-label', m ? 'Restore chat' : 'Minimize chat');
    if (!m) input.focus({ preventScroll: true });
  }

  fab.addEventListener('click', openChat);
  $('chatClose').addEventListener('click', closeChat);
  $('chatMin').addEventListener('click', toggleMin);
  $('chatClear').addEventListener('click', function () { reset(); snd('close'); });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeChat(); } });
  window.Site = window.Site || {};
  window.Site._openChat = openChat;

  /* ---------- input ---------- */
  function autosize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 110) + 'px'; }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });

  restore();
})();
