(() => {
  const STATE = {
    lang: localStorage.getItem('flyKuakataLangV2') || 'bn',
    user: JSON.parse(localStorage.getItem('flyKuakataUser') || 'null'),
    route: 'home',
    pendingAction: null
  };

  const VALID_ROUTES = ['home', 'bikes', 'drone', 'sunrise', 'guide', 'hotels', 'booking', 'faqs', 'policy', 'contact'];
  const GATED_ROUTES = new Set(['bikes', 'drone', 'sunrise', 'guide', 'hotels', 'booking']);

  const appMain = document.getElementById('appMain');
  const authModal = document.getElementById('authModal');
  const detailModal = document.getElementById('detailModal');
  const detailModalContent = document.getElementById('detailModalContent');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const headerAuthBtn = document.getElementById('headerAuthBtn');
  const mobileAuthBtn = document.getElementById('mobileAuthBtn');
  const authStatusRibbon = document.getElementById('authStatusRibbon');

  function t(key) {
    const dict = window.FLY_TRANSLATIONS[STATE.lang] || window.FLY_TRANSLATIONS.en;
    return dict[key] !== undefined ? dict[key] : (window.FLY_TRANSLATIONS.en[key] || key);
  }

  function loc(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[STATE.lang] || obj.en || '';
  }

  function toBnDigits(val) {
    const bnNums = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return String(val).replace(/\d/g, (d) => bnNums[Number(d)]);
  }

  function formatNum(numStr) {
    return STATE.lang === 'bn' ? toBnDigits(numStr) : String(numStr);
  }

  function formatPrice(bdt, usd) {
    const bdtStr = formatNum(bdt.toLocaleString('en-US'));
    const usdStr = formatNum(usd);
    if (STATE.lang === 'bn') {
      return `৳${bdtStr} ($${usdStr})`;
    }
    return `৳${bdtStr} / $${usdStr}`;
  }

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4200);
  }

  function applyStaticTranslations() {
    document.documentElement.lang = STATE.lang;
    document.title =
      STATE.lang === 'bn'
        ? 'ফ্লাই কুয়াকাটা (Fly Kuakata) — বিচ বাইক, সূর্যোদয় ও সূর্যাস্ত ট্যুর, ড্রোন ও হোটেল বুকিং'
        : 'Fly Kuakata — Beach Bike Rental, Sunrise & Sunset Tours, Drone Video | Patuakhali, Bangladesh';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === STATE.lang);
    });

    updateAuthUI();
  }

  function updateAuthUI() {
    if (STATE.user) {
      const label = `${t('btnLogout')} (${STATE.user.name.split(' ')[0]})`;
      headerAuthBtn.textContent = label;
      mobileAuthBtn.textContent = label;
      authStatusRibbon.textContent = `🔓 ${t('memberNoticePrefix')} ${STATE.user.name}`;
      authStatusRibbon.classList.add('unlocked');
    } else {
      headerAuthBtn.textContent = t('btnLogin');
      mobileAuthBtn.textContent = t('btnLogin');
      authStatusRibbon.textContent = `🔒 ${t('guestNotice')}`;
      authStatusRibbon.classList.remove('unlocked');
    }
  }

  function setLanguage(lang) {
    STATE.lang = lang === 'bn' ? 'bn' : 'en';
    localStorage.setItem('flyKuakataLangV2', STATE.lang);
    applyStaticTranslations();
    renderCurrentRoute();
  }

  function openAuthModal(pendingAction = null) {
    STATE.pendingAction = pendingAction;
    authModal.classList.add('open');
    authModal.setAttribute('aria-hidden', 'false');
  }

  function closeAuthModal() {
    authModal.classList.remove('open');
    authModal.setAttribute('aria-hidden', 'true');
  }

  function openDetailModal(item) {
    if (!STATE.user) {
      openAuthModal({ type: 'detail', item });
      return;
    }

    const specsHtml = (item.specs || [])
      .map((s) => `<li>${loc(s)}</li>`)
      .join('');

    detailModalContent.innerHTML = `
      <img src="${item.image}" alt="${loc(item.title)}" class="detail-hero-img" />
      <span class="section-badge">${loc(item.tag)}</span>
      <h2 style="color:var(--ocean-deep);margin-bottom:8px;">${loc(item.title)}</h2>
      <p style="color:var(--text-muted);margin-bottom:14px;">${loc(item.desc)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:16px;">
        <span class="exp-price-pill" style="position:static;">${formatPrice(item.priceBdt, item.priceUsd)} ${loc(item.unit)}</span>
        ${(item.meta || []).map((m) => `<span class="meta-pill">${loc(m)}</span>`).join('')}
      </div>
      <div class="exp-unlocked-specs">
        <strong>${t('unlockedBadge')}</strong>
        <ul class="detail-list">${specsHtml}</ul>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <button class="btn btn-coral" id="modalBookBtn">${t('btnBookNow')}</button>
        <button class="btn btn-teal-outline" id="modalCloseBtn">${STATE.lang === 'bn' ? 'বন্ধ করুন' : 'Close'}</button>
      </div>
    `;

    detailModal.classList.add('open');
    detailModal.setAttribute('aria-hidden', 'false');

    document.getElementById('modalBookBtn').onclick = () => {
      closeDetailModal();
      navigate('booking', item.id);
    };
    document.getElementById('modalCloseBtn').onclick = closeDetailModal;
  }

  function closeDetailModal() {
    detailModal.classList.remove('open');
    detailModal.setAttribute('aria-hidden', 'true');
  }

  function completeLogin(userObj) {
    STATE.user = userObj;
    localStorage.setItem('flyKuakataUser', JSON.stringify(userObj));
    closeAuthModal();
    updateAuthUI();
    showToast(
      STATE.lang === 'bn'
        ? `স্বাগতম, ${userObj.name}! সব বিস্তারিত ও বুকিং আনলক হয়েছে।`
        : `Welcome, ${userObj.name}! Full details & booking are now unlocked.`
    );

    const pending = STATE.pendingAction;
    STATE.pendingAction = null;
    renderCurrentRoute();

    if (pending) {
      if (pending.type === 'detail' && pending.item) {
        openDetailModal(pending.item);
      } else if (pending.type === 'nav' && pending.route) {
        navigate(pending.route, pending.preselectId || null);
      }
    }
  }

  function logout() {
    STATE.user = null;
    localStorage.removeItem('flyKuakataUser');
    updateAuthUI();
    renderCurrentRoute();
    showToast(
      STATE.lang === 'bn'
        ? 'আপনি লগআউট করেছেন। প্রিভিউ মোড চালু হয়েছে।'
        : 'Logged out. Preview mode is active.'
    );
  }

  function findItemById(id) {
    const D = window.FLY_DATA;
    const all = [...D.homeHighlights, ...D.bikes, ...D.dronePackages, ...D.sunriseTours, ...D.guides, ...D.hotels];
    return all.find((x) => x.id === id) || null;
  }

  function renderCard(item) {
    const unlocked = Boolean(STATE.user);
    const priceDisplay = unlocked
      ? `${formatPrice(item.priceBdt, item.priceUsd)} ${loc(item.unit)}`
      : `${t('fromLabel')} ৳${formatNum(item.priceBdt.toLocaleString('en-US'))}`;

    const lockOrSpecs = unlocked
      ? `<div class="exp-unlocked-specs">
           <strong>${t('unlockedBadge')}</strong>
           <ul>${(item.specs || []).slice(0, 2).map((s) => `<li>${loc(s)}</li>`).join('')}</ul>
         </div>`
      : `<div class="exp-locked-box">${t('lockedSnippet')}</div>`;

    return `
      <article class="exp-card">
        <div class="exp-media">
          <img src="${item.image}" alt="${loc(item.title)}" loading="lazy" />
          <span class="exp-tag">${loc(item.tag)}</span>
          <span class="exp-price-pill">${priceDisplay}</span>
        </div>
        <div class="exp-body">
          <h3 class="exp-title">${loc(item.title)}</h3>
          <p class="exp-desc">${loc(item.desc)}</p>
          <div class="exp-meta">
            ${(item.meta || []).map((m) => `<span class="meta-pill">${loc(m)}</span>`).join('')}
          </div>
          ${lockOrSpecs}
          <div class="exp-actions">
            <button class="btn ${unlocked ? 'btn-ocean' : 'btn-coral'} btn-sm" data-detail-id="${item.id}">
              ${unlocked ? t('btnViewDetails') : `🔒 ${t('btnLoginToUnlock')}`}
            </button>
            <button class="btn btn-teal-outline btn-sm" data-book-id="${item.id}">
              ${t('btnBookNow')}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderGateBanner() {
    if (STATE.user) return '';
    return `
      <div class="gate-banner">
        <div>
          <h3>🔒 ${t('gateTitle')}</h3>
          <p>${t('gateDesc')}</p>
        </div>
        <button class="btn btn-coral" id="gateUnlockBtn">${t('gateBtn')}</button>
      </div>
    `;
  }

  function renderHome() {
    const D = window.FLY_DATA;
    const isUnlocked = Boolean(STATE.user);
    const chipClass = isUnlocked ? 'lock-chip open' : 'lock-chip';
    const chipText = isUnlocked ? (STATE.lang === 'bn' ? 'আনলক' : 'Open') : (STATE.lang === 'bn' ? 'লগইন' : 'Login');

    const horizonPills = (t('horizonPills') || [])
      .map((p) => `<span class="horizon-pill">${p}</span>`)
      .join('');

    return `
      <section class="hero">
        <img src="assets/hero-kuakata.jpg" alt="Fly Kuakata Sea Beach Patuakhali" class="hero-bg" />
        <div class="hero-overlay"></div>
        <div class="container hero-content">
          <div>
            <div class="hero-pill">${t('heroPill')}</div>
            <h1 class="hero-title">
              ${t('heroTitlePre')}<span class="accent">${t('heroTitleAccent')}</span>
            </h1>
            <p class="hero-desc">${t('heroDesc')}</p>
            <div class="hero-cta">
              <button class="btn btn-coral" data-nav="booking">${isUnlocked ? t('btnBookNow') : `🔒 ${t('btnLoginToUnlock')}`}</button>
              <a href="#homeExperiences" class="btn btn-glass">${t('btnExploreAll')} ↓</a>
            </div>
            <div class="hero-stats">
              <div class="hero-stat">
                <strong>${t('heroStat1Num')}</strong>
                <span>${t('heroStat1Text')}</span>
              </div>
              <div class="hero-stat">
                <strong>${t('heroStat2Num')}</strong>
                <span>${t('heroStat2Text')}</span>
              </div>
              <div class="hero-stat">
                <strong>${t('heroStat3Num')}</strong>
                <span>${t('heroStat3Text')}</span>
              </div>
            </div>
          </div>

          <div class="hero-card">
            <h3>${t('heroCardTitle')}</h3>
            <p class="hero-card-sub">${t('heroCardSub')}</p>
            <div class="hero-mini-list">
              <div class="hero-mini-item" data-mini-route="bikes">
                <span class="hero-mini-left">🏍️ ${t('navBikes')}</span>
                <span class="${chipClass}">${chipText}</span>
              </div>
              <div class="hero-mini-item" data-mini-route="sunrise">
                <span class="hero-mini-left">🌅 ${t('miniSunriseSunset')}</span>
                <span class="${chipClass}">${chipText}</span>
              </div>
              <div class="hero-mini-item" data-mini-route="drone">
                <span class="hero-mini-left">🚁 ${t('navDrone')}</span>
                <span class="${chipClass}">${chipText}</span>
              </div>
              <div class="hero-mini-item" data-mini-route="guide">
                <span class="hero-mini-left">🧭 ${t('navGuide')}</span>
                <span class="${chipClass}">${chipText}</span>
              </div>
              <div class="hero-mini-item" data-mini-route="hotels">
                <span class="hero-mini-left">🏨 ${t('navHotels')}</span>
                <span class="${chipClass}">${chipText}</span>
              </div>
            </div>
            ${
              isUnlocked
                ? `<button class="btn btn-coral btn-full" data-nav="booking">${t('btnBookNow')}</button>`
                : `<button class="btn btn-coral btn-full" id="heroCardLoginBtn">🔑 ${t('btnLoginToUnlock')}</button>`
            }
          </div>
        </div>
      </section>

      <section class="beach-strip">
        <div class="container">
          <div class="strip-grid">
            <div class="strip-card">
              <div class="strip-icon">🏍️</div>
              <div><h4>${t('strip1Title')}</h4><p>${t('strip1Desc')}</p></div>
            </div>
            <div class="strip-card">
              <div class="strip-icon">🌅</div>
              <div><h4>${t('strip2Title')}</h4><p>${t('strip2Desc')}</p></div>
            </div>
            <div class="strip-card">
              <div class="strip-icon">🚁</div>
              <div><h4>${t('strip3Title')}</h4><p>${t('strip3Desc')}</p></div>
            </div>
            <div class="strip-card">
              <div class="strip-icon">🌏</div>
              <div><h4>${t('strip4Title')}</h4><p>${t('strip4Desc')}</p></div>
            </div>
          </div>
        </div>
      </section>

      <section class="section" id="homeExperiences">
        <div class="container">
          <div class="section-header">
            <span class="section-badge">${t('homeExpBadge')}</span>
            <h2 class="section-title">${t('homeExpTitle')}</h2>
            <p class="section-subtitle">${t('homeExpSub')}</p>
          </div>
          <div class="cards-grid">
            ${D.homeHighlights.map(renderCard).join('')}
          </div>
        </div>
      </section>

      <section class="section-tight">
        <div class="container">
          <div class="horizon-band">
            <div>
              <span class="section-badge">
                ${t('horizonBadge')}
              </span>
              <h2 class="section-title" style="margin-top:8px;">${t('horizonTitle')}</h2>
              <p class="horizon-desc" style="margin-top:10px;">${t('horizonDesc')}</p>
              <div class="horizon-pills">${horizonPills}</div>
              <button class="btn btn-coral" data-nav="sunrise">${t('navSunrise')} →</button>
            </div>
            <img src="assets/sunrise-tour.jpg" alt="Kuakata Sunrise and Sunset Horizon" />
          </div>
        </div>
      </section>
    `;
  }

  function renderCatalogPage(bannerTitleKey, bannerSubKey, items, gridClass = 'cards-grid') {
    return `
      <section class="page-banner">
        <div class="container">
          <h1>${t(bannerTitleKey)}</h1>
          <p>${t(bannerSubKey)}</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          ${renderGateBanner()}
          <div class="${gridClass}">
            ${items.map(renderCard).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderBookingPage(preselectId = null) {
    const isUnlocked = Boolean(STATE.user);
    const isBn = STATE.lang === 'bn';
    const defaultDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    return `
      <section class="page-banner">
        <div class="container">
          <h1>${t('bookingBannerTitle')}</h1>
          <p>${t('bookingBannerSub')}</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          ${renderGateBanner()}
          <div class="booking-grid" style="${!isUnlocked ? 'opacity:0.62;pointer-events:none;user-select:none;' : ''}">
            <form class="panel-card" id="bookingForm">
              <h3>${t('bookingFormTitle')}</h3>
              <div class="form-group">
                <label for="bkService">${t('labelService')}</label>
                <select id="bkService">
                  <option value="1500" data-id="tour-sunrise" ${preselectId === 'hl-sunrise' || preselectId === 'tour-sunrise' ? 'selected' : ''}>${isBn ? '🌅 গঙ্গামতি সূর্যোদয় ও লাল কাঁকড়া ট্যুর — ৳১,৫০০ ($১৩)' : '🌅 Gangamati Sunrise & Red Crab Tour — ৳1,500 ($13)'}</option>
                  <option value="1400" data-id="tour-sunset" ${preselectId === 'hl-sunset' || preselectId === 'tour-sunset' ? 'selected' : ''}>${isBn ? '🌇 লেবুর চর সূর্যাস্ত রাইড — ৳১,৪০০ ($১২)' : '🌇 Lebur Char Sunset Ride — ৳1,400 ($12)'}</option>
                  <option value="2800" data-id="tour-combo" ${preselectId === 'tour-combo' ? 'selected' : ''}>${isBn ? '✨ সূর্যোদয় + সূর্যাস্ত + ফাতরার চর কম্বো — ৳২,৮০০ ($২৪)' : '✨ Sunrise + Sunset + Fatrar Char Combo — ৳2,800 ($24)'}</option>
                  <option value="1600" data-id="bike-gixxer" ${preselectId === 'hl-bike' || preselectId === 'bike-gixxer' ? 'selected' : ''}>${isBn ? '🏍️ সারাদিনের কোস্টাল বাইক রেন্টাল — ৳১,৬০০ ($১৪)' : '🏍️ Full-Day Coastal Bike Rental — ৳1,600 ($14)'}</option>
                  <option value="1800" data-id="drone-reel" ${preselectId === 'hl-drone' || preselectId === 'drone-reel' ? 'selected' : ''}>${isBn ? '🚁 ৪কে ড্রোন ভিডিও সেশন — ৳১,৮০০ ($১৫)' : '🚁 4K Drone Video Session — ৳1,800 ($15)'}</option>
                  <option value="900" data-id="guide-half" ${preselectId === 'hl-guide' || preselectId === 'guide-half' ? 'selected' : ''}>${isBn ? '🧭 দ্বিভাষিক লোকাল গাইড (অর্ধদিবস) — ৳৯০০ ($৮)' : '🧭 Bilingual Local Guide Only — ৳900 ($8)'}</option>
                  <option value="3200" data-id="hotel-seaview" ${preselectId === 'hotel-seaview' ? 'selected' : ''}>${isBn ? '🏨 সাগরকন্যা সি-ভিউ রিসোর্ট (১ রাত) — ৳৩,২০০ ($২৭)' : '🏨 Sagar Kannya Sea-View Resort (1 Night) — ৳3,200 ($27)'}</option>
                  <option value="2800" data-id="hotel-eco" ${preselectId === 'hl-hotel' || preselectId === 'hotel-eco' ? 'selected' : ''}>${isBn ? '🏡 গঙ্গামতি ব্যাম্বু ইকো কটেজ (১ রাত) — ৳২,৮০০ ($২৪)' : '🏡 Gangamati Bamboo Eco Cottage (1 Night) — ৳2,800 ($24)'}</option>
                  <option value="4800" data-id="hotel-family" ${preselectId === 'hotel-family' ? 'selected' : ''}>${isBn ? '🏨 কুয়াকাটা মেরিনা ফ্যামিলি স্যুট (১ রাত) — ৳৪,৮০০ ($৪১)' : '🏨 Kuakata Marina Family Suite (1 Night) — ৳4,800 ($41)'}</option>
                </select>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label for="bkDate">${t('labelDate')}</label>
                  <input type="date" id="bkDate" value="${defaultDate}" required />
                </div>
                <div class="form-group">
                  <label for="bkSlot">${t('labelTimeSlot')}</label>
                  <select id="bkSlot">
                    <option value="${isBn ? 'সূর্যোদয় (ভোর ৪:৪৫)' : 'Sunrise (4:45 AM)'}">${isBn ? '🌅 সূর্যোদয় (ভোর ৪:৪৫)' : '🌅 Sunrise (4:45 AM BST)'}</option>
                    <option value="${isBn ? 'সকাল (৯:০০)' : 'Morning (9:00 AM)'}">${isBn ? '☀️ সকাল (৯:০০)' : '☀️ Morning (9:00 AM BST)'}</option>
                    <option value="${isBn ? 'সূর্যাস্ত (বিকেল ৩:৩০)' : 'Sunset (3:30 PM)'}">${isBn ? '🌇 সূর্যাস্ত (বিকেল ৩:৩০)' : '🌇 Sunset (3:30 PM BST)'}</option>
                    <option value="${isBn ? 'সারাদিন (ভোর ৫:০০ – সন্ধ্যা ৬:৩০)' : 'Full Day (5 AM - 6:30 PM)'}">${isBn ? '🌊 সারাদিন (ভোর ৫:০০ – সন্ধ্যা ৬:৩০)' : '🌊 Full Day (5:00 AM – 6:30 PM)'}</option>
                  </select>
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label for="bkGuests">${t('labelGuests')}</label>
                  <input type="number" id="bkGuests" min="1" max="15" value="2" required />
                </div>
                <div class="form-group">
                  <label for="bkId">${t('labelIdType')}</label>
                  <input type="text" id="bkId" placeholder="${isBn ? 'জাতীয় পরিচয়পত্র / পাসপোর্ট নম্বর' : 'NID / Passport Number'}" required />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label for="bkName">${t('labelTravelerName')}</label>
                  <input type="text" id="bkName" value="${STATE.user ? STATE.user.name : ''}" required />
                </div>
                <div class="form-group">
                  <label for="bkPhone">${t('labelPhoneWhatsapp')}</label>
                  <input type="tel" id="bkPhone" placeholder="+880 17XX-XXXXXX" required />
                </div>
              </div>

              <label class="checkbox-row">
                <input type="checkbox" id="addonDrone" value="1800" />
                <span>${t('addonDrone')}</span>
              </label>
              <label class="checkbox-row">
                <input type="checkbox" id="addonGuide" value="900" />
                <span>${t('addonGuide')}</span>
              </label>
              <label class="checkbox-row">
                <input type="checkbox" id="addonGear" value="500" />
                <span>${t('addonGear')}</span>
              </label>
              <label class="checkbox-row">
                <input type="checkbox" id="addonHotel" value="2800" />
                <span>${t('addonHotel')}</span>
              </label>

              <div class="form-group" style="margin-top:14px;">
                <label for="bkNotes">${t('labelNotes')}</label>
                <textarea id="bkNotes" rows="3"></textarea>
              </div>

              <button type="submit" class="btn btn-coral btn-full">${t('btnConfirmBooking')}</button>
            </form>

            <aside class="panel-card">
              <h3>${t('summaryTitle')}</h3>
              <div class="summary-line">
                <span>${t('summaryBase')}</span>
                <strong id="sumBase">৳1,500</strong>
              </div>
              <div class="summary-line">
                <span>${t('summaryGuests')}</span>
                <strong id="sumGuests">× 2</strong>
              </div>
              <div class="summary-line">
                <span>${t('summaryAddons')}</span>
                <strong id="sumAddons">৳0</strong>
              </div>
              <div class="summary-total">
                <span>${t('summaryTotal')}</span>
                <div style="text-align:right;">
                  <div id="sumTotalBdt">৳3,000</div>
                  <div class="summary-usd" id="sumTotalUsd">≈ $25.50 USD</div>
                </div>
              </div>
              <p style="font-size:0.86rem;color:var(--text-muted);margin-top:14px;">
                💳 ${t('summaryPayNote')}
              </p>
              <div id="bookingReceiptBox" class="exp-unlocked-specs hidden" style="margin-top:16px;"></div>
            </aside>
          </div>
        </div>
      </section>
    `;
  }

  function renderFaqsPage() {
    const D = window.FLY_DATA;
    return `
      <section class="page-banner">
        <div class="container">
          <h1>${t('faqsBannerTitle')}</h1>
          <p>${t('faqsBannerSub')}</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="faq-list">
            ${D.faqs
              .map(
                (f, idx) => `
              <div class="faq-item ${idx === 0 ? 'open' : ''}">
                <button class="faq-question" type="button">
                  <span>${loc(f.q)}</span>
                  <span class="faq-icon">+</span>
                </button>
                <div class="faq-answer">${loc(f.a)}</div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderPolicyPage() {
    const D = window.FLY_DATA;
    return `
      <section class="page-banner">
        <div class="container">
          <h1>${t('policyBannerTitle')}</h1>
          <p>${t('policyBannerSub')}</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="policy-grid">
            ${D.policies
              .map(
                (p) => `
              <article class="policy-card">
                <h3>${loc(p.title)}</h3>
                <ul>${p.items.map((i) => `<li>${loc(i)}</li>`).join('')}</ul>
              </article>`
              )
              .join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderContactPage() {
    return `
      <section class="page-banner">
        <div class="container">
          <h1>${t('contactBannerTitle')}</h1>
          <p>${t('contactBannerSub')}</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="contact-grid">
            <div class="panel-card">
              <h3>${t('aboutTitle')}</h3>
              <p style="color:var(--text-muted);margin-bottom:12px;">${t('aboutBody1')}</p>
              <p style="color:var(--text-muted);margin-bottom:20px;">${t('aboutBody2')}</p>

              <h3 style="margin-top:8px;">${t('contactInfoTitle')}</h3>
              <div class="info-item">
                <span class="info-item-icon">📍</span>
                <div>
                  <strong>Kuakata, Patuakhali, Bangladesh</strong>
                  <div style="font-size:0.88rem;color:var(--text-muted);">${t('contactAddress')}</div>
                </div>
              </div>
              <div class="info-item">
                <span class="info-item-icon">📞</span>
                <div>
                  <strong>WhatsApp & Hotline</strong>
                  <div style="font-size:0.88rem;color:var(--text-muted);">+880 1700-000000 • hello@flykuakata.com</div>
                </div>
              </div>
              <div class="info-item">
                <span class="info-item-icon">🕒</span>
                <div>
                  <strong>Basecamp Hours</strong>
                  <div style="font-size:0.88rem;color:var(--text-muted);">${t('contactHours')}</div>
                </div>
              </div>

              <div class="map-embed-box">
                <strong>🌊 Kuakata Zero Point Basecamp</strong>
                <p style="font-size:0.88rem;opacity:0.92;margin-top:6px;">
                  GPS: 21.8217° N, 90.1214° E — Kalapara, Patuakhali, Barishal Division, Bangladesh.
                </p>
              </div>
            </div>

            <form class="panel-card" id="contactForm">
              <h3>${t('contactMsgTitle')}</h3>
              <div class="form-group">
                <label for="cName">${t('labelFullName')}</label>
                <input type="text" id="cName" required placeholder="Your Name" />
              </div>
              <div class="form-group">
                <label for="cEmail">${t('labelEmail')}</label>
                <input type="email" id="cEmail" required placeholder="you@example.com" />
              </div>
              <div class="form-group">
                <label for="cCountry">${t('labelCountry')}</label>
                <input type="text" id="cCountry" placeholder="Bangladesh / International" />
              </div>
              <div class="form-group">
                <label for="cMessage">${t('labelMsgText')}</label>
                <textarea id="cMessage" rows="5" required></textarea>
              </div>
              <button type="submit" class="btn btn-coral btn-full">${t('btnSendMsg')}</button>
            </form>
          </div>
        </div>
      </section>
    `;
  }

  function wirePageEvents(preselectId = null) {
    // Card detail & book buttons
    document.querySelectorAll('[data-detail-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = findItemById(btn.dataset.detailId);
        if (item) openDetailModal(item);
      });
    });

    document.querySelectorAll('[data-book-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.bookId;
        if (!STATE.user) {
          openAuthModal({ type: 'nav', route: 'booking', preselectId: id });
          return;
        }
        navigate('booking', id);
      });
    });

    // Hero mini list items
    document.querySelectorAll('[data-mini-route]').forEach((el) => {
      el.addEventListener('click', () => {
        const targetRoute = el.dataset.miniRoute;
        if (!STATE.user) {
          openAuthModal({ type: 'nav', route: targetRoute });
        } else {
          navigate(targetRoute);
        }
      });
    });

    const heroCardLoginBtn = document.getElementById('heroCardLoginBtn');
    if (heroCardLoginBtn) {
      heroCardLoginBtn.addEventListener('click', () => openAuthModal());
    }

    const gateUnlockBtn = document.getElementById('gateUnlockBtn');
    if (gateUnlockBtn) {
      gateUnlockBtn.addEventListener('click', () => openAuthModal());
    }

    // Navigation inside rendered pages
    appMain.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const r = el.getAttribute('data-nav');
        if (r === 'booking' && !STATE.user) {
          openAuthModal({ type: 'nav', route: 'booking' });
        } else {
          navigate(r);
        }
      });
    });

    // FAQs accordion
    document.querySelectorAll('.faq-question').forEach((qBtn) => {
      qBtn.addEventListener('click', () => {
        qBtn.parentElement.classList.toggle('open');
      });
    });

    // Booking calculator & submission
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
      const bkService = document.getElementById('bkService');
      const bkGuests = document.getElementById('bkGuests');
      const addonDrone = document.getElementById('addonDrone');
      const addonGuide = document.getElementById('addonGuide');
      const addonGear = document.getElementById('addonGear');
      const addonHotel = document.getElementById('addonHotel');

      function recalc() {
        const base = Number(bkService.value) || 0;
        const guests = Math.max(1, Number(bkGuests.value) || 1);
        const addons =
          (addonDrone.checked ? Number(addonDrone.value) : 0) +
          (addonGuide.checked ? Number(addonGuide.value) : 0) +
          (addonGear.checked ? Number(addonGear.value) : 0) +
          (addonHotel && addonHotel.checked ? Number(addonHotel.value) : 0);
        const totalBdt = base * guests + addons;
        const totalUsd = (totalBdt / 118).toFixed(2);

        document.getElementById('sumBase').textContent = `৳${formatNum(base.toLocaleString('en-US'))}`;
        document.getElementById('sumGuests').textContent = `× ${formatNum(guests)}`;
        document.getElementById('sumAddons').textContent = `৳${formatNum(addons.toLocaleString('en-US'))}`;
        document.getElementById('sumTotalBdt').textContent = `৳${formatNum(totalBdt.toLocaleString('en-US'))}`;
        document.getElementById('sumTotalUsd').textContent = `≈ $${formatNum(totalUsd)} USD`;
      }

      [bkService, bkGuests, addonDrone, addonGuide, addonGear, addonHotel].forEach((ctrl) => {
        if (!ctrl) return;
        ctrl.addEventListener('change', recalc);
        ctrl.addEventListener('input', recalc);
      });
      recalc();

      bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!STATE.user) {
          openAuthModal({ type: 'nav', route: 'booking' });
          return;
        }
        const refCode = 'FK-' + Math.floor(100000 + Math.random() * 900000);
        const receipt = document.getElementById('bookingReceiptBox');
        receipt.classList.remove('hidden');
        receipt.innerHTML = `
          <strong>✅ ${t('bookingSuccessTitle')} (${refCode})</strong>
          <p style="margin-top:6px;">${t('bookingSuccessMsg')}</p>
          <p style="margin-top:6px;">📅 ${document.getElementById('bkDate').value} • ${document.getElementById('bkSlot').value}</p>
        `;
        showToast(`${t('bookingSuccessTitle')} Ref: ${refCode}`);
      });
    }

    // Contact form
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        showToast(
          STATE.lang === 'bn'
            ? 'আপনার বার্তা পাঠানো হয়েছে! ফ্লাই কুয়াকাটা টিম শীঘ্রই উত্তর দেবে।'
            : 'Message sent! The Fly Kuakata team will reply shortly.'
        );
        contactForm.reset();
      });
    }
  }

  function renderCurrentRoute(preselectId = null) {
    const D = window.FLY_DATA;
    let html = '';

    switch (STATE.route) {
      case 'bikes':
        html = renderCatalogPage('bikesBannerTitle', 'bikesBannerSub', D.bikes);
        break;
      case 'drone':
        html = renderCatalogPage('droneBannerTitle', 'droneBannerSub', D.dronePackages, 'cards-grid-2');
        break;
      case 'sunrise':
        html = renderCatalogPage('sunriseBannerTitle', 'sunriseBannerSub', D.sunriseTours);
        break;
      case 'guide':
        html = renderCatalogPage('guideBannerTitle', 'guideBannerSub', D.guides, 'cards-grid-2');
        break;
      case 'hotels':
        html = renderCatalogPage('hotelsBannerTitle', 'hotelsBannerSub', D.hotels);
        break;
      case 'booking':
        html = renderBookingPage(preselectId);
        break;
      case 'faqs':
        html = renderFaqsPage();
        break;
      case 'policy':
        html = renderPolicyPage();
        break;
      case 'contact':
        html = renderContactPage();
        break;
      case 'home':
      default:
        html = renderHome();
        break;
    }

    appMain.innerHTML = html;
    document.querySelectorAll('.nav-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === STATE.route);
    });
    wirePageEvents(preselectId);
  }

  function navigate(route, preselectId = null) {
    const target = VALID_ROUTES.includes(route) ? route : 'home';
    STATE.route = target;
    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
    mobileDrawer.classList.remove('open');
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
    renderCurrentRoute(preselectId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Global Event Bindings
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(el.getAttribute('data-nav'));
    });
  });

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
  });

  document.getElementById('footerLangBtn').addEventListener('click', () => {
    setLanguage(STATE.lang === 'en' ? 'bn' : 'en');
  });

  mobileMenuBtn.addEventListener('click', () => {
    const open = mobileDrawer.classList.toggle('open');
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
  });

  function handleAuthBtnClick() {
    if (STATE.user) {
      logout();
    } else {
      openAuthModal();
    }
  }

  headerAuthBtn.addEventListener('click', handleAuthBtnClick);
  mobileAuthBtn.addEventListener('click', () => {
    mobileDrawer.classList.remove('open');
    handleAuthBtnClick();
  });

  document.getElementById('closeAuthModal').addEventListener('click', closeAuthModal);
  document.getElementById('closeDetailModal').addEventListener('click', closeDetailModal);

  authModal.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuthModal();
  });
  detailModal.addEventListener('click', (e) => {
    if (e.target === detailModal) closeDetailModal();
  });

  // Auth Tabs
  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach((tEl) => tEl.classList.remove('active'));
      tab.classList.add('active');
      const isLogin = tab.dataset.authTab === 'login';
      document.getElementById('loginForm').classList.toggle('hidden', !isLogin);
      document.getElementById('signupForm').classList.toggle('hidden', isLogin);
    });
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const identity = document.getElementById('loginIdentity').value.trim();
    const displayName = identity.includes('@') ? identity.split('@')[0] : identity;
    completeLogin({ name: displayName || 'Traveler', identity });
  });

  document.getElementById('signupForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const country = document.getElementById('signupCountry').value.trim();
    completeLogin({ name, identity: email, country });
  });

  document.getElementById('demoLoginBtn').addEventListener('click', () => {
    completeLogin({
      name: STATE.lang === 'bn' ? 'সৈকত ট্রাভেলার' : 'Kuakata Explorer',
      identity: 'demo@flykuakata.com',
      country: 'Bangladesh / Global'
    });
  });

  // Initialize from hash
  const initialHash = window.location.hash.replace('#', '');
  if (VALID_ROUTES.includes(initialHash)) {
    STATE.route = initialHash;
  }

  document.getElementById('yearSpan').textContent = String(new Date().getFullYear());
  applyStaticTranslations();
  renderCurrentRoute();
})();
