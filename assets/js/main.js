(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) root.classList.add('reduce');

  gsap.registerPlugin(ScrollTrigger);
  const CC = (window.CC = { reduce, lenis: null, wheelBoost: 0 });

  if (!reduce) {
    const lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    CC.lenis = lenis;
  }

  // Enlaces a una sección (#llantas, #detailing…): el salto del navegador ocurre antes de que termine la carga
  // y puede quedar corrido, así que al cargar se vuelve a ubicar la sección, salvo que la persona ya se haya movido.
  const hashTarget = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (hashTarget) {
    let moved = false;
    const markMoved = () => { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => addEventListener(ev, markMoved, { once: true, passive: true }));
    const goTo = () => {
      if (moved) return;
      if (CC.lenis) CC.lenis.scrollTo(hashTarget, { immediate: true, force: true });
      else hashTarget.scrollIntoView();
    };
    if (document.readyState === 'complete') requestAnimationFrame(goTo);
    else addEventListener('load', () => requestAnimationFrame(goTo), { once: true });
  }

  const header = document.querySelector('.site-header');
  const setSolid = () => header.classList.toggle('is-solid', window.scrollY > 24);
  addEventListener('scroll', setSolid, { passive: true });
  setSolid();

  const toggle = document.querySelector('.nav-toggle');
  const setNav = (open) => {
    root.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (CC.lenis) open ? CC.lenis.stop() : CC.lenis.start();
  };
  toggle.addEventListener('click', () => setNav(!root.classList.contains('nav-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('nav-open')) setNav(false);
  });

  const tickers = [...document.querySelectorAll('[data-ticker]')].map((row) => {
    const track = row.firstElementChild;
    const copy = track.firstElementChild.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.append(copy);
    if (reduce) return null;
    const rev = row.dataset.ticker === 'rev';
    return gsap.fromTo(track,
      { xPercent: rev ? -50 : 0 },
      { xPercent: rev ? 0 : -50, duration: Number(row.dataset.speed) || 40, ease: 'none', repeat: -1 });
  }).filter(Boolean);

  if (!reduce) {
    let boost = 0;
    ScrollTrigger.create({
      onUpdate: (self) => { boost = Math.max(boost, Math.min(Math.abs(self.getVelocity()) / 500, 6)); },
    });
    gsap.ticker.add(() => {
      boost *= 0.94;
      CC.wheelBoost = boost;
      tickers.forEach((t) => t.timeScale(1 + boost));
    });

    document.querySelectorAll('[data-parallax]').forEach((img) => {
      gsap.fromTo(img, { yPercent: -4 }, {
        yPercent: 4,
        ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top top', end: 'bottom top', scrub: true },
      });
    });

    document.querySelectorAll('[data-float]').forEach((img) => {
      gsap.fromTo(img, { y: 50 }, {
        y: -50,
        ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    gsap.from('[data-rise]', { yPercent: 112, duration: 1.15, ease: 'power4.out', delay: 0.15, stagger: 0.08 });
  }

  const startCountdowns = () => {
    const nodes = document.querySelectorAll('[data-countdown]');
    if (!nodes.length) return;
    const start = new Date(2026, 10, 27).getTime();
    const end = new Date(2026, 10, 28).getTime();
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const now = Date.now();
      const state = now < start ? 'soon' : now < end ? 'live' : 'past';
      const left = Math.max(0, Math.floor((start - now) / 1000));
      const values = {
        d: Math.floor(left / 86400),
        h: Math.floor(left / 3600) % 24,
        m: Math.floor(left / 60) % 60,
        s: left % 60,
      };
      nodes.forEach((node) => {
        node.dataset.state = state;
        node.querySelectorAll('[data-unit]').forEach((el) => { el.textContent = pad(values[el.dataset.unit]); });
      });
    };
    tick();
    setInterval(tick, 1000);
  };
  startCountdowns();

  const wipes = document.querySelector('[data-wipes]');
  if (wipes && !reduce) {
    gsap.matchMedia().add('(min-width: 901px)', () => {
      const steps = gsap.utils.toArray('.wipes__step', wipes);
      const figures = steps.map((s) => s.querySelector('figure'));
      const texts = steps.map((s) => s.querySelector('.wipes__text'));
      const marks = gsap.utils.toArray('.wipes__index li', wipes);
      const mark = (i) => marks.forEach((m, k) => m.classList.toggle('is-active', k === i));

      gsap.set(figures.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
      gsap.set(texts.slice(1), { autoAlpha: 0, y: 28 });
      mark(0);

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: wipes,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => mark(Math.min(steps.length - 1, Math.floor(self.progress * tl.duration() + 0.35))),
        },
      });
      figures.slice(1).forEach((fig, i) => {
        const at = i + 0.45;
        tl.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.45 }, at)
          .to(texts[i], { autoAlpha: 0, y: -28, duration: 0.15 }, at + 0.08)
          .to(texts[i + 1], { autoAlpha: 1, y: 0, duration: 0.2 }, at + 0.22);
      });
      tl.to({}, { duration: 0.35 });

      return () => {
        gsap.set([...figures, ...texts], { clearProps: 'all' });
        marks.forEach((m) => m.classList.remove('is-active'));
      };
    });
  }

  const history = document.querySelector('[data-history]');
  if (history) {
    const milestones = gsap.utils.toArray('.milestone', history);
    if (reduce) {
      milestones.forEach((m) => m.classList.add('is-on'));
      gsap.set('.history__fill', { scaleY: 1 });
    } else {
      const line = history.querySelector('.history__line');
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: line, start: 'top 60%', end: 'bottom 60%', scrub: true } })
        .fromTo('.history__fill', { scaleY: 0 }, { scaleY: 1 }, 0)
        .fromTo('.history__marker', { y: 0 }, { y: () => line.offsetHeight }, 0);
      milestones.forEach((m) => {
        ScrollTrigger.create({
          trigger: m.querySelector('.milestone__node'),
          start: 'top 60%',
          onEnter: () => m.classList.add('is-on'),
          onLeaveBack: () => m.classList.remove('is-on'),
        });
        gsap.fromTo(m.querySelector('.milestone__rings'), { rotation: -40 }, {
          rotation: 80, ease: 'none',
          scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true },
        });
        gsap.from(m.querySelectorAll('.milestone__body > h3, .milestone__body > p'), {
          y: 36, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
          scrollTrigger: { trigger: m, start: 'top 78%', once: true },
        });
      });
      gsap.from(history.querySelectorAll('.history__vision, .history__close > *'), {
        y: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.1,
        scrollTrigger: { trigger: '.history__vision', start: 'top 80%', once: true },
      });
    }
  }

  const form = document.querySelector('[data-book]');
  if (form) {
    const date = form.querySelector('input[type="date"]');
    const today = new Date();
    date.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    // Cada reserva se envía por FormSubmit al Gmail de CAR CLINIC (la página no tiene servidor propio).
    const ENDPOINT = 'https://formsubmit.co/ajax/inf.carclinic@gmail.com';
    const status = form.querySelector('[data-status]');
    const button = form.querySelector('button[type="submit"]');
    const say = (text, kind, withWhatsApp) => {
      status.dataset.kind = kind;
      status.textContent = text;
      if (withWhatsApp) {
        const a = document.createElement('a');
        a.href = 'https://wa.me/593992230051';
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = 'escríbenos por WhatsApp';
        status.append(' O ', a, '.');
      }
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      if (d._honey) { form.reset(); say('¡Listo! Tu reserva fue enviada.', 'ok'); return; }
      const [y, m, day] = (d.fecha || '').split('-');
      const payload = {
        _subject: `Nueva reserva web: ${d.servicio} - ${d.nombre}`,
        _template: 'table',
        Nombre: d.nombre,
        'Teléfono': d.telefono,
        Correo: d.correo || 'No indicado',
        'Vehículo': d.vehiculo,
        Servicio: d.servicio,
        Fecha: day ? `${day}/${m}/${y}` : d.fecha,
        Horario: d.horario,
        Comentarios: d.comentarios || 'Sin comentarios',
        _honey: '',
      };
      if (d.correo) payload._replyto = d.correo;
      button.disabled = true;
      say('Enviando tu reserva…', 'wait');
      try {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || String(json.success) !== 'true') throw new Error(json.message || res.status);
        form.reset();
        say('¡Listo! Tu reserva fue enviada. CAR CLINIC te contactará para confirmarla.', 'ok');
      } catch (err) {
        say('No pudimos enviar tu reserva. Inténtalo de nuevo en unos minutos.', 'error', true);
      } finally {
        button.disabled = false;
      }
    });
  }
})();
