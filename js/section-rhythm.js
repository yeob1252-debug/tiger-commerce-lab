/* Short native sticky dwell; wheel and touch input always remain native. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  let records = [], frame = 0, layout = true, tails = [];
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
  // Group real DOM nodes, never copies: one FAQ, price picker and application form.
  const restore = [];
  function pair(main, before, after) {
    if (!main) return;
    const box = document.createElement('div');
    box.className = 'flow-pair';
    main.before(box);
    for (const part of [...before,main,...after].filter(Boolean)) {
      const placeholder = document.createComment('flow position');
      part.before(placeholder); box.append(part);
      restore.push(() => placeholder.replaceWith(part));
    }
    restore.push(() => box.remove());
    return box;
  }
  function build() {
    observer.disconnect();
    records.forEach(({track, stage, owner}) => {
      stage.classList.remove('rhythm-stage'); owner.classList.remove('rhythm-owner');
      owner.style.removeProperty('--rhythm-progress'); track.replaceWith(stage);
    });
    restore.splice(0).forEach(undo=>undo());
    records = []; compact = innerWidth <= 700;
    // The media chapters and the wide awards gallery already own their
    // local scroll clocks. Give only the remaining whole blocks reading time.
    const director = document.querySelector('#director');
    if (compact && director) {
      const credit = pair(director.querySelector('.director-gallery'),
        [director.querySelector('.kicker'),director.querySelector('#directorTitle')],[]);
      wrap(credit,'awards',director);
    } else if (director && innerWidth < 1100) {
      wrap(director.querySelector('.director-stage'),'portrait',director);
    }
    if (innerWidth <= 960) {
      document.querySelectorAll('#snsOffer .offer-step').forEach(el => wrap(el, 'offer'));
      const dock = document.querySelector('#snsOffer .price-dock');
      if (dock) observer.observe(dock);
    } else {
      wrap(document.querySelector('#snsOffer .price-workspace'), 'quote');
    }
    wrap(document.querySelector('#questions .faq-list'), 'questions');
    const check = document.querySelector('#free-checks');
    if (check) {
      const head = check.querySelector('.heading-practical');
      if (innerWidth <= 960) {
        wrap(pair(check.querySelector('[data-free-card="place"]'),[head],[]),'check');
        wrap(pair(check.querySelector('[data-free-card="nationwide"]'),[],[check.querySelector('#contact')]),'check');
      } else {
        wrap(pair(check.querySelector('.free-grid'),[head],[]),'check');
      }
    }
    tails = Array.from(document.querySelectorAll('#director .director-credentials,#free-checks .heading-practical,#contact,#siteFooter .footer-grid'));
    for (const el of document.querySelectorAll('#siteHeader,.home-mobile-cta')) observer.observe(el);
    layout = true;
  }
  function measure() {
    const minTop = (document.querySelector('#siteHeader')?.offsetHeight || 68) + 10;
    const footer = document.querySelector('.home-mobile-cta')?.offsetHeight || 0;
    const dock = document.querySelector('#snsOffer .price-dock')?.offsetHeight || 0;
    // All layout reads precede writes. Stable bar heights avoid pin/unpin loops.
    const sizes = records.map(r => ({
      height:r.stage.offsetHeight,
      expanded:!!r.stage.querySelector('details[open]:not(.service-detail),.faq-question[aria-expanded="true"],#sharedFormShell:not([hidden])') ||
        (r.kind === 'offer' && !!r.stage.querySelector('.service-detail[open]'))
    }));
    records.forEach((r,i) => {
      const {height,expanded} = sizes[i];
      const bottom = r.kind === 'offer' ? dock + 10 :
        ['check','quote'].includes(r.kind) ? 12 : footer + 12;
      const spare = viewportHeight - minTop - bottom - height;
      const canHold = !reduce.matches && !expanded && height > 0 && spare >= 0;
      // Two award photographs share a stop. Each other stage has one job.
      const range = {portrait:.44,awards:.44,offer:.20,quote:.25,questions:.19,check:.16}[r.kind];
      r.hold = canHold ? Math.round(Math.min(['awards','portrait'].includes(r.kind) ? 420 : 230, viewportHeight*range)) : 0;
      const offset = r.kind === 'questions' ? Math.min(35,spare/2) :
        r.kind === 'check' ? Math.min(74,spare/2) : spare/2;
      r.top = Math.round(minTop + Math.max(0,offset));
      r.track.classList.toggle('rhythm-pinned', r.hold > 0);
      r.track.style.setProperty('--rhythm-top',r.top+'px');
      r.track.style.height = r.hold ? (height+r.hold)+'px' : '';
    });
    layout = false;
  }
  function draw() {
    frame = 0;
    if (layout) measure();
    const positions = records.map(r => r.track.getBoundingClientRect());
    const more = tails.map(el => el.getBoundingClientRect());
    const updateEntry = (el,rect) => {
      // No hidden text or transform on the actual sticky container.
      const n = reduce.matches ? 1 : clamp((viewportHeight-rect.top)/(viewportHeight*.31));
      const eased = n*n*(3-2*n);
      const shown = eased.toFixed(3);
      if (el.style.getPropertyValue('--flow-in') !== shown) el.style.setProperty('--flow-in',shown);
    };
    records.forEach((r,i) => {
      const rect=positions[i];
      const p=reduce.matches ? 1 : r.hold ? clamp((r.top - rect.top) / r.hold)
        : clamp((viewportHeight*.72-rect.top)/Math.max(1,rect.height*.65));
      const next=p.toFixed(4);
      if (r.track.dataset.rhythmProgress !== next) {
        r.owner.style.setProperty('--rhythm-progress', next);
        r.track.dataset.rhythmProgress = next;
      }
      updateEntry(r.stage,rect);
    });
    tails.forEach((el,i)=>updateEntry(el,more[i]));
  }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', () => {
    // Small address-bar changes must not extend or collapse a phone's track.
    if (innerWidth === viewportWidth && Math.abs(innerHeight - viewportHeight) < 100) return;
    const oldWidth = viewportWidth;
    viewportWidth = innerWidth; viewportHeight = innerHeight;
    if ((innerWidth <= 700) !== compact || (oldWidth <= 960) !== (innerWidth <= 960) || (oldWidth >= 1100) !== (innerWidth >= 1100)) build();
    layout = true; schedule();
  }, {passive: true});
  document.addEventListener('toggle', () => { layout = true; schedule(); },true);
  addEventListener('pageshow', () => { layout = true; schedule(); });
  reduce.addEventListener('change', () => { layout = true; schedule(); });
  document.fonts.ready.then(() => { layout = true; schedule(); });
  build(); draw();
})();
