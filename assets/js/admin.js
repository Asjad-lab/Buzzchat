(function initAdminDashboard() {
  const loginSection = document.getElementById('adminLoginSection');
  const dashSection = document.getElementById('adminDashSection');
  const loginForm = document.getElementById('adminLoginForm');
  const loginFeedback = document.getElementById('adminLoginFeedback');
  const passwordInput = document.getElementById('adminPassword');
  const refreshBtn = document.getElementById('refreshBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const exportBtn = document.getElementById('exportCsvBtn');
  const searchInput = document.getElementById('searchInput');
  const planFilter = document.getElementById('planFilter');
  const typeFilter = document.getElementById('typeFilter');

  const regBody = document.getElementById('registrationsBody');
  const subBody = document.getElementById('subscribersBody');

  if (!loginForm || !dashSection) return;

  let currentToken = '';
  let allRegistrations = [];
  let allSubscribers = [];

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function getFilteredRegistrations() {
    const q = (searchInput.value || '').trim().toLowerCase();
    const plan = planFilter.value;
    const type = typeFilter.value;

    return allRegistrations.filter((r) => {
      if (plan !== 'all' && r.selected_plan !== plan) return false;
      if (type === 'test' && !r.is_test_submission) return false;
      if (type === 'live' && r.is_test_submission) return false;
      if (!q) return true;
      return [r.reference_id, r.full_name, r.business_name, r.email, r.business_platform, r.utm_campaign]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }

  function renderTables() {
    const filtered = getFilteredRegistrations();

    document.getElementById('statTotal').textContent = String(allRegistrations.length);
    document.getElementById('statTest').textContent = String(allRegistrations.filter((r) => r.is_test_submission).length);
    document.getElementById('statStandard').textContent = String(allRegistrations.filter((r) => r.selected_plan === 'Standard').length);
    document.getElementById('statSubs').textContent = String(allSubscribers.length);

    if (!filtered.length) {
      regBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6E688A;padding:24px;">No registrations match your filter yet.</td></tr>';
    } else {
      regBody.innerHTML = filtered.map((r) => `
        <tr>
          <td><strong>${escapeHtml(r.reference_id)}</strong></td>
          <td>${escapeHtml(r.full_name)}<br /><span style="font-size:12px;color:#6E688A;">${escapeHtml(r.email)}</span></td>
          <td>${escapeHtml(r.business_name)}<br /><span style="font-size:12px;color:#6E688A;">${escapeHtml(r.business_platform)}</span></td>
          <td><strong>${escapeHtml(r.selected_plan)}</strong><br /><span style="font-size:12px;color:#6E688A;">Rs. ${Number(r.plan_price_pkr || 0).toLocaleString('en-PK')}</span></td>
          <td>
            <span class="tag-pill ${r.is_test_submission ? 'tag-yellow' : 'tag-green'}">
              ${r.is_test_submission ? 'Test Demo' : 'Standard'}
            </span>
          </td>
          <td style="font-size:12.5px;color:#463F66;">
            ${r.utm_source || r.utm_campaign ? escapeHtml([r.utm_source, r.utm_medium, r.utm_campaign].filter(Boolean).join(' / ')) : 'Direct'}
          </td>
          <td style="font-size:12.5px;white-space:nowrap;">${escapeHtml(formatDate(r.created_at))}</td>
        </tr>
      `).join('');
    }

    if (!allSubscribers.length) {
      subBody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#6E688A;padding:24px;">No email subscribers yet.</td></tr>';
    } else {
      subBody.innerHTML = allSubscribers.map((s) => `
        <tr>
          <td><strong>${escapeHtml(s.email)}</strong></td>
          <td><span class="tag-pill tag-green">${s.consent_given ? 'Yes' : 'No'}</span></td>
          <td style="font-size:12.5px;color:#463F66;">
            ${s.utm_source || s.utm_campaign ? escapeHtml([s.utm_source, s.utm_medium, s.utm_campaign].filter(Boolean).join(' / ')) : 'Direct'}
          </td>
          <td style="font-size:12.5px;white-space:nowrap;">${escapeHtml(formatDate(s.created_at))}</td>
        </tr>
      `).join('');
    }
  }

  async function loadData(token) {
    const res = await fetch('/api/admin/registrations', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Could not load admin records.');
    }
    allRegistrations = data.registrations || [];
    allSubscribers = data.subscribers || [];
    renderTables();
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginFeedback.className = 'form-feedback';
    loginFeedback.textContent = '';

    const token = passwordInput.value.trim();
    if (!token) {
      loginFeedback.className = 'form-feedback is-error';
      loginFeedback.textContent = 'Please enter your admin password.';
      return;
    }

    try {
      await loadData(token);
      currentToken = token;
      loginSection.classList.add('hidden');
      dashSection.classList.remove('hidden');
      passwordInput.value = '';
    } catch (err) {
      loginFeedback.className = 'form-feedback is-error';
      loginFeedback.textContent = err.message || 'Sign-in failed.';
    }
  });

  refreshBtn.addEventListener('click', async () => {
    try {
      await loadData(currentToken);
      if (window.showToast) window.showToast('Dashboard refreshed.');
    } catch (err) {
      if (window.showToast) window.showToast(err.message);
    }
  });

  logoutBtn.addEventListener('click', () => {
    currentToken = '';
    allRegistrations = [];
    allSubscribers = [];
    dashSection.classList.add('hidden');
    loginSection.classList.remove('hidden');
  });

  [searchInput, planFilter, typeFilter].forEach((el) => {
    el.addEventListener('input', renderTables);
    el.addEventListener('change', renderTables);
  });

  exportBtn.addEventListener('click', () => {
    const rows = getFilteredRegistrations();
    if (!rows.length) return;
    const headers = ['reference_id', 'full_name', 'business_name', 'email', 'business_platform', 'selected_plan', 'plan_price_pkr', 'is_test_submission', 'payment_mode', 'utm_source', 'utm_medium', 'utm_campaign', 'created_at'];
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buzzchat-registrations.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
})();
