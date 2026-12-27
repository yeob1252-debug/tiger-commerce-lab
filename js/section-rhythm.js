/* Short native sticky dwell; wheel and touch input always remain native. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  let records = [], frame = 0, layout = true;
  let viewportWidth = innerWidth, viewportHeight = innerHeight, compact;
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const observer = new ResizeObserver(() => { layout = true; schedule(); });
  function wrap(stage, kind, owner = stage) {
    if (!stage) return;
    const track = document.createElement('div');
    track.className = `rhythm-track rhythm-${kind}`;
    stage.before(track); track.append(stage);
    stage.classList.add('rhythm-stage'); owner.classList.add('rhythm-owner');
    records.push({track, stage, owner, kind, hold: 0, top: 0});
    observer.observe(stage);
  }
  function build() {
    observer.disconnect();
    records.forEach(({track, stage, owner}) => {
      stage.classList.remove('rhythm-stage'); owner.classList.remove('rhythm-owner');
      owner.style.removeProperty('--rhythm-progress'); track.replaceWith(stage);
    });
    records = []; compact = innerWidth <= 700;
    document.querySelectorAll('.sales-panel').forEach(panel =>
      wrap(compact ? panel.querySelector('.sales-media') : panel,
        compact ? 'sales-media' : panel.classList.contains('sales-order') ? 'order' : 'intro', panel));
    wrap(document.querySelector('.jang-case-visual'), 'jang', document.querySelector('#jang-case'));
    if (compact) {
      wrap(document.querySelector('.jogane-film'), 'proof', document.querySelector('#proof'));
      wrap(document.querySelector('.director-gallery'), 'awards', document.querySelector('#director'));
    }
    if (innerWidth <= 960) {
      document.querySelectorAll('#snsOffer .offer-step').forEach(el => wrap(el, 'offer'));
      const dock = document.querySelector('#snsOffer .price-dock');
      if (dock) observer.observe(dock);
    }
    // Taller content, expanded details and reduced motion always scroll freely.
    if (innerWidth >= 1200) wrap(document.querySelector('#planGrid'), 'plans');
    layout = true;
  }
  function measure() {
    const minTop = Math.max(compact ? 76 : 90, (document.querySelector('#siteHeader')?.offsetHeight || 0) + 16);
    const bottom = compact ? 86 : 24;
    const dock = document.querySelector('#snsOffer .price-dock')?.offsetHeight || 0;
    records.forEach(r => {
      const height = r.stage.offsetHeight;
      const isOffer = r.kind === 'offer';
      const inset = isOffer ? dock + 12 : bottom;
      const fits = height <= viewportHeight - minTop - inset &&
        !(isOffer && r.stage.querySelector('details[open]'));
      r.hold = !reduce.matches && fits ? (isOffer ? 128 : r.kind === 'plans' ? 420 : compact ? 112 : 220) : 0;
      r.top = minTop + Math.max(0, (viewportHeight - minTop - inset - height) / 2);
      r.track.classList.toggle('rhythm-pinned', r.hold > 0);
      r.track.style.setProperty('--rhythm-top', `${Math.round(r.top)}px`);
      r.track.style.height = r.hold ? `${height + r.hold}px` : '';
    });
    layout = false;
  }
  function draw() {
    frame = 0;
    if (layout) measure();
    records.forEach(r => {
      const top = r.track.getBoundingClientRect().top;
      const p = reduce.matches ? 1 : r.hold
        ? clamp((r.top - top) / r.hold)
        : clamp((viewportHeight * .72 - top) / Math.max(1, r.stage.offsetHeight * .65));
      r.owner.style.setProperty('--rhythm-progress', p.toFixed(4));
      r.track.dataset.rhythmProgress = p.toFixed(4);
      r.owner.querySelectorAll('.sales-channels span,.sales-destinations p').forEach((item, i) =>
        item.classList.toggle('rhythm-emphasis', p >= .12 + i * .26));
    });
  }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', () => {
    // Small address-bar changes must not extend or collapse a phone's track.
    if (innerWidth === viewportWidth && Math.abs(innerHeight - viewportHeight) < 100) return;
    const oldWidth = viewportWidth;
    viewportWidth = innerWidth; viewportHeight = innerHeight;
    if ((innerWidth <= 700) !== compact || (oldWidth <= 960) !== (innerWidth <= 960) || (oldWidth >= 1200) !== (innerWidth >= 1200)) build();
    layout = true; schedule();
  }, {passive: true});
  addEventListener('pageshow', () => { layout = true; schedule(); });
  reduce.addEventListener('change', () => { layout = true; schedule(); });
  document.fonts.ready.then(() => { layout = true; schedule(); });
  build(); draw();
})();
