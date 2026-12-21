const crypto = require('crypto');

const PLAN_PRICES = {
  Basic: 4999,
  Standard: 9999,
  Premium: 19999
};

const ALLOWED_PLATFORMS = [
  'Instagram',
  'Facebook Messenger',
  'WhatsApp',
  'Multiple (Instagram, Messenger & WhatsApp)'
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanText(value, maxLen = 160) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function generateReferenceId() {
  return 'BC-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const scriptUrl = process.env.APPS_SCRIPT_URL;
  const scriptSecret = process.env.APPS_SCRIPT_SECRET;

  if (!scriptUrl || !scriptSecret) {
    return res.status(503).json({
      error: 'Google Sheets backend is not configured yet. Please set APPS_SCRIPT_URL and APPS_SCRIPT_SECRET in your Vercel project environment variables.'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Request body is required.' });
  }

  const fullName = cleanText(body.full_name, 100);
  const businessName = cleanText(body.business_name, 120);
  const email = cleanText(body.email, 160).toLowerCase();
  const businessPlatform = cleanText(body.business_platform, 80);
  const selectedPlan = cleanText(body.selected_plan, 20);
  const isTestSubmission = Boolean(body.is_test_submission);
  const paymentMode = body.payment_mode === 'sandbox_checkout' ? 'sandbox_checkout' : 'trial_sandbox';

  if (!fullName || fullName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!businessName || businessName.length < 2) {
    return res.status(400).json({ error: 'Please enter your business name.' });
  }
  if (!email || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!ALLOWED_PLATFORMS.includes(businessPlatform)) {
    return res.status(400).json({ error: 'Please select a valid business platform.' });
  }
  if (!Object.prototype.hasOwnProperty.call(PLAN_PRICES, selectedPlan)) {
    return res.status(400).json({ error: 'Please select Basic, Standard, or Premium.' });
  }

  const record = {
    reference_id: generateReferenceId(),
    full_name: fullName,
    business_name: businessName,
    email,
    business_platform: businessPlatform,
    selected_plan: selectedPlan,
    plan_price_pkr: PLAN_PRICES[selectedPlan],
    is_test_submission: isTestSubmission,
    payment_mode: paymentMode,
    utm_source: cleanText(body.utm_source, 100),
    utm_medium: cleanText(body.utm_medium, 100),
    utm_campaign: cleanText(body.utm_campaign, 120),
    utm_term: cleanText(body.utm_term, 100),
    utm_content: cleanText(body.utm_content, 100),
    landing_page: cleanText(body.landing_page, 180)
  };

  try {
    const gasRes = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'signup',
        secret: scriptSecret,
        data: record
      })
    });

    const result = await gasRes.json().catch(() => null);
    if (!result || typeof result !== 'object') {
      return res.status(502).json({
        error: 'Invalid response from Google Sheets Web App. Check APPS_SCRIPT_URL and deployment access ("Anyone").'
      });
    }

    if (!result.ok) {
      const status = Number(result.status) || 502;
      return res.status(status).json({
        error: result.error || 'Could not save your registration right now. Please try again.'
      });
    }

    const row = result.record || record;
    return res.status(201).json({
      success: true,
      reference_id: row.reference_id,
      selected_plan: row.selected_plan,
      plan_price_pkr: row.plan_price_pkr,
      is_test_submission: row.is_test_submission,
      payment_mode: row.payment_mode,
      created_at: row.created_at
    });
  } catch {
    return res.status(500).json({
      error: 'Unexpected server error while saving your registration. Please try again.'
    });
  }
};
