(() => {
  'use strict';
  // These are closed, non-identifying choices. Only an explicit consultation submission saves a note.
  const $ = id => document.getElementById(id);
  const sets = {
    pack: ['두 팩을 묶어 2천 원 할인해도 남을까요?', '예를 들어 한 팩 16,000원, 두 팩 30,000원이라면', '두 상자를 한 상자로 줄이면 3,000원 더 남아요.', '한 상자 포장·배송비가 5,000원이고 재료비와 수수료 합계가 같다고 가정한 예시입니다.', '몇 팩부터 팔고 싶으세요?', ['one','two','unsure']],
    menu: ['손님이 포장해 달라는 메뉴가 있나요?', '집에서도 비슷한 맛을 내기 쉬운 메뉴부터 후보로 골라보세요.', '먼저 한 가지만 정해도 충분합니다.', '', '어느 쪽에 가까우세요?', ['pick','compare']],
    shop: ['영상에서 본 메뉴, 바로 주문할 수 있나요?', '영상에서 소개한 이름과 수량이 주문 화면 첫 줄과 같은지 확인해 보세요.', '한 번에 같은 상품을 찾을 수 있어야 합니다.', '', '어느 쪽이 더 필요하세요?', ['grow','route']],
    agency: ['촬영은 매장에서, 편집과 게시는 타이거가.', '매월 영상 3편을 인스타그램, 유튜브, 틱톡에 총 9회 올립니다.', '6개월 월 55만원 · 12개월 월 52만원', '부가세 별도입니다. 계약이 끝나도 채널과 콘텐츠는 매장에 남습니다.', '주문받는 곳이 있으세요?', ['connect','setup']],
    first: ['가장 먼저 팔고 싶은 메뉴를 떠올려 보세요.', '그 메뉴를 어떻게 만들고, 누구에게 보낼지에 따라 먼저 확인할 항목이 달라집니다.', '판매 방식부터 정하면 준비가 쉬워져요.', '', '어떤 도움이 필요하세요?', ['ship','store','content']]
  };
  const topics = ['택배 판매 준비','SNS 콘텐츠·채널 운영','온라인 주문 연결'];
  const answers = {
    one:['1팩',0,'한 팩씩 팔 때의 포장비와 배송비가 궁금해요.'],
    two:['2팩',0,'두 팩을 한 상자에 담아 팔 때 남는 금액이 궁금해요.'],
    unsure:['미정',0,'몇 팩씩 팔면 좋을지 함께 정하고 싶어요.'],
    pick:['후보가 있어요',0,'손님들이 자주 포장해 가는 메뉴는 '],
    compare:['함께 고를래요',0,'어떤 메뉴부터 택배로 보내면 좋을지 궁금해요.'],
    grow:['주문 늘리기',1,'기존 상품의 주문을 늘리려면 어떤 영상을 찍어야 할까요?'],
    route:['주문 경로 점검',2,'영상을 본 손님이 상품을 찾는 과정을 확인하고 싶어요.'],
    connect:['있어요',1,'기존 주문처에 연결할 SNS 운영을 문의합니다.'],
    setup:['필요해요',2,'판매처를 만드는 비용과 운영 범위가 궁금해요.'],
    ship:['포장과 택배',0,'포장과 배송 준비가 궁금해요.'],
    store:['주문받을 곳',2,'온라인 주문을 어디서 받으면 좋을까요?'],
    content:['SNS 운영',1,'영상 제작과 게시를 맡기면 무엇부터 진행하나요?']
  };
  function classify(p) {
    if (/대행|견적|운영비|대신 관리|맡기/.test(p.menu)) return 'agency';
    if (/미정|고민중|모르|잘 모|아직 없|정하지/.test(p.menu)) return 'menu';
    if (/^https?:\/\/(?:(?:m\.)?smartstore\.naver\.com|(?:www\.)?coupang\.com|brand\.naver\.com)\//i.test(p.channelLink)||/판매 중|판매중/.test(p.menu)) return 'shop';
    if (/([1-9한두세]\s*(?:팩|개입|인분|봉지|세트))/.test(p.menu)) return 'first';
    return p.salesMethod.includes('매장에서 만들어 소비자에게 택배')?'pack':'first';
  }
  function mount(p,url) {
    const panel=$('firstAnswer'), link=$('continueConsult');
    const key=classify(p), [question,idea,benefit,condition,ask,ids]=sets[key];
    const good=/^https:\/\/www\.tigercommercelab\.com\/consult\/continue\/#k=[a-f0-9]{64}$/.test(url||'');
    const banner=$('adMeasurementChoice');
    if(banner && !banner.hidden){
      $('choiceHint').after(banner);
      $('editPreview').addEventListener('click',()=>document.body.append(banner),{once:true});
    }
    panel.replaceChildren();
    const line=(tag,txt,cls)=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;panel.append(n);return n;};
    line('span',key==='menu'||key==='agency'?p.storeName:p.menu,'fa-menu');
    line('h3',question,'fa-question');
    line('p',idea,'fa-explain');
    line('strong',benefit,'fa-benefit');
    if (condition) line('small',condition,'fa-condition');
    if(key==='pack'){
      const more=line('details','','fa-detail');
      const title=document.createElement('summary');title.textContent='두 팩을 따로 보낼 때와 비교하기';
      const how=document.createElement('p');how.textContent='따로 보내면 32,000원에서 배송·포장 10,000원을 빼고 22,000원, 묶으면 30,000원에서 5,000원을 빼고 25,000원입니다. 묶음 배송·포장비가 8,000원이면 같아집니다. 재료비와 수수료를 빼기 전 금액입니다.';
      more.append(title,how);
    }
    link.href=good?url:'mailto:kimth7620@naver.com';
    link.textContent=good?'기존 정보로 상담 이어가기':'대표 메일로 문의하기';
    $('choiceHint').textContent=good?'선택만으로 접수되지 않습니다. 이메일 또는 전화로 상담할 수 있어요.':'개인 링크가 확인되지 않습니다. 접수번호를 적어 문의해 주세요.';
    if(!good)return;
    const q=line('p',ask,'fa-ask');q.id='faAsk';
    const list=line('div','','fa-options');list.setAttribute('role','group');list.setAttribute('aria-labelledby',q.id);
    for(const id of ids){
      const option=document.createElement('button');option.type='button';option.textContent=answers[id][0];option.setAttribute('aria-pressed','false');
      option.onclick=()=>{
        const on=option.getAttribute('aria-pressed')==='false';
        for(const el of list.children)el.setAttribute('aria-pressed',String(on&&el===option));
        link.href=on?url+'&choice='+id:url;
        link.textContent=on?'이 내용으로 상담 이어가기':'기존 정보로 상담 이어가기';
      };
      list.append(option);
    }
  }
  function restore(form){
    const id=new URLSearchParams(location.hash.slice(1)).get('choice');
    if(!Object.prototype.hasOwnProperty.call(answers,id))return;
    const [,i,text]=answers[id], fields=form.elements;
    fields.namedItem('interest').value=topics[i];
    const note=fields.namedItem('note');
    if(!note.value)note.value=text;
    note.closest('details').open=true;
    form.querySelector('.optional summary').textContent=id==='pick'?'메뉴를 적어주세요':'상담 내용 확인·수정';
    for(const item of form.querySelectorAll('[name="interest"]'))item.addEventListener('change',()=>{
      if(note.value===text && item.value!==topics[i]) note.value='';
    });
    document.body.classList.add('has-answer');
    const group=form.querySelector('[name="interest"]').closest('fieldset');
    const options=document.createElement('details'),label=document.createElement('summary');
    options.className='fa-edit';label.textContent=topics[i]+' · 변경';group.before(options);options.append(label,group);
    group.addEventListener('change',()=>{label.textContent=fields.namedItem('interest').value+' · 변경';options.open=false;label.focus()});
    $('journeyTitle').textContent='선택하신 내용으로 이어갈게요.';
    $('journeyLead').textContent='아래 내용을 확인하고 편한 연락 방법을 골라주세요.';
  }
  window.TigerAnswer={mount,restore};
})();
