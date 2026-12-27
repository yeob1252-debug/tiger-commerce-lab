// One clock per chapter. No wheel interception, timers or fixed page overlays.
(() => {
  'use strict';
  const root = document.querySelector('[data-film-root]');
  if (!root) return;
  const clamp = n => Math.max(0, Math.min(n, 1));
  const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const short = matchMedia('(max-height:599px),(max-width:900px) and (orientation:landscape)');
  // The approach and exit also get normal page travel. Reserve the longest
  // uninterrupted reading time for the original reel in the middle.
  const stops = {
    'what-we-do': [0, .15, .37, .63, .85, 1],
    'jang-case': [0, .51, 1],
    'own-shop': [0, .21, .525, .775, 1]
  };
  const chapters = Array.from(root.querySelectorAll('.tcl-act'), el => ({
    el, cuts:stops[el.id], screen:el.firstElementChild, shots:Array.from(el.querySelectorAll('.tcl-shot'), node => ({
      node, view:node.querySelector('.tcl-view'),
      counter:node.querySelector('[data-film-count]'), video:node.querySelector('video')
    }))
  }));
  const shots = chapters.flatMap(act => act.shots);
  const stream = root.querySelector('.tcl-stream');
  const amount = stream.querySelector('.tcl-revenue strong b');
  const quantity = stream.querySelector('.tcl-revenue span b');
  // The broadcast is an illustration, not a sales counter or a transaction.
  function showSale(step) {
    const sets = step;
    quantity.textContent = sets;
    amount.textContent = (sets * 30000).toLocaleString('ko-KR');
  }
  const thumb = root.querySelector('.tcl-sketch');
  const dish = root.querySelector('.tcl-dishes');
  const catalog = root.querySelector('.tcl-store');
  const pause = root.querySelector('[data-film-pause]');
  const mute = root.querySelector('[data-film-mute]');
  const owner = pause.closest('.tcl-shot').querySelector('video');
  let frame = 0, enabled, playing, manualPause = false;
  const anchors = [];
  for (const act of chapters) {
    act.shots.forEach(({node},i) => {
      [node,...node.querySelectorAll('[id]')].filter(el => el.id).forEach(el => {
        if (el.closest('svg')) return;
        const mark = document.createElement('span');
        mark.className = 'tcl-marker';
        mark.setAttribute('aria-hidden','true');
        // Target the middle of the selected shot, not a fixed slide number.
        const progress = (act.cuts[i] + act.cuts[i+1]) / 2;
        act.el.prepend(mark);
        anchors.push({id:el.id,el,mark,act,progress});
      });
    });
  }
  function count(shot) {
    const el = shot.counter;
    if (!el || shot.counted) return;
    shot.counted = true;
    const raw = el.dataset.filmCount, target = Number(raw);
    const start = performance.now();
    const tick = time => {
      const t = clamp((time - start)/560);
      if (!enabled || shot.node.inert || t >= 1) { el.textContent = raw; return; }
      el.textContent = (target * (1 - (1-t)**3)).toFixed(raw.includes('.') ? 1 : 0);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function controls() {
    pause.dataset.playing = String(!owner.paused);
    mute.dataset.audible = String(!owner.muted);
    pause.title = owner.paused ? '재생' : '일시 정지';
    mute.title = owner.muted ? '소리 켜기' : '소리 끄기';
    pause.setAttribute('aria-label',pause.title);
    mute.setAttribute('aria-label',mute.title);
  }
  function play(video) {
    if (video===owner && manualPause) return;
    dispatchEvent(new CustomEvent('tiger:video-claim',{detail:{video}}));
    video.play().catch(controls);
  }
  for (const v of root.querySelectorAll('video')) {
    v.muted = true;
    v.addEventListener('loadedmetadata',()=>{
      if (v.dataset.start) v.currentTime = Number(v.dataset.start);
    });
    v.addEventListener('timeupdate',()=>{
      if (v.currentTime >= Number(v.dataset.stop)) v.currentTime = Number(v.dataset.start);
    });
  }
  ['pause','play','volumechange'].forEach(name=>owner.addEventListener(name,controls));
  pause.addEventListener('click',()=>{
    manualPause = !owner.paused;
    if (manualPause) owner.pause(); else play(owner);
  });
  mute.addEventListener('click',()=>{
    owner.muted = !owner.muted;
    if (owner.paused) { manualPause = false; play(owner); }
    controls();
  });
  function setMedia(next) {
    if (playing===next) return;
    playing?.pause();
    if (playing===owner) owner.muted = true;
    playing = next;
    if (next && enabled) {
      if (next===catalog && next.readyState>=1) next.currentTime=Number(next.dataset.start);
      play(next);
    }
    controls();
  }
  // Keep just the previous still underneath the incoming scene. No scroll
  // lock: a fast change replaces the outgoing shot rather than queuing it.
  root.addEventListener('animationend', event => {
    if (event.animationName !== 'tcl-linger') return;
    event.target.classList.remove('is-outgoing');
  });
  function compose(shot, active, depth, visible) {
    const {node, view} = shot;
    if (node.inert !== !active) node.inert = !active;
    node.classList.toggle('is-present', active);
    node.classList.toggle('is-on', active && visible);
    if (!active) return;
    if (visible) count(shot);
    view.style.setProperty('--zoom', String(1 + .075 * smooth(depth)));
    if (node.classList.contains('tcl-jang')) {
      view.style.setProperty('--drift', (smooth(depth) - .5).toFixed(3));
    }
    if (node.classList.contains('tcl-open')) {
      thumb.style.opacity = depth < .46 ? '1' : '0';
    }
    if (node.classList.contains('tcl-market')) {
      dish.style.transform = 'translate3d('+((1-depth)*10)+'%,'+((1-depth)*12)+'%,0) rotate('+((depth-1)*6)+'deg)';
      catalog.style.transform = 'translateY('+(-depth*14)+'%) rotate(6deg)';
    }
    if (node.classList.contains('tcl-library')) {
      // Follow the existing chapter clock in both directions, including a fast scrub.
      node.classList.toggle('is-packing',depth >= .685);
      node.style.setProperty('--travel', smooth(depth).toFixed(3));
      node.style.setProperty('--dispatch', smooth((depth - .53) / .27).toFixed(3));
    }
    if (node.classList.contains('tcl-broadcast')) {
      const step = depth < .43 ? 1 : 2;
      if (node.dataset.beat !== String(step)) {
        node.dataset.beat = String(step);
        showSale(step);
      }
    }
  }
  let lastScroll = scrollY;
  function draw() {
    frame=0;
    let next;
    const middle=innerHeight*.5;
    const distance = scrollY - lastScroll;
    lastScroll = scrollY;
    for (const act of chapters) {
      if (!enabled) {
        for (const s of act.shots) {
          if (!s.video) continue;
          const rect = s.view.getBoundingClientRect();
          if (rect.top < innerHeight && rect.bottom > 0) next = s.video;
        }
        continue;
      }
      const rect=act.el.getBoundingClientRect();
      if (rect.top>innerHeight*1.15 || rect.bottom < -innerHeight*.15) {
        // A scrollbar drag can skip the whole act; do not replay a stale cut on return.
        act.shots[act.current]?.node.classList.remove('is-on');
        continue;
      }
      const visible=rect.top<=middle && rect.bottom>middle;
      const progress=clamp(-rect.top / Math.max(1,rect.height-act.screen.getBoundingClientRect().height));
      const active = act.cuts.findIndex((cut, i) => i > 0 && progress < cut);
      const index = active < 0 ? act.shots.length - 1 : active - 1;
      const depth = clamp((progress-act.cuts[index]) / (act.cuts[index+1]-act.cuts[index]));
      if (act.current !== index) {
        const previous = act.shots[act.current];
        for (const s of act.shots) s.node.classList.remove('is-outgoing');
        const adjacent = previous && Math.abs(act.current - index) === 1;
        const moving = act.screen.querySelector('.is-present')?.getAnimations().some(a =>
          a.animationName === 'tcl-dissolve' && a.currentTime < 165);
        // A large swipe settles on the current shot, never a queue of prior cuts.
        const blend = visible && adjacent && !moving && Math.abs(distance) < innerHeight*.65 &&
          previous.node.classList.contains('is-on');
        act.screen.classList.toggle('is-rewinding', distance < 0);
        act.screen.classList.toggle('direct-cut', !blend && !!previous);
        if (blend) previous.node.classList.add('is-outgoing');
        act.current = index;
      }
      act.shots.forEach((s,i)=>compose(s,i===index,depth,visible));

      if (visible) {
        const shot=act.shots[index];
        next=shot.video;
        // Fetch only the upcoming cut, without starting playback or seeking.
        // In particular the original reel otherwise starts its 5 MB request on entry.
        if (!document.hidden && !navigator.connection?.saveData) {
          const upcoming=shots[shots.indexOf(shot)+1]?.video;
          if (upcoming && upcoming.preload==='none') upcoming.preload='auto';
        }
      }
    }
    setMedia(document.hidden ? null : next);
  }
  function schedule(){ if (!frame) frame=requestAnimationFrame(draw); }
  function positionAnchors() {
    if (!enabled) return;
    for (const {mark,act,progress} of anchors) {
      const travel = act.el.getBoundingClientRect().height - act.screen.getBoundingClientRect().height;
      mark.style.top = Math.round(travel*progress)+'px';
    }
  }
  function layout() {
    const on=!(reduce.matches || short.matches);
    if (on!==enabled) {
      enabled=on;
      root.classList.toggle('is-cut',on);
      for (const {id,mark,el} of anchors) {
        (on ? el : mark).removeAttribute('id');
        (on ? mark : el).id=id;
      }
      if (!on) {
        for (const act of chapters) {
          delete act.current;
          act.screen.classList.remove('is-rewinding','direct-cut');
        }
        for (const s of shots) {
          s.node.inert=false;
          delete s.node.dataset.beat;
          s.node.classList.remove('is-present','is-on','is-outgoing','is-packing');
          s.node.querySelectorAll('[style]').forEach(el=>{
            if (!el.closest('svg')) el.removeAttribute('style');
          });
          s.node.removeAttribute('style');
          if (s.counter) s.counter.textContent=s.counter.dataset.filmCount;
        }
        showSale(2);
        root.querySelectorAll('video').forEach(v=>{v.pause();v.controls=v!==catalog && !v.closest('.tcl-field');});
      } else root.querySelectorAll('video').forEach(v=>v.controls=false);
      setMedia(null);
      positionAnchors();
    }
    schedule();
  }
  for (const mq of [reduce,short]) mq.addEventListener('change',layout);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  addEventListener('pageshow',schedule);
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) { setMedia(null); }
    else schedule();
  });
  new ResizeObserver(()=>{positionAnchors();schedule();}).observe(root);
  layout();
  // Initial hash navigation can happen before a deferred script moves the targets.
  const deep = anchors.find(a=>'#'+a.id===location.hash);
  if (deep && enabled) deep.mark.scrollIntoView({behavior:'instant',block:'start'});
  // A restored scroll position may belong to a different viewport. Respect user input.
  if (deep?.id === 'channel-assets') {
    // Keep this named entry anchored across a desktop / phone-size reload.
    const restore = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    addEventListener('hashchange',()=>{history.scrollRestoration = restore;},{once:true});
    const nav = new AbortController();
    const cancel = () => nav.abort();
    for (const name of ['wheel','pointerdown','keydown','touchstart','hashchange']) {
      addEventListener(name,cancel,{once:true,passive:true,signal:nav.signal});
    }
    addEventListener('load',async()=>{
      await document.fonts.ready;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if (!nav.signal.aborted && location.hash === '#channel-assets') {
          positionAnchors();
          (enabled ? deep.mark : deep.el).scrollIntoView({behavior:'instant',block:'start'});
        }
        cancel();
      }));
    },{once:true,signal:nav.signal});
  }
})();
