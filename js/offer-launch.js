(() => {
 'use strict';
 const scenes=[...document.querySelectorAll('.business-scene')].map(scene=>({
   scene, heading:scene.querySelector('h2'), media:scene.querySelector('.business-media'), mediaProgress:0
 }));
 const steps=[...document.querySelectorAll('.launch-deliverables article')];
 const comparison=document.querySelector('#offerComparison');
 const comparisonHelp=document.querySelector('.offer-compare-help');
 const comparisonButton=document.querySelector('[data-compare-next]');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=value=>Math.max(0,Math.min(1,value));
 let queued=false;
 function draw(){
   queued=false;
   scenes.forEach(record=>{
     const {scene,heading,media}=record;
     const p=reduce.matches?1:clamp((innerHeight*.9-scene.getBoundingClientRect().top)/Math.min(innerHeight*.75,500));
     scene.style.setProperty('--scene-progress',p.toFixed(4));
     const hp=reduce.matches?1:clamp((innerHeight*.88-heading.getBoundingClientRect().top)/Math.min(innerHeight*.5,360));
     scene.style.setProperty('--heading-progress',hp.toFixed(4));
     // Subtract the existing transform so media arrival follows its own position,
     // including when the mobile heading and media occupy different screens.
     const mediaTop=media.getBoundingClientRect().top-(1-record.mediaProgress)*24;
     record.mediaProgress=reduce.matches?1:clamp((innerHeight*.96-mediaTop)/Math.min(innerHeight*.6,380));
     media.style.setProperty('--media-progress',record.mediaProgress.toFixed(4));
   });
   let nearest=-1,distance=Infinity;
   steps.forEach((step,index)=>{
     const box=step.getBoundingClientRect();
     if(box.bottom>95&&box.top<innerHeight-95){
       const current=Math.abs((box.top+box.bottom)/2-innerHeight*.47);
       if(current<distance){distance=current;nearest=index;}
     }
   });
   steps.forEach((step,index)=>step.classList.toggle('is-reading',!reduce.matches&&index===nearest));
   if(comparison&&comparisonHelp){
     const overflow=comparison.scrollWidth-comparison.clientWidth;
     comparisonHelp.hidden=overflow<4;
     const atEnd=String(comparison.scrollLeft>=overflow-4);
     if(comparisonButton.dataset.atEnd!==atEnd){
       comparisonButton.dataset.atEnd=atEnd;
       comparisonButton.textContent=atEnd==='true'?'99만원부터 보기':'300만원까지 보기';
     }
   }
 }
 function schedule(){if(queued)return;queued=true;requestAnimationFrame(draw);}
 comparison?.addEventListener('scroll',schedule,{passive:true});
 comparison?.closest('details')?.addEventListener('toggle',schedule);
 comparisonButton?.addEventListener('click',()=>comparison.scrollTo({
   left:comparisonButton.dataset.atEnd==='true'?0:comparison.scrollWidth-comparison.clientWidth,
   behavior:reduce.matches?'instant':'smooth'
 }));
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('pageshow',schedule);reduce.addEventListener('change',schedule);draw();
})();
