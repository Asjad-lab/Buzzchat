/**
 * BuzzChat Analytics & UTM Attribution Helper
 *
 * Replace 'G-XXXXXXXXXX' below with your real Google Analytics 4 Measurement ID
 * from Google Analytics -> Admin -> Data Streams -> Web Stream.
 *
 * PRIVACY RULE: Never pass PII (name, email, phone, business name) to trackEvent().
 */
window.BUZZCHAT_GA4_ID = 'G-ZG17PVRDQ9';

(function initBuzzChatAnalytics() {
  const UTM_KEY = 'buzzchat_utm_params';
  const TRACKED_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  function captureUtmParams() {
    const params = new URLSearchParams(window.location.search);
    const found = {};
    let hasAny = false;

    TRACKED_PARAMS.forEach((key) => {
      const value = params.get(key);
      if (value) {
        found[key] = value.trim().slice(0, 120);
        hasAny = true;
      }
    });

    if (hasAny) {
      found.landing_page = window.location.pathname;
      try {
        sessionStorage.setItem(UTM_KEY, JSON.stringify(found));
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
    }
  }

  window.getBuzzChatUtm = function getBuzzChatUtm() {
    try {
      const raw = sessionStorage.getItem(UTM_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  captureUtmParams();

  // Load GA4 only when a real Measurement ID has been configured
  const gaId = window.BUZZCHAT_GA4_ID;
  const isConfigured = gaId && gaId !== 'G-XXXXXXXXXX' && /^G-[A-Z0-9]+$/i.test(gaId);

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;

  if (isConfigured) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);
    gtag('js', new Date());
    gtag('config', gaId, { anonymize_ip: true });
  }

  /**
   * Sends a non-PII custom event to GA4.
   * Allowed properties: plan, platform, payment_mode, is_test, page, button_location
   */
  window.trackBuzzChatEvent = function trackBuzzChatEvent(eventName, nonPiiParams) {
    const safeParams = {};
    const allowList = ['plan', 'platform', 'payment_mode', 'is_test', 'page', 'button_location', 'channel'];

    if (nonPiiParams && typeof nonPiiParams === 'object') {
      allowList.forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(nonPiiParams, key)) {
          safeParams[key] = nonPiiParams[key];
        }
      });
    }

    if (isConfigured && typeof window.gtag === 'function') {
      window.gtag('event', eventName, safeParams);
    }
  };
})();
