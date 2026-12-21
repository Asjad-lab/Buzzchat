(function initCommon() {
  // Sticky navbar shadow
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 12);
    }, { passive: true });
  }

  // Reveal-on-scroll animations
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Mobile drawer toggle
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // FAQ accordions
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.parentElement;
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  // Track plan link clicks (non-PII)
  document.querySelectorAll('[data-track-plan]').forEach((el) => {
    el.addEventListener('click', () => {
      if (typeof window.trackBuzzChatEvent === 'function') {
        window.trackBuzzChatEvent('select_plan', {
          plan: el.dataset.trackPlan,
          button_location: el.dataset.trackLoc || window.location.pathname
        });
      }
    });
  });

  // Toast helper
  window.showToast = function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  };

  // Newsletter / email marketing signup form (with explicit consent)
  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    let isSubmitting = false;
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const emailInput = document.getElementById('newsletterEmail');
      const consentInput = document.getElementById('newsletterConsent');
      const statusEl = document.getElementById('newsletterStatus');
      const submitBtn = document.getElementById('newsletterSubmit');

      const email = emailInput.value.trim().toLowerCase();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

      statusEl.className = 'form-feedback';
      if (!emailOk) {
        statusEl.textContent = 'Please enter a valid email address.';
        statusEl.classList.add('is-error');
        emailInput.focus();
        return;
      }
      if (!consentInput.checked) {
        statusEl.textContent = 'Please tick the consent box to receive BuzzChat updates.';
        statusEl.classList.add('is-error');
        consentInput.focus();
        return;
      }

      isSubmitting = true;
      submitBtn.disabled = true;
      const originalText = submitBtn.textContent;
      submitBtn.textContent = 'Subscribing...';
      statusEl.textContent = '';

      const utm = typeof window.getBuzzChatUtm === 'function' ? window.getBuzzChatUtm() : {};

      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            consent_given: true,
            utm_source: utm.utm_source || '',
            utm_medium: utm.utm_medium || '',
            utm_campaign: utm.utm_campaign || '',
            source_page: window.location.pathname
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Subscription failed. Please try again.');
        }

        statusEl.textContent = data.message || 'Subscribed! Thank you for joining BuzzChat updates.';
        statusEl.classList.add('is-success');
        newsletterForm.reset();

        if (typeof window.trackBuzzChatEvent === 'function') {
          window.trackBuzzChatEvent('newsletter_signup', {
            page: window.location.pathname
          });
        }
      } catch (err) {
        statusEl.textContent = err.message || 'Could not subscribe right now.';
        statusEl.classList.add('is-error');
      } finally {
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }
})();
