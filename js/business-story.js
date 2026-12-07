(() => {
 'use strict';
 const root=document.querySelector('.sales-story');if(!root)return;
 const stage=root.querySelector('.sales-stage'),panels=[...root.querySelectorAll('[data-sales-panel]')],tabs=[...root.querySelectorAll('[data-sales-step]')];
 const next=root.querySelector('[data-sales-next]'),position=root.querySelector('[data-sales-position]');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 // Reveal once on arrival; a reverse scroll must never hide readable content.
 if('IntersectionObserver' in window){
   root.classList.add('sales-arrival-ready');
   const arrival=new IntersectionObserver(entries=>{
     if(!entries.some(entry=>entry.isIntersecting))return;
     root.classList.add('has-arrived');arrival.disconnect();
   },{threshold:0,rootMargin:'0px 0px -60px 0px'});
   arrival.observe(stage);
 }
 let width=0,viewportHeight=0,top=0,height=0,stride=0,travel=0,active=-1,pinned=false,queued=false;
 const clamp=v=>Math.max(0,Math.min(1,v));
 function select(index){
   if(active===index)return;active=index;stage.dataset.current=String(index);
   panels.forEach((panel,i)=>{panel.classList.toggle('is-active',i===index||!pinned);panel.inert=pinned&&i!==index;panel.setAttribute('aria-hidden',String(pinned&&i!==index));});
   tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
   position.textContent=`0${index+1} / 03`;
   next.innerHTML=['다음, 주문 연결 <span aria-hidden="true">↓</span>','다음, 꾸준히 운영 <span aria-hidden="true">↓</span>','실제 운영 사례 보기 <span aria-hidden="true">↓</span>'][index];
   window.dispatchEvent(new CustomEvent('tiger:story-step',{detail:{index,source:'sales-story'}}));
 }
 function measure(force=false){
   // Mobile browser chrome height changes must not rewrite the scroll budget.
   if(!force&&width===innerWidth&&Math.abs(viewportHeight-innerHeight)<100)return;
   width=innerWidth;viewportHeight=innerHeight;top=document.querySelector('#siteHeader')?.getBoundingClientRect().height||70;
   height=Math.min(760,innerHeight-top-(width<=900?82:14));
   // Short phones need natural scrolling, not compressed video banners.
   pinned=!reduce.matches&&height>=(width<=700?620:430);
   stride=Math.max(270,Math.min(430,innerHeight*.45));travel=stride*3;
   root.classList.toggle('is-pinned',pinned);root.style.setProperty('--sales-top',`${top}px`);
   root.style.setProperty('--sales-stage-height',`${height}px`);root.style.setProperty('--sales-travel',`${travel}px`);
   active=-1;draw();
 }
 function draw(){
   queued=false;const progress=pinned?clamp((top-root.getBoundingClientRect().top)/travel):0;
   const index=pinned?Math.min(2,Math.floor(progress*3)):0;
   root.style.setProperty('--sales-progress',String(Math.max(.04,progress)));select(index);
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(draw);}}
 function go(index,behavior=reduce.matches?'instant':'smooth'){
   if(index>=panels.length){document.querySelector('#proof')?.scrollIntoView({behavior:reduce.matches?'instant':'smooth'});return;}
   if(pinned)scrollTo({top:scrollY+root.getBoundingClientRect().top-top+stride*(index+.12),behavior});
   else panels[index].scrollIntoView({behavior:'instant',block:'start'});
 }
 tabs.forEach((tab,index)=>tab.addEventListener('click',()=>go(index)));
 next.addEventListener('click',()=>go(active+1));
 document.querySelectorAll('a[href="#own-shop"],a[href="#content-commerce"]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();go(link.getAttribute('href')==='#own-shop'?1:2);}));
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',()=>measure(),{passive:true});addEventListener('pageshow',()=>measure(true));reduce.addEventListener('change',()=>measure(true));
 measure(true);
 const restoreHash=()=>{if(location.hash==='#own-shop')go(1,'instant');else if(location.hash==='#content-commerce')go(2,'instant');};
 addEventListener('hashchange',restoreHash);requestAnimationFrame(restoreHash);
})();
