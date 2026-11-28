/**
 * ULTECH POWER - MOTION GRAPHICS & SMOOTH SCROLL ENGINE
 * Handles silky desktop wheel inertia, scroll reveals, counters, 3D tilts, and paused hero canvas
 */

function initUltechMotion() {
  initSmoothWheelScroll();
  initScrollReveal();
  initAnimatedCounters();
  initCardTilts();
  initHeroParticleCanvas();
  initTimelineScrollProgress();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initUltechMotion);
} else {
  initUltechMotion();
}

/* -----------------------------------------------------------------------------
 * 0. SILKY DESKTOP MOUSE-WHEEL & ANCHOR SMOOTH SCROLL ENGINE
 * -------------------------------------------------------------------------- */
function initSmoothWheelScroll() {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (prefersReduced || !finePointer) return;

  document.documentElement.classList.add('ultech-smooth-scroll');

  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let rafId = null;
  let isProgrammaticStep = false;
  let lastTs = 0;

  function getMaxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function hasVerticallyScrollableParent(target) {
    let el = target && target.nodeType === 1 ? target : null;
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
      const cs = getComputedStyle(el);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function isOverlayScrollLocked() {
    const mobileDrawer = document.getElementById('mobile-menu-drawer');
    if (mobileDrawer && !mobileDrawer.classList.contains('hidden')) return true;
    const bioOverlay = document.getElementById('leaderBioDrawerOverlay');
    if (bioOverlay && bioOverlay.classList.contains('open')) return true;
    if (document.body.style.overflow === 'hidden') return true;
    return false;
  }

  function step(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(ts - lastTs, 48);
    lastTs = ts;

    // Frame-rate independent exponential smoothing
    const lerp = 1 - Math.exp(-0.017 * dt);
    const diff = targetY - currentY;

    if (Math.abs(diff) <= 0.6) {
      currentY = targetY;
      isProgrammaticStep = true;
      window.scrollTo(0, Math.round(currentY));
      isProgrammaticStep = false;
      rafId = null;
      lastTs = 0;
      return;
    }

    currentY += diff * lerp;
    isProgrammaticStep = true;
    window.scrollTo(0, currentY);
    isProgrammaticStep = false;
    rafId = requestAnimationFrame(step);
  }

  function startLoop() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(step);
    }
  }

  window.addEventListener('wheel', (e) => {
    try {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (isOverlayScrollLocked()) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaY) < 4) return;
      if (hasVerticallyScrollableParent(e.target)) return;

      const maxScroll = getMaxScroll();
      if (maxScroll <= 0) return;

      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 34;
      else if (e.deltaMode === 2) dy *= window.innerHeight * 0.85;
      if (!Number.isFinite(dy) || dy === 0) return;

      e.preventDefault();

      if (!rafId) {
        currentY = window.scrollY;
        targetY = currentY;
      }
      targetY = Math.max(0, Math.min(maxScroll, targetY + dy));
      startLoop();
    } catch (err) {
      // Never block native scrolling if anything unexpected occurs
    }
  }, { passive: false });

  // Sync smoothly if user drags scrollbar or uses keyboard arrows/PageDown
  window.addEventListener('scroll', () => {
    if (!isProgrammaticStep && !rafId) {
      currentY = window.scrollY;
      targetY = currentY;
    }
  }, { passive: true });

  // Smooth anchor navigation links (#section)
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    const dest = document.querySelector(hash);
    if (!dest) return;

    e.preventDefault();
    const headerOffset = 90;
    const destY = Math.max(0, Math.min(getMaxScroll(), dest.getBoundingClientRect().top + window.scrollY - headerOffset));
    currentY = window.scrollY;
    targetY = destY;
    startLoop();
    try { history.pushState(null, '', hash); } catch (err) {}
  });
}

/* -----------------------------------------------------------------------------
 * 1. SCROLL REVEAL (INTERSECTION OBSERVER + SCROLL FALLBACK)
 * -------------------------------------------------------------------------- */
function initScrollReveal() {
  const motionElements = Array.from(document.querySelectorAll('[data-motion]'));
  if (!motionElements.length) return;

  const revealIfVisible = (el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 40) {
      el.classList.add('motion-visible');
      return true;
    }
    return false;
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('motion-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { root: null, rootMargin: '0px 0px -20px 0px', threshold: 0.04 });

    motionElements.forEach(el => {
      if (!revealIfVisible(el)) observer.observe(el);
    });
  } else {
    motionElements.forEach(el => el.classList.add('motion-visible'));
  }

  window.addEventListener('scroll', () => {
    motionElements.forEach(el => {
      if (!el.classList.contains('motion-visible')) revealIfVisible(el);
    });
  }, { passive: true });
}

/* -----------------------------------------------------------------------------
 * 2. ANIMATED NUMBER COUNTERS
 * -------------------------------------------------------------------------- */
function initAnimatedCounters() {
  const counterElements = document.querySelectorAll('[data-counter]');
  if (!counterElements.length) return;

  const counterObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateValue(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.25 });

  counterElements.forEach(el => counterObserver.observe(el));

  function animateValue(element) {
    const rawTarget = element.getAttribute('data-counter');
    if (!rawTarget) return;
    const suffix = element.getAttribute('data-counter-suffix') || '';
    const prefix = element.getAttribute('data-counter-prefix') || '';
    const isDecimal = rawTarget.includes('.');
    const target = parseFloat(rawTarget);
    if (Number.isNaN(target)) return;
    const duration = 1800;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const currentVal = target * ease;

      if (isDecimal) {
        element.textContent = prefix + currentVal.toFixed(1) + suffix;
      } else {
        element.textContent = prefix + Math.floor(currentVal).toLocaleString('en-IN') + suffix;
      }

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = prefix + (isDecimal ? target.toFixed(1) : Math.floor(target).toLocaleString('en-IN')) + suffix;
      }
    }

    requestAnimationFrame(update);
  }
}

/* -----------------------------------------------------------------------------
 * 3. 3D CARD TILT MICRO-INTERACTIONS
 * -------------------------------------------------------------------------- */
function initCardTilts() {
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  if (!finePointer) return;

  const tiltCards = document.querySelectorAll('.tilt-card');
  tiltCards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -5;
      const rotateY = ((x - centerX) / centerX) * 5;

      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
    });

    card.addEventListener('mouseenter', () => {
      card.style.transition = 'transform 0.12s ease-out';
    });
  });
}

/* -----------------------------------------------------------------------------
 * 4. SOLAR PARTICLE CANVAS (PAUSES WHEN OFF-SCREEN FOR 60FPS SCROLLING)
 * -------------------------------------------------------------------------- */
function initHeroParticleCanvas() {
  const heroSection = document.querySelector('section.relative.bg-gradient-to-b, section.relative.bg-\\[\\#0B192C\\]');
  if (!heroSection) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'solar-particles-canvas';
  canvas.style.position = 'absolute';
  canvas.style.inset = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '1';
  canvas.style.opacity = '0.5';
  heroSection.insertBefore(canvas, heroSection.firstChild);

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = heroSection.offsetWidth || 800);
  let height = (canvas.height = heroSection.offsetHeight || 420);
  let isVisible = true;
  let animId = null;

  window.addEventListener('resize', () => {
    if (!heroSection) return;
    width = canvas.width = heroSection.offsetWidth || width;
    height = canvas.height = heroSection.offsetHeight || height;
  }, { passive: true });

  const particles = [];
  const particleCount = Math.min(Math.floor(width / 36), 38);

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.32,
      radius: Math.random() * 2 + 1,
      color: Math.random() > 0.4 ? 'rgba(76, 175, 80, ' : 'rgba(3, 78, 162, ',
      alpha: Math.random() * 0.5 + 0.2
    });
  }

  function render() {
    if (!isVisible) {
      animId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color + p.alpha + ')';
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
        if (dist < 105) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(76, 175, 80, ${0.14 * (1 - dist / 105)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    animId = requestAnimationFrame(render);
  }

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible && !animId) animId = requestAnimationFrame(render);
    }, { threshold: 0 });
    obs.observe(heroSection);
  }

  animId = requestAnimationFrame(render);
}

/* -----------------------------------------------------------------------------
 * 5. ROADMAP TIMELINE SCROLL PROGRESS
 * -------------------------------------------------------------------------- */
function initTimelineScrollProgress() {
  const timeline = document.getElementById('timeline-spine');
  if (!timeline) return;

  window.addEventListener('scroll', () => {
    const rect = timeline.getBoundingClientRect();
    const windowH = window.innerHeight;
    if (rect.top < windowH && rect.bottom > 0) {
      const visibleHeight = Math.min(Math.max((windowH - rect.top) / rect.height, 0), 1);
      const fillEl = document.getElementById('timeline-fill');
      if (fillEl) {
        fillEl.style.transform = `scaleY(${visibleHeight})`;
      }
    }
  }, { passive: true });
}
