(() => {
  'use strict';
  const endpoint='https://script.google.com/macros/s/AKfycbwiFxOMP-nPOJK_KIOEOaB6SfaktJz8b9EPmlSRKtyx85pnrlhMdtXqTt1wpVurmaxf/exec';
  const $=id=>document.getElementById(id), form=$('consultForm');
  const token=new URLSearchParams(location.hash.slice(1)).get('k')||'';
  let pending=false, consultationRequested=false;
  const materialsForm=$('materialsForm'), resourceEntry=new URLSearchParams(location.search).get('stage')==='resources';
  const field=name=>form.elements.namedItem(name);
  // Daily counts only. No link, answers, IDs, or referrer in this request.
  let counted=new Set(), scope='LIVE', loaded=false;
  const statsKey='tiger-consult-counts-0101';
  const count=step=>{
    try{
      if(resourceEntry||location.hostname!=='www.tigercommercelab.com'||navigator.globalPrivacyControl===true||
        navigator.doNotTrack==='1'||localStorage.getItem('tiger-site-stats-excluded-v1')==='yes')return;
      const stamp=Date.now();
      const last=JSON.parse(sessionStorage.getItem(statsKey)||'null');
      if(last && stamp-last.at<1800000 && last.scope===scope) counted=new Set(last.steps);
      else counted=new Set();
      if(counted.has(step))return;
      counted.add(step);
      sessionStorage.setItem(statsKey,JSON.stringify({at:stamp,steps:[...counted],scope}));
      const body=new URLSearchParams({payload:JSON.stringify({mode:'consult_count_0101',step,scope})});
      fetch(endpoint,{method:'POST',mode:'no-cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body}).catch(()=>{});
    }catch{ /* A blocked counter must never block a customer. */ }
  };
  const first=()=>{if(loaded&&!consultationRequested)count('신청시작');};
  form.addEventListener('input',first);
  form.addEventListener('change',first);
  function rpc(mode,extra={},timeoutMs=55000) {
    return new Promise((resolve,reject)=>{
      const requestId=crypto.randomUUID(), frame=document.createElement('iframe'), relay=document.createElement('form'), input=document.createElement('input');
      frame.name='followup-'+requestId;frame.hidden=true;frame.title='상담 신청 처리';
      relay.hidden=true;relay.method='POST';relay.action=endpoint;relay.target=frame.name;
      input.name='payload';input.value=JSON.stringify({mode,token,requestId,...extra});relay.append(input);
      let done=false;
      const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener('message',receive);relay.remove();frame.remove();error?reject(error):resolve(result);};
      const receive=e=>{if(e.origin!=='https://script.google.com'&&!/^https:\/\/[^/]+\.googleusercontent\.com$/.test(e.origin))return;const m=e.data;if(!m||m.source!=='TIGER_FOLLOWUP_SYNC'||m.requestId!==requestId)return;finish(m.ok?null:new Error(m.message||'연결을 확인할 수 없습니다.'),m);};
      const timer=setTimeout(()=>{const error=new Error('완료 응답이 늦어지고 있습니다. 저장 여부를 먼저 확인합니다.');error.code='TIMEOUT';finish(error);},timeoutMs);
      window.addEventListener('message',receive);document.body.append(frame,relay);relay.submit();
    });
  }
  function success(result={}) {
    if(loaded&&!result.already)count('신청완료');
    form.hidden=true;$('loading').hidden=true;$('success').hidden=false;
    $('successMessage').textContent=result.already?'이미 상담 요청이 접수되어 있습니다. 내용을 확인한 뒤 연락드리겠습니다.':result.contactMethod==='phone'?'상담 요청을 받았습니다. 남겨주신 연락처와 희망 시간대를 확인해 연락드리겠습니다. 전화 예약이 확정된 상태는 아닙니다.':'상담 요청을 받았습니다. 무료점검을 신청하신 이메일로 연락드리겠습니다.';
    $('consultationId').textContent=result.consultationId?'상담번호: '+result.consultationId:'';
    $('success').querySelector('h2').focus();
  }
  function phoneMode() {
    const enabled=field('contactMethod').value==='phone';$('phoneFields').hidden=!enabled;$('emailHint').hidden=enabled;
    for(const name of ['phone','preferredTime']){field(name).disabled=!enabled;field(name).required=enabled;}
  }
  form.querySelectorAll('[name="contactMethod"]').forEach(el=>el.addEventListener('change',phoneMode));
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(pending)return;first();$('formError').hidden=true;
    const method=field('contactMethod').value, phone=field('phone').value.trim(), time=field('preferredTime').value.trim();
    let message='';
    if(!field('interest').value)message='지금 가장 필요한 도움을 선택해주세요.';
    else if(method==='phone'&&!/^0[0-9 -]{8,15}$/.test(phone))message='연락받을 전화번호를 확인해주세요.';
    else if(method==='phone'&&!time)message='편한 요일·시간대를 알려주세요.';
    else if(!field('consent').checked)message='개인정보 수집·이용 안내를 확인하고 동의해주세요.';
    if(message){$('formError').textContent=message;$('formError').hidden=false;return;}
    const button=form.querySelector('[type="submit"]');pending=true;button.disabled=true;button.textContent='상담 요청을 전하고 있습니다…';
    try{success(await rpc('followup_consult',{interest:field('interest').value,contactMethod:method,phone:method==='phone'?phone:'',preferredTime:method==='phone'?time:'',note:field('note').value.trim(),consent:true,website:field('website').value}));}
    catch(error){
      let confirmed=false;
      if(error.code==='TIMEOUT'){
        button.textContent='접수 저장 여부를 확인하고 있습니다…';
        try{const context=await rpc('followup_context',{},20000);if(context.requested){success({already:true});confirmed=true;}}catch{}
      }
      if(!confirmed){count('제출오류');$('formError').textContent=error.code==='TIMEOUT'?'저장 여부를 확인하지 못했습니다. 새로고침하면 기존 신청부터 조회합니다. 같은 내용을 다시 제출하지 마시고 안내 메일에 답장해주세요.':error.message;$('formError').hidden=false;}
    }
    finally{pending=false;button.disabled=false;button.textContent='이 내용으로 상담 신청하기';}
  });
  function materialsSuccess(info,focus=true){
    materialsForm.hidden=true;$('materialsSuccess').hidden=false;form.hidden=true;
    $('materialsMessage').textContent=info.mailSent?'선택하신 자료를 기존 신청 이메일로 발송했습니다. 받은편지함과 스팸함을 확인해주세요.':'자료 요청은 저장됐지만 이메일 전달은 아직 확인되지 않았습니다. 중복 신청하지 마시고 기존 안내 메일에 답장해 주세요.';
    $('materialsList').replaceChildren(...(info.topics||[]).map(topic=>{const li=document.createElement('li');li.textContent=topic;return li;}));
    if(focus)$('materialsSuccess').querySelector('h2').focus();
  }
  function showConsult(){
    materialsForm.hidden=true;$('materialsSuccess').hidden=true;$('stepConsult').setAttribute('aria-current','step');$('stepMaterials').removeAttribute('aria-current');
    if(consultationRequested){success({already:true});return;}
    form.hidden=false;field('contactMethod').value='email';phoneMode();$('formTitle').tabIndex=-1;$('formTitle').focus();
  }
  $('continueToCall').addEventListener('click',showConsult);
  materialsForm.addEventListener('submit',async event=>{
    event.preventDefault();if(pending)return;const m=name=>materialsForm.elements.namedItem(name);
    const topics=[...materialsForm.querySelectorAll('[name="topics"]:checked')].map(el=>el.value);
    const payload={topics,stage:m('stage').value,focusMenu:m('focusMenu').value.trim(),channelLink:m('channelLink').value.trim(),question:m('question').value.trim(),materialsConsent:m('materialsConsent').checked,website:m('website').value};
    let error='';if(!topics.length)error='받고 싶은 자료를 하나 이상 선택해주세요.';else if(!payload.stage||!payload.focusMenu)error='현재 준비 단계와 메뉴를 알려주세요.';else if(payload.channelLink&&!/^https:\/\/[^\s@]+$/i.test(payload.channelLink))error='링크는 https://로 시작하는 주소로 입력해주세요.';else if(!payload.materialsConsent)error='자료 제공을 위한 개인정보 안내를 확인하고 동의해주세요.';
    $('materialsError').hidden=!error;$('materialsError').textContent=error;if(error)return;
    const button=materialsForm.querySelector('[type="submit"]');pending=true;button.disabled=true;button.textContent='자료를 준비하고 있습니다…';
    try{const result=await rpc('followup_materials',payload);materialsSuccess(result.materials);}
    catch(e){
      let confirmed=false;
      if(e.code==='TIMEOUT'){
        button.textContent='자료 요청 저장 여부를 확인하고 있습니다…';
        try{const context=await rpc('followup_context',{},20000);if(context.materials){materialsSuccess(context.materials);confirmed=true;}}catch{}
      }
      if(!confirmed){$('materialsError').textContent=e.code==='TIMEOUT'?'저장 여부를 확인하지 못했습니다. 새로고침하면 기존 요청부터 조회합니다. 같은 내용을 다시 제출하지 마시고 안내 메일에 답장해주세요.':e.message;$('materialsError').hidden=false;}
    }
    finally{pending=false;button.disabled=false;button.textContent='선택한 자료 무료로 받기';}
  });
  async function init(){
    if(!/^[a-f0-9]{64}$/.test(token)){$('loading').hidden=true;$('unavailable').hidden=false;return;}
    try{const result=await rpc('followup_context');$('loading').hidden=true;consultationRequested=result.requested;
      scope=String(result.storeName||'').includes('[TEST]')?'TEST':'LIVE';loaded=true;
      count(result.requested?'기접수':'연결성공');
      $('storeName').textContent=result.storeName;
      $('menuLinked').textContent=result.menu||'';$('linkedCopy').hidden=!result.menu;
      if(resourceEntry){
        $('journeyTitle').replaceChildren();const title=document.createTextNode('필요한 자료부터,');const em=document.createElement('em');em.textContent='무료로 받아보세요.';$('journeyTitle').append(title,document.createElement('br'),em);
        $('journeyLead').textContent='우리 매장을 알리는 방법부터 온라인 판매 준비까지. 지금 필요한 실행 체크자료를 골라보세요.';
        $('journeyPromise').textContent='자료 확인이 먼저, 통화는 선택입니다. 전화번호 없이 추가 자료를 받을 수 있습니다.';
        $('stepMaterials').setAttribute('aria-current','step');$('materialsStore').textContent=result.storeName;materialsForm.elements.namedItem('focusMenu').value=result.menu||'';
        if(result.materials)materialsSuccess(result.materials,false);else materialsForm.hidden=false;
      }else if(result.requested)success({already:true});else{form.hidden=false;if(window.TigerAnswer)window.TigerAnswer.restore(form);$('stepConsult').setAttribute('aria-current','step');}
    }
    catch(error){if(token)count('연결실패');$('loading').hidden=true;$('unavailable').hidden=false;$('unavailableText').textContent=error.message;}
  }
  window.addEventListener('hashchange',()=>location.reload());
  init();
})();
