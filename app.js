const PAGE_CONFIG = Object.freeze({
  vipDays: 3,
  points: 1500,
  featureDetails: [],
  mockRegistration: true,
  results: {
    enabled: true,
    showPlaceholderWhenMissing: true,
    manifestUrl: './assets/results/manifest.json',
    sourceUrl: './assets/results/creator-achievements-source.png',
    title: '2025年度视频号优秀创作者'
  },
  policies: {
    userAgreement: '',
    privacyPolicy: ''
  }
});

const state = {
  attribution: parseAttribution(),
  codeSent: false,
  codeSentTo: '',
  sendingCode: false,
  submitting: false,
  signupExpanded: false,
  countdownTimer: null,
  signupVisible: true,
  keyboardOpen: false,
  resultIndex: 0,
  resultCards: []
};

const elements = {
  signup: document.getElementById('signup'),
  form: document.getElementById('signupForm'),
  progressiveFields: document.getElementById('progressiveFields'),
  phoneInput: document.getElementById('phoneInput'),
  codeInput: document.getElementById('codeInput'),
  clearPhone: document.getElementById('clearPhone'),
  codeButton: document.getElementById('codeButton'),
  agreementInput: document.getElementById('agreementInput'),
  agreementRow: document.getElementById('agreementRow'),
  submitButton: document.getElementById('submitButton'),
  stickyCta: document.getElementById('stickyCta'),
  closingButton: document.getElementById('closingButton'),
  toast: document.getElementById('toast'),
  resultsLoading: document.getElementById('resultsLoading'),
  resultsSection: document.getElementById('results'),
  resultsTitle: document.getElementById('resultsTitle'),
  resultsEmpty: document.getElementById('resultsEmpty'),
  resultsContent: document.getElementById('resultsContent'),
  resultTrack: document.getElementById('resultTrack'),
  resultPrev: document.getElementById('resultPrev'),
  resultNext: document.getElementById('resultNext'),
  resultIndex: document.getElementById('resultIndex'),
  resultTotal: document.getElementById('resultTotal'),
  openWallButton: document.getElementById('openWallButton'),
  wallDialog: document.getElementById('wallDialog'),
  wallDialogTitle: document.getElementById('wallDialogTitle'),
  wallImage: document.getElementById('wallImage'),
  closeWallButton: document.getElementById('closeWallButton'),
  featureDetails: document.getElementById('featureDetails')
};

function parseAttribution() {
  const params = new URLSearchParams(window.location.search);
  const registerSourceCode = params.get('registerCode') || params.get('registerSourceCode') || '';
  return {
    userCode: params.get('userCode') || '',
    registerSourceCode,
    isInvite: params.get('isInvite') || ''
  };
}

function applyConfiguration() {
  document.querySelectorAll('[data-vip-days]').forEach((node) => {
    node.textContent = String(PAGE_CONFIG.vipDays);
  });
  document.querySelectorAll('[data-points]').forEach((node) => {
    node.textContent = String(PAGE_CONFIG.points);
  });
  elements.wallDialogTitle.textContent = PAGE_CONFIG.results.title;
  elements.wallImage.alt = `${PAGE_CONFIG.results.title}完整成绩墙`;
  renderFeatureDetails(PAGE_CONFIG.featureDetails);
}

function renderFeatureDetails(details) {
  elements.featureDetails.replaceChildren();
  if (!Array.isArray(details) || details.length === 0) {
    elements.featureDetails.hidden = true;
    return;
  }

  const fragment = document.createDocumentFragment();
  details.forEach((detail) => {
    const article = document.createElement('article');
    const heading = document.createElement('h3');
    const paragraph = document.createElement('p');
    heading.textContent = detail.title || '';
    paragraph.textContent = detail.description || '';
    article.append(heading, paragraph);
    fragment.appendChild(article);
  });
  elements.featureDetails.appendChild(fragment);
  elements.featureDetails.hidden = false;
}

function onlyDigits(value, maxLength) {
  return value.replace(/\D/g, '').slice(0, maxLength);
}

function validPhone() {
  return /^1[3-9]\d{9}$/.test(elements.phoneInput.value.trim());
}

function validCode() {
  const code = elements.codeInput.value.trim();
  if (!/^\d{6}$/.test(code)) return false;
  return !PAGE_CONFIG.mockRegistration || code === '123456';
}

function setFieldError(fieldName, message = '') {
  const field = document.getElementById(`${fieldName}Field`);
  const error = document.getElementById(`${fieldName}Error`);
  field.classList.toggle('has-error', Boolean(message));
  error.textContent = message;
  const input = document.getElementById(`${fieldName}Input`);
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

function clearAgreementError() {
  elements.agreementRow.classList.remove('has-error');
  document.getElementById('agreementError').textContent = '';
}

function setAgreementError(message) {
  elements.agreementRow.classList.add('has-error');
  document.getElementById('agreementError').textContent = message;
}

function showToast(message, duration = 2600) {
  elements.toast.textContent = message;
  elements.toast.classList.add('is-visible');
  window.clearTimeout(showToast.hideTimer);
  showToast.hideTimer = window.setTimeout(() => {
    elements.toast.classList.remove('is-visible');
  }, duration);
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function sendSmsCode(payload) {
  if (!PAGE_CONFIG.mockRegistration) {
    throw new Error('正式短信接口尚未配置');
  }
  await wait(650);
  return { ok: true, mockCode: '123456', payload };
}

async function register(payload) {
  if (!PAGE_CONFIG.mockRegistration) {
    throw new Error('正式注册接口尚未配置');
  }
  await wait(850);
  return { ok: true, payload };
}

function buildCodePayload() {
  return {
    mobile: elements.phoneInput.value.trim(),
    userCode: state.attribution.userCode
  };
}

function buildRegistrationPayload() {
  return {
    mobile: elements.phoneInput.value.trim(),
    code: elements.codeInput.value.trim(),
    userCode: state.attribution.userCode,
    registerSourceCode: state.attribution.registerSourceCode,
    isInvite: state.attribution.isInvite
  };
}

function startCountdown(seconds = 60) {
  window.clearInterval(state.countdownTimer);
  let remaining = seconds;
  elements.codeButton.disabled = true;
  elements.codeButton.textContent = `${remaining}s 后重发`;

  state.countdownTimer = window.setInterval(() => {
    remaining -= 1;
    elements.codeButton.textContent = remaining > 0 ? `${remaining}s 后重发` : '重新获取';
    if (remaining <= 0) {
      window.clearInterval(state.countdownTimer);
      state.countdownTimer = null;
      elements.codeButton.disabled = false;
    }
  }, 1000);
}

function resetCodeState() {
  state.codeSent = false;
  state.codeSentTo = '';
  window.clearInterval(state.countdownTimer);
  state.countdownTimer = null;
  elements.codeButton.disabled = false;
  elements.codeButton.textContent = '获取验证码';
  elements.codeInput.value = '';
  setFieldError('code');
}

function setSignupExpanded(expanded) {
  state.signupExpanded = expanded;
  elements.form.classList.toggle('is-expanded', expanded);
  elements.progressiveFields.setAttribute('aria-hidden', String(!expanded));
  elements.codeInput.tabIndex = expanded ? 0 : -1;
  elements.codeButton.tabIndex = expanded ? 0 : -1;
  elements.agreementInput.tabIndex = expanded ? 0 : -1;
  elements.stickyCta.querySelector('span').textContent = expanded
    ? '确认注册并领取'
    : '立即注册领好礼';
}

async function handleSendCode() {
  if (state.sendingCode || elements.codeButton.disabled) return;
  setFieldError('phone');
  if (!validPhone()) {
    setFieldError('phone', '请输入正确的11位手机号码');
    elements.phoneInput.focus();
    return;
  }

  state.sendingCode = true;
  elements.codeButton.disabled = true;
  elements.codeButton.textContent = '发送中…';
  try {
    const payload = buildCodePayload();
    const response = await sendSmsCode(payload);
    if (!response.ok) throw new Error('验证码发送失败，请稍后重试');
    if (elements.phoneInput.value.trim() !== payload.mobile) {
      elements.codeButton.disabled = false;
      elements.codeButton.textContent = '获取验证码';
      showToast('手机号已变更，请重新获取验证码');
      return;
    }
    state.codeSent = true;
    state.codeSentTo = payload.mobile;
    startCountdown();
    showToast('演示验证码已发送，请输入 123456', 3600);
    elements.codeInput.focus();
  } catch (error) {
    elements.codeButton.disabled = false;
    elements.codeButton.textContent = '重新获取';
    showToast(error.message || '验证码发送失败，请稍后重试');
  } finally {
    state.sendingCode = false;
  }
}

function validateForm() {
  let firstInvalid = null;
  setFieldError('phone');
  setFieldError('code');
  clearAgreementError();

  if (!validPhone()) {
    setFieldError('phone', '请输入正确的11位手机号码');
    firstInvalid = elements.phoneInput;
  }

  if (!state.codeSent) {
    setFieldError('code', '请先获取短信验证码');
    firstInvalid ||= elements.codeInput;
  } else if (state.codeSentTo !== elements.phoneInput.value.trim()) {
    setFieldError('code', '手机号已变更，请重新获取验证码');
    firstInvalid ||= elements.codeInput;
  } else if (!validCode()) {
    setFieldError('code', PAGE_CONFIG.mockRegistration ? '演示验证码为 123456' : '请输入正确的6位短信验证码');
    firstInvalid ||= elements.codeInput;
  }

  if (!elements.agreementInput.checked) {
    setAgreementError('请先阅读并同意用户协议和隐私政策');
    firstInvalid ||= elements.agreementInput;
  }

  if (firstInvalid) {
    firstInvalid.focus({ preventScroll: true });
    firstInvalid.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    return false;
  }
  return true;
}

async function handleSubmit(event) {
  event.preventDefault();
  if (!state.signupExpanded) {
    await handlePrimaryAction();
    return;
  }
  if (state.submitting || !validateForm()) return;
  state.submitting = true;
  elements.submitButton.disabled = true;
  elements.submitButton.classList.add('is-loading');

  try {
    const response = await register(buildRegistrationPayload());
    if (!response.ok) throw new Error('注册失败，请稍后重试');
    showToast(`模拟注册成功：${PAGE_CONFIG.vipDays}天VIP与${PAGE_CONFIG.points}积分将自动发放`, 4200);
  } catch (error) {
    showToast(error.message || '注册失败，请稍后重试');
  } finally {
    state.submitting = false;
    elements.submitButton.disabled = false;
    elements.submitButton.classList.remove('is-loading');
  }
}

async function handlePrimaryAction() {
  if (state.submitting || state.sendingCode) return;
  if (!state.signupExpanded) {
    setFieldError('phone');
    if (!validPhone()) {
      setFieldError('phone', '请输入正确的11位手机号码');
      elements.phoneInput.focus();
      return;
    }
    setSignupExpanded(true);
    elements.codeButton.focus({ preventScroll: true });
    return;
  }
  elements.form.requestSubmit();
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollToSignup() {
  elements.signup.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  window.setTimeout(() => elements.phoneInput.focus({ preventScroll: true }), prefersReducedMotion() ? 0 : 420);
}

function initStickyCta() {
  const updateStickyVisibility = () => {
    const shouldShow = !state.keyboardOpen;
    elements.stickyCta.classList.toggle('is-visible', shouldShow);
    elements.stickyCta.setAttribute('aria-hidden', String(!shouldShow));
    elements.stickyCta.tabIndex = shouldShow ? 0 : -1;
  };

  let stickyFrame = null;
  const scheduleStickyUpdate = () => {
    if (stickyFrame !== null) return;
    stickyFrame = window.requestAnimationFrame(() => {
      const signupRect = elements.signup.getBoundingClientRect();
      state.signupVisible = signupRect.bottom > 0;
      updateStickyVisibility();
      stickyFrame = null;
    });
  };

  const observer = new IntersectionObserver(([entry]) => {
    state.signupVisible = entry.isIntersecting || elements.signup.getBoundingClientRect().bottom > 0;
    updateStickyVisibility();
  }, { threshold: 0.08 });
  observer.observe(elements.signup);

  window.addEventListener('scroll', scheduleStickyUpdate, { passive: true });
  window.addEventListener('resize', scheduleStickyUpdate, { passive: true });

  const updateKeyboardState = () => {
    if (!window.visualViewport) return;
    state.keyboardOpen = window.innerHeight - window.visualViewport.height > 150;
    document.body.classList.toggle('keyboard-open', state.keyboardOpen);
    scheduleStickyUpdate();
  };
  window.visualViewport?.addEventListener('resize', updateKeyboardState);
  window.visualViewport?.addEventListener('scroll', updateKeyboardState);
  updateKeyboardState();
  scheduleStickyUpdate();
}

function resolveUrl(relativeUrl) {
  return new URL(relativeUrl, window.location.href).href;
}

function normalizeManifest(manifest) {
  if (Array.isArray(manifest)) return { cards: manifest };
  if (!manifest || !Array.isArray(manifest.cards)) throw new Error('成果清单格式不正确');
  return manifest;
}

function manifestAssetUrl(asset, manifestUrl = PAGE_CONFIG.results.manifestUrl) {
  const relativePath = typeof asset === 'string' ? asset : asset?.path;
  if (!relativePath) return '';
  if (/^(?:\.\/)?assets\//.test(relativePath)) return resolveUrl(relativePath);
  return new URL(relativePath, resolveUrl(manifestUrl)).href;
}

async function loadResults() {
  if (!PAGE_CONFIG.results.enabled) {
    elements.resultsSection.hidden = true;
    return;
  }

  elements.resultsSection.hidden = false;
  elements.resultsLoading.hidden = false;
  elements.resultsEmpty.hidden = true;
  elements.resultsContent.hidden = true;
  elements.openWallButton.hidden = false;

  try {
    const response = await fetch(PAGE_CONFIG.results.manifestUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error('成果清单尚未生成');
    const manifest = normalizeManifest(await response.json());
    if (!manifest.cards.length) throw new Error('成果卡片为空');
    state.resultCards = manifest.cards;
    renderResults(manifest.cards);
    const wallSource = manifestAssetUrl(manifest.source) || resolveUrl(PAGE_CONFIG.results.sourceUrl);
    if (manifest.source?.width) elements.wallImage.width = manifest.source.width;
    if (manifest.source?.height) elements.wallImage.height = manifest.source.height;
    elements.wallImage.src = wallSource;
    elements.wallImage.addEventListener('error', () => {
      elements.openWallButton.hidden = true;
    }, { once: true });
  } catch (error) {
    showResultsEmpty();
  }
}

function renderResults(cards) {
  const fragment = document.createDocumentFragment();
  cards.forEach((card, index) => {
    const cardUrl = manifestAssetUrl(card.src || card.path);
    if (!cardUrl) return;
    const figure = document.createElement('figure');
    figure.className = 'result-card';
    figure.setAttribute('aria-label', `第${index + 1}张创作者成果`);
    if (card.width && card.height) {
      figure.style.setProperty('--card-aspect', String(card.width / card.height));
    }
    const img = document.createElement('img');
    img.src = cardUrl;
    img.alt = card.alt || `2025年度视频号优秀创作者成果 ${index + 1}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    if (card.width) img.width = card.width;
    if (card.height) img.height = card.height;
    img.addEventListener('error', () => {
      figure.remove();
      const remainingCards = resultItems();
      if (!remainingCards.length) {
        showResultsEmpty();
        return;
      }
      updateResultControls(Math.min(state.resultIndex, remainingCards.length - 1));
    }, { once: true });
    figure.appendChild(img);
    fragment.appendChild(figure);
  });
  elements.resultTrack.replaceChildren(fragment);
  if (!resultItems().length) {
    showResultsEmpty();
    return;
  }
  elements.resultsLoading.hidden = true;
  elements.resultsContent.hidden = false;
  elements.resultTotal.textContent = String(cards.length);
  updateResultControls(0);
}

function showResultsEmpty() {
  if (!PAGE_CONFIG.results.showPlaceholderWhenMissing) {
    elements.resultsSection.hidden = true;
    return;
  }
  elements.resultsLoading.hidden = true;
  elements.resultsContent.hidden = true;
  elements.resultsEmpty.hidden = false;
  elements.openWallButton.hidden = true;
}

function resultItems() {
  return Array.from(elements.resultTrack.querySelectorAll('.result-card'));
}

function goToResult(index) {
  const cards = resultItems();
  if (!cards.length) return;
  const bounded = Math.max(0, Math.min(index, cards.length - 1));
  cards[bounded].scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
  updateResultControls(bounded);
}

function updateResultControls(index) {
  const cards = resultItems();
  if (!cards.length) return;
  state.resultIndex = Math.max(0, Math.min(index, cards.length - 1));
  elements.resultIndex.textContent = String(state.resultIndex + 1);
  elements.resultTotal.textContent = String(cards.length);
  elements.resultPrev.disabled = state.resultIndex === 0;
  elements.resultNext.disabled = state.resultIndex === cards.length - 1;
}

function syncResultIndex() {
  const cards = resultItems();
  if (!cards.length) return;
  const trackRect = elements.resultTrack.getBoundingClientRect();
  const center = trackRect.left + trackRect.width / 2;
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  cards.forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    const distance = Math.abs(rect.left + rect.width / 2 - center);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });
  updateResultControls(nearestIndex);
}

function initResultsControls() {
  elements.resultPrev.addEventListener('click', () => goToResult(state.resultIndex - 1));
  elements.resultNext.addEventListener('click', () => goToResult(state.resultIndex + 1));
  let scrollFrame = null;
  elements.resultTrack.addEventListener('scroll', () => {
    if (scrollFrame !== null) window.cancelAnimationFrame(scrollFrame);
    scrollFrame = window.requestAnimationFrame(() => {
      syncResultIndex();
      scrollFrame = null;
    });
  }, { passive: true });
  elements.resultTrack.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToResult(state.resultIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToResult(state.resultIndex + 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goToResult(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goToResult(resultItems().length - 1);
    }
  });
}

function initDialog() {
  const openDialog = () => {
    if (!elements.wallImage.getAttribute('src')) return;
    if (typeof elements.wallDialog.showModal === 'function') {
      elements.wallDialog.showModal();
    } else {
      elements.wallImage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  elements.openWallButton.addEventListener('click', openDialog);
  elements.closeWallButton.addEventListener('click', () => elements.wallDialog.close());
  elements.wallDialog.addEventListener('click', (event) => {
    if (event.target === elements.wallDialog) elements.wallDialog.close();
  });
  elements.wallDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    elements.wallDialog.close();
  });
}

function initPolicies() {
  document.querySelectorAll('[data-policy]').forEach((link) => {
    link.addEventListener('pointerdown', (event) => event.stopPropagation());
    link.addEventListener('click', (event) => {
      event.stopPropagation();
      const isPrivacy = link.dataset.policy === '隐私政策';
      const href = isPrivacy ? PAGE_CONFIG.policies.privacyPolicy : PAGE_CONFIG.policies.userAgreement;
      if (!href) {
        event.preventDefault();
        showToast(`${link.dataset.policy}地址将在正式接入时配置`);
      } else {
        link.href = href;
      }
    });
  });
}

function initFormInteractions() {
  elements.phoneInput.addEventListener('input', () => {
    elements.phoneInput.value = onlyDigits(elements.phoneInput.value, 11);
    if (elements.phoneInput.value.length > 0 && !state.signupExpanded) {
      setSignupExpanded(true);
    } else if (elements.phoneInput.value.length === 0 && state.signupExpanded && !state.codeSent) {
      setSignupExpanded(false);
    }
    if (state.codeSent && elements.phoneInput.value !== state.codeSentTo) resetCodeState();
    elements.clearPhone.hidden = elements.phoneInput.value.length === 0;
    if (document.getElementById('phoneError').textContent) setFieldError('phone');
  });
  elements.codeInput.addEventListener('input', () => {
    elements.codeInput.value = onlyDigits(elements.codeInput.value, 6);
    if (document.getElementById('codeError').textContent) setFieldError('code');
  });
  elements.clearPhone.addEventListener('click', () => {
    if (state.codeSent || state.countdownTimer) resetCodeState();
    elements.phoneInput.value = '';
    elements.clearPhone.hidden = true;
    setSignupExpanded(false);
    elements.phoneInput.focus();
    setFieldError('phone');
  });
  elements.phoneInput.addEventListener('blur', () => {
    if (elements.phoneInput.value && !validPhone()) setFieldError('phone', '请输入正确的11位手机号码');
  });
  elements.codeInput.addEventListener('blur', () => {
    if (elements.codeInput.value && !validCode()) {
      setFieldError('code', PAGE_CONFIG.mockRegistration && /^\d{6}$/.test(elements.codeInput.value) ? '演示验证码为 123456' : '验证码应为6位数字');
    }
  });
  elements.agreementInput.addEventListener('change', clearAgreementError);
  elements.codeButton.addEventListener('click', handleSendCode);
  elements.form.addEventListener('submit', handleSubmit);
  elements.stickyCta.addEventListener('click', handlePrimaryAction);
  elements.closingButton?.addEventListener('click', scrollToSignup);
}

function exposePrototypeState() {
  window.JIANDANPAI_PROTOTYPE = Object.freeze({
    config: PAGE_CONFIG,
    attribution: state.attribution,
    buildCodePayload,
    buildRegistrationPayload
  });
}

function init() {
  applyConfiguration();
  setSignupExpanded(false);
  initFormInteractions();
  initStickyCta();
  initResultsControls();
  initDialog();
  initPolicies();
  loadResults();
  exposePrototypeState();
}

init();
