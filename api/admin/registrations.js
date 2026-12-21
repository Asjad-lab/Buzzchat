const crypto = require('crypto');

function safeEquals(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  const scriptUrl = process.env.APPS_SCRIPT_URL;
  const scriptSecret = process.env.APPS_SCRIPT_SECRET;

  if (!adminPassword || !scriptUrl || !scriptSecret) {
    return res.status(503).json({
      error: 'Admin API is not configured. Set ADMIN_PASSWORD, APPS_SCRIPT_URL, and APPS_SCRIPT_SECRET in Vercel.'
    });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token || !safeEquals(token, adminPassword)) {
    return res.status(401).json({ error: 'Unauthorized. Invalid admin password.' });
  }

  try {
    const url = new URL(scriptUrl);
    url.searchParams.set('action', 'list');
    url.searchParams.set('secret', scriptSecret);

    const gasRes = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow'
    });

    const result = await gasRes.json().catch(() => null);
    if (!result || !result.ok) {
      return res.status(502).json({
        error: (result && result.error) || 'Failed to fetch records from Google Sheets.'
      });
    }

    return res.status(200).json({
      registrations: Array.isArray(result.registrations) ? result.registrations : [],
      subscribers: Array.isArray(result.subscribers) ? result.subscribers : []
    });
  } catch {
    return res.status(500).json({ error: 'Unexpected error while loading admin records.' });
  }
};
