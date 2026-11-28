/**
 * ULTECH POWER - MOTION GRAPHICS ENGINE
 * Handles scroll reveals, counter animations, interactive 3D tilts, and solar particle canvas
 */

function initUltechMotion() {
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
    const duration = 1800; // ms
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing: easeOutExpo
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
  const tiltCards = document.querySelectorAll('.tilt-card');
  tiltCards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -6;
      const rotateY = ((x - centerX) / centerX) * 6;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      card.style.transition = 'transform 0.5s ease';
    });

    card.addEventListener('mouseenter', () => {
      card.style.transition = 'transform 0.1s ease';
    });
  });
}

/* -----------------------------------------------------------------------------
 * 4. SOLAR PARTICLE CANVAS (HERO BACKGROUND MOTION GRAPHIC)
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
  canvas.style.opacity = '0.55';
  heroSection.insertBefore(canvas, heroSection.firstChild);

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = heroSection.offsetWidth);
  let height = (canvas.height = heroSection.offsetHeight);

  window.addEventListener('resize', () => {
    if (!heroSection) return;
    width = canvas.width = heroSection.offsetWidth;
    height = canvas.height = heroSection.offsetHeight;
  });

  const particles = [];
  const particleCount = Math.min(Math.floor(width / 32), 45);

  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.35,
      radius: Math.random() * 2 + 1,
      color: Math.random() > 0.4 ? 'rgba(76, 175, 80, ' : 'rgba(3, 78, 162, ',
      alpha: Math.random() * 0.5 + 0.2
    });
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    // Draw and connect particles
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

      // Connect nearby particles with subtle solar beam threads
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
        if (dist < 110) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(76, 175, 80, ${0.15 * (1 - dist / 110)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(render);
  }

  render();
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
