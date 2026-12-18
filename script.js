(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  const motionButton = document.querySelector('.motion-toggle');
  let motionPaused = false;
  let pauseAmbient = () => {};
  let resumeAmbient = () => {};

  motionButton?.addEventListener('click', () => {
    motionPaused = !motionPaused;
    document.body.classList.toggle('motion-paused', motionPaused);
    motionButton.setAttribute('aria-pressed', String(motionPaused));
    motionButton.setAttribute('aria-label', motionPaused ? 'Resume animations' : 'Pause animations');
    motionButton.querySelector('span:last-child').textContent = motionPaused ? 'Resume motion' : 'Pause motion';
    if (motionPaused) pauseAmbient();
    else resumeAmbient();
  });

  menuButton?.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
    nav?.classList.toggle('is-open', !isOpen);
  });

  nav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuButton?.setAttribute('aria-expanded', 'false');
      menuButton?.setAttribute('aria-label', 'Open navigation');
    });
  });

  const revealItems = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    document.documentElement.classList.add('reveal-ready');
    revealItems.forEach((item) => observer.observe(item));
  }

  // Lightweight ambient particles add motion without a third-party animation dependency.
  const canvas = document.querySelector('.ambient-canvas');
  const context = canvas?.getContext('2d');
  if (canvas && context && !reduceMotion) {
    let width = 0;
    let height = 0;
    let points = [];
    let frame = 0;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const count = Math.min(48, Math.max(20, Math.floor((width * height) / 28000)));
      points = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        dx: (Math.random() - 0.5) * 0.24,
        dy: (Math.random() - 0.5) * 0.24,
        radius: Math.random() * 1.4 + 0.5,
      }));
    };

    const draw = () => {
      if (motionPaused || document.hidden) return;
      context.clearRect(0, 0, width, height);
      points.forEach((point, index) => {
        point.x += point.dx;
        point.y += point.dy;
        if (point.x < -10 || point.x > width + 10) point.dx *= -1;
        if (point.y < -10 || point.y > height + 10) point.dy *= -1;
        context.beginPath();
        context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
        context.fillStyle = index % 3 === 0 ? 'rgba(109,225,213,.58)' : 'rgba(168,157,255,.46)';
        context.fill();
        for (let other = index + 1; other < points.length; other += 1) {
          const next = points[other];
          const distance = Math.hypot(point.x - next.x, point.y - next.y);
          if (distance < 120) {
            context.beginPath();
            context.moveTo(point.x, point.y);
            context.lineTo(next.x, next.y);
            context.strokeStyle = `rgba(140,157,206,${(1 - distance / 120) * 0.11})`;
            context.lineWidth = 0.65;
            context.stroke();
          }
        }
      });
      frame = window.requestAnimationFrame(draw);
    };

    resize();
    draw();
    pauseAmbient = () => window.cancelAnimationFrame(frame);
    resumeAmbient = () => draw();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || motionPaused) pauseAmbient();
      else resumeAmbient();
    });
  }
})();
