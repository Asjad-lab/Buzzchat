(function initHome() {
  // Language toggle (EN / Roman Urdu)
  const langEn = document.getElementById('langEn');
  const langUr = document.getElementById('langUr');
  const heroBadge = document.getElementById('heroBadge');
  const heroTitle = document.getElementById('heroTitle');
  const heroSub = document.getElementById('heroSub');

  if (langEn && langUr && heroBadge && heroTitle && heroSub) {
    langEn.addEventListener('click', () => {
      langEn.classList.add('active');
      langUr.classList.remove('active');
      heroBadge.textContent = 'For WhatsApp, Instagram & Facebook Messenger sellers in Pakistan';
      heroTitle.innerHTML = 'Your buyers asked.<br />BuzzChat <span class="hl">already replied.</span>';
      heroSub.textContent = 'Every comment and every message answered from your own price list, in English, Urdu or Roman Urdu. Real conversations go to your team.';
    });

    langUr.addEventListener('click', () => {
      langUr.classList.add('active');
      langEn.classList.remove('active');
      heroBadge.textContent = 'Pakistani sellers ke liye — WhatsApp, Instagram aur Messenger';
      heroTitle.innerHTML = 'Customer ne poocha.<br />BuzzChat ne <span class="hl">jawab de diya.</span>';
      heroSub.textContent = 'Har comment aur har message ka jawab aap ki apni price list se — English, Urdu ya Roman Urdu mein. Complaints seedhi aap ki team ko.';
    });
  }

  // Interactive Dashboard Preview (Simulated SaaS Demo)
  const threads = [
    {
      id: 't1',
      user: 'aiman_k',
      channel: 'WhatsApp',
      preview: 'Delivery Lahore mein kitne din?',
      tag: 'DM',
      tagClass: 'tag-lilac',
      source: 'ANSWERED FROM: DELIVERY POLICY',
      draft: 'Lahore mein delivery 2-3 din, cash on delivery available hai. Order confirm karna hai?',
      status: 'pending'
    },
    {
      id: 't2',
      user: 'sana.styles',
      channel: 'Instagram',
      preview: 'Price? Colour blue mein hai?',
      tag: 'Comment',
      tagClass: 'tag-yellow',
      source: 'ANSWERED FROM: PRICE LIST',
      draft: 'Ji, blue colour available hai. Price Rs. 3,200. DM mein details bhej dun?',
      status: 'pending'
    },
    {
      id: 't3',
      user: 'bilal_r',
      channel: 'Messenger',
      preview: 'Mera order kharab aya tha...',
      tag: 'Needs you',
      tagClass: 'tag-coral',
      source: 'HANDOFF RECOMMENDED',
      draft: 'Maazrat! Hamari team abhi aap se rabta kar rahi hai.',
      status: 'pending'
    }
  ];

  let activeFilter = 'all';
  let activeId = 't1';
  let unanswered = 3;
  let handoffs = 7;

  const threadListEl = document.getElementById('threadList');
  const threadDetailEl = document.getElementById('threadDetail');
  const unansweredEl = document.getElementById('unansweredCount');
  const waitingBadgeEl = document.getElementById('waitingBadge');
  const handoffEl = document.getElementById('handoffCount');

  function renderInbox() {
    if (!threadListEl || !threadDetailEl) return;

    const filtered = activeFilter === 'all'
      ? threads
      : threads.filter((t) => t.channel === activeFilter);

    if (!filtered.some((t) => t.id === activeId) && filtered.length) {
      activeId = filtered[0].id;
    }

    threadListEl.innerHTML = filtered.map((t) => `
      <div class="thread-row ${t.id === activeId ? 'active' : ''}" data-id="${t.id}" role="button" tabindex="0">
        <div>
          <div style="font-size:13px;font-weight:700;">${t.user} <span style="font-weight:400;color:#6E688A;">&middot; ${t.channel}</span></div>
          <div style="font-size:12px;color:#463F66;">${t.preview}</div>
        </div>
        <span class="tag-pill ${t.status === 'sent' ? 'tag-green' : t.tagClass}">
          ${t.status === 'sent' ? 'Sent' : t.status === 'handed' ? 'Handed' : t.tag}
        </span>
      </div>
    `).join('');

    threadListEl.querySelectorAll('.thread-row').forEach((row) => {
      const selectRow = () => {
        activeId = row.dataset.id;
        renderInbox();
      };
      row.addEventListener('click', selectRow);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectRow();
        }
      });
    });

    const current = threads.find((t) => t.id === activeId) || threads[0];
    threadDetailEl.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
          <div>
            <div style="font-weight:700;font-size:15px;">${current.user} &middot; ${current.channel}</div>
            <div style="font-size:12px;color:#6E688A;">Unified Inbox Thread (Simulated)</div>
          </div>
          <span class="tag-pill ${current.status === 'sent' ? 'tag-green' : current.tagClass}">
            ${current.status === 'sent' ? 'Sent' : current.status === 'handed' ? 'Handed to team' : current.tag}
          </span>
        </div>
        <div class="msg-in">${current.preview}</div>
      </div>
      <div class="draft-card">
        <div class="draft-source">${current.source}</div>
        <div style="font-size:13.5px;line-height:1.45;">${current.draft}</div>
        <div class="draft-actions">
          <button type="button" class="btn-xs-primary" id="approveBtn">Approve &amp; send</button>
          <button type="button" class="btn-xs-coral" id="handoffBtn">Hand to team</button>
        </div>
      </div>
    `;

    const approveBtn = document.getElementById('approveBtn');
    const handoffBtn = document.getElementById('handoffBtn');

    if (approveBtn) {
      approveBtn.addEventListener('click', () => {
        if (current.status === 'pending') {
          current.status = 'sent';
          unanswered = Math.max(0, unanswered - 1);
          unansweredEl.textContent = String(unanswered);
          waitingBadgeEl.textContent = String(unanswered);
          if (window.showToast) window.showToast(`Simulated reply sent to ${current.user} on ${current.channel}`);
          renderInbox();
        }
      });
    }

    if (handoffBtn) {
      handoffBtn.addEventListener('click', () => {
        if (current.status === 'pending') {
          current.status = 'handed';
          handoffs += 1;
          unanswered = Math.max(0, unanswered - 1);
          handoffEl.textContent = String(handoffs);
          unansweredEl.textContent = String(unanswered);
          waitingBadgeEl.textContent = String(unanswered);
          if (window.showToast) window.showToast(`Simulated handoff for ${current.user} to human team`);
          renderInbox();
        }
      });
    }
  }

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderInbox();
    });
  });

  renderInbox();

  // Demo walkthrough modal
  const demoModal = document.getElementById('demoModal');
  const openDemoBtn = document.getElementById('openDemoBtn');
  const closeDemoModal = document.getElementById('closeDemoModal');

  if (demoModal && openDemoBtn && closeDemoModal) {
    openDemoBtn.addEventListener('click', () => demoModal.classList.add('open'));
    closeDemoModal.addEventListener('click', () => demoModal.classList.remove('open'));
    demoModal.addEventListener('click', (e) => {
      if (e.target === demoModal) demoModal.classList.remove('open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') demoModal.classList.remove('open');
    });
  }
})();
