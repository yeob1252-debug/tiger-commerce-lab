(() => {
  'use strict';
  const root = document.querySelector('.sales-story');
  if (!root) return;
  const panels = [...root.querySelectorAll('[data-sales-panel]')];
  const tabs = [...root.querySelectorAll('[data-sales-step]')];
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  let queued = false;
  function draw() {
    queued = false;
    const line = innerHeight * .45;
    let current = 0;
    panels.forEach((panel, index) => {
      if (panel.getBoundingClientRect().top <= line) current = index;
    });
    tabs.forEach((tab, index) => tab.setAttribute('aria-pressed', String(index === current)));
    root.dataset.current = String(current);
  }
  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }
  tabs.forEach((tab, index) => tab.addEventListener('click', () => {
    panels[index].scrollIntoView({behavior:reduce.matches ? 'instant' : 'smooth', block:'start'});
  }));
  if ('IntersectionObserver' in window && !reduce.matches) {
    const arrival = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('has-arrived');
      arrival.unobserve(entry.target);
    }), {rootMargin:'0px 0px 40px 0px',threshold:0});
    panels.forEach(panel => {
      panel.classList.add('sales-motion-ready');
      arrival.observe(panel);
    });
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule, {passive:true});
  addEventListener('pageshow', schedule);
  draw();
})();
