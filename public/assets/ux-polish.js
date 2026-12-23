/* ==========================================================================
   SmartSpend — Lightweight UX Polish & Keyboard Shortcuts
   Non-invasive runtime enhancements layered cleanly over the React SPA.
   ========================================================================== */
(function () {
  'use strict';

  let modalEl = null;

  function isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      el.isContentEditable
    );
  }

  function closeShortcutsModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  function openConfirmDeleteCardModal(deleteBtn) {
    closeShortcutsModal();

    const card = deleteBtn.closest('.ss-real-card') || deleteBtn.closest('.rounded-2xl');
    const bankName =
      (card && card.querySelector('h4') && card.querySelector('h4').textContent.trim()) ||
      (deleteBtn.getAttribute('aria-label') || '').replace(/^Remove\s+/i, '') ||
      'this bank card';
    const cardNumber =
      (card && card.querySelector('.font-mono') && card.querySelector('.font-mono').textContent.trim()) ||
      '';
    const balanceEl =
      card && card.querySelector('.text-emerald-600, .dark\\:text-emerald-400');
    const balanceText = balanceEl ? balanceEl.textContent.trim() : '';

    const backdrop = document.createElement('div');
    backdrop.className = 'ss-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Confirm bank card removal');

    backdrop.innerHTML = `
      <div class="ss-modal-card" style="max-width:25rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.65rem;">
          <h2 style="font-family:var(--font-display);font-size:1.15rem;font-weight:600;margin:0;">Remove Bank Card?</h2>
          <button type="button" data-ss-cancel style="background:transparent;border:none;color:var(--text-muted);cursor:pointer;font-size:1.15rem;line-height:1;padding:0.25rem;">&times;</button>
        </div>
        <p style="font-size:0.84rem;color:var(--text-muted);line-height:1.5;margin:0 0 0.85rem;">
          Are you sure you want to remove <strong style="color:var(--text-main);">${bankName}</strong>${cardNumber ? ` (<span style="font-family:var(--font-mono);font-size:0.78rem;">${cardNumber}</span>)` : ''}?
        </p>
        ${balanceText ? `
        <div style="padding:0.6rem 0.75rem;border-radius:0.55rem;background:var(--surface-card-subtle);border:1px solid var(--border-subtle);font-size:0.78rem;color:var(--text-muted);margin-bottom:1rem;display:flex;justify-content:space-between;align-items:center;">
          <span>Card Balance (deducted from Total Balance)</span>
          <strong style="color:var(--text-main);font-variant-numeric:tabular-nums;">${balanceText}</strong>
        </div>` : ''}
        <div style="display:flex;justify-content:flex-end;gap:0.6rem;">
          <button type="button" data-ss-cancel style="padding:0.5rem 0.95rem;border-radius:0.55rem;font-size:0.82rem;font-weight:600;background:var(--surface-card-subtle);color:var(--text-main);border:1px solid var(--border-strong);cursor:pointer;">Cancel</button>
          <button type="button" data-ss-confirm style="padding:0.5rem 1rem;border-radius:0.55rem;font-size:0.82rem;font-weight:600;background:#c0392b;color:#ffffff;border:none;cursor:pointer;">Remove Card</button>
        </div>
      </div>
    `;

    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop || ev.target.closest('[data-ss-cancel]')) {
        closeShortcutsModal();
        return;
      }
      if (ev.target.closest('[data-ss-confirm]')) {
        closeShortcutsModal();
        deleteBtn.dataset.ssConfirmedDelete = '1';
        deleteBtn.click();
        setTimeout(enhanceMultiJobSalaries, 140);
      }
    });

    document.body.appendChild(backdrop);
    modalEl = backdrop;
  }

  // Capture-phase validation intercept for Bank Card deletion
  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target && e.target.closest && e.target.closest('button[aria-label^="Remove "]');
      if (!btn) return;
      const inBankCard = btn.closest('.ss-real-card') || btn.closest('.rounded-2xl');
      if (!inBankCard || !inBankCard.querySelector('.font-mono')) return;

      if (btn.dataset.ssConfirmedDelete === '1') {
        delete btn.dataset.ssConfirmedDelete;
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      openConfirmDeleteCardModal(btn);
    },
    true
  );

  function openShortcutsModal() {
    if (modalEl) {
      closeShortcutsModal();
      return;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'ss-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Keyboard shortcuts');

    backdrop.innerHTML = `
      <div class="ss-modal-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.85rem;">
          <h2 style="font-family:var(--font-display);font-size:1.15rem;font-weight:600;margin:0;">Keyboard Shortcuts</h2>
          <button type="button" data-ss-close style="background:transparent;border:none;color:var(--text-muted);cursor:pointer;font-size:1.1rem;line-height:1;padding:0.25rem;">&times;</button>
        </div>
        <div>
          <div class="ss-modal-row"><span>Quick add transaction</span><span class="ss-kbd">N</span></div>
          <div class="ss-modal-row"><span>Focus search</span><span class="ss-kbd">/</span></div>
          <div class="ss-modal-row"><span>Switch navigation tab</span><span><span class="ss-kbd">1</span> – <span class="ss-kbd">8</span></span></div>
          <div class="ss-modal-row"><span>Toggle light / dark theme</span><span class="ss-kbd">D</span></div>
          <div class="ss-modal-row"><span>Toggle this guide</span><span class="ss-kbd">?</span></div>
          <div class="ss-modal-row"><span>Close dialog</span><span class="ss-kbd">Esc</span></div>
        </div>
      </div>
    `;

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-ss-close]')) {
        closeShortcutsModal();
      }
    });

    document.body.appendChild(backdrop);
    modalEl = backdrop;
  }

  function clickPrimaryAddButton() {
    const buttons = Array.from(document.querySelectorAll('button'));
    const target = buttons.find((btn) =>
      /^(add transaction|quick add)$/i.test((btn.textContent || '').trim())
    );
    if (target) {
      target.click();
      return true;
    }
    return false;
  }

  function toggleThemeButton() {
    const aside = document.querySelector('aside');
    if (!aside) return;
    const buttons = Array.from(aside.querySelectorAll('button')).filter(
      (b) => !b.hasAttribute('data-ss-shortcuts-btn')
    );
    const themeBtn = buttons.find((b) =>
      /theme|dark|light|mode/i.test(
        `${b.getAttribute('aria-label') || ''} ${b.getAttribute('title') || ''} ${b.parentElement ? b.parentElement.textContent : ''}`
      )
    );
    if (themeBtn) themeBtn.click();
  }

  function focusSearchInput() {
    const search = document.querySelector(
      'main input[type="search"], main input[placeholder*="Search" i]'
    );
    if (search) {
      search.focus();
      search.select();
      return true;
    }
    return false;
  }

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === 'Escape' && modalEl) {
      e.preventDefault();
      closeShortcutsModal();
      return;
    }

    if (isTypingTarget(document.activeElement)) return;

    if (e.key === '?') {
      e.preventDefault();
      openShortcutsModal();
      return;
    }

    if (e.key === '/') {
      if (focusSearchInput()) e.preventDefault();
      return;
    }

    if (e.key.toLowerCase() === 'n') {
      if (clickPrimaryAddButton()) e.preventDefault();
      return;
    }

    if (e.key.toLowerCase() === 'd') {
      e.preventDefault();
      toggleThemeButton();
      return;
    }

    if (/^[1-8]$/.test(e.key)) {
      const links = document.querySelectorAll('aside nav a');
      const idx = Number(e.key) - 1;
      if (links[idx]) {
        e.preventDefault();
        links[idx].click();
      }
    }
  });

  function applyDomPolish() {
    // 1. Inject subtle Keyboard Shortcuts trigger in sidebar footer
    const aside = document.querySelector('aside');
    if (aside && !aside.querySelector('[data-ss-shortcuts-btn]')) {
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'ss-shortcut-trigger';
      trigger.setAttribute('data-ss-shortcuts-btn', 'true');
      trigger.innerHTML = '<span>Keyboard shortcuts</span><span class="ss-kbd">?</span>';
      trigger.addEventListener('click', openShortcutsModal);
      aside.appendChild(trigger);
    }

    // 2. Clean redundant "EGP 0.00 EGP" display on Hero balance card
    const heroCard = document.querySelector('main .rounded-3xl.bg-brand-gradient');
    if (heroCard) {
      const spans = heroCard.querySelectorAll('span');
      spans.forEach((sp) => {
        if (
          sp.textContent &&
          sp.textContent.trim() === 'EGP' &&
          sp.previousElementSibling &&
          /^\s*EGP\b/.test(sp.previousElementSibling.textContent || '')
        ) {
          sp.style.display = 'none';
        }
      });
    }

    // 3. Fix "$" prefix on all EGP currency inputs (Budgets, Goals, Profile, Bank Accounts)
    const allInputs = document.querySelectorAll('main input, [role="dialog"] input');
    allInputs.forEach((input) => {
      const wrapper = input.parentElement;
      if (!wrapper) return;
      const prefix = Array.from(wrapper.children).find(
        (el) => el.tagName === 'SPAN' && (el.textContent || '').trim() === '$'
      );
      if (prefix) {
        prefix.textContent = 'EGP';
        prefix.style.fontSize = '0.7rem';
        prefix.style.fontWeight = '600';
        input.style.paddingLeft = '3.25rem';
      }
    });

    // 4. Align Cashflow Trend Y-axis currency ticks ($ -> EGP)
    const yTicks = document.querySelectorAll('.recharts-yAxis .recharts-cartesian-axis-tick-value tspan');
    yTicks.forEach((tspan) => {
      if (tspan.textContent && /^\$\d/.test(tspan.textContent.trim())) {
        tspan.textContent = tspan.textContent.replace(/^\$/, 'EGP ');
      }
    });

<<<<<<< HEAD
    // 5. Upgrade raster purple favicon.png in sidebar to crisp vault-green vector mark
=======
    // 5. Upgrade raster purple favicon.png in sidebar to crisp vault-green vector mvg');
>>>>>>> da715c5c82a01f6d6a7bbaa90c070ed03531cdb2
    document.querySelectorAll('img[src*="favicon"]').forEach((img) => {
      var base = '/';
      if (location.hostname.endsWith('.github.io')) {
        var seg = location.pathname.split('/').filter(Boolean)[0] || '';
<<<<<<< HEAD
        var routes = ['dashboard','transactions','routine','budgets','goals','installments','profile','about'];
=======
        var routes = ['dashboard', 'transactions', 'routine', 'budgets', 'goals', 'installments', 'profile', 'about'];
>>>>>>> da715c5c82a01f6d6a7bbaa90c070ed03531cdb2
        if (seg && routes.indexOf(seg.toLowerCase()) === -1) base = '/' + seg + '/';
      }
      var target = base + 'favicon.svg';
      if (img.getAttribute('src') !== target) img.setAttribute('src', target);
    });

    // 6. Align Chatbot quick prompt currency ($ -> EGP)
    document.querySelectorAll('[role="dialog"] button').forEach((btn) => {
      if (btn.textContent && btn.textContent.includes('$14.50')) {
        btn.textContent = btn.textContent.replace('$14.50', 'EGP 145');
      }
    });

    // 7. Dashboard Hero: show separated Bank Accounts + Net Cashflow + Routine breakdown
    enhanceHeroBreakdown();

    // 8. Dashboard Bank Accounts widget: separate each bank visually
    enhanceDashboardBankCards();

    // 9. Profile Page: Egyptian Banks dropdown & realistic physical bank cards
    enhanceEgyptianBanks();

    // 10. Profile Page: Multi-Job Salaries with optional Bank Card deposit link
    enhanceMultiJobSalaries();

    // 11. Transactions Page: remove "Enter Income or Expense" section cleanly
    hideTransactionsEntryCard();
  }

  function hideTransactionsEntryCard() {
    const heading = Array.from(document.querySelectorAll('main h2, main h3')).find(
      (h) => /Enter Income or Expense/i.test(h.textContent || '')
    );
    if (!heading) return;
    const card = heading.closest('.fintech-card, div.rounded-2xl.border') || heading.parentElement;
    if (card) {
      card.style.display = 'none';
    }
  }

  const EGYPTIAN_BANKS = [
    { id: 'cib', short: 'CIB', color: '#2563EB', name: 'CIB (Commercial International Bank)', network: 'visa', match: /\bcib\b|commercial international/i },
    { id: 'nbe', short: 'NBE', color: '#10B981', name: 'National Bank of Egypt (NBE / الأهلي)', network: 'mastercard', match: /\bnbe\b|national bank of egypt|ahly|الأهلي/i },
    { id: 'banquemisr', short: 'Banque Misr', color: '#E11D48', name: 'Banque Misr (بنك مصر)', network: 'visa', match: /banque\s*misr|bank\s*misr|\bbm\b|بنك مصر/i },
    { id: 'qnb', short: 'QNB', color: '#6366F1', name: 'QNB Alahli (QNB Egypt)', network: 'visa', match: /\bqnb\b|qatar national/i },
    { id: 'alexbank', short: 'AlexBank', color: '#EA580C', name: 'AlexBank (بنك الإسكندرية)', network: 'visa', match: /alex\s*bank|alexandria|الإسكندرية/i },
    { id: 'aaib', short: 'AAIB', color: '#D4AF37', name: 'AAIB (Arab African International)', network: 'mastercard', match: /\baaib\b|arab african/i },
    { id: 'bdc', short: 'Banque du Caire', color: '#F59E0B', name: 'Banque du Caire (بنك القاهرة)', network: 'mastercard', match: /banque du caire|\bbdc\b|بنك القاهرة/i },
    { id: 'hsbc', short: 'HSBC', color: '#DC2626', name: 'HSBC Egypt', network: 'visa', match: /\bhsbc\b/i },
    { id: 'adib', short: 'ADIB', color: '#0EA5E9', name: 'ADIB Egypt (مصرف أبوظبي الإسلامي)', network: 'mastercard', match: /\badib\b|abu dhabi/i },
    { id: 'faisal', short: 'Faisal', color: '#059669', name: 'Faisal Islamic Bank (بنك فيصل)', network: 'meeza', match: /faisal|فيصل/i },
    { id: 'telda', short: 'Telda', color: '#A3A3A3', name: 'Telda Card', network: 'mastercard', match: /telda|تيلدا/i },
    { id: 'instapay', short: 'InstaPay', color: '#14B8A6', name: 'InstaPay / Meeza Prepaid', network: 'meeza', match: /instapay|meeza|ميزة/i },
  ];

  function detectEgyptianBank(bankName) {
    const raw = (bankName || '').trim();
    const found = EGYPTIAN_BANKS.find((b) => b.match.test(raw));
    return found || { id: 'default', short: raw || 'Bank', color: '#36A87D', name: raw, network: 'visa' };
  }

  const EMV_CHIP_SVG = `
    <svg width="36" height="27" viewBox="0 0 36 27" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ssChipGold" x1="0" y1="0" x2="36" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#f3d88c"/>
          <stop offset="50%" stop-color="#d4a942"/>
          <stop offset="100%" stop-color="#a87c24"/>
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="35" height="26" rx="4.5" fill="url(#ssChipGold)" stroke="rgba(255,255,255,0.45)"/>
      <path d="M12 1V26M24 1V26M1 9H12M24 9H35M1 18H12M24 18H35M12 13.5H24" stroke="rgba(68,46,8,0.45)" stroke-width="1"/>
    </svg>
  `;

  const NFC_SVG = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <path d="M8.5 14.5a3.5 3.5 0 0 0 0-5"/>
      <path d="M12 17a7 7 0 0 0 0-10"/>
      <path d="M15.5 19.5a10.5 10.5 0 0 0 0-15"/>
    </svg>
  `;

  function getNetworkBadgeSvg(network) {
    if (network === 'mastercard') {
      return `
        <svg width="34" height="22" viewBox="0 0 34 22" fill="none" aria-label="Mastercard">
          <circle cx="12" cy="11" r="9" fill="#EB001B" fill-opacity="0.92"/>
          <circle cx="22" cy="11" r="9" fill="#F79E1B" fill-opacity="0.9"/>
        </svg>
      `;
    }
    if (network === 'meeza') {
      return `<span style="font-size:0.72rem;font-weight:800;letter-spacing:0.12em;padding:0.15rem 0.45rem;border:1px solid rgba(255,255,255,0.4);border-radius:0.35rem;">MEEZA</span>`;
    }
    return `<span style="font-style:italic;font-size:0.95rem;font-weight:800;letter-spacing:0.06em;">VISA</span>`;
  }

  function setReactInputValue(input, value) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function formatEgp(amount) {
    const num = Number(amount) || 0;
    const sign = num < 0 ? '-' : '';
    return `${sign}EGP ${Math.abs(num).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function calcCurrentMonthRoutineTotal(routines) {
    const now = new Date();
    const yr = now.getFullYear();
    const mo = now.getMonth() + 1;
    const totalDays = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
    let total = 0;

    for (const item of routines || []) {
      const iYear = Number(item.year ?? yr);
      const iMonth = Number(item.month ?? mo);
      if (iYear !== yr || iMonth !== mo) continue;

      let startDay = 1;
      const raw = item.startDate || item.createdAt;
      if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
        const sy = parseInt(raw.slice(0, 4), 10);
        const sm = parseInt(raw.slice(5, 7), 10);
        const sd = parseInt(raw.slice(8, 10), 10);
        if (sy === yr && sm === mo) startDay = Math.max(1, Math.min(totalDays, sd));
      }

      const dayCounts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
      for (let d = startDay; d <= totalDays; d++) {
        const dow = new Date(Date.UTC(yr, mo - 1, d)).getUTCDay();
        dayCounts[dow] = (dayCounts[dow] || 0) + 1;
      }

      const cost = Number(item.cost) || 0;
      const freq = item.frequency === 'monthly' ? 'monthly' : 'weekly';
      const tpm = parseInt(item.timesPerMonth, 10);
      const t = parseInt(item.times, 10);
      let occ = 0;
      if (freq === 'monthly') {
        occ = Math.max(1, !isNaN(tpm) && tpm > 0 ? tpm : !isNaN(t) && t > 0 ? t : 1);
      } else {
        const perDay = item.times !== undefined && item.times !== null ? Math.max(0, isNaN(t) ? 0 : t) : 1;
        const extra = Math.max(0, isNaN(tpm) ? 0 : tpm);
        let cnt = 0;
        for (const dy of item.days || []) cnt += dayCounts[dy] || 0;
        occ = cnt * perDay + extra;
      }
      total += Math.round(occ * cost * 100) / 100;
    }
    return Math.round(total * 100) / 100;
  }

  function enhanceHeroBreakdown() {
    const heroCard = document.querySelector('main .rounded-3xl.bg-brand-gradient');
    if (!heroCard) return;

    let data = null;
    try {
      const raw = localStorage.getItem('smartspend:v2');
      if (raw) data = JSON.parse(raw);
    } catch {
      return;
    }
    if (!data) return;

    const banks = Array.isArray(data.bankAccounts) ? data.bankAccounts : [];
    const txs = Array.isArray(data.transactions) ? data.transactions : [];
    const routines = Array.isArray(data.routineExpenses) ? data.routineExpenses : [];
    const routineTotal = calcCurrentMonthRoutineTotal(routines);

    let wrapper = heroCard.querySelector('[data-ss-hero-breakdown]');
    if (banks.length === 0 && routineTotal === 0) {
      if (wrapper) wrapper.remove();
      return;
    }

    const netTx = txs.reduce(
      (sum, tx) => sum + (tx.type === 'income' ? Number(tx.amount) || 0 : -(Number(tx.amount) || 0)),
      0
    );
    const netSign = netTx > 0 ? '+' : '';

    const bankChipsHtml = banks.map((b) => {
      const meta = detectEgyptianBank(b.bankName);
      const last4 = (b.accountNumber || '').replace(/\D/g, '').slice(-4);
      const label = banks.length > 1 ? `${meta.short}${last4 ? ` ••${last4}` : ''}` : meta.short;
      return `<button type="button" class="ss-hero-bank-chip" data-ss-bank-id="${b.id}" title="View transactions for ${b.bankName}"><span class="ss-bank-dot" style="background:${meta.color};margin-right:0;"></span><span>${label}:</span><strong>${formatEgp(b.balance)}</strong></button>`;
    }).join('');

    const cashflowParts = [];
    if (banks.length > 0) {
      cashflowParts.push(`<span>Net Cashflow: <strong>${netSign}${formatEgp(netTx)}</strong></span>`);
    }
    if (routineTotal > 0) {
      cashflowParts.push(`<span>Routine (from start day): <strong>-${formatEgp(routineTotal)}</strong></span>`);
    }

    const html = `
      ${bankChipsHtml ? `<div class="ss-hero-banks-grid">${bankChipsHtml}</div>` : ''}
      ${cashflowParts.length ? `<div class="ss-hero-breakdown">${cashflowParts.join('<span>&middot;</span>')}</div>` : ''}
    `;

    if (!wrapper) {
      const h2 = heroCard.querySelector('h2');
      const container = h2 && h2.parentElement && h2.parentElement.parentElement;
      if (!container) return;
      wrapper = document.createElement('div');
      wrapper.setAttribute('data-ss-hero-breakdown', 'true');
      container.appendChild(wrapper);
    }
    if (wrapper.innerHTML !== html) {
      wrapper.innerHTML = html;
    }
  }

  function enhanceDashboardBankCards() {
    const bankHeading = Array.from(document.querySelectorAll('main h3')).find(
      (h) => (h.textContent || '').trim() === 'Bank Accounts'
    );
    if (!bankHeading) return;
    const card = bankHeading.closest('.fintech-card, div.rounded-2xl.border');
    if (!card) return;

    const rows = card.querySelectorAll('.space-y-2 > div');
    const storedBanks = getStoredState().bankAccounts || [];
    rows.forEach((row, idx) => {
      const nameEl = row.querySelector('span.font-bold');
      if (!nameEl) return;
      const meta = detectEgyptianBank(nameEl.textContent || '');
      row.classList.add('ss-dash-bank-row');
      row.style.borderLeftColor = meta.color;
      const matched = storedBanks[idx];
      if (matched) row.setAttribute('data-ss-bank-id', matched.id);
    });
  }

  function getStoredState() {
    try {
      const raw = localStorage.getItem('smartspend:v2');
      return raw ? JSON.parse(raw) : { bankAccounts: [], transactions: [] };
    } catch {
      return { bankAccounts: [], transactions: [] };
    }
  }

  function getCardTransactions(bank, allTxs) {
    if (!bank) return [];
    const last4 = (bank.accountNumber || '').replace(/\D/g, '').slice(-4);
    const shortName = detectEgyptianBank(bank.bankName).short.toLowerCase();
    return (allTxs || []).filter((tx) => {
      if (tx.bankAccountId && tx.bankAccountId === bank.id) return true;
      const note = (tx.note || '').toLowerCase();
      if (last4 && last4 !== '0000' && note.includes(last4)) return true;
      if (shortName.length >= 3 && note.includes(`[${shortName}`)) return true;
      return false;
    });
  }

  function openCardTransactionsModal(bankId) {
    closeShortcutsModal();
    let activeFilter = 'all';
    let direction = 'send';

    const backdrop = document.createElement('div');
    backdrop.className = 'ss-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Card transactions');

    function render() {
      const state = getStoredState();
      const bank = (state.bankAccounts || []).find((b) => b.id === bankId);
      if (!bank) {
        closeShortcutsModal();
        return;
      }
      const meta = detectEgyptianBank(bank.bankName);
      const last4 = (bank.accountNumber || '').replace(/\D/g, '').slice(-4) || '0000';
      const cardTxs = getCardTransactions(bank, state.transactions || []);
      const totalReceived = cardTxs
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      const totalSent = cardTxs
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);

      const visibleTxs = cardTxs.filter((t) => {
        if (activeFilter === 'receive') return t.type === 'income';
        if (activeFilter === 'send') return t.type === 'expense';
        return true;
      });

      const headerGradients = {
        cib: 'linear-gradient(135deg,#0b2a5b,#164c9e)',
        nbe: 'linear-gradient(135deg,#004e36,#002c1e)',
        banquemisr: 'linear-gradient(135deg,#741225,#a11c34)',
        qnb: 'linear-gradient(135deg,#1a1446,#2e2470)',
        alexbank: 'linear-gradient(135deg,#162330,#9a4414)',
        aaib: 'linear-gradient(135deg,#16171a,#2a2721)',
        bdc: 'linear-gradient(135deg,#12264a,#1f4178)',
        hsbc: 'linear-gradient(135deg,#19191d,#7a0912)',
        adib: 'linear-gradient(135deg,#0b364d,#14597a)',
        faisal: 'linear-gradient(135deg,#0d3a2a,#175c43)',
        telda: 'linear-gradient(135deg,#121316,#23262c)',
        instapay: 'linear-gradient(135deg,#132d33,#14533c)',
        default: 'linear-gradient(135deg,#13251e,#0d1a15)',
      };

      backdrop.innerHTML = `
        <div class="ss-card-tx-modal">
          <div class="ss-card-tx-header" style="background:${headerGradients[meta.id] || headerGradients.default};">
            <div>
              <div style="font-size:0.66rem;text-transform:uppercase;letter-spacing:0.08em;opacity:0.78;">${bank.accountType || 'Account'} &middot; •••• ${last4}</div>
              <h2 style="font-family:var(--font-display);font-size:1.15rem;font-weight:600;margin:0.15rem 0 0.35rem;color:#fff;">${bank.bankName}</h2>
              <div style="font-size:1.25rem;font-weight:700;font-variant-numeric:tabular-nums;">${formatEgp(bank.balance)}</div>
            </div>
            <button type="button" data-ss-close style="background:rgba(0,0,0,0.22);border:none;color:#fff;cursor:pointer;font-size:1.15rem;line-height:1;width:1.85rem;height:1.85rem;border-radius:0.45rem;">&times;</button>
          </div>

          <div class="ss-card-tx-summary">
            <div class="ss-card-tx-stat">
              <div class="ss-card-tx-stat-label">Received (In)</div>
              <div class="ss-card-tx-stat-val" style="color:var(--color-success);">+${formatEgp(totalReceived)}</div>
            </div>
            <div class="ss-card-tx-stat">
              <div class="ss-card-tx-stat-label">Sent / Spent (Out)</div>
              <div class="ss-card-tx-stat-val" style="color:var(--color-danger);">-${formatEgp(totalSent)}</div>
            </div>
          </div>

          <div class="ss-card-tx-form">
            <div class="ss-dir-toggle">
              <button type="button" class="ss-dir-btn ${direction === 'send' ? 'active-send' : ''}" data-ss-dir="send">↗ Send / Spend</button>
              <button type="button" class="ss-dir-btn ${direction === 'receive' ? 'active-receive' : ''}" data-ss-dir="receive">↙ Receive</button>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:0.45rem;">
              <input type="number" min="0" step="10" data-ss-tx-amount placeholder="Amount (EGP)" style="font-size:0.78rem;padding:0.45rem 0.65rem;border:1px solid var(--border-strong);background:var(--surface-card-subtle);color:var(--text-main);" />
              <input type="text" data-ss-tx-note placeholder="${direction === 'send' ? 'Recipient / Note (e.g. InstaPay to Ahmed)' : 'Sender / Note (e.g. Client transfer)'}" style="font-size:0.78rem;padding:0.45rem 0.65rem;border:1px solid var(--border-strong);background:var(--surface-card-subtle);color:var(--text-main);" />
            </div>
            <div style="display:flex;gap:0.45rem;">
              <select data-ss-tx-cat style="flex:1;font-size:0.76rem;padding:0.42rem 0.6rem;border:1px solid var(--border-strong);background:var(--surface-card-subtle);color:var(--text-main);">
                ${direction === 'send'
                  ? '<option value="Other">Transfer / Other</option><option value="Shopping">Shopping</option><option value="Food">Food</option><option value="Bills">Bills</option><option value="Transport">Transport</option>'
                  : '<option value="Other">Incoming Transfer</option><option value="Salary">Salary / Bonus</option><option value="Other">Refund</option>'}
              </select>
              <button type="button" data-ss-tx-submit class="ss-job-add-btn" style="background:${direction === 'send' ? '#c0392b' : 'var(--color-primary)'};">
                ${direction === 'send' ? 'Record Send' : 'Record Receive'}
              </button>
            </div>
          </div>

          <div class="ss-card-tx-filters">
            <button type="button" class="ss-tx-filter-pill ${activeFilter === 'all' ? 'active' : ''}" data-ss-filter="all">All (${cardTxs.length})</button>
            <button type="button" class="ss-tx-filter-pill ${activeFilter === 'receive' ? 'active' : ''}" data-ss-filter="receive">Received</button>
            <button type="button" class="ss-tx-filter-pill ${activeFilter === 'send' ? 'active' : ''}" data-ss-filter="send">Sent</button>
          </div>

          <div class="ss-card-tx-list">
            ${visibleTxs.length === 0
          ? `<p style="text-align:center;font-size:0.8rem;color:var(--text-subtle);padding:1.4rem 0;margin:0;">No transactions recorded on this card yet. Use Send or Receive above.</p>`
          : visibleTxs
            .map((tx) => {
              const isIn = tx.type === 'income';
              return `
                        <div class="ss-card-tx-row">
                          <div style="min-width:0;">
                            <div style="display:flex;align-items:center;gap:0.4rem;margin-bottom:0.15rem;">
                              <span class="${isIn ? 'ss-tx-badge-in' : 'ss-tx-badge-out'}">${isIn ? '↙ Received' : '↗ Sent'}</span>
                              <span style="font-size:0.7rem;color:var(--text-subtle);font-family:var(--font-mono);">${tx.date || ''}</span>
                            </div>
                            <div style="font-size:0.8rem;font-weight:600;color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${tx.note || tx.category || 'Card Transaction'}</div>
                          </div>
                          <div style="font-size:0.84rem;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;color:${isIn ? 'var(--color-success)' : 'var(--color-danger)'};">
                            ${isIn ? '+' : '-'}${formatEgp(tx.amount)}
                          </div>
                        </div>`;
            })
            .join('')
        }
          </div>
        </div>
      `;

      backdrop.querySelectorAll('[data-ss-dir]').forEach((b) => {
        b.addEventListener('click', () => {
          direction = b.getAttribute('data-ss-dir');
          render();
        });
      });

      backdrop.querySelectorAll('[data-ss-filter]').forEach((b) => {
        b.addEventListener('click', () => {
          activeFilter = b.getAttribute('data-ss-filter');
          render();
        });
      });

      const submitBtn = backdrop.querySelector('[data-ss-tx-submit]');
      if (submitBtn) {
        submitBtn.addEventListener('click', () => {
          const amtEl = backdrop.querySelector('[data-ss-tx-amount]');
          const noteEl = backdrop.querySelector('[data-ss-tx-note]');
          const catEl = backdrop.querySelector('[data-ss-tx-cat]');
          const amount = parseFloat(amtEl.value);
          if (isNaN(amount) || amount <= 0) {
            amtEl.focus();
            return;
          }
          if (typeof window.__ssDispatch === 'function') {
            window.__ssDispatch({
              type: 'CARD_TRANSFER',
              payload: {
                bankId,
                direction,
                amount,
                note: (noteEl.value || '').trim(),
                category: catEl ? catEl.value : 'Other',
                date: new Date().toISOString().slice(0, 10),
              },
            });
            setTimeout(() => {
              render();
              schedulePolish();
            }, 60);
          }
        });
      }
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-ss-close]')) {
        closeShortcutsModal();
      }
    });

    render();
    document.body.appendChild(backdrop);
    modalEl = backdrop;
  }

  // Click handler:
  // - On mobile view (<= 767px or touch-only), pressing a bank card opens the Card Transactions Popup
  // - On desktop, hovering the bank card flips it to show transactions; clicking "+ Send / Receive" on the back opens the modal
  document.addEventListener('click', (e) => {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('button[aria-label^="Remove "]')) return;

    // Explicit "+ Send / Receive" button on the flipped card back (works on desktop)
    const backAction = e.target.closest('[data-ss-open-card-modal]');
    if (backAction) {
      const id = backAction.getAttribute('data-ss-open-card-modal');
      if (id) openCardTransactionsModal(id);
      return;
    }

    // Explicit "Remove" button on the flipped card back (triggers existing validation modal)
    const backRemove = e.target.closest('[data-ss-back-remove]');
    if (backRemove) {
      const card = backRemove.closest('.ss-real-card');
      const origRemove = card && card.querySelector('button[aria-label^="Remove "]');
      if (origRemove) origRemove.click();
      return;
    }

    // Open Card Transactions Popup when clicking any bank card on desktop or mobile

    const trigger =
      e.target.closest('.ss-real-card') ||
      e.target.closest('.ss-dash-bank-row') ||
      e.target.closest('.ss-hero-bank-chip[data-ss-bank-id]');
    if (!trigger) return;

    let bankId = trigger.getAttribute('data-ss-bank-id');
    if (!bankId) {
      const banks = getStoredState().bankAccounts || [];
      const h4 = trigger.querySelector('h4, span.font-bold');
      const mono = trigger.querySelector('.font-mono');
      const nameTxt = (h4 ? h4.textContent : '').trim().toLowerCase();
      const digits = (mono ? mono.textContent : '').replace(/\D/g, '').slice(-4);
      const match = banks.find((b) => {
        const bDigits = (b.accountNumber || '').replace(/\D/g, '').slice(-4);
        return (b.bankName || '').trim().toLowerCase() === nameTxt && (!digits || bDigits === digits);
      }) || banks.find((b) => (b.bankName || '').trim().toLowerCase() === nameTxt);
      if (match) {
        bankId = match.id;
        trigger.setAttribute('data-ss-bank-id', bankId);
      }
    }
    if (bankId) {
      openCardTransactionsModal(bankId);
    }
  });

  function loadSalaryJobs() {
    try {
      const raw = localStorage.getItem('smartspend:salaryJobs');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveSalaryJobs(jobs) {
    localStorage.setItem('smartspend:salaryJobs', JSON.stringify(jobs));
  }

  function syncSalaryTotalToProfile(jobs, incomeInput) {
    // Only unlinked (non-card) jobs sync to profile.monthlyIncome so card-linked salaries are never double-counted
    const unlinkedTotal = jobs
      .filter((j) => !j.bankId && !j.txLinked)
      .reduce((sum, j) => sum + (Number(j.salary) || 0), 0);
    if (incomeInput) {
      const form = incomeInput.closest('form');
      if (form) {
        const nameInput = form.querySelector('input[type="text"]');
        if (nameInput && !(nameInput.value || '').trim()) {
          setReactInputValue(nameInput, 'My Profile');
        }
      }
      setReactInputValue(incomeInput, String(unlinkedTotal));
      if (form) {
        setTimeout(() => {
          const submitBtn = form.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.click();
        }, 40);
      }
    }
  }

  function enhanceMultiJobSalaries() {
    const incomeLabel = Array.from(document.querySelectorAll('main label')).find((l) =>
      /Recurring Monthly Income/i.test(l.textContent || '')
    );
    if (!incomeLabel) return;
    const fieldBlock = incomeLabel.closest('div')?.parentElement;
    if (!fieldBlock) return;
    const incomeInput = fieldBlock.querySelector('input[type="number"]');
    if (!incomeInput) return;

    // Hide the redundant Recurring Monthly Income field while keeping React's controlled input intact for syncing
    Array.from(fieldBlock.children).forEach((child) => {
      if (!child.hasAttribute('data-ss-jobs-panel')) {
        child.style.display = 'none';
      }
    });

    const banks = getStoredState().bankAccounts || [];
    const bankSignature = banks.map((b) => `${b.id}:${b.bankName}`).join('|');

    const existingPanel = fieldBlock.querySelector('[data-ss-jobs-panel]');
    if (existingPanel) {
      // Refresh bank dropdown options if the user added or removed a bank card
      if (existingPanel.getAttribute('data-ss-bank-sig') !== bankSignature) {
        existingPanel.setAttribute('data-ss-bank-sig', bankSignature);
        const cardSel = existingPanel.querySelector('[data-ss-job-bank]');
        if (cardSel) {
          const prevVal = cardSel.value;
          cardSel.innerHTML =
            `<option value="">No card linked (Cash / General)</option>` +
            banks
              .map((b) => {
                const meta = detectEgyptianBank(b.bankName);
                const last4 = (b.accountNumber || '').replace(/\D/g, '').slice(-4);
                return `<option value="${b.id}">Deposit to ${meta.short}${last4 ? ` ••${last4}` : ''}</option>`;
              })
              .join('');
          cardSel.value = banks.some((b) => b.id === prevVal) ? prevVal : '';
        }
      }
      return;
    }

    const panel = document.createElement('div');
    panel.className = 'ss-jobs-panel';
    panel.setAttribute('data-ss-jobs-panel', 'true');
    panel.setAttribute('data-ss-bank-sig', bankSignature);

    function renderPanel() {
      const jobs = loadSalaryJobs();
      const currentBanks = getStoredState().bankAccounts || [];
      const total = jobs.reduce((sum, j) => sum + (Number(j.salary) || 0), 0);

      panel.setAttribute(
        'data-ss-bank-sig',
        currentBanks.map((b) => `${b.id}:${b.bankName}`).join('|')
      );

      panel.innerHTML = `
        <div class="ss-jobs-header">
          <span class="ss-jobs-title">Salary Jobs (${jobs.length})</span>
          <span class="ss-jobs-total">Total: ${formatEgp(total)}/mo</span>
        </div>
        <div data-ss-jobs-list>
          ${jobs.length === 0
          ? `<p style="font-size:0.74rem;color:var(--text-subtle);margin:0 0 0.25rem;">Add one or more jobs and optionally link each salary to a bank card.</p>`
          : jobs
            .map((job) => {
              const linkedBank = job.bankId
                ? currentBanks.find((b) => b.id === job.bankId)
                : null;
              const linkedMeta = linkedBank
                ? detectEgyptianBank(linkedBank.bankName)
                : null;
              const last4 = linkedBank
                ? (linkedBank.accountNumber || '').replace(/\D/g, '').slice(-4)
                : '';
              const bankLabel = linkedBank
                ? `${linkedMeta.short}${last4 ? ` ••${last4}` : ''}`
                : job.bankLabel || '';
              return `
                <div class="ss-job-item">
                  <div style="min-width:0;">
                    <div class="ss-job-name">${job.title}</div>
                    ${bankLabel
                  ? `<div style="display:inline-flex;align-items:center;gap:0.3rem;margin-top:0.2rem;font-size:0.68rem;font-weight:600;color:var(--color-primary);background:var(--color-primary-soft);padding:0.1rem 0.45rem;border-radius:9999px;">
                            <span class="ss-bank-dot" style="background:${linkedMeta ? linkedMeta.color : 'var(--color-primary)'};width:0.42rem;height:0.42rem;margin-right:0;"></span>
                            Added to ${bankLabel}
                          </div>`
                  : ''
                }
                  </div>
                  <div style="display:flex;align-items:center;gap:0.35rem;flex-shrink:0;">
                    <span class="ss-job-salary">${formatEgp(job.salary)}</span>
                    <button type="button" class="ss-job-remove" data-ss-remove-job="${job.id}" aria-label="Remove job ${job.title}">&times;</button>
                  </div>
                </div>`;
            })
            .join('')
        }
        </div>
        <div class="ss-job-form">
          <input type="text" data-ss-job-title placeholder="Job Title (e.g. Senior Developer, Freelance)" />
          <select data-ss-job-bank aria-label="Deposit salary to bank card" style="width:100%;font-size:0.76rem;padding:0.45rem 0.65rem;border-radius:0.575rem;border:1px solid var(--border-strong);background:var(--surface-card);color:var(--text-main);">
            <option value="">No card linked (Cash / General)</option>
            ${currentBanks
          .map((b) => {
            const meta = detectEgyptianBank(b.bankName);
            const last4 = (b.accountNumber || '').replace(/\D/g, '').slice(-4);
            return `<option value="${b.id}">Deposit to ${meta.short}${last4 ? ` ••${last4}` : ''}</option>`;
          })
          .join('')}
          </select>
          <div class="ss-job-form-row">
            <input type="number" min="0" step="100" data-ss-job-salary placeholder="Monthly Salary (EGP)" />
            <button type="button" class="ss-job-add-btn" data-ss-job-add>+ Add Job</button>
          </div>
        </div>
      `;

      const addBtn = panel.querySelector('[data-ss-job-add]');
      addBtn.addEventListener('click', () => {
        const titleEl = panel.querySelector('[data-ss-job-title]');
        const bankEl = panel.querySelector('[data-ss-job-bank]');
        const salaryEl = panel.querySelector('[data-ss-job-salary]');
        const title = (titleEl.value || '').trim();
        const bankId = (bankEl && bankEl.value) || '';
        const salary = parseFloat(salaryEl.value);
        if (!title || isNaN(salary) || salary <= 0) {
          if (!title) titleEl.focus();
          else salaryEl.focus();
          return;
        }

        const jobId = String(Date.now()) + Math.random().toString(36).slice(2, 6);
        const latestBanks = getStoredState().bankAccounts || [];
        const pickedBank = bankId ? latestBanks.find((b) => b.id === bankId) : null;
        const pickedMeta = pickedBank ? detectEgyptianBank(pickedBank.bankName) : null;
        const last4 = pickedBank ? (pickedBank.accountNumber || '').replace(/\D/g, '').slice(-4) : '';
        const bankLabel = pickedBank ? `${pickedMeta.short}${last4 ? ` ••${last4}` : ''}` : '';

        const canDispatch = typeof window.__ssDispatch === 'function';
        const newJob = { id: jobId, title, salary, bankId: bankId || null, bankLabel, txLinked: canDispatch };
        const next = [...loadSalaryJobs(), newJob];
        saveSalaryJobs(next);

        if (canDispatch) {
          window.__ssDispatch({
            type: 'SALARY_JOB_ADD',
            payload: {
              jobId,
              title,
              salary,
              bankId: bankId || null,
              date: new Date().toISOString().slice(0, 10),
            },
          });
        }

        renderPanel();
        syncSalaryTotalToProfile(next, incomeInput);
      });

      panel.querySelectorAll('[data-ss-remove-job]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-ss-remove-job');
          const allJobs = loadSalaryJobs();
          const targetJob = allJobs.find((j) => j.id === id);
          const next = allJobs.filter((j) => j.id !== id);
          saveSalaryJobs(next);

          if (targetJob && typeof window.__ssDispatch === 'function') {
            window.__ssDispatch({
              type: 'SALARY_JOB_REMOVE',
              payload: {
                jobId: targetJob.id,
                bankId: targetJob.bankId || null,
                amount: targetJob.salary,
              },
            });
          } else if (targetJob && typeof window.__ssDispatch === 'function') {
            const stored = getStoredState();
            const matchNote = `Salary: ${targetJob.title}`;
            (stored.transactions || []).forEach((tx) => {
              if (
                tx.salaryJobId === targetJob.id ||
                tx.description === matchNote ||
                tx.note === matchNote
              ) {
                window.__ssDispatch({ type: 'DELETE_TRANSACTION', payload: tx.id });
              }
            });
          }

          renderPanel();
          syncSalaryTotalToProfile(next, incomeInput);
        });
      });
    }

    renderPanel();
    fieldBlock.appendChild(panel);
  }

  function enhanceEgyptianBanks() {
    // 1. Add Egyptian Bank selector dropdown above Bank Name input on /profile
    const bankInput = document.querySelector('main input[placeholder*="Bank Name" i]');
    if (bankInput) {
      if (bankInput.placeholder.includes('Chase')) {
        bankInput.placeholder = 'Bank Name (e.g. CIB, NBE, Banque Misr)';
      }
      const wrapper = bankInput.parentElement;
      if (wrapper && !wrapper.querySelector('[data-ss-eg-picker]')) {
        const select = document.createElement('select');
        select.className = 'ss-eg-bank-picker';
        select.setAttribute('data-ss-eg-picker', 'true');
        select.setAttribute('aria-label', 'Select an Egyptian bank');
        select.innerHTML =
          `<option value="">Select Egyptian Bank...</option>` +
          EGYPTIAN_BANKS.map((b) => `<option value="${b.name}">${b.name}</option>`).join('') +
          `<option value="__custom__">Other / Custom Bank...</option>`;

        select.addEventListener('change', () => {
          if (select.value && select.value !== '__custom__') {
            setReactInputValue(bankInput, select.value);
          } else if (select.value === '__custom__') {
            setReactInputValue(bankInput, '');
            bankInput.focus();
          }
        });

        const form = bankInput.closest('form');
        if (form && !form.hasAttribute('data-ss-reset-hook')) {
          form.setAttribute('data-ss-reset-hook', 'true');
          form.addEventListener('submit', () => {
            setTimeout(() => {
              if (!bankInput.value) select.value = '';
              enhanceMultiJobSalaries();
            }, 140);
          });
        }

        wrapper.insertBefore(select, bankInput);
      }
    }

    // 2. Transform Active Bank Accounts cards into realistic Egyptian physical cards
    const bankHeading = Array.from(document.querySelectorAll('main h3')).find((h) =>
      /Active Bank Accounts/i.test(h.textContent || '')
    );
    if (!bankHeading) return;
    const sectionCard = bankHeading.closest('.fintech-card, div.rounded-2xl.border');
    if (!sectionCard) return;

    const cardNodes = sectionCard.querySelectorAll('.grid > div.rounded-2xl');
    const state = getStoredState();
    const storedBanks = state.bankAccounts || [];
    const allTxs = state.transactions || [];
    cardNodes.forEach((card, idx) => {
      const h4 = card.querySelector('h4');
      if (!h4) return;
      const bankMeta = detectEgyptianBank(h4.textContent || '');
      card.classList.add('ss-real-card');
      card.setAttribute('data-eg-bank', bankMeta.id);

      // Dedicated rigid front card background layer so the whole physical card flips as one object
      if (!card.querySelector('.ss-card-front-bg')) {
        const frontBg = document.createElement('div');
        frontBg.className = 'ss-card-front-bg';
        card.insertBefore(frontBg, card.firstChild);
      }

      const bankObj = storedBanks[idx];
      if (bankObj) {
        card.setAttribute('data-ss-bank-id', bankObj.id);
        card.removeAttribute('title');
        const existingBackFace = card.querySelector('.ss-card-back-face');
        if (existingBackFace) existingBackFace.remove();
      }

      // Expand "•••• 4321" to realistic 16-digit masked format "••••  ••••  ••••  4321"
      const mono = card.querySelector('.font-mono');
      if (mono && !mono.hasAttribute('data-ss-masked')) {
        const digits = (mono.textContent || '').replace(/\D/g, '').slice(-4) || '0000';
        mono.textContent = `••••  ••••  ••••  ${digits}`;
        mono.setAttribute('data-ss-masked', 'true');
      }

      // Inject EMV chip, contactless NFC icon, and network logo once per card
      if (!card.querySelector('[data-ss-chip-row]')) {
        const chipRow = document.createElement('div');
        chipRow.className = 'ss-card-chip-row';
        chipRow.setAttribute('data-ss-chip-row', 'true');
        chipRow.innerHTML = `
          <div class="ss-card-chip-group">${EMV_CHIP_SVG}${NFC_SVG}</div>
          <div class="ss-card-network">${getNetworkBadgeSvg(bankMeta.network)}</div>
        `;
        const footerRow = card.querySelector('.border-t');
        if (footerRow) {
          card.insertBefore(chipRow, footerRow);
        } else {
          card.appendChild(chipRow);
        }
      }
    });
  }

  let scheduled = false;
  function schedulePolish() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      applyDomPolish();
    });
  }

  const observer = new MutationObserver(schedulePolish);
  window.addEventListener('DOMContentLoaded', () => {
    applyDomPolish();
    observer.observe(document.getElementById('root') || document.body, {
      childList: true,
      subtree: true,
    });
  });

  if (document.readyState !== 'loading') {
    applyDomPolish();
    observer.observe(document.getElementById('root') || document.body, {
      childList: true,
      subtree: true,
    });
  }

  // ─── Backend ChatBot API Integration (Ask AI Assistant / Ask SmartSpend AI) ─
  const CHATBOT_API_URL = 'http://127.0.0.1:8000/api/chatbot';
  let chatHistory = [];

  function getLiveTotals() {
    try {
      const raw = localStorage.getItem('smartspend:v2');
      const data = raw ? JSON.parse(raw) : {};
      const txs = Array.isArray(data.transactions) ? data.transactions : [];
      const banks = Array.isArray(data.bankAccounts) ? data.bankAccounts : [];
      const income = txs.reduce((s, t) => s + (t.type === 'income' ? Number(t.amount) || 0 : 0), 0);
      const expenses = txs.reduce((s, t) => s + (t.type === 'expense' ? Number(t.amount) || 0 : 0), 0);
      const bankTotal = banks.reduce((s, b) => s + (Number(b.balance) || 0), 0);
      const cardExpenses = txs.reduce(
        (s, t) => s + (t.type === 'expense' && t.paymentMethod === 'card' ? Number(t.amount) || 0 : 0),
        0
      );
      return { income, expenses, balance: bankTotal - cardExpenses };
    } catch {
      return { income: 0, expenses: 0, balance: 0 };
    }
  }

  function openBackendChatbot() {
    let overlay = document.getElementById('ss-backend-chatbot');
    if (overlay) {
      overlay.style.display = 'flex';
      overlay.querySelector('input')?.focus();
      return;
    }

    overlay = document.createElement('div');
    overlay.id = 'ss-backend-chatbot';
    overlay.className = 'ss-modal-backdrop';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.45);display:flex;align-items:flex-end;justify-content:flex-end;padding:20px;z-index:9999;';
    overlay.innerHTML = `
      <div style="width:100%;max-width:400px;height:520px;max-height:85vh;background:var(--surface-card,#fff);border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,0.22);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--border-subtle,#e2e8f0);">
        <div style="padding:14px 16px;background:#111827;color:#fff;display:flex;align-items:center;justify-content:space-between;">
          <div>
            <div style="font-weight:700;font-size:14px;">✨ SmartSpend AI Assistant</div>
            <div style="font-size:11px;opacity:0.75;">Connected to backend (/api/chatbot)</div>
          </div>
          <button type="button" id="ss-chatbot-close" style="background:rgba(255,255,255,0.14);border:none;color:#fff;width:28px;height:28px;border-radius:8px;cursor:pointer;font-size:16px;line-height:1;">×</button>
        </div>
        <div id="ss-chatbot-msgs" style="flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;font-size:13px;">
          <div style="align-self:flex-start;background:var(--surface-card-subtle,#f1f5f9);color:var(--text-main,#0f172a);padding:10px 12px;border-radius:12px 12px 12px 4px;max-width:85%;">
            Hi! Ask me anything about your income, expenses, or balance.
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;">
            <button type="button" data-ss-chat-chip="What is my balance?" style="font-size:11px;font-weight:600;padding:5px 10px;border-radius:9999px;border:1px solid var(--border-strong,#cbd5e1);background:var(--surface-card-subtle,#f1f5f9);color:var(--text-main,#0f172a);cursor:pointer;">What is my balance?</button>
            <button type="button" data-ss-chat-chip="How is my savings rate?" style="font-size:11px;font-weight:600;padding:5px 10px;border-radius:9999px;border:1px solid var(--border-strong,#cbd5e1);background:var(--surface-card-subtle,#f1f5f9);color:var(--text-main,#0f172a);cursor:pointer;">Savings rate tips</button>
            <button type="button" data-ss-chat-chip="Give me budget advice" style="font-size:11px;font-weight:600;padding:5px 10px;border-radius:9999px;border:1px solid var(--border-strong,#cbd5e1);background:var(--surface-card-subtle,#f1f5f9);color:var(--text-main,#0f172a);cursor:pointer;">Budget advice</button>
          </div>
        </div>
        <form id="ss-chatbot-form" style="padding:10px;border-top:1px solid var(--border-subtle,#e2e8f0);display:flex;gap:8px;">
          <input type="text" placeholder="Ask about your finances..." style="flex:1;padding:9px 12px;border-radius:10px;border:1px solid var(--border-strong,#cbd5e1);background:var(--surface-card-subtle,#f8fafc);color:var(--text-main,#0f172a);font-size:13px;outline:none;" />
          <button type="submit" style="padding:9px 14px;border-radius:10px;border:none;background:#10b981;color:#fff;font-weight:700;font-size:13px;cursor:pointer;">Send</button>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);

    const msgsEl = overlay.querySelector('#ss-chatbot-msgs');
    const formEl = overlay.querySelector('#ss-chatbot-form');
    const inputEl = formEl.querySelector('input');

    const appendMsg = (role, text) => {
      const bubble = document.createElement('div');
      const isUser = role === 'user';
      bubble.style.cssText = isUser
        ? 'align-self:flex-end;background:#111827;color:#fff;padding:10px 12px;border-radius:12px 12px 4px 12px;max-width:85%;white-space:pre-wrap;'
        : 'align-self:flex-start;background:var(--surface-card-subtle,#f1f5f9);color:var(--text-main,#0f172a);padding:10px 12px;border-radius:12px 12px 12px 4px;max-width:85%;white-space:pre-wrap;';
      bubble.textContent = text;
      msgsEl.appendChild(bubble);
      msgsEl.scrollTop = msgsEl.scrollHeight;
      return bubble;
    };

    overlay.querySelectorAll('[data-ss-chat-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        inputEl.value = chip.getAttribute('data-ss-chat-chip') || '';
        formEl.requestSubmit ? formEl.requestSubmit() : formEl.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      });
    });

    overlay.querySelector('#ss-chatbot-close').addEventListener('click', () => {
      overlay.style.display = 'none';
    });
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) overlay.style.display = 'none';
    });

    formEl.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const message = inputEl.value.trim();
      if (!message) return;
      inputEl.value = '';
      appendMsg('user', message);
      const pending = appendMsg('assistant', 'Thinking...');

      try {
        const res = await fetch(CHATBOT_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            history: chatHistory,
            totals: getLiveTotals(),
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const reply = data.reply || data.message || JSON.stringify(data);
        pending.textContent = reply;
        chatHistory.push({ role: 'user', content: message });
        chatHistory.push({ role: 'assistant', content: reply });
      } catch (err) {
        pending.textContent = `Could not reach backend (${CHATBOT_API_URL}). Make sure FastAPI is running: uvicorn main:app --port 8000`;
      }
    });

    inputEl.focus();
  }

  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const label = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (label === 'Ask AI Assistant' || label === 'Ask SmartSpend AI') {
        e.preventDefault();
        e.stopPropagation();
        openBackendChatbot();
      }
    },
    true
  );

  // ─── Top-right Profile Icon & Log Out Menu ────────────────────────────────
  function ensureProfileLogoutButton() {
    if (document.getElementById('ss-profile-menu-wrap')) return;
    let auth = {};
    try {
      auth = JSON.parse(localStorage.getItem('smartspend:auth') || '{}');
    } catch { }
    const displayName = auth.display_name || 'User';
    const initial = (displayName.trim()[0] || 'U').toUpperCase();

    const wrap = document.createElement('div');
    wrap.id = 'ss-profile-menu-wrap';
    wrap.style.cssText = 'position:fixed;top:16px;right:20px;z-index:9990;font-family:inherit;';
    wrap.innerHTML = `
      <button type="button" id="ss-profile-toggle" title="${displayName}" aria-label="Profile menu" style="width:40px;height:40px;border-radius:9999px;border:2px solid #d1fae5;background:#0f3d2e;color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 12px rgba(15,61,46,0.22);">
        ${initial}
      </button>
      <div id="ss-profile-dropdown" style="display:none;position:absolute;top:48px;right:0;min-width:190px;background:var(--surface-card,#fff);border:1px solid var(--border-subtle,#e2e8f0);border-radius:12px;box-shadow:0 12px 28px rgba(15,23,42,0.14);padding:8px;">
        <div style="padding:6px 10px 8px;border-bottom:1px solid var(--border-subtle,#e2e8f0);margin-bottom:6px;">
          <div style="font-size:13px;font-weight:700;color:var(--text-main,#0f172a);">${displayName}</div>
          ${auth.email ? `<div style="font-size:11px;color:var(--text-subtle,#64748b);overflow:hidden;text-overflow:ellipsis;">${auth.email}</div>` : ''}
        </div>
        <button type="button" id="ss-logout-action" style="width:100%;text-align:left;padding:8px 10px;border:none;border-radius:8px;background:transparent;color:#dc2626;font-weight:700;font-size:13px;cursor:pointer;">
          Log Out
        </button>
      </div>
    `;
    document.body.appendChild(wrap);

    const toggle = wrap.querySelector('#ss-profile-toggle');
    const dropdown = wrap.querySelector('#ss-profile-dropdown');
    toggle.addEventListener('click', (ev) => {
      ev.stopPropagation();
      dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
    });
    document.addEventListener('click', (ev) => {
      if (!wrap.contains(ev.target)) dropdown.style.display = 'none';
    });
    wrap.querySelector('#ss-logout-action').addEventListener('click', () => {
      localStorage.removeItem('smartspend:auth');
      window.location.replace('./login.html');
    });
  }

  if (document.readyState !== 'loading') ensureProfileLogoutButton();
  else window.addEventListener('DOMContentLoaded', ensureProfileLogoutButton);
})();


/* Silky synchronized Light <-> Dark transition trigger */
(function () {
  var lastDark = document.documentElement.classList.contains('dark');
  var timer = null;
  var htmlObserver = new MutationObserver(function () {
    var nowDark = document.documentElement.classList.contains('dark');
    if (nowDark !== lastDark) {
      lastDark = nowDark;
      document.documentElement.classList.add('ss-theme-switching');
      clearTimeout(timer);
      timer = setTimeout(function () {
        document.documentElement.classList.remove('ss-theme-switching');
      }, 420);
    }
  });
  htmlObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();
