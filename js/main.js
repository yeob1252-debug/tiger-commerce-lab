(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const scrollToElement = (element) => element && element.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  const clamp01 = (value) => Math.max(0, Math.min(1, value));
  const scrollProgress = (section, topOffset = 0) => {
    if (!section) return 0;
    const rect = section.getBoundingClientRect();
    const visibleHeight = Math.max(1, window.innerHeight - topOffset);
    const range = Math.max(1, section.offsetHeight - visibleHeight);
    return clamp01((topOffset - rect.top) / range);
  };

  /* Header & navigation */
  const header = $('#siteHeader');
  const menuButton = $('#menuButton');
  const mobileNav = $('#mobileNav');
  const menuFocusable = () => mobileNav ? $$('a,button', mobileNav).filter((item) => !item.hidden) : [];

  function setMenu(open) {
    if (!menuButton || !mobileNav) return;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mobileNav.hidden = !open;
    if (open) menuFocusable()[0]?.focus();
  }

  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  mobileNav?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { setMenu(false); menuButton.focus(); return; }
    if (event.key !== 'Tab') return;
    const items = menuFocusable();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  window.addEventListener('scroll', () => header?.classList.toggle('is-scrolled', window.scrollY > 20), { passive: true });
  $$('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const target = $(anchor.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      setMenu(false);
      // For a distant menu jump, crossfade the two destinations without
      // racing past the portfolio. Ordinary wheel/touch scrolling stays native.
      const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const far = Math.abs(target.getBoundingClientRect().top) > innerHeight * 1.65;
      const land = () => {
        target.scrollIntoView({block:'start',behavior:quiet || far ? 'instant' : 'smooth'});
        if (target.id === 'plans') {
          target.querySelector(matchMedia('(max-width: 960px)').matches ?
            '#plansTitle' : '[data-period][aria-pressed="true"]')?.focus({preventScroll:true});
        }
      };
      if (far && !quiet && document.startViewTransition) {
          // The browser suspends rendering until the update finishes. Waiting
          // on animation frames here would freeze the old page on a menu jump.
          const transition = document.startViewTransition(land);
          transition.ready.catch(error => {
            if (error.name !== 'AbortError') console.error(error);
          });
      } else land();
    });
  });

  /* Hero rotating outcome & responsive eye glow */
  const hero = $('#hero');
  const heroMedia = $('.hero-media', hero);
  const heroTigerBase = $('.hero-tiger-base', hero);
  const heroTigerIlluminated = $('.hero-tiger-illuminated', hero);
  const mobileTigerMedia = window.matchMedia('(max-width: 809px)');
  const tigerSources = {
    desktop: {
      base: 'assets/home/v6/tiger-hero-cinematic.webp',
      illuminated: 'assets/home/v6/tiger-hero-illuminated.webp',
    },
    mobile: {
      base: 'assets/home/v7/tiger-hero-mobile-cinematic.webp',
      illuminated: 'assets/home/v7/tiger-hero-mobile-illuminated.webp',
    },
  };
  function syncTigerSources() {
    const source = mobileTigerMedia.matches ? tigerSources.mobile : tigerSources.desktop;
    if (heroTigerBase?.getAttribute('src') !== source.base) heroTigerBase?.setAttribute('src', source.base);
    if (heroTigerIlluminated?.getAttribute('src') !== source.illuminated) heroTigerIlluminated?.setAttribute('src', source.illuminated);
  }
  syncTigerSources();
  mobileTigerMedia.addEventListener?.('change', syncTigerSources);
  if (hero && heroMedia && !$('.hero-media-stage', heroMedia)) {
    const heroStage = document.createElement('div');
    heroStage.className = 'hero-media-stage';
    while (heroMedia.firstChild) heroStage.appendChild(heroMedia.firstChild);
    const eyeGuide = $('.hero-eye-guide', heroStage);
    if (eyeGuide) eyeGuide.innerHTML = '<span class="guide-desktop">호랑이의 눈을 향해 움직여보세요</span><span class="guide-mobile">스크롤해 호랑이의 눈빛을 깨워보세요</span>';
    const heroFrame = $('.hero-frame', hero);
    if (heroFrame) heroStage.appendChild(heroFrame);
    heroMedia.appendChild(heroStage);
  }
  const rotatingOutcome = $('#rotatingOutcome');
  const outcomes = ['처음 시작하는 채널도', '올리다 멈춘 채널도', '타이거와 함께 꾸준하게'];
  let outcomeIndex = 0;
  if (rotatingOutcome && !reducedMotion) {
    window.setInterval(() => {
      if (hero?.dataset.videoVisible === 'true') return;
      rotatingOutcome.classList.remove('is-flipping');
      void rotatingOutcome.offsetWidth;
      rotatingOutcome.classList.add('is-flipping');
      window.setTimeout(() => { outcomeIndex = (outcomeIndex + 1) % outcomes.length; rotatingOutcome.textContent = outcomes[outcomeIndex]; }, 315);
    }, 2800);
  }
  function setHeroSpotlight(x, y, strength) {
    if (!hero) return;
    hero.style.setProperty('--pointer-x', `${x}%`);
    hero.style.setProperty('--pointer-y', `${y}%`);
    hero.style.setProperty('--spot-strength', Math.max(.16, Math.min(1, strength)).toFixed(3));
  }
  setHeroSpotlight(79, 35, .3);
  if (hero && window.matchMedia('(min-width: 810px)').matches && !reducedMotion) {
    hero.addEventListener('pointermove', (event) => {
      const rect = hero.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      const distance = Math.hypot(x - 79, (y - 35) * 1.45);
      const intensity = Math.max(0, Math.min(1, 1 - distance / 24));
      hero.style.setProperty('--eye-intensity', intensity.toFixed(3));
      setHeroSpotlight(x, y, .2 + intensity * .8);
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--eye-intensity', '.18');
      setHeroSpotlight(79, 35, .3);
    });
  }

  /* Progressive enhancement reveals. Critical content remains visible without JS. */
  const revealItems = $$('.reveal');
  if (revealItems.length && 'IntersectionObserver' in window && !reducedMotion) {
    document.documentElement.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -7% 0px' });
    revealItems.forEach((item, index) => { item.style.transitionDelay = `${(index % 3) * 70}ms`; revealObserver.observe(item); });
  }
  window.TigerSurfaceEffects?.init({
    root: '#mainContent',
    hero: '#hero',
    header: '.site-header',
    sections: ':scope > section',
    clawAnchors: [],
    lightSections: ['proof'],
  });

  /* Storytelling reaction */
  const story = $('#story');
  const storySteps = $$('[data-story-step]');
  const storyScreen = $('#storyScreen');
  const storyImage = $('#storyImage');
  const storyContent = [
    { label: '01 / DISCOVERY', title: '오늘 처음 본 고객이<br>화면을 멈춥니다.', meta: 'SHORTS · REELS · TIKTOK', image: 'assets/home/v6/story-discovery.webp', alt: '음식점에서 휴대폰으로 새로운 매장 콘텐츠를 발견한 고객' },
    { label: '02 / CONNECTION', title: '저장하고 댓글을 남긴<br>고객이 팬이 됩니다.', meta: 'SAVE · COMMENT · SHARE', image: 'assets/home/v6/story-connection.webp', alt: '매장 콘텐츠를 함께 보며 저장하고 공유하는 고객들' },
    { label: '03 / CONVERSION', title: '검색하고 비교한 고객이<br>방문과 구매를 선택합니다.', meta: 'SEARCH · PLACE · PURCHASE', image: 'assets/home/v6/story-conversion.webp', alt: '온라인에서 발견한 음식점에 실제 방문하는 고객들' },
    { label: '04 / COMMERCE', title: '쌓인 팬과 인기 메뉴가<br>자체 LIVE로 연결됩니다.', meta: 'ONLINE SALES · OWN LIVE', image: 'assets/home/v6/menu-to-commerce.webp', alt: '인기 메뉴가 온라인판매와 라이브로 확장되는 장면' },
  ];

  function setStoryStep(index) {
    const safeIndex = Math.max(0, Math.min(storyContent.length - 1, index));
    if (storyScreen?.dataset.activeStep === String(safeIndex)) return;
    storySteps.forEach((step, stepIndex) => step.classList.toggle('is-active', stepIndex === safeIndex));
    if (!storyScreen) return;
    const content = storyContent[safeIndex];
    storyScreen.dataset.state = String(safeIndex);
    storyScreen.dataset.activeStep = String(safeIndex);
    if (storyScreen.hasAttribute('data-story-film')) {
      $$('[data-phone-stage],[data-phone-scene]', storyScreen).forEach((panel) => {
        const active = Number(panel.dataset.phoneStage ?? panel.dataset.phoneScene) === safeIndex;
        panel.classList.toggle('is-active', active);
        panel.setAttribute('aria-hidden', String(!active && !reducedMotion));
        panel.inert = !active && !reducedMotion;
      });
      $('#phoneStageNumber').textContent = `0${safeIndex + 1} / 04`;
      window.dispatchEvent(new CustomEvent('tiger:story-step', { detail: { index: safeIndex } }));
      return;
    }
    $('.device-label', storyScreen).textContent = content.label;
    $('strong', storyScreen).innerHTML = content.title;
    $('p', storyScreen).textContent = content.meta;
    if (storyImage) { storyImage.src = content.image; storyImage.alt = content.alt; }
  }
  storySteps.forEach((step) => step.addEventListener('click', () => setStoryStep(Number(step.dataset.storyStep))));
  setStoryStep(0);

  /* Omnira-style scroll progress */
  const process = $('#content-commerce');
  const processTrack = $('.process-track');
  const processCards = $$('[data-process-step]');
  const processDots = processTrack ? $$('i', processTrack) : [];
  let scrollTicking = false;
  let updateOperationScroll = () => {};

  function updateScrollStories() {
    scrollTicking = false;
    const mobile = window.innerWidth <= 809;
    if (hero && heroMedia && mobile && !reducedMotion) {
      const tigerProgress = scrollProgress(heroMedia);
      const easedTigerProgress = 1 - Math.pow(1 - tigerProgress, 2);
      hero.style.setProperty('--eye-intensity', easedTigerProgress.toFixed(3));
      setHeroSpotlight(76, 65 - easedTigerProgress * 30, .22 + easedTigerProgress * .72);
      hero.dataset.mobileTigerProgress = String(Math.round(tigerProgress * 100));
    }
    if (story && !reducedMotion) {
      const storyProgress = scrollProgress(story, mobile ? 62 : 0);
      setStoryStep(Math.min(3, Math.floor(storyProgress * 4)));
    }
    if (process && (mobile || window.innerWidth >= 1200) && !reducedMotion) {
      const progress = scrollProgress(process, mobile ? 62 : 0);
      const activeIndex = Math.min(3, Math.floor(progress * 4));
      processTrack?.style.setProperty('--progress', `${progress * 100}%`);
      process.style.setProperty('--mobile-progress', `${progress * 100}%`);
      process.dataset.activeStep = String(activeIndex);
      processCards.forEach((card, index) => {
        card.classList.toggle('is-active', index === activeIndex);
        card.classList.toggle('is-complete', index < activeIndex);
      });
      processDots.forEach((dot, index) => dot.classList.toggle('is-on', index <= activeIndex));
    }
    updateOperationScroll();
  }
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollStories);
  }, { passive: true });
  window.addEventListener('resize', updateScrollStories);
  updateScrollStories();

  /* Attention data: animate only the values and their bars when they enter view. */
  const attentionPanel = $('#attentionPanel');
  const attentionValues = attentionPanel ? $$('[data-time-minutes],[data-percentage]', attentionPanel) : [];
  function animateAttentionValue(element) {
    if (element.dataset.animated === 'true') return;
    element.dataset.animated = 'true';
    const minutes = Number(element.dataset.timeMinutes);
    const percentage = Number(element.dataset.percentage);
    const target = Number.isFinite(minutes) ? minutes : percentage;
    const format = (value) => {
      if (Number.isFinite(minutes)) {
        const rounded = Math.round(value);
        const hours = Math.floor(rounded / 60);
        const remaining = rounded % 60;
        return hours ? `${hours}시간 ${remaining}분` : `${remaining}분`;
      }
      return `${value.toFixed(1)}%`;
    };
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / 1100);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = format(target * eased);
      if (progress < 1) window.requestAnimationFrame(frame);
      else { element.textContent = format(target); element.classList.add('is-counted'); }
    }
    window.requestAnimationFrame(frame);
  }
  if (attentionPanel) {
    if ('IntersectionObserver' in window && !reducedMotion) {
      attentionPanel.classList.add('attention-ready');
      const attentionObserver = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        attentionPanel.classList.add('is-animated');
        attentionValues.forEach(animateAttentionValue);
        attentionObserver.disconnect();
      }, { threshold: .28 });
      attentionObserver.observe(attentionPanel);
    } else {
      attentionPanel.classList.add('is-animated');
    }
  }

  /* Proof count-up */
  const proof = $('#proof');
  const countItems = $$('[data-count-final]');
  function countToFinal(element) {
    if (element.dataset.counted === 'true') return;
    element.dataset.counted = 'true';
    const finalText = element.dataset.countFinal;
    const hasPlus = finalText.startsWith('+');
    const hasK = finalText.endsWith('K');
    const target = Number(finalText.replace(/[+K]/g, ''));
    const decimal = finalText.includes('.');
    const locale = element.dataset.countLocale;
    const format = value => locale ? Math.round(value).toLocaleString(locale) : decimal ? value.toFixed(1) : Math.round(value);
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / 900);
      const value = target * (1 - Math.pow(1 - progress, 3));
      element.textContent = `${hasPlus ? '+' : ''}${format(value)}${hasK ? 'K' : ''}`;
      if (progress < 1) window.requestAnimationFrame(frame);
      else { element.textContent = locale ? target.toLocaleString(locale) : finalText; element.classList.add('is-counted'); }
    }
    window.requestAnimationFrame(frame);
  }
  if (proof && countItems.length && 'IntersectionObserver' in window && !reducedMotion) {
    const proofObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        countToFinal(entry.target);
        proofObserver.unobserve(entry.target);
      });
    }, { threshold: .22 });
    countItems.forEach((element) => proofObserver.observe(element));
  }

  /* One shared form: moves into the selected free-service card or final consultation. */
  const formShell = $('#sharedFormShell');
  const diagnosisForm = $('#diagnosisForm');
  const formStatus = $('#formStatus');
  const consultSlot = $('#consultFormSlot');
  const freeButtons = $$('[data-free-check]');
  const freeCards = $$('[data-free-card]');
  const fieldsets = {
    general: $('#fieldsetGeneral'),
    place: $('#fieldsetPlace'),
    nationwide: $('#fieldsetNationwide'),
  };
  let activeFormMode = null;
  let activeFormContext = {};
  consultSlot?.appendChild(formShell);

  const FORM_MODES = {
    general: { label: '대표 직접 상담', title: '우리 매장 운영 상담', description: '지금 가장 필요한 일을 알려주세요. 대표가 직접 듣고, 운영 범위와 비용을 함께 정합니다.', inquiry: 'SNS 통합운영 상담' },
    place: { label: '매장 방문 안내 점검', title: '네이버 플레이스 무료점검', description: '메뉴·위치·영업 정보에서 손님이 방문 전에 궁금해할 내용을 점검해드립니다.', inquiry: '네이버 플레이스 무료점검' },
    nationwide: { label: '온라인 판매 준비 점검', title: '온라인판매 가능성 체크리스트', description: '대표메뉴와 행정·공간·포장·배송 조건을 살펴보고, 먼저 준비할 일을 정리해드립니다.', inquiry: '온라인판매 가능성 점검' },
  };

  function setHiddenField(id, value = '') {
    const element = document.getElementById(id);
    if (element) element.value = value == null ? '' : String(value);
  }

  function collapseFreeCards() {
    freeCards.forEach((card) => card.classList.remove('is-open', 'is-sibling-open'));
    freeButtons.forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      const icon = $('span', button);
      if (icon) icon.textContent = '＋';
    });
  }

  function configureFields(mode) {
    Object.entries(fieldsets).forEach(([key, fieldset]) => {
      if (!fieldset) return;
      const active = key === mode;
      fieldset.hidden = !active;
      fieldset.disabled = !active;
    });
  }

  function summaryFor(ctx) {
    if (ctx.quoteSummary) return ctx.quoteSummary+'\n'+(ctx.selectedNames || '기본 운영')+'\n상담 신청만 진행되며 결제는 없습니다.';
    const choice=(ctx.option || '매장 SNS 운영').split(' / ');
    const topic=choice[1] ? choice[1]+' 상담' : choice[0];
    const extra=choice.length>2 ? '선택 서비스는 '+choice.slice(2).join(', ')+'입니다. 일회성 비용은 따로 안내합니다.' : '계약이나 결제 없이 먼저 물어보세요.';
    return topic+'\n'+ctx.term+'개월 기준 '+ctx.monthlyPrice+'\n'+extra;
  }
  function replyMode(mode){
    const general=mode==='general', email=general&&$('#replyMode').value==='email';
    $('#contactModeRow').hidden=!general;
    $('#emailRow').hidden=!email;$('#phoneRow').hidden=email;
    $('#replyEmail').disabled=!email;$('#replyEmail').required=email;
    $('#phone').disabled=email;$('#phone').required=!email;
  }
  $('#replyMode').addEventListener('change',()=>replyMode(activeFormMode));
  function openForm(mode = 'general', context = {}) {
    const industry = mode === 'general' && context.sourceSection === 'industry';
    if(mode==='general'&&!context.plan&&!industry){
      const detail={}; $('#snsOffer')?.dispatchEvent(new CustomEvent('tiger:interest',{detail}));
      if(detail.selection)context=detail.selection;
    }
    replyMode(mode);
    if (!formShell || !diagnosisForm) return;
    const config = FORM_MODES[mode] || FORM_MODES.general;
    const inPrice = mode === 'general' && context.sourceSection==='plans' && !!$('#planFormSlot');
    const targetSlot = mode === 'general' ? (inPrice ? $('#planFormSlot') : consultSlot) : $(`[data-form-slot="${mode}"]`);
    if (!targetSlot) return;
    if (activeFormMode && activeFormMode !== mode) delete diagnosisForm.dataset.pendingLeadId;
    activeFormMode = mode;
    activeFormContext = context;
    collapseFreeCards();
    if (mode !== 'general') {
      const openCard = $(`[data-free-card="${mode}"]`);
      freeCards.forEach((card) => card.classList.toggle('is-sibling-open', card !== openCard));
      openCard?.classList.add('is-open');
      const button = $(`[data-free-check="${mode}"]`);
      button?.setAttribute('aria-expanded', 'true');
      const icon = button ? $('span', button) : null;
      if (icon) icon.textContent = '×';
    }
    if ($('#planFormSlot')) {
      $('#snsOffer').dispatchEvent(new CustomEvent('tiger:price-form',{detail:inPrice}));
      $('#planFormSlot').hidden=!inPrice;
      $('#mAsk').setAttribute('aria-expanded',String(inPrice));
    }
    targetSlot.appendChild(formShell);
    formShell.hidden = false;
    document.body.classList.add('form-open');
    configureFields(mode);
    const goal = $('#industryGoal');
    if (goal) {
      $('#industryGoalRow').hidden = !industry;
      goal.disabled = !industry;
      if (industry) {
        goal.value = context.intent || '';
        $('#storeName').placeholder = '상호 또는 브랜드명';
      }
    }
    $('#formModeLabel').textContent = config.label;
    $('#formTitle').textContent = config.title;
    $('#formDescription').textContent = config.description;
    if (context.plan && context.monthlyPrice) {
      $('#formDescription').textContent = summaryFor(context);
    }
    setHiddenField('inquiryType', config.inquiry);
    setHiddenField('selectedDiagnosisField', mode === 'general' ? 'sns' : mode);
    setHiddenField('sourceSectionField', context.sourceSection || (mode === 'general' ? 'contact' : 'free-checks'));
    setHiddenField('sourceCTAField', context.sourceCTA || `${mode}-open`);
    setHiddenField('planField', context.plan);
    setHiddenField('termField', context.term);
    setHiddenField('selectedPlanField', context.plan);
    setHiddenField('selectedTermField', context.term);
    setHiddenField('selectedMonthlyPriceField', context.monthlyPrice);
    setHiddenField('selectedPlanCtaField', context.planCta);
    setHiddenField('selectedOptionField', context.option);
    const label = $('.btn-label', diagnosisForm);
    if (label) label.textContent = mode === 'place' ? '플레이스 무료점검 신청하기' : mode === 'nationwide' ? '온라인판매 가능성 점검 신청하기' : '상담 신청하기';
    if (formStatus) { formStatus.textContent = ''; formStatus.className = 'form-status'; }
    updateMobileCta();
    window.setTimeout(() => {
      if(formShell.hidden) return;
      if(inPrice) $('#editQuote').focus({preventScroll:true});
      if (industry) {
        formShell.scrollIntoView({behavior:'instant',block:'start'});
        goal?.focus({preventScroll:true});
      } else {
        scrollToElement(inPrice ? targetSlot : formShell);
      }
    }, 40);
  }

  function closeFreeForm() {
    if (!formShell || !consultSlot) return;
    formShell.hidden = true;
    if ($('#planFormSlot')) {
      $('#snsOffer').dispatchEvent(new CustomEvent('tiger:price-form',{detail:false}));
      $('#planFormSlot').hidden=true;
      $('#mAsk').setAttribute('aria-expanded','false');
    }
    consultSlot.appendChild(formShell);
    collapseFreeCards();
    document.body.classList.remove('form-open');
    activeFormMode = null;
    updateMobileCta();
  }

  freeButtons.forEach((button) => button.addEventListener('click', () => {
    const mode = button.dataset.freeCheck;
    const isCurrentOpen = activeFormMode === mode && !formShell.hidden;
    if (isCurrentOpen) closeFreeForm();
    else openForm(mode, { sourceSection: 'free-checks', sourceCTA: `free-${mode}` });
  }));
  $$('[data-consult-open]').forEach((button) => button.addEventListener('click', () => {
    const reel = $('#industry');
    if (reel && (reel.contains(button) || (button.closest('#siteHeader') && document.body.classList.contains('industry-in-view')))) {
      openForm('general', { sourceSection:'industry', sourceCTA:'industry-consult', intent:reel.dataset.intent });
      return;
    }
    openForm('general', { sourceSection: 'contact', sourceCTA: button.dataset.sourceCta || 'consult-open' });
  }));
  $$('[data-intake-open="nationwide"]').forEach((button) => button.addEventListener('click', () => openForm('nationwide', { sourceSection: 'live-commerce', sourceCTA: 'live-commerce-nationwide' })));

  // Consultation links must land on an open form, not another explanation section.
  function openLinkedConsultation() {
    const query = new URLSearchParams(location.search);
    if (query.get('consult') === '1' || location.hash === '#contact') {
      openForm('general', { sourceSection: 'direct-link', sourceCTA: 'linked-consultation' });
    }
  }
  addEventListener('hashchange', openLinkedConsultation);
  queueMicrotask(openLinkedConsultation);

  /* Plans */
  const comparison = $('#snsOffer');
  const planState = {term:6,items:[],vat:'부가세 별도'};
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const toManwon = (value) => `${Math.round(Number(value) / 10000)}만원`;

  function priceFor(plan) { return plan.prices?.[String(planState.term)] ?? plan.price_krw; }
  function bindPlans() {
    if (!comparison) return;
    const root = comparison, c = selector => root.querySelector(selector);
    const ask = c('#mAsk'), dialog = c('#priceBreakdown');
    const optional=$('#planQuestions');
    const more=$('#fieldsetGeneral'), note=$('#message').closest('.form-row');
    const online=$('#onlineSales').closest('details');
    const fields = [online, more, note];
    const storeInput=$('#storeName'), originalHint=storeInput.placeholder;
    const anchors=fields.map(f=>{const marker=document.createComment('optional field');f.before(marker);return marker});
    root.addEventListener('tiger:price-form',event=>{
      const active=event.detail;
      storeInput.placeholder=active?'예) 우리식당':originalHint;
      if (active) {
        optional.append(...fields);
        optional.hidden=false;
      } else {
        fields.forEach((f,i)=>anchors[i].after(f));
        optional.hidden=true;
      }
    });
    const periods = Array.from(root.querySelectorAll('[data-period]'));
    const options = Array.from(root.querySelectorAll('[data-addon]'));
    const plan = { id:ask.dataset.planConsult, name:ask.dataset.label,
      prices:Object.fromEntries(periods.map(b=>[b.dataset.period, Number(b.dataset.rate)])),
      shorts:3, posts:9, price_krw:Number(ask.dataset.rate), cta_label:ask.textContent.trim() };
    planState.items = [plan];
    const goals = {
      visit:['r7/menu.jpg','처음 오면 뭘 시켜야 해요?','대표 메뉴 한 상을 보여주고 네이버 플레이스로 연결합니다.'],
      order:['gumi/shipping.webp','택배로 받으면 뭐가 들어 있나요?','한 팩의 양과 포장을 보여주고 판매 준비가 되면 기존 주문 페이지로 연결합니다.'],
      reserve:['r7/filming.jpg','둘이 가면 어떻게 시키면 돼요?','두 사람이 먹을 메뉴를 보여주고 예약이나 문의가 가능한 곳으로 연결합니다.']
    };
    let goal = '', interacted = false;
    const money = n => n.toLocaleString('ko-KR')+'원';
    const gross = n => money(Math.round(n * 1.1));
    const line = (title, value) => '<div><span>'+escapeHtml(title)+'</span><b>'+escapeHtml(value)+'</b></div>';
    const label = e => e.dataset.label;
    const rehearsal=c('#mx-live'), joint=c('#mx-joint');
    const details = {
      make:'계약할 때 휴대폰 기종별 촬영 가이드를 드립니다. 방문 촬영을 추가해도 기본 제작 편수는 같습니다.',
      store:'판매행사는 사장님이 할인율과 재고를 승인한 뒤 설정합니다. 할인 비용과 주문·문의·배송·환불은 매장에서 맡습니다.',
      live:'방송 준비와 방문 합동 방송은 둘 중 하나만 선택하세요. 첫 합동 방송 이후에는 사장님이 직접 진행합니다.',
      picked:''
    };
    root.querySelectorAll('[data-about]').forEach(p=>p.textContent=details[p.dataset.about]);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    function alignInfo(row, viewport) {
      requestAnimationFrame(()=>{
        if(!row.getClientRects().length)return;
        const y=viewport?.getBoundingClientRect().bottom ?? Math.min(innerHeight,c('.price-dock').getBoundingClientRect().top);
        const top=viewport?.getBoundingClientRect().top ?? 66;
        const box=row.getBoundingClientRect();
        const move=Math.min(box.top-top-6,Math.max(0,box.bottom-y+12));
        if(Math.abs(move)>1)(viewport||window).scrollBy({top:move,behavior:motion.matches||innerHeight<690?'instant':'smooth'});
      });
    }
    root.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{
      if(d.open)alignInfo(d);
    }));
    function disclose(row, on) {
      const b=row.querySelector('.unroll'), panel=row.querySelector('.row-note');
      if(panel.hidden===!on)return;
      b.setAttribute('aria-expanded',String(on));
      panel.hidden=!on;
      if (on) {
        const scroller=row.closest('dialog[open]')?.querySelector('.sheet-body') || window;
        // Stop a pending focus scroll before measuring the newly opened row.
        scroller.scrollTo({top:scroller===window?window.scrollY:scroller.scrollTop,behavior:'instant'});
        for(const other of root.querySelectorAll('.unroll[aria-expanded=true]')){
          if (b!==other)disclose(other.closest('.price-item'),false);
        }
        alignInfo(row,row.closest('dialog[open]')?.querySelector('.sheet-body'));
      }
    }
    root.querySelectorAll('.unroll').forEach(b=>b.addEventListener('click',()=>{
      disclose(b.closest('.price-item'),b.getAttribute('aria-expanded')==='false');
    }));
    function separate() {
      const notes=[];
      if(c('#mx-mall').checked)notes.push('자사몰은 상품 수와 기능을 확인한 후 별도 견적입니다. 호스팅·도메인·유료 앱·결제 수수료는 별도입니다.');
      if(c('#mx-ads').checked)notes.push('메타 광고 운영비와 매체비는 별도입니다.');
      if(c('#mx-visit').checked || joint.checked)notes.push('방문 교통비는 일정 확정 전 별도 안내합니다.');
      return notes;
    }
    function quote() {
      const base = priceFor(plan);
      const chosen = options.filter(e=>e.checked);
      const recurring = chosen.filter(e=>e.dataset.billing==='monthly');
      const oneTime = chosen.filter(e=>e.dataset.billing==='once');
      const sum = rows => rows.reduce((v,e)=>v+Number(e.dataset.rate),0);
      const monthly = base + sum(recurring), once = sum(oneTime);
      const from = oneTime.some(e=>e.hasAttribute('data-minimum')) ? '부터' : '';
      const unknown = chosen.filter(e=>e.dataset.billing==='quote');
      const first = once ? '첫 달 '+toManwon(monthly+once)+from : '';
      const extra = [first,unknown.length?unknown.map(e=>e.value==='mall'?'자사몰':'광고').join('·')+' 별도 견적':''].filter(Boolean).join(' · ');
      return {base, chosen, monthly, once, from, unknown, extra};
    }
    function info() {
      const q=quote();
      return {
        sourceSection:'plans', sourceCTA:'plan-'+plan.id, plan:plan.id, term:planState.term,
        monthlyPrice:'월 '+toManwon(q.monthly)+' (부가세 별도)',
        option:[plan.name,goal || '기본 운영',...q.chosen.map(label),...(q.extra?[q.extra]:[])].join(' / '),
        planCta:plan.cta_label,
        quoteSummary:[planState.term+'개월 · 월 '+toManwon(q.monthly),q.extra,'부가세 별도'].filter(Boolean).join(' · '),
        selectedNames:[q.chosen.map(label).join(', '),...separate()].filter(Boolean).join(' · ')
      };
    }
    function update() {
      const term=planState.term, q=quote(), count=q.chosen.length;
      for(const el of options)el.nextElementSibling.textContent=el.checked?'선택됨':'추가';
      periods.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.period)===term)));
      root.querySelectorAll('.next-fee').forEach(el=>el.hidden=!q.once);
      root.style.setProperty('--term-index', Array.from(periods).findIndex(b=>Number(b.dataset.period)===term));
      c('#benefitPrice').textContent='월 '+toManwon(q.base);
      c('#termDuration').textContent=term+'개월 동안';
      c('#termOutput').textContent='영상 '+(term*plan.shorts)+'편 제작 · 총 '+(term*plan.posts)+'회 게시';
      c('#mSetup').textContent='세 채널 개설 지원 · 기본 설정 무료';
      c('#pickerBase').textContent=term+'개월 · 기본 월 '+toManwon(q.base);
      c('#editOptions').hidden=!count;
      c('#pickedNames').hidden=!count;
      c('#pickedNames').textContent=q.chosen.slice(0,2).map(label).join(' · ')+(count>2?' 외 '+(count-2)+'개':'');
      c('#sheetCount').textContent=count?'옵션 '+count+'개 선택':'기본 운영만 선택';
      c('#sheetMonthly').textContent='월 '+toManwon(q.monthly);
      c('#sheetFirst').hidden=!q.extra;
      c('#sheetFirst').textContent=q.extra;
      c('#applyOptions').textContent=count?'선택 완료':'기본으로 진행';
      root.querySelectorAll('[data-pick]').forEach(b=>{
        const n=q.chosen.filter(e=>e.dataset.category===b.dataset.pick).length;
        b.classList.toggle('has-picks',n>0);
        b.setAttribute('aria-label',b.querySelector('span').textContent+' · '+b.querySelector('.service-hook').textContent+(n?' '+n+'개 선택됨':'')+' 옵션 보기');
      });
      if ((picker.open || wide.matches) && category==='picked') showGroup('picked',false);

      c('#scopeNotice').hidden=category!=='picked';
      c('#scopeNotice').textContent=category==='picked'?separate().join(' '):'';
      c('#extraCount').textContent=count ? ' '+count+'개' : '';
      c('#mClear').hidden=!count;
      c('#mNone').hidden=!!count;
      c('#priceDetailLabel').textContent=(count?'추가 '+count+'개 · ':'')+'견적 상세';
      c('#mRate').textContent='월 '+toManwon(q.monthly);
      ask.dataset.rate=String(q.monthly);
      c('#mPlus').textContent=q.extra;
      c('#mPlus').hidden=!q.extra;
      c('#mBill').innerHTML=line('SNS 운영 · '+term+'개월','월 '+toManwon(q.base))+
        '<p>매월 영상 3편 기획·편집, 세 채널 총 9회 게시, 기존 링크 연결과 월간 보고</p>'+
        q.chosen.map(e=>line(label(e),e.dataset.cost)).join('')+
        '<hr>'+line('매월 운영비','월 '+toManwon(q.monthly))+
        (q.once?line('한 번만 내는 비용',toManwon(q.once)+q.from):'')+
        '<h4>부가세 포함 예상 금액</h4>'+
        (q.once?line('첫 달',gross(q.monthly+q.once)+q.from):'')+
        line(q.once?'두 번째 달부터':'매월',gross(q.monthly))+
        separate().map(note=>'<p>'+note+'</p>').join('');
      if(interacted && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const node=picker.open ? c('.picker-bottom > div') : (c('#mPlus').hidden ? c('#mRate') : c('#mPlus'));
        node.animate([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:180});
      }
      if (activeFormContext?.sourceSection==='plans' && !formShell.hidden) {
        const ctx=info(); activeFormContext=ctx;
        setHiddenField('termField',term);setHiddenField('selectedTermField',term);
        setHiddenField('selectedMonthlyPriceField',ctx.monthlyPrice);setHiddenField('selectedOptionField',ctx.option);
        $('#formDescription').textContent=summaryFor(ctx);
      }
    }
    root.querySelectorAll('[data-goal]').forEach(b=>b.addEventListener('click',()=>{
      goal=b.textContent;interacted=true;
      root.querySelectorAll('[data-goal]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      const [name,hook,hint]=goals[b.dataset.goal];
      c('#mShot').src='/assets/home/'+name;
      c('#mHook').textContent='“'+hook+'”';c('#mHint').textContent=hint;
      update();
    }));
    periods.forEach(b=>b.addEventListener('click',()=>{planState.term=Number(b.dataset.period);interacted=true;update();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const el of [c('#benefitPrice'),c('.term-summary'),c('#mRate')]) {
          el.animate([{opacity:.58,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
        }
      }
    }));
    options.forEach(e=>e.addEventListener('change',()=>{
      disclose(e.closest('.price-item'),e.checked);
      if(e.checked && (e===joint || e===rehearsal))disclose((e===joint?rehearsal:joint).closest('.price-item'),false);
      if(e.checked && e===joint)rehearsal.checked=false;
      if(e.checked && e===rehearsal)joint.checked=false;
      interacted=true;update();
    }));
    const picker=c('#optionPicker'), groups=Array.from(picker.querySelectorAll('[data-group]'));
    let category = 'make';
    // Use the same inputs, totals and event handlers at every breakpoint.
    const wideOptions = c('#wideOptions');
    const wide = matchMedia('(min-width:961px)');
    const optionHead = c('.sheet-head'), optionBody = c('.sheet-body');
    const optionFooter = c('.sheet-footer'), countBar = c('.picker-count');
    function positionOptions() {
      if (wide.matches) {
        if (picker.open) picker.close();
        wideOptions.append(optionHead,optionBody);
        optionHead.append(countBar);
        wideOptions.hidden=false;
        showGroup(category);
      } else {
        picker.prepend(optionHead,optionBody);
        showGroup(category);
        optionFooter.prepend(countBar);
        wideOptions.hidden=true;
      }
    }
    wide.addEventListener('change',positionOptions);
    positionOptions();
    function showGroup(name,reset=true) {
      category=name;
      wideOptions.dataset.category=name;
      const chosenGroup=groups.find(b=>b.dataset.group===name);
      const hook=chosenGroup?.querySelector('.service-hook');
      c('#pickerTitle').textContent=wide.matches?'추가 옵션 선택':(hook?.textContent || '선택 내역');
      c('#scopeNotice').hidden=category!=='picked';
      c('#scopeNotice').textContent=category==='picked'?separate().join(' '):'';
      groups.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===name)));
      options.forEach(e=>e.closest('.price-item').hidden=name==='picked'?!e.checked:e.dataset.category!==name);
      c('#noPicks').hidden=name!=='picked'||options.some(e=>e.checked);
      if(reset)c('.sheet-body').scrollTop=0;
    }
    function openOptions(name) {
      showGroup(name);
      if (wide.matches) {
        c('[data-group][aria-pressed=true]').focus({preventScroll:true});
        return;
      }
      picker.showModal();
      c('.sheet-body').scrollTop=0;
      c('[data-group][aria-pressed=true]').focus({preventScroll:true});
    }
    root.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>openOptions(b.dataset.pick)));
    c('#editOptions').addEventListener('click',()=>openOptions('picked'));
    groups.forEach(b=>b.addEventListener('click',()=>{
      showGroup(b.dataset.group);
      if (!wide.matches) return;
      const box = wideOptions.getBoundingClientRect();
      if (box.top < 68 || box.top > innerHeight * .25) {
        wideOptions.scrollIntoView({behavior:'instant',block:'start'});
      }
    }));
    c('#closeOptions').addEventListener('click',()=>picker.close());
    c('#applyOptions').addEventListener('click',()=>picker.close());
    picker.addEventListener('click',event=>{
      if (event.target!==picker) return;
      const r=picker.getBoundingClientRect();
      if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) picker.close();
    });
    picker.addEventListener('close',()=>{
      if(c('#editOptions').hidden && document.activeElement===document.body) {
        c('[data-pick]').focus({preventScroll:true});
      }
    });
    c('#mClear').addEventListener('click',()=>{
      options.forEach(e=>{e.checked=false;disclose(e.closest('.price-item'),false)});
      update();
      showGroup(category);
      c('[data-group][aria-pressed=true]').focus({preventScroll:true});
    });

    c('#priceDetail').addEventListener('click',()=>dialog.showModal());
    c('#billClose').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{
      const b=dialog.getBoundingClientRect();
      if(e.target===dialog && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)) dialog.close();
    });
    ask.addEventListener('click',()=>{interacted=true;openForm('general',info())});
    c('#editQuote').addEventListener('click',()=>{
      closeFreeForm();
      ask.focus({preventScroll:true});
      scrollToElement(c('#first-month'));
    });
    root.addEventListener('tiger:interest',e=>{if(interacted)e.detail.selection=info()});
    restoreProposalPlanInterest();update();
    // Late layout of the case-study film above can displace a direct pricing link.
    const anchor = ['#plans','#salesOptions','#first-month'].includes(location.hash) ? $(location.hash) : null;
    if (anchor && !new URLSearchParams(location.search).has('consult') && !proposalPlanRestored) {
      const signal = new AbortController();
      const cancel = () => signal.abort();
      for(const event of ['pointerdown','wheel','keydown','touchstart','hashchange']) {
        window.addEventListener(event,cancel,{once:true,passive:true,signal:signal.signal});
      }
      window.addEventListener('load',async()=>{
        await document.fonts.ready;
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if (!signal.signal.aborted && !interacted && formShell.hidden) {
            anchor.scrollIntoView({behavior:'instant',block:'start'});
          }
          cancel();
        }));
      },{once:true,signal:signal.signal});
    }
  }

  let proposalPlanRestored = false;
  function restoreProposalPlanInterest() {
    if (proposalPlanRestored || !planState.items.length) return;
    let saved = null;
    let proposalContext = null;
    try { saved = JSON.parse(sessionStorage.getItem('tiger_plan_interest') || 'null'); } catch (_) { saved = null; }
    try { proposalContext = JSON.parse(sessionStorage.getItem('tiger_proposal_context') || 'null'); } catch (_) { proposalContext = null; }
    const params = new URLSearchParams(window.location.search);
    const fromProposal = params.get('proposal') === '1' || params.get('proposalPlan') === '1';
    if (!fromProposal && !saved?.planId) return;

    const cleanSlug = (value) => /^[a-z0-9-]{1,80}$/.test(String(value || '')) ? String(value) : '';
    const planId = String(saved?.planId || params.get('plan') || proposalContext?.selectedPlan || '');
    const plan = planState.items.find((item) => item.id === planId) || null;
    const businessName = String(params.get('business') || proposalContext?.businessName || '').trim().slice(0, 80);
    const proposalSlug = cleanSlug(params.get('slug') || proposalContext?.proposalSlug);


    proposalPlanRestored = true;
    try {
      sessionStorage.removeItem('tiger_plan_interest');
      sessionStorage.removeItem('tiger_proposal_context');
    } catch (_) { /* storage can be unavailable */ }
    // Restore only a current term. Old links must not offer a discontinued period.
    const requestedTerm = Number(saved?.term ?? params.get('term') ?? proposalContext?.selectedTerm);
    if (plan && Object.hasOwn(plan.prices, requestedTerm)) planState.term = requestedTerm;
    openForm('general', {
      sourceSection: 'proposal',
      sourceCTA: plan ? `proposal-plan-${plan.id}` : 'proposal-contact',
      plan: plan?.id || '',
      term: plan ? planState.term : '',
      monthlyPrice: plan ? `${toManwon(priceFor(plan))}/월 · ${planState.vat}` : '',
      planCta: saved?.planCta || plan?.cta_label || '',
      option: proposalSlug ? `proposal:${proposalSlug}` : 'proposal',
    });
    const storeName = $('#storeName');
    if (storeName && businessName && !storeName.value) storeName.value = businessName;
  }

  bindPlans();

  /* Operation showcase */
  const operationData = {
    dashboard: { eyebrow: 'VISIBLE WORKFLOW', title: '진행 상황을 숨기지 않는다.', description: '기획·제작·검수·게시·성과 확인 과정을 전용 화면에서 함께 확인한다.', image: 'assets/home/v6/tiger-dashboard-example.webp', alt: 'TIGER 음식점 SNS 운영 전용 Dashboard 예시 화면', caption: '전용 Dashboard 업무 화면 예시입니다.' },
    live: { eyebrow: 'AWARD-WINNING LIVE COMMERCE', title: '2024년 그립 신인판매왕. 2025년 팔아야산다2 우승.', description: '직접 팔아본 경험을 바탕으로 상품선정, 방송기획, 대본·큐시트, 환경 세팅, 사장님·직원 교육, 사전 홍보, 방송 지원, 재구매 콘텐츠까지 연결한다.', image: 'assets/home/v6/menu-to-commerce.webp', alt: '대표메뉴가 상품과 자체 라이브커머스로 이어지는 장면', caption: '메뉴 → 상품 → 배송 → 자체 LIVE' },
    community: { eyebrow: 'OPTIONAL EXPANSION', title: '지역 맘커뮤니티에 자연스럽게 발견되는 선택형 확장.', description: '실제 체험과 실제 혜택을 기반으로 후기형·핫딜형을 구분해 운영한다. 월 30건 기준 범위와 비용은 별도 상담하며 허위후기와 가짜 성과를 만들지 않는다.', image: 'assets/home/v6/mom-community-spread.webp', alt: '지역 맘커뮤니티에서 음식점 콘텐츠가 공유되고 확산되는 운영 장면 예시', caption: '맘커뮤니티 확산 운영 장면 예시 · 실제 후기·성과값 아님' },
  };
  const operationShowcase = $('.operation-showcase');
  if (operationShowcase) {
    operationShowcase.id = 'operationShowcase';
    operationShowcase.classList.remove('reveal');
    if (!$('.operation-sticky', operationShowcase)) {
      const operationSticky = document.createElement('div');
      operationSticky.className = 'operation-sticky';
      while (operationShowcase.firstChild) operationSticky.appendChild(operationShowcase.firstChild);
      operationShowcase.appendChild(operationSticky);
    }
    $('.operation-panel', operationShowcase)?.setAttribute('aria-live', 'polite');
  }
  const operationTabs = $$('.operation-tab');
  const operationKeys = ['dashboard', 'live', 'community'];
  if (operationShowcase && reducedMotion) {
    const staticList = document.createElement('div');
    staticList.className = 'operation-static-list';
    staticList.innerHTML = operationKeys.map((key) => {
      const item = operationData[key];
      return `<article><span>${escapeHtml(item.eyebrow)}</span><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt)}" loading="lazy"></article>`;
    }).join('');
    $('.operation-sticky', operationShowcase)?.appendChild(staticList);
  }
  function setOperation(key) {
    const data = operationData[key];
    if (!data || !operationShowcase) return;
    if (operationShowcase?.dataset.activeOperation === key) return;
    operationTabs.forEach((item) => { const active = item.dataset.operation === key; item.classList.toggle('is-active', active); item.setAttribute('aria-selected', String(active)); });
    operationShowcase?.setAttribute('data-active-operation', key);
    $('#operationEyebrow').textContent = data.eyebrow;
    $('#operationTitle').textContent = data.title;
    $('#operationDescription').textContent = data.description;
    $('#operationImage').src = data.image;
    $('#operationImage').alt = data.alt;
    $('#operationCaption').textContent = data.caption;
    window.dispatchEvent(new CustomEvent('tiger:operation', { detail: { key } }));
  }
  operationTabs.forEach((tab) => tab.addEventListener('click', () => setOperation(tab.dataset.operation)));
  updateOperationScroll = () => {
    if (!operationShowcase || reducedMotion) return;
    const progress = scrollProgress(operationShowcase, window.innerWidth <= 809 ? 62 : 68);
    const activeIndex = progress < .6 ? 0 : progress < .8 ? 1 : 2;
    setOperation(operationKeys[activeIndex]);
    const workflowStep = Math.min(3, Math.floor(progress / .6 * 4));
    window.dispatchEvent(new CustomEvent('tiger:workflow-step', { detail: { index: workflowStep } }));
  };
  setOperation('dashboard');
  updateOperationScroll();

  /* FAQ */
  $$('.faq-question').forEach((question) => question.addEventListener('click', () => {
    const answer = question.nextElementSibling;
    const nextState = question.getAttribute('aria-expanded') !== 'true';
    $$('.faq-question').forEach((item) => { item.setAttribute('aria-expanded', 'false'); item.nextElementSibling.hidden = true; });
    question.setAttribute('aria-expanded', String(nextState));
    answer.hidden = !nextState;
  }));

  /* Conditional nationwide field */
  const businessTypeRow = $('#ncBusinessTypeRow');
  $$('input[name="foodMfgReport"]').forEach((radio) => radio.addEventListener('change', () => { if (businessTypeRow) businessTypeRow.hidden = radio.value !== '없음'; }));

  /* All CTA modes use one Apps Script intake database and return an iframe acknowledgement. */
  const CTA_INTAKE_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwiFxOMP-nPOJK_KIOEOaB6SfaktJz8b9EPmlSRKtyx85pnrlhMdtXqTt1wpVurmaxf/exec';
  const CTA_MESSAGE_SOURCE = 'TIGER_CTA_SYNC';
  const hiddenIframe = $('#hiddenFormTarget');

  function createLeadId() {
    if (window.crypto?.randomUUID) return `TIGER-${window.crypto.randomUUID()}`;
    return `TIGER-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function buildCtaPayload(data) {
    const get = (key) => String(data.get(key) || '').trim();
    const pendingLeadId = diagnosisForm?.dataset.pendingLeadId || createLeadId();
    if (diagnosisForm) diagnosisForm.dataset.pendingLeadId = pendingLeadId;
    return {
      제출ID: pendingLeadId,
      문의유형: get('inquiryType'),
      매장명: get('storeName'),
      매장지역: get('storeArea'),
      연락처: get('replyEmail') || get('phone'),
      현재온라인판매: get('onlineSales'),
      유입섹션: get('sourceSection'),
      유입CTA: get('sourceCTA'),
      선택진단: get('selectedDiagnosis'),
      선택플랜: get('selectedPlan'),
      선택기간: get('selectedTerm'),
      월이용료: get('selectedMonthlyPrice'),
      플랜CTA: get('selectedPlanCta'),
      선택서비스: get('selectedOption'),
      히어로슬라이드: get('heroSlide'),
      SNS목표: get('snsGoal'),
      SNS주소: get('snsHandle'),
      플레이스URL: get('placeUrl'),
      플레이스운영여부: get('placeOperating'),
      플레이스고민항목: get('placeConcern'),
      플레이스추가내용: get('placeExtra'),
      운영기간: get('operatingPeriod'),
      사업자등록여부: get('bizNum'),
      즉석판매제조가공업여부: get('foodMfgReport'),
      현재영업형태: get('businessType'),
      통신판매업여부: get('onlineSalesReport'),
      공간분리가능여부: get('spaceSeparation'),
      보건증: get('healthCert'),
      위생교육: get('hygieneEdu'),
      대표메뉴1: get('menu1'),
      대표메뉴1가격: get('menu1Price'),
      대표메뉴2: get('menu2'),
      대표메뉴2가격: get('menu2Price'),
      대표메뉴3: get('menu3'),
      대표메뉴3가격: get('menu3Price'),
      포장비: get('packagingCost'),
      배송비부담주체: get('deliveryCostBy'),
      강점스토리: get('storyStrength'),
      추가메시지: (activeFormMode === 'general' ? (get('replyEmail') ? '이메일 답변 희망. ' : '전화 상담 희망. ') : '') +
        (activeFormMode === 'general' && activeFormContext.sourceSection === 'industry' && $('#industryGoal')?.value
          ? '[' + $('#industryGoal').value + '] ' : '') + get('message'),
      개인정보동의: $('#privacyConsent')?.checked ? '동의' : '',
      처리상태: '신규',
    };
  }

  function submitToCtaDatabase(payload) {
    return new Promise((resolve, reject) => {
      if (!hiddenIframe) { reject(new Error('제출 프레임이 없습니다.')); return; }
      const form = document.createElement('form');
      const input = document.createElement('input');
      form.action = CTA_INTAKE_ENDPOINT;
      form.method = 'POST';
      form.target = hiddenIframe.name || 'hiddenFormTarget';
      form.style.display = 'none';
      input.type = 'hidden';
      input.name = 'payload';
      input.value = JSON.stringify(payload);
      form.appendChild(input);

      let settled = false;
      const cleanup = () => {
        window.removeEventListener('message', onMessage);
        window.clearTimeout(timeoutId);
        form.remove();
      };
      const settle = (callback) => {
        if (settled) return;
        settled = true;
        cleanup();
        callback();
      };
      const onMessage = (event) => {
        const message = event.data;
        if (!message || message.source !== CTA_MESSAGE_SOURCE || message.leadId !== payload.제출ID) return;
        if (message.ok) settle(() => resolve(message));
        else settle(() => reject(new Error(message.message || '접수 저장에 실패했습니다.')));
      };
      // Apps Script cold starts and mail delivery can outlast 15s; match readiness intake.
      const timeoutId = window.setTimeout(() => settle(() => reject(new Error('접수 확인 시간이 초과되었습니다.'))), 55000);
      window.addEventListener('message', onMessage);
      document.body.appendChild(form);
      form.submit();
    });
  }

  diagnosisForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(diagnosisForm);
    const get = (key) => String(data.get(key) || '').trim();
    if (!$('#replyEmail').disabled && !$('#replyEmail').checkValidity()) {
      formStatus.textContent='이메일 주소를 확인해 주세요.';formStatus.className='form-status is-error';$('#replyEmail').focus();return;
    }
    if (!get('inquiryType') || !get('storeName') || !get('storeArea') || !(get('phone') || get('replyEmail')) || !$('#privacyConsent').checked) {
      formStatus.textContent = '필수 항목(*)을 모두 입력하고 개인정보 수집·이용에 동의해주세요.';
      formStatus.className = 'form-status is-error';
      return;
    }
    const submitButton = $('.form-submit', diagnosisForm);

    if (activeFormMode === 'nationwide') {
      const required = ['bizNum','foodMfgReport','onlineSalesReport','spaceSeparation','healthCert','hygieneEdu','operatingPeriod','menu1','menu1Price'];
      if (required.some((key) => !get(key))) {
        formStatus.textContent = '온라인판매 가능성 점검의 필수 항목을 모두 입력해주세요.';
        formStatus.className = 'form-status is-error';
        return;
      }
      const payload = buildCtaPayload(data);
      submitButton.disabled = true; formStatus.textContent = '전송 중입니다...'; formStatus.className = 'form-status';
      submitToCtaDatabase(payload)
        .then(() => { formStatus.textContent = '온라인판매 가능성 점검 신청을 받았습니다. 담당자가 확인 후 답변드리겠습니다.'; formStatus.className = 'form-status is-success'; delete diagnosisForm.dataset.pendingLeadId; diagnosisForm.reset(); replyMode(activeFormMode); configureFields(activeFormMode); })
        .catch(() => { formStatus.textContent = '전송에 실패했습니다. 잠시 후 다시 시도해주세요.'; formStatus.className = 'form-status is-error'; })
        .finally(() => { submitButton.disabled = false; });
      return;
    }

    const payload = buildCtaPayload(data);
    submitButton.disabled = true; formStatus.textContent = '전송 중입니다...'; formStatus.className = 'form-status';
    submitToCtaDatabase(payload)
      .then(() => {
        formStatus.textContent = `${get('inquiryType')} 신청을 받았습니다. 담당자가 확인 후 답변드리겠습니다.`;
        formStatus.className = 'form-status is-success';
        delete diagnosisForm.dataset.pendingLeadId;
        diagnosisForm.reset(); replyMode(activeFormMode);
        configureFields(activeFormMode || 'general');
        const config = FORM_MODES[activeFormMode || 'general'];
        setHiddenField('inquiryType', config.inquiry);
      })
      .catch(() => { formStatus.textContent = '전송에 실패했습니다. 잠시 후 다시 시도해주세요.'; formStatus.className = 'form-status is-error'; })
      .finally(() => { submitButton.disabled = false; });
  });

  /* Mobile CTA avoids hero, footer and open form/input. */
  const homeMobileCta = $('.home-mobile-cta');
  const mobileFixedCta = $('#mobileFixedCta');
  const footer = $('#siteFooter');
  let heroPassed = false;
  let footerVisible = false;
  let startHubVisible = false;
  let pricingVisible = false;
  let formFocused = false;
  function updateMobileCta() {
    const formClosed = Boolean(formShell?.hidden) && !formFocused && !pricingVisible;
    document.body.classList.toggle('pricing-visible',pricingVisible);
    homeMobileCta?.classList.toggle('is-hidden', !(heroPassed && !footerVisible && !startHubVisible && formClosed));
    mobileFixedCta?.classList.toggle('is-hidden', !(heroPassed && !footerVisible && !startHubVisible && formClosed));
  }
  if (mobileFixedCta && 'IntersectionObserver' in window) {
    if (hero) new IntersectionObserver((entries) => { heroPassed = !entries[0].isIntersecting; updateMobileCta(); }, { threshold: 0 }).observe(hero);
    if (footer) new IntersectionObserver((entries) => { footerVisible = entries[0].isIntersecting; updateMobileCta(); }, { threshold: .05 }).observe(footer);
    if (comparison) new IntersectionObserver(([entry]) => {
      pricingVisible = entry.isIntersecting;
      updateMobileCta();
    }, {rootMargin:'-55px 0px 0px 0px'}).observe(comparison);
    const startHub = $('#free-checks');
    if (startHub) new IntersectionObserver((entries) => { startHubVisible = entries[0].isIntersecting; updateMobileCta(); }, { threshold: 0 }).observe(startHub);
    diagnosisForm?.addEventListener('focusin', () => { formFocused = true; updateMobileCta(); });
    diagnosisForm?.addEventListener('focusout', () => { formFocused = false; updateMobileCta(); });
  }
})();
