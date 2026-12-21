const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanText(value, maxLen = 160) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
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

  const email = cleanText(body.email, 160).toLowerCase();
  const consentGiven = body.consent_given === true;

  if (!email || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!consentGiven) {
    return res.status(400).json({ error: 'Please confirm your consent to receive product updates.' });
  }

  const record = {
    email,
    consent_given: true,
    utm_source: cleanText(body.utm_source, 100),
    utm_medium: cleanText(body.utm_medium, 100),
    utm_campaign: cleanText(body.utm_campaign, 120),
    source_page: cleanText(body.source_page, 120)
  };

  try {
    const gasRes = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'newsletter',
        secret: scriptSecret,
        data: record
      })
    });

    const result = await gasRes.json().catch(() => null);
    if (!result || typeof result !== 'object') {
      return res.status(502).json({
        error: 'Invalid response from Google Sheets Web App. Check APPS_SCRIPT_URL and deployment access.'
      });
    }

    if (!result.ok) {
      const status = Number(result.status) || 502;
      return res.status(status).json({
        error: result.error || 'Could not save your subscription right now. Please try again.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'You are subscribed! We will only send product tips and BuzzChat updates.'
    });
  } catch {
    return res.status(500).json({ error: 'Unexpected server error while subscribing. Please try again.' });
  }
};
