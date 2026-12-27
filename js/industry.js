'use strict';
addEventListener('DOMContentLoaded',()=>{
 const area=document.getElementById('industry')
 if(!area)return
 const $=s=>area.querySelector(s),all=s=>[...area.querySelectorAll(s)]
 const stage=$('.stage'), layers=all('.bg'), controls=all('.rail button')
 const views=[$('.intro'),...all('.scene'),$('.ending')]
 const mq=matchMedia('(prefers-reduced-motion:reduce)')
 const player=$('.pause'),header=document.getElementById('siteHeader')
 const names=all('.scene').map(el=>el.dataset.name)
 const videos=all('video')
 let manualPause=false, frame=-1, selected=0, bg=-1, playing=null, ticking=false, visible=false
 const goals=['객실 예약','시술 예약','플레이스 길찾기','체험 신청','스토어 주문','인스타그램 문의']
 const objectives=names.map((name,i)=>name+' · '+goals[i])
 const goal=document.getElementById('industryGoal')
 objectives.forEach(label=>goal.add(new Option(label,label)))
 let chosen=''
 let lastSection=false
 const portrait=matchMedia('(max-width:740px) and (orientation:portrait), (max-aspect-ratio:10/11)')
 const chooseRoom=()=>{
   const v=videos[1], key=portrait.matches?'vertical':'stay'
   if(v.dataset.vid===key)return
   if(playing===v){v.pause();playing=null}
   v.dataset.cover='/assets/industry/'+key+'.jpg';v.poster=v.dataset.cover;v.removeAttribute('src');v.load();v.dataset.vid=key
 }
 chooseRoom()
 portrait.onchange=()=>{chooseRoom();media()}

 function pauseButton(){
   let label=manualPause?'영상 재생':'영상 일시정지'
   player.title=label;player.setAttribute('aria-label',label);player.classList.toggle('stopped',manualPause)
 }
 function media(){
   const video=visible&&bg>=0&&!document.hidden&&!manualPause?videos[bg]:null
   if(playing===video)return
   if(playing)playing.pause()
   playing=video
   if(!video)return
   if(!video.hasAttribute('src')){
     video.src='/assets/industry/'+video.dataset.vid+'.mp4'
   }
   dispatchEvent(new CustomEvent('tiger:video-claim',{detail:{video}}))
   video.muted=true
   video.play().catch(e=>{if(playing===video&&e.name!=='AbortError'){manualPause=true;playing=null;pauseButton()}})
 }

 function show(i){
  if(frame===i)return
  if(i>0&&i<7)selected=i-1

  frame=i;area.dataset.step=i
  area.dataset.intent=(i>0 && i<7)?objectives[selected]:chosen
  views.forEach((v,j)=>{
   v.classList.toggle('active',i===j);v.classList.toggle('past',j<i)
   v.inert=i!==j;v.setAttribute('aria-hidden',i!==j)
  })
  $('.readout').textContent=(i>0&&i<7?names[selected]+' · ':'업종별 ')+'기획 예시'
  const n=i===7?0:i
  layers.forEach((el,j)=>{el.classList.toggle('prev',bg===j&&j!==n);el.classList.toggle('on',j===n)})
  controls.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i-1)))
  bg=n;media()
 }
 function bounds(){
   const dist=area.getBoundingClientRect().top
   const h=stage.clientHeight
   return {dist,h,unit:(area.offsetHeight-h)/7}
 }
 function sync(){
   ticking=false
   const {dist,h,unit}=bounds()
   let pos=Math.max(0,Math.min(7,-dist/unit))
   let i=Math.abs(pos-frame)<.55?frame:Math.round(pos)
   stage.style.setProperty('--p',pos/7)
   stage.style.setProperty('--drift',pos-i)
   const pinned=dist<=header.offsetHeight && dist+area.offsetHeight>=h*.7
   if(pinned!==lastSection){
     document.body.classList.toggle('industry-in-view',pinned)
     lastSection=pinned
   }
   if(dist<h*1.6 && dist+area.offsetHeight>-h*.5){
     const current=i===7?0:i
     for(const j of [current,current+1,current-1]){
       const v=videos[j]
       if(v&&!v.poster)v.poster=v.dataset.cover
     }
   }
   visible=dist<h*.92&&dist+area.offsetHeight>h*.08
   show(i)
   media()
 }
 function queue(){if(!ticking){requestAnimationFrame(sync);ticking=true}}
 function jump(i){
   if(i>0 && i<7)chosen=objectives[i-1]
   const {dist,unit}=bounds()
   window.scrollTo({top:scrollY+dist+unit*i,behavior:'instant'})
   show(i);sync()
 }
 controls.forEach((button,i)=>{
   button.onclick=()=>jump(i+1)
   button.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    const to=e.key==='Home'?0:e.key==='End'?5:(i+(e.key==='ArrowLeft'?5:1))%6
    controls[to].focus({preventScroll:true});jump(to+1)
   }
 })
 let x=0,y=0
 stage.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true})
 stage.addEventListener('touchend',e=>{
   const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y
   if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))jump(Math.min(7,Math.max(0,frame+(dx<0?1:-1))))
 },{passive:true})
 player.onclick=()=>{manualPause=!manualPause;pauseButton();media()}
 mq.onchange=()=>{manualPause=mq.matches;pauseButton();media()}
 mq.onchange()
 all('.dates,.hours,.swatches').forEach(box=>{
   const list=[...box.querySelectorAll('button')]
   function pick(b){
    const index=list.indexOf(b)
    list.forEach((el,i)=>{
     el.setAttribute('aria-pressed',String(el===b))
     if(box.classList.contains('hours'))el.classList.toggle('nextHour',i===(index+1)%3)
    })
    if(box.classList.contains('swatches'))$('.tag strong').textContent='크로스백 · '+b.textContent
    if(box.classList.contains('dates'))$('.result strong').textContent=b.querySelector('b').textContent+'일 체크인 · 1박'
   }
   list.forEach(b=>b.onclick=()=>pick(b))
   pick(box.querySelector('[aria-pressed=true]'))
 })
 let prevWidth=innerWidth
 addEventListener('resize',()=>{if(lastSection&&prevWidth!==innerWidth&&frame>0&&frame<7)jump(frame);prevWidth=innerWidth;queue()})
 addEventListener('scroll',queue,{passive:true})
 document.addEventListener('visibilitychange',media)
 area.dataset.ready='true'
 sync()
 addEventListener('load',queue)
})
