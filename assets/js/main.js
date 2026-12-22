(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  $('#yr').textContent = new Date().getFullYear();

  // Nav: background on scroll, mobile menu
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 10);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const toggle = $('.nav-toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  $$('.nav-links a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', false); }));

  // Reveal on scroll, with a small stagger inside grids
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.children].filter(c => c.classList.contains('reveal'));
      e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 6) * 70 + 'ms';
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  // Count-up numbers
  const cio = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1400;
      const tick = t => { const p = Math.min((t - t0) / dur, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick); cio.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  // Card spotlight + cursor glow (desktop only)
  if (matchMedia('(pointer:fine)').matches) {
    const glow = $('.cursor-glow');
    addEventListener('pointermove', e => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; }, { passive: true });
    $$('.card').forEach(c => c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', e.clientX - r.left + 'px');
      c.style.setProperty('--my', e.clientY - r.top + 'px');
    }));
  }

  // Project filters
  $$('.chip[data-filter]').forEach(chip => chip.addEventListener('click', () => {
    $$('.chip[data-filter]').forEach(c => c.classList.toggle('active', c === chip));
    const f = chip.dataset.filter;
    $$('.project').forEach(p => p.classList.toggle('hide', f !== 'all' && p.dataset.cat !== f));
  }));

  // Contact form -> Web3Forms (delivers to the inbox); mailto fallback if the service fails
  const WEB3FORMS_KEY = '8c225c36-4bae-40a3-8fd8-8a213fb517c9';
  const form = $('#lead-form'); if (!form) return;
  const note = $('.form-note', form), btn = $('button[type=submit]', form);
  const setNote = (msg, cls) => { note.textContent = msg; note.className = 'form-note ' + (cls || ''); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if (d.website) return; // bot honeypot
    let bad = false;
    $$('[required]', form).forEach(el => { const v = el.value.trim(); const ok = v && (el.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)); el.classList.toggle('invalid', !ok); if (!ok) bad = true; });
    if (bad) { setNote('Please add your name, a valid email and a short message.', 'err'); return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Sending…'; setNote('');
    const message = `Name: ${d.name}\nEmail: ${d.email}\nCompany: ${d.company || '-'}\nBudget: ${d.budget || '-'}\n\n${d.message}`;
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject: `New automation lead: ${d.name}${d.company ? ' (' + d.company + ')' : ''}`, from_name: 'Portfolio website', replyto: d.email, name: d.name, email: d.email, company: d.company, budget: d.budget, message })
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.success) throw new Error(out.message || 'Send failed');
      form.reset(); setNote('Thanks! Your message is in. I will reply within 24 hours.', 'ok');
      if (window.gtag) gtag('event', 'generate_lead');
    } catch (err) {
      const mail = `mailto:hafizsohaib478@gmail.com?subject=${encodeURIComponent('Automation project: ' + d.name)}&body=${encodeURIComponent(message)}`;
      note.className = 'form-note err';
      note.innerHTML = 'The form could not send just now. <a href="' + mail + '" style="text-decoration:underline">Email me directly</a> and your message will be filled in.';
    } finally { btn.disabled = false; btn.textContent = label; }
  });
})();
