// One clock per chapter. No wheel interception, timers or fixed page overlays.
(() => {
  'use strict';
  const root = document.querySelector('[data-film-root]');
  if (!root) return;
  const clamp = n => Math.max(0, Math.min(n, 1));
  const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const short = matchMedia('(max-height:599px),(max-width:900px) and (orientation:landscape)');
  const portrait = matchMedia('(max-width:900px),(max-aspect-ratio:10/11)');
  const chapters = Array.from(root.querySelectorAll('.tcl-act'), el => ({
    el, screen:el.firstElementChild, shots:Array.from(el.querySelectorAll('.tcl-shot'), node => ({
      node, copy:node.querySelector('.tcl-copy'), view:node.querySelector('.tcl-view'),
      counter:node.querySelector('[data-film-count]'), video:node.querySelector('video'),
      cascade:[...node.querySelectorAll('.tcl-networks a')]
    }))
  }));
  const shots = chapters.flatMap(act => act.shots);
  const stream = root.querySelector('.tcl-stream');
  const amount = stream.querySelector('.tcl-revenue strong b');
  const quantity = stream.querySelector('.tcl-revenue span b');
  // The broadcast is an illustration, not a sales counter or a transaction.
  function showSale(step) {
    const sets = [0, 1, 2][step];
    quantity.textContent = sets;
    amount.textContent = (sets * 30000).toLocaleString('ko-KR');
  }
  const thumb = root.querySelector('.tcl-sketch');
  const dish = root.querySelector('.tcl-dishes');
  const catalog = root.querySelector('.tcl-store');
  const routes = [...root.querySelectorAll('.tcl-route')];
  const map = root.querySelector('.tcl-map');
  const pause = root.querySelector('[data-film-pause]');
  const mute = root.querySelector('[data-film-mute]');
  const owner = pause.closest('.tcl-shot').querySelector('video');
  let frame = 0, enabled, playing, manualPause = false;
  // Only the visitor can load Instagram. Keep the direct link as a fallback.
  const reel = root.querySelector('.tcl-reel');
  const player = root.querySelector('.tcl-player');
  if (player.showModal) {
    reel.setAttribute('aria-haspopup','dialog');
    reel.addEventListener('click',event=>{
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const frame = document.createElement('iframe');
      frame.title = '인스타그램 · 장지녕 굴무침 첫 릴스';
      frame.src = 'https://www.instagram.com/reel/Dg40QgbzxP4/embed/';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      player.append(frame);
      player.showModal();
    });
    player.querySelector('button').addEventListener('click',()=>player.close());
    player.addEventListener('click',event=>{ if(event.target===player) player.close(); });
    player.addEventListener('close',()=>player.querySelector('iframe')?.remove());
  }
  const anchors = [];
  for (const act of chapters) {
    act.shots.forEach(({node},i) => {
      [node,...node.querySelectorAll('[id]')].filter(el => el.id).forEach(el => {
        if (el.closest('svg')) return;
        const mark = document.createElement('span');
        mark.className = 'tcl-marker';
        mark.setAttribute('aria-hidden','true');
        // Target the middle of the selected shot, not a fixed slide number.
        const span = act.shots.length - .5;
        const progress = clamp((i+.25)/span);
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
      const t = clamp((time - start)/710);
      if (!enabled || shot.node.inert || t >= 1) { el.textContent = raw; return; }
      el.textContent = (target * (1 - (1-t)**3)).toFixed(raw.includes('.') ? 1 : 0);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function controls() {
    pause.textContent = owner.paused ? '재생' : '일시 정지';
    mute.textContent = owner.muted ? '소리 켜기' : '소리 끄기';
    mute.setAttribute('aria-pressed',String(!owner.muted));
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
  function compose(shot,index,last,t,visible) {
    const {node,copy,view,cascade} = shot;
    const enter = index===0 ? 1 : smooth((t+.22)/.40);
    const leave = last ? 0 : smooth((t-.78)/.40);
    const present = enter>0 && leave<1;
    const focus = present && (index===0 || t>=0) && (last || t<1);
    node.classList.toggle('is-present',present);
    node.inert = !focus;
    if (!present) return;
    // Scroll selects a cut; a short timed dissolve always settles, even if
    // the user parks the wheel exactly on the boundary between two shots.
    node.style.opacity = (index===0 || t>=0) ? '1' : '0';
    // The outgoing image stays opaque underneath a dissolving foreground.
    const rise = (1-enter)*20 - leave*20;
    const depth = clamp(t);
    copy.style.transform = 'translateY('+rise+'px)';
    copy.style.opacity = String(.93+.07*smooth(Math.min(enter,1-leave)));
    view.style.transform = 'scale('+(1+(1-enter)*.09+depth*.05)+')';
    if (focus && visible) {
      count(shot);
      if (node.classList.contains('tcl-always')) node.classList.add('is-ticking');
      // Each step derives from the same scroll position, including reverse scroll.
      if (node.matches('.tcl-comment,.tcl-sales,.tcl-broadcast')) {
        const step = t < .18 ? 0 : t < .45 ? 1 : 2;
        if (node.dataset.beat !== String(step)) {
          node.dataset.beat = step;
          if (node.classList.contains('tcl-broadcast')) showSale(step);
        }
      }
    }
    if (node.matches('.tcl-comment,.tcl-sales,.tcl-broadcast,.tcl-always')) {
      // Keep the message, focal point and price steady. Only the footage zooms.
      view.style.transform = 'none';
      view.style.setProperty('--zoom', String(1 + .09*depth));
    }
    if (node.classList.contains('tcl-open')) {
      thumb.style.opacity = t<.48 ? '1' : '0';
      view.style.transform = 'scale('+(1+depth*.12)+')';
    }
    if (node.classList.contains('tcl-market')) {
      dish.style.transform = 'translate3d('+((1-depth)*12)+'%,'+((1-depth)*18)+'%,0) rotate('+((depth-1)*8)+'deg)';
      catalog.style.transform = 'translateY('+(-depth*14)+'%) rotate(6deg)';
    }
    if (node.classList.contains('tcl-delivery')) {
      const lift=smooth((t+.1)/.52);
      map.style.transform='scale('+(.58+lift*.42)+')';
      map.style.opacity=String(lift);
      routes.forEach((path,i)=>path.style.strokeDashoffset=String(1-smooth((t-.08-i*.048)/.44)));
    }
    cascade.forEach((item,i)=>{
      const p=smooth((t+.10-i*.13)/.28);
      item.style.opacity=String(p);
      if (portrait.matches && item.matches('.tcl-networks a')) {
        const logo = item.firstElementChild;
        item.style.transform='none';
        item.style.opacity=String(.55+.45*p);
        const position = clamp((t+.09)/1.12)*3;
        logo.style.opacity=String(smooth((position-i)/.24)*(1-smooth((position-i-.80)/.2)));
        logo.style.transform='translate(-50%,-50%) scale('+(.82+clamp(position-i)*.18)+')';
      } else {
        item.firstElementChild?.removeAttribute('style');
        item.style.transform='translateY('+((1-p)*26)+'px)';
      }
    });
  }
  function draw() {
    frame=0;
    let next;
    const middle=innerHeight*.5;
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
      if (rect.top>innerHeight*1.15 || rect.bottom < -innerHeight*.15) continue;
      const visible=rect.top<middle && rect.bottom>middle;
      const progress=clamp(-rect.top / Math.max(1,rect.height-act.screen.offsetHeight));
      // Allow the first and last frames to share their dwell with the normal scroll.
      const cursor=progress*(act.shots.length-.5)+.25;
      const active=Math.floor(cursor);
      act.shots.forEach((s,i)=>compose(s,i,i===act.shots.length-1,cursor-i,visible));
      if (visible) next=act.shots[active].video;
    }
    setMedia(document.hidden ? null : next);
  }
  function schedule(){ if (!frame) frame=requestAnimationFrame(draw); }
  function positionAnchors() {
    if (!enabled) return;
    for (const {mark,act,progress} of anchors) {
      const travel = act.el.offsetHeight - act.screen.offsetHeight;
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
        for (const s of shots) {
          s.node.inert=false;
          delete s.node.dataset.beat;
          s.node.classList.remove('is-present');
          s.node.querySelectorAll('[style]').forEach(el=>{
            if (!el.closest('svg')) el.removeAttribute('style');
          });
          s.node.removeAttribute('style');
          if (s.counter) s.counter.textContent=s.counter.dataset.filmCount;
        }
        showSale(2);
        routes.forEach(el=>el.style.strokeDashoffset='0');
        root.querySelectorAll('video').forEach(v=>{v.pause();v.controls=v!==catalog;});
      } else root.querySelectorAll('video').forEach(v=>v.controls=false);
      setMedia(null);
      positionAnchors();
    }
    schedule();
  }
  for (const mq of [reduce,short,portrait]) mq.addEventListener('change',layout);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  addEventListener('pageshow',schedule);
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) setMedia(null);
    else schedule();
  });
  new ResizeObserver(()=>{positionAnchors();schedule();}).observe(root);
  layout();
  // Initial hash navigation can happen before a deferred script moves the targets.
  const deep = anchors.find(a=>'#'+a.id===location.hash);
  if (deep && enabled) deep.mark.scrollIntoView({behavior:'instant',block:'start'});
})();
