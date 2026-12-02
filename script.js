// Tell the CSS that JavaScript is running (scroll-reveal only hides things when this is set)
document.documentElement.classList.add('js');

// ---------- THEME TOGGLE (dark / light) ----------
const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  // sun = tap to go light, moon = tap to go dark
  themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
  if (themeColorMeta) themeColorMeta.setAttribute('content', theme === 'dark' ? '#0a0a0b' : '#f4f0ea');
  try { localStorage.setItem('theme', theme); } catch (e) {}
}

let savedTheme = null;
try { savedTheme = localStorage.getItem('theme'); } catch (e) {}
applyTheme(savedTheme === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('click', () => {
  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

// ---------- MOBILE MENU ----------
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

function setMenu(open) {
  navLinks.classList.toggle('open', open);
  menuToggle.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}
menuToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
window.addEventListener('resize', () => { if (window.innerWidth > 760) setMenu(false); });

// ---------- FAQ ACCORDION ----------
document.querySelectorAll('.faq-item').forEach(item => {
  const button = item.querySelector('.faq-q');
  const answer = item.querySelector('.faq-a');

  button.addEventListener('click', () => {
    const isOpen = item.classList.contains('open');

    document.querySelectorAll('.faq-item').forEach(other => {
      other.classList.remove('open');
      other.querySelector('.faq-a').style.maxHeight = null;
      other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
    });

    if (!isOpen) {
      item.classList.add('open');
      answer.style.maxHeight = answer.scrollHeight + 'px';
      button.setAttribute('aria-expanded', 'true');
    }
  });
});

// ---------- SCROLL REVEAL ----------
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('show');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.08 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ---------- COUNT-UP NUMBERS ----------
const countObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = parseFloat(el.dataset.count);
    const isDecimal = !Number.isInteger(target);
    let current = 0;
    const step = target / 40;

    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      el.textContent = isDecimal ? current.toFixed(1) : Math.round(current);
    }, 30);

    countObserver.unobserve(el);
  });
}, { threshold: 0.5 });

document.querySelectorAll('[data-count]').forEach(el => countObserver.observe(el));

// ---------- FOOTER YEAR ----------
document.getElementById('year').textContent = new Date().getFullYear();

// ---------- CONTACT FORM (checks every field before sending) ----------
const form = document.getElementById('contactForm');
const statusEl = document.getElementById('formStatus');
const MY_EMAIL = 'ashmanyousuf.offical@gmail.com';

// one rule per field: returns an error message, or '' when the value is fine
const rules = {
  name(v) {
    if (!v) return 'Please enter your name.';
    if (v.length < 2) return 'Your name is too short.';
    if (!/^[A-Za-z\u00C0-\u024F .'-]+$/.test(v)) return 'Use letters only in your name.';
    return '';
  },
  email(v) {
    if (!v) return 'Please enter your email.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email, like name@example.com.';
    return '';
  },
  subject(v) { return v ? '' : 'Please choose a subject.'; },
  message(v) {
    if (!v) return 'Please write a message.';
    if (v.length < 15) return 'Please write at least 15 characters so I understand your idea.';
    if (v.length > 1000) return 'Please keep the message under 1000 characters.';
    return '';
  }
};

function checkField(input) {
  const field = input.closest('.field');
  const msg = rules[input.name](input.value.trim());
  field.classList.toggle('invalid', Boolean(msg));
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  field.querySelector('.err').textContent = msg;
  return !msg;
}

if (form) {
  const inputs = Array.from(form.querySelectorAll('input, select, textarea'));
  inputs.forEach(input => {
    input.addEventListener('blur', () => checkField(input));
    input.addEventListener('input', () => { if (input.closest('.field').classList.contains('invalid')) checkField(input); });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    statusEl.className = 'form-status';
    statusEl.textContent = '';

    const results = inputs.map(checkField);
    if (results.includes(false)) {
      statusEl.className = 'form-status bad';
      statusEl.textContent = 'Please fix the highlighted fields and try again.';
      inputs[results.indexOf(false)].focus();
      return;
    }

    // all fields are valid: open the visitor's email app with the message ready to send
    const data = Object.fromEntries(inputs.map(i => [i.name, i.value.trim()]));
    const body = 'Name: ' + data.name + '\nEmail: ' + data.email + '\n\n' + data.message;
    window.location.href = 'mailto:' + MY_EMAIL +
      '?subject=' + encodeURIComponent('Portfolio enquiry: ' + data.subject) +
      '&body=' + encodeURIComponent(body);

    statusEl.className = 'form-status ok';
    statusEl.textContent = 'Thank you, ' + data.name.split(' ')[0] + '! Your email app is opening. Press send there to finish.';
    form.reset();
  });
}
