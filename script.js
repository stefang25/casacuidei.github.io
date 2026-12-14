const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.nav-links');

if (menuButton && navigation) {
  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    navigation.classList.toggle('is-open', !isOpen);
    document.body.classList.toggle('menu-open', !isOpen);
  });

  navigation.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menuButton.setAttribute('aria-expanded', 'false');
      navigation.classList.remove('is-open');
      document.body.classList.remove('menu-open');
    });
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) {
      menuButton.setAttribute('aria-expanded', 'false');
      navigation.classList.remove('is-open');
      document.body.classList.remove('menu-open');
    }
  });
}

/* Casa cu Idei: accessible, lightweight motion for the public site. */
(() => {
  if (!window.matchMedia || !window.requestAnimationFrame) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  const frame = window.requestAnimationFrame.bind(window);

  // Scroll progress and a subtle header shadow; at most one update per frame.
  const progress = document.createElement('div');
  progress.className = 'cci-scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);
  const header = document.querySelector('.site-header');
  let ticking = false;
  function updateScroll() {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (header) header.classList.toggle('cci-scrolled', y > 12);
  }
  function queueScroll() {
    if (!ticking) {
      ticking = true;
      frame(updateScroll);
    }
  }
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll, { passive: true });
  window.addEventListener('load', queueScroll, { once: true });
  updateScroll();

  // Reveal sections once. Content remains visible even if JS or the observer fails.
  if ('IntersectionObserver' in window) {
    const selectors = [
      '.section-heading', '.info-card', '.person-card', '.metric-card', '.legal-card',
      '.topic-item', '.two-column > div', '.project-strip', '.donation-strip',
      '.contact-card', '.quote', '.callout'
    ].join(', ');
    const reveal = new IntersectionObserver((entries, observer) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (!motion.matches) target.dataset.cciReveal = 'visible';
      });
    }, { threshold: .12 });
    document.querySelectorAll(selectors).forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * .85) return;
      const parent = el.parentElement;
      const index = parent && parent.matches('.cards-grid, .team-grid, .metrics, .legal-grid, .topic-list')
        ? Array.from(parent.children).indexOf(el) : 0;
      el.style.setProperty('--cci-delay', Math.min(3, Math.max(0, index)) * 55 + 'ms');
      reveal.observe(el);
    });

    // Keep the published final number available to screen readers throughout.
    const formatter = new Intl.NumberFormat('ro-RO');
    function animateNumber(el) {
      const original = el.textContent.trim();
      const match = /^(\d[\d.\s]*)(\+?)$/.exec(original);
      if (!match || motion.matches) return;
      const value = Number(match[1].replace(/[.\s]/g, ''));
      if (!Number.isSafeInteger(value) || value < 10) return;
      const accessible = document.createElement('span');
      accessible.className = 'cci-visually-hidden';
      accessible.textContent = original;
      const display = document.createElement('span');
      display.setAttribute('aria-hidden', 'true');
      display.textContent = original;
      el.replaceChildren(accessible, display);
      let start;
      function step(now) {
        if (start === undefined) start = now;
        const t = Math.min(1, (now - start) / 850);
        if (motion.matches || t >= 1) {
          el.textContent = original;
          return;
        }
        const current = Math.round(value * (1 - Math.pow(1 - t, 3)));
        display.textContent = (current >= 1000 ? formatter.format(current) : String(current)) + match[2];
        frame(step);
      }
      frame(step);
    }
    const counters = new IntersectionObserver((entries, observer) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        animateNumber(target);
      });
    }, { threshold: .35 });
    document.querySelectorAll('.visual-stat strong, .metric-card strong').forEach(el => counters.observe(el));
  }

  // The hero's decorative shapes respond to a mouse, not touch or scrolling.
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const hero = document.querySelector('.hero-visual');
    if (hero) {
      let pending = false;
      let x = 0, y = 0;
      function paint() {
        pending = false;
        hero.style.setProperty('--cci-x', x + 'px');
        hero.style.setProperty('--cci-y', y + 'px');
        hero.style.setProperty('--cci-x2', -x * .65 + 'px');
        hero.style.setProperty('--cci-y2', -y * .65 + 'px');
      }
      hero.addEventListener('pointermove', (event) => {
        if (motion.matches || event.pointerType !== 'mouse') return;
        const rect = hero.getBoundingClientRect();
        x = Math.max(-12, Math.min(12, ((event.clientX - rect.left) / rect.width - .5) * 24));
        y = Math.max(-12, Math.min(12, ((event.clientY - rect.top) / rect.height - .5) * 24));
        if (!pending) { pending = true; frame(paint); }
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { x = 0; y = 0; paint(); });
    }
  }
})();
