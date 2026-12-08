/* Houston-only progressive enhancements. No providers, tags, or form fields added. */
(function () {
  'use strict';
  const config = window.HOUSTON_CONFIG || {};
  const accepted = new Set();
  const campaignKeys = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id'];
  let campaign = {};
  try {
    campaign = JSON.parse(sessionStorage.getItem('hop_campaign_v1') || '{}');
    if (!campaign || typeof campaign !== 'object' || Array.isArray(campaign)) campaign = {};
  } catch { campaign = {}; }
  const current = new URL(window.location.href);
  // A new tagged arrival replaces previous attribution instead of mixing campaigns.
  if (campaignKeys.some(key => current.searchParams.has(key))) {
    campaign = {};
    for (const key of campaignKeys) if (current.searchParams.has(key)) campaign[key] = current.searchParams.get(key);
    try { sessionStorage.setItem('hop_campaign_v1', JSON.stringify(campaign)); } catch { /* Navigation still works. */ }
  }

  function instrument(event, parameters) {
    try {
      // Choose ONE transport. Default is an inert dataLayer queue for future GTM setup.
      // Do not also configure GTM tags for these events when using direct gtag mode.
      if (config.leadTrackingTransport === 'gtag' && typeof window.gtag === 'function') {
        window.gtag('event', event, { ...parameters, transport_type: 'beacon' });
      } else {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'hop_' + event, ...parameters });
      }
    } catch { /* Analytics must never interfere with calling, navigation or forms. */ }
  }

  window.addEventListener('houston:lead-accepted', event => {
    const id = event.detail && event.detail.id;
    if (typeof id !== 'string' || !id || accepted.has(id)) return;
    const storageKey = 'hop_lead_tracked_v1:' + id;
    try { if (sessionStorage.getItem(storageKey)) return; } catch { /* In-memory dedupe remains. */ }
    accepted.add(id);
    try { sessionStorage.setItem(storageKey, '1'); } catch { /* Storage may be blocked. */ }
    // Never read or send form values, chat history, addresses, URLs with queries, or contact data.
    const details = { method: 'estimate_form', page_path: window.location.pathname };
    instrument('generate_lead', details);
    // Optional direct Ads destination supplied by the verified Houston account owner only.
    if (config.leadTrackingTransport === 'gtag' && typeof window.gtag === 'function' &&
        /^AW-\d+\/[A-Za-z0-9_-]+$/.test(config.googleAdsLeadSendTo || '')) {
      try { window.gtag('event', 'conversion', { send_to: config.googleAdsLeadSendTo, transaction_id: id, transport_type: 'beacon' }); } catch { /* Non-blocking. */ }
    }
  });

  // Select the relevant EXISTING option; the source form's fields/options remain intact.
  document.querySelectorAll('[data-estimate-service]').forEach(section => {
    const select = section.querySelector('select[name="Odor type"]');
    if (select && Array.from(select.options).some(option => option.value === section.dataset.estimateService)) {
      select.value = section.dataset.estimateService;
    }
  });

  // Carry the landing campaign across internal navigation without replacing existing parameters.
  // This also keeps the existing pageUrl payload useful to the unchanged estimate endpoint.
  document.addEventListener('click', event => {
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href && href.startsWith('tel:')) {
      instrument('phone_click', { placement: link.dataset.cta === 'sticky-call' ? 'mobile_bar' : 'page', page_path: window.location.pathname });
      return; // A phone click is NOT proof of a completed call and is not an Ads conversion.
    }
    let target;
    try { target = new URL(href, window.location.href); } catch { return; }
    if (target.origin !== window.location.origin) return;
    for (const key of campaignKeys) if (typeof campaign[key] === 'string' && !target.searchParams.has(key)) target.searchParams.set(key, campaign[key]);
    link.href = target.href;
    if (target.hash === '#estimate') {
      instrument('estimate_click', { placement: link.dataset.cta === 'sticky-estimate' ? 'mobile_bar' : 'page', page_path: window.location.pathname });
      // Native anchors work without JS; add accessible focus for same-page CTAs.
      if (target.pathname === window.location.pathname) {
        const formTarget = document.getElementById('estimate');
        if (formTarget) {
          formTarget.setAttribute('tabindex', '-1');
          requestAnimationFrame(() => formTarget.focus({ preventScroll: true }));
        }
      }
    }
  });

  const bar = document.querySelector('.mobile-lead-bar');
  if (!bar) return;
  const visibility = new Map();
  const updateBar = () => {
    const blocked = Array.from(visibility.values()).some(Boolean) ||
      !!document.querySelector('.nav-links.open, .chat-box.open') ||
      !!document.activeElement?.closest('form');
    bar.classList.toggle('is-obscured', blocked);
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => visibility.set(entry.target, entry.isIntersecting));
      updateBar();
    }, { rootMargin: '0px 0px -90px 0px' });
    document.querySelectorAll('.estimate-form, .site-footer').forEach(node => observer.observe(node));
  }
  document.addEventListener('focusin', updateBar);
  document.addEventListener('focusout', () => requestAnimationFrame(updateBar));
  if ('MutationObserver' in window) {
    const observer = new MutationObserver(updateBar);
    document.querySelectorAll('.nav-links, .chat-box').forEach(node => observer.observe(node, { attributes: true, attributeFilter: ['class'] }));
  }
  updateBar();
})();
