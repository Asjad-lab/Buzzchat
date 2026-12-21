(function initSignupPage() {
  const PLAN_DATA = {
    Basic: {
      name: 'Basic',
      price: 'Rs. 4,999/month',
      replies: '1,000 AI replies per month',
      comments: '500 comments processed per month',
      features: [
        'Instagram, Facebook Messenger & WhatsApp',
        'Unified inbox',
        'AI product and FAQ responses',
        'English, Urdu and Roman Urdu',
        'Human handoff'
      ]
    },
    Standard: {
      name: 'Standard',
      price: 'Rs. 9,999/month',
      replies: '3,000 AI replies per month',
      comments: '2,000 comments processed per month',
      features: [
        'All Basic features',
        'Chat-to-order functionality',
        'Dashboard',
        'Response-time and unanswered-message tracking'
      ]
    },
    Premium: {
      name: 'Premium',
      price: 'Rs. 19,999/month',
      replies: '10,000 AI replies per month',
      comments: '5,000 comments processed per month',
      features: [
        'All Standard features',
        'Higher usage capacity'
      ]
    }
  };

  const form = document.getElementById('signupForm');
  const planSelect = document.getElementById('selectedPlan');
  const paymentModeSelect = document.getElementById('paymentMode');
  const testModeCheckbox = document.getElementById('isTestSubmission');
  const feedbackEl = document.getElementById('signupFeedback');
  const successCard = document.getElementById('signupSuccessCard');
  const submitBtn = document.getElementById('signupSubmitBtn');
  const sandboxNoticeText = document.getElementById('sandboxNoticeText');
  const utmBadge = document.getElementById('utmDebugBadge');

  const sumPlanName = document.getElementById('sumPlanName');
  const sumPlanPrice = document.getElementById('sumPlanPrice');
  const sumReplies = document.getElementById('sumReplies');
  const sumComments = document.getElementById('sumComments');
  const sumFeatures = document.getElementById('sumFeatures');

  if (!form || !planSelect) return;

  // Pre-select plan from query string (?plan=Basic|Standard|Premium)
  const params = new URLSearchParams(window.location.search);
  const requestedPlan = (params.get('plan') || '').trim();
  const normalizedPlan = Object.keys(PLAN_DATA).find(
    (p) => p.toLowerCase() === requestedPlan.toLowerCase()
  );
  if (normalizedPlan) {
    planSelect.value = normalizedPlan;
  }

  function updateSummary() {
    const info = PLAN_DATA[planSelect.value] || PLAN_DATA.Standard;
    sumPlanName.textContent = info.name;
    sumPlanPrice.textContent = info.price;
    sumReplies.textContent = info.replies;
    sumComments.textContent = info.comments;
    sumFeatures.innerHTML = info.features.map((f) => `<li><span class="chk">&#10003;</span> ${f}</li>`).join('');

    if (paymentModeSelect && sandboxNoticeText) {
      if (paymentModeSelect.value === 'sandbox_checkout') {
        sandboxNoticeText.innerHTML = '<strong>Sandbox Checkout Mode:</strong> No real card details are collected and no payment is charged. This step simulates checkout for university project demonstration while saving your registration to the database.';
      } else {
        sandboxNoticeText.innerHTML = '<strong>Free Trial Mode:</strong> No credit card required. Your registration is saved persistently in our database via Vercel serverless API.';
      }
    }
  }

  planSelect.addEventListener('change', updateSummary);
  if (paymentModeSelect) paymentModeSelect.addEventListener('change', updateSummary);
  updateSummary();

  // Show captured UTM badge if present
  const utm = typeof window.getBuzzChatUtm === 'function' ? window.getBuzzChatUtm() : {};
  if (utmBadge && (utm.utm_source || utm.utm_campaign)) {
    utmBadge.classList.remove('hidden');
    utmBadge.textContent = `Campaign tracked: ${[utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean).join(' / ')}`;
  }

  let isSubmitting = false;

  function setError(message) {
    feedbackEl.className = 'form-feedback is-error';
    feedbackEl.textContent = message;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    feedbackEl.className = 'form-feedback';
    feedbackEl.textContent = '';

    const fullName = document.getElementById('fullName').value.trim();
    const businessName = document.getElementById('businessName').value.trim();
    const email = document.getElementById('email').value.trim().toLowerCase();
    const businessPlatform = document.getElementById('businessPlatform').value;
    const selectedPlan = planSelect.value;
    const isTestSubmission = testModeCheckbox ? testModeCheckbox.checked : false;
    const paymentMode = paymentModeSelect ? paymentModeSelect.value : 'trial_sandbox';

    if (fullName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      document.getElementById('fullName').focus();
      return;
    }
    if (businessName.length < 2) {
      setError('Please enter your business name (at least 2 characters).');
      document.getElementById('businessName').focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError('Please enter a valid email address (for example: name@example.com).');
      document.getElementById('email').focus();
      return;
    }
    if (!businessPlatform) {
      setError('Please select your primary business platform.');
      document.getElementById('businessPlatform').focus();
      return;
    }

    isSubmitting = true;
    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = 'Submitting registration...';

    const payload = {
      full_name: fullName,
      business_name: businessName,
      email,
      business_platform: businessPlatform,
      selected_plan: selectedPlan,
      is_test_submission: isTestSubmission,
      payment_mode: paymentMode,
      utm_source: utm.utm_source || '',
      utm_medium: utm.utm_medium || '',
      utm_campaign: utm.utm_campaign || '',
      utm_term: utm.utm_term || '',
      utm_content: utm.utm_content || '',
      landing_page: utm.landing_page || window.location.pathname
    };

    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Registration could not be completed. Please try again.');
      }

      // Show success ONLY after server confirms persistence
      form.classList.add('hidden');
      successCard.classList.remove('hidden');
      document.getElementById('successRef').textContent = data.reference_id || 'CONFIRMED';
      document.getElementById('successPlan').textContent = `${data.selected_plan} — Rs. ${Number(data.plan_price_pkr || 0).toLocaleString('en-PK')}/month`;
      document.getElementById('successMode').textContent = data.payment_mode === 'sandbox_checkout'
        ? 'Sandbox Checkout (simulated — no card charged)'
        : 'Free Trial Registration (no card required)';
      document.getElementById('successTestBadge').textContent = data.is_test_submission
        ? 'Marked as Test / Demo Submission'
        : 'Standard Registration';

      // Track non-PII conversion event in GA4
      if (typeof window.trackBuzzChatEvent === 'function') {
        window.trackBuzzChatEvent('signup_conversion', {
          plan: data.selected_plan,
          platform: businessPlatform,
          payment_mode: data.payment_mode,
          is_test: data.is_test_submission
        });
      }

      if (window.showToast) window.showToast('Registration saved successfully!');
      successCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      setError(err.message || 'Network error. Please check your connection and try again.');
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
})();
