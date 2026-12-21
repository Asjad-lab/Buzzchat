/**
 * BuzzChat — Google Sheets Backend (Apps Script Web App)
 *
 * SETUP:
 * 1. Open a new Google Sheet (e.g., "BuzzChat Database").
 * 2. Go to Extensions -> Apps Script.
 * 3. Delete any default code, paste this entire file, and replace
 *    CHANGE_ME_TO_A_STRONG_SECRET with the exact same value you set
 *    as APPS_SCRIPT_SECRET in Vercel Environment Variables.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL (ends in /exec) and set it as APPS_SCRIPT_URL in Vercel.
 */

const SHARED_SECRET = 'CHANGE_ME_TO_A_STRONG_SECRET';

const REG_SHEET = 'Registrations';
const SUB_SHEET = 'Subscribers';

const REG_HEADERS = [
  'reference_id',
  'full_name',
  'business_name',
  'email',
  'business_platform',
  'selected_plan',
  'plan_price_pkr',
  'is_test_submission',
  'payment_mode',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'landing_page',
  'created_at'
];

const SUB_HEADERS = [
  'email',
  'consent_given',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'source_page',
  'created_at'
];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function sheetToObjects(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values.map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) {
      obj[h] = row[i];
    });
    if (typeof obj.is_test_submission === 'string') {
      obj.is_test_submission = obj.is_test_submission.toLowerCase() === 'true';
    }
    if (typeof obj.consent_given === 'string') {
      obj.consent_given = obj.consent_given.toLowerCase() === 'true';
    }
    return obj;
  }).reverse();
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.secret !== SHARED_SECRET) {
    return jsonResponse({ ok: false, status: 401, error: 'Unauthorized Apps Script request.' });
  }

  if (params.action === 'list') {
    const regSheet = getOrCreateSheet(REG_SHEET, REG_HEADERS);
    const subSheet = getOrCreateSheet(SUB_SHEET, SUB_HEADERS);
    return jsonResponse({
      ok: true,
      status: 200,
      registrations: sheetToObjects(regSheet, REG_HEADERS),
      subscribers: sheetToObjects(subSheet, SUB_HEADERS)
    });
  }

  return jsonResponse({ ok: false, status: 400, error: 'Unknown action.' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.secret !== SHARED_SECRET) {
      return jsonResponse({ ok: false, status: 401, error: 'Unauthorized Apps Script request.' });
    }

    const action = body.action;
    const data = body.data || {};
    const nowIso = new Date().toISOString();

    if (action === 'signup') {
      const sheet = getOrCreateSheet(REG_SHEET, REG_HEADERS);
      const email = String(data.email || '').trim().toLowerCase();
      const plan = String(data.selected_plan || '').trim();

      // Check duplicate email + plan
      const existing = sheetToObjects(sheet, REG_HEADERS);
      const isDuplicate = existing.some(function (row) {
        return String(row.email || '').trim().toLowerCase() === email &&
               String(row.selected_plan || '').trim() === plan;
      });
      if (isDuplicate) {
        return jsonResponse({
          ok: false,
          status: 409,
          error: 'A registration for ' + email + ' on the ' + plan + ' plan already exists.'
        });
      }

      const rowObj = {
        reference_id: data.reference_id || '',
        full_name: data.full_name || '',
        business_name: data.business_name || '',
        email: email,
        business_platform: data.business_platform || '',
        selected_plan: plan,
        plan_price_pkr: Number(data.plan_price_pkr || 0),
        is_test_submission: Boolean(data.is_test_submission),
        payment_mode: data.payment_mode || 'trial_sandbox',
        utm_source: data.utm_source || '',
        utm_medium: data.utm_medium || '',
        utm_campaign: data.utm_campaign || '',
        utm_term: data.utm_term || '',
        utm_content: data.utm_content || '',
        landing_page: data.landing_page || '',
        created_at: nowIso
      };

      sheet.appendRow(REG_HEADERS.map(function (h) { return rowObj[h]; }));
      return jsonResponse({ ok: true, status: 201, record: rowObj });
    }

    if (action === 'newsletter') {
      const sheet = getOrCreateSheet(SUB_SHEET, SUB_HEADERS);
      const email = String(data.email || '').trim().toLowerCase();

      const existing = sheetToObjects(sheet, SUB_HEADERS);
      const isDuplicate = existing.some(function (row) {
        return String(row.email || '').trim().toLowerCase() === email;
      });
      if (isDuplicate) {
        return jsonResponse({
          ok: false,
          status: 409,
          error: 'This email is already subscribed to BuzzChat updates.'
        });
      }

      const rowObj = {
        email: email,
        consent_given: true,
        utm_source: data.utm_source || '',
        utm_medium: data.utm_medium || '',
        utm_campaign: data.utm_campaign || '',
        source_page: data.source_page || '',
        created_at: nowIso
      };

      sheet.appendRow(SUB_HEADERS.map(function (h) { return rowObj[h]; }));
      return jsonResponse({ ok: true, status: 201, record: rowObj });
    }

    return jsonResponse({ ok: false, status: 400, error: 'Unknown action.' });
  } catch (err) {
    return jsonResponse({ ok: false, status: 500, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}
