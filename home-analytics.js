(() => {
  'use strict';

  const events = ['pointerdown', 'keydown', 'scroll'];
  let started = false;
  let fallback;

  function loadScript(url) {
    const script = document.createElement('script');
    script.async = true;
    script.fetchPriority = 'low';
    script.src = url;
    document.head.append(script);
  }

  function loadAnalytics() {
    if (started) return;
    started = true;
    window.clearTimeout(fallback);
    for (const event of events) window.removeEventListener(event, loadAnalytics);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-Y8M6Q89EPR');
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

    loadScript('https://www.googletagmanager.com/gtag/js?id=G-Y8M6Q89EPR');
    loadScript('https://www.googletagmanager.com/gtm.js?id=GTM-W67HQBMS');
  }

  for (const event of events) window.addEventListener(event, loadAnalytics, { passive: true });
  fallback = window.setTimeout(loadAnalytics, 8000);
})();
