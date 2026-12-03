/**
 * ULTECH POWER — GLOBAL WIDGETS (Animated WhatsApp Button & Cookie Consent Banner)
 */
(function () {
  if (window.__ultechWidgetsInitialized) return;
  window.__ultechWidgetsInitialized = true;

  const CONSENT_KEY = 'ultech_cookie_consent';
  const SESSION_DISMISS_KEY = 'ultech_cookie_dismissed';
  const WIN_PREFIX = 'ULTECH_CONSENT:';

  function initUltechWidgets() {
    initWhatsAppButton();
    initCookieConsentBanner();
    initCookiePolicyPageControls();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUltechWidgets);
  } else {
    initUltechWidgets();
  }

  /* ---------------------------------------------------------------------------
   * 1. FLOATING WHATSAPP BUTTON (BOTTOM-RIGHT WITH MOTION)
   * ------------------------------------------------------------------------ */
  function initWhatsAppButton() {
    if (document.getElementById('ultech-whatsapp-float')) return;

    const waBtn = document.createElement('a');
    waBtn.id = 'ultech-whatsapp-float';
    waBtn.href =
      'https://wa.me/919422454693?text=Hello%20Ultech%20Power%2C%20I%20would%20like%20to%20enquire%20about%20your%20solar%20solutions.';
    waBtn.target = '_blank';
    waBtn.rel = 'noopener noreferrer';
    waBtn.setAttribute('aria-label', 'Chat with Ultech Power on WhatsApp (+91 94224 54693)');
    waBtn.className = 'ultech-wa-float group';

    waBtn.innerHTML = `
      <span class="ultech-wa-ring" aria-hidden="true"></span>
      <span class="ultech-wa-ring ultech-wa-ring-delay" aria-hidden="true"></span>
      <span class="ultech-wa-tooltip hidden md:flex items-center gap-1.5" aria-hidden="true">
        <span class="w-2 h-2 rounded-full bg-[#25D366] animate-pulse"></span>
        <span>WhatsApp Sales</span>
      </span>
      <span class="ultech-wa-circle">
        <svg viewBox="0 0 32 32" class="w-7 h-7 fill-current text-white" aria-hidden="true">
          <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16.004c0 2.353.614 4.651 1.781 6.678L2.56 29.52l7.012-1.839a13.28 13.28 0 006.432 1.656h.005c7.363 0 13.336-5.973 13.336-13.333 0-3.562-1.387-6.91-3.905-9.429a13.247 13.247 0 00-9.436-3.908zm7.766 18.898c-.325.916-1.908 1.751-2.646 1.855-.672.095-1.523.135-2.458-.154-.568-.18-1.298-.42-2.231-.823-3.924-1.695-6.486-5.641-6.681-5.901-.195-.26-1.594-2.121-1.594-4.046 0-1.925 1.008-2.872 1.366-3.262.358-.391.781-.488 1.041-.488.26 0 .521.003.748.014.24.012.562-.091.879.671.325.781 1.105 2.707 1.203 2.902.098.195.163.423.033.683-.13.26-.195.423-.391.65-.195.228-.41.509-.586.684-.195.195-.399.406-.171.797.228.39 1.013 1.671 2.175 2.707 1.494 1.332 2.754 1.745 3.144 1.94.391.195.619.163.846-.098.228-.26.976-1.139 1.236-1.529.26-.391.521-.325.879-.195.358.13 2.278 1.074 2.668 1.269.391.195.651.293.748.456.098.163.098.943-.228 1.86z"/>
        </svg>
      </span>
    `;

    document.body.appendChild(waBtn);
  }

  /* ---------------------------------------------------------------------------
   * 2. COOKIE CONSENT BANNER ("We use cookies" with Ultech Emoji Logo)
   * Multi-layer persistence: HTTP Cookie + localStorage + sessionStorage + window.name
   * ------------------------------------------------------------------------ */

  function readCookie(name) {
    try {
      const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
      return match ? decodeURIComponent(match[1]) : null;
    } catch (e) {
      return null;
    }
  }

  function writeCookie(name, value, maxAgeSeconds) {
    try {
      document.cookie =
        name +
        '=' +
        encodeURIComponent(value) +
        '; path=/; max-age=' +
        maxAgeSeconds +
        '; SameSite=Lax';
    } catch (e) { }
  }

  function readWindowNameConsent() {
    try {
      if (typeof window.name === 'string' && window.name.indexOf(WIN_PREFIX) !== -1) {
        const part = window.name.split(WIN_PREFIX)[1].split(';')[0];
        if (part === 'accepted' || part === 'rejected') return part;
      }
    } catch (e) { }
    return null;
  }

  function writeWindowNameConsent(status) {
    try {
      const clean =
        typeof window.name === 'string'
          ? window.name.replace(new RegExp(WIN_PREFIX + '[^;]*;?'), '')
          : '';
      window.name = clean + WIN_PREFIX + status + ';';
    } catch (e) { }
  }

  function getSavedConsent() {
    // 1. Check localStorage
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      if (raw) {
        if (raw === 'accepted' || raw === 'rejected') return { status: raw };
        const parsed = JSON.parse(raw);
        if (parsed && parsed.status) return parsed;
      }
    } catch (e) { }

    // 2. Check browser HTTP cookie
    const cookieVal = readCookie(CONSENT_KEY);
    if (cookieVal === 'accepted' || cookieVal === 'rejected') {
      return { status: cookieVal };
    }

    // 3. Check sessionStorage
    try {
      const sRaw = sessionStorage.getItem(CONSENT_KEY);
      if (sRaw === 'accepted' || sRaw === 'rejected') return { status: sRaw };
    } catch (e) { }

    // 4. Check window.name (covers file:// navigation in the same tab)
    const winVal = readWindowNameConsent();
    if (winVal) return { status: winVal };

    return null;
  }

  function isSessionDismissed() {
    try {
      if (sessionStorage.getItem(SESSION_DISMISS_KEY) === '1') return true;
    } catch (e) { }
    try {
      if (typeof window.name === 'string' && window.name.indexOf(WIN_PREFIX + 'dismissed') !== -1) {
        return true;
      }
    } catch (e) { }
    return false;
  }

  function saveConsent(status) {
    const payload = JSON.stringify({ status: status, updatedAt: new Date().toISOString() });
    try {
      localStorage.setItem(CONSENT_KEY, payload);
    } catch (e) { }
    try {
      sessionStorage.setItem(CONSENT_KEY, status);
    } catch (e) { }
    writeCookie(CONSENT_KEY, status, 31536000); // 1 year
    writeWindowNameConsent(status);
    updatePolicyPageStatus(status);
  }

  function hideBanner(banner) {
    if (!banner) return;
    banner.style.pointerEvents = 'none';
    banner.classList.remove('ultech-cookie-visible');
    banner.classList.add('ultech-cookie-hiding');
    setTimeout(() => {
      if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    }, 320);
  }

  function createAndShowBanner(force) {
    if (!force && (getSavedConsent() || isSessionDismissed())) return;
    if (document.getElementById('ultech-cookie-banner')) return;

    const banner = document.createElement('aside');
    banner.id = 'ultech-cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', 'Cookie Consent');
    banner.className = 'ultech-cookie-banner';

    banner.innerHTML = `
      <button type="button" id="ultech-cookie-close" aria-label="Close cookie banner"
        class="absolute top-2.5 right-2.5 sm:top-3 sm:right-3.5 w-11 h-11 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#16a34a] hover:bg-emerald-50 transition-colors cursor-pointer">
        <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
        </svg>
      </button>
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-6">
        <div class="flex items-center gap-3 pr-8 sm:pr-0">
          <div class="shrink-0 flex items-center justify-center">
            <img src="images/ultech-emoji.png" onerror="this.onerror=null;this.src='assets/Ultech Emoji.png';"
              alt="Ultech Power Mascot" width="84" height="84"
              class="w-11 h-11 sm:w-20 sm:h-20 object-contain drop-shadow-sm ultech-cookie-mascot">
          </div>
          <h3 class="sm:hidden font-display font-bold text-base text-[#0F172A] leading-snug">
            We use cookies
          </h3>
        </div>
        <div class="flex-1 text-left">
          <h3 class="hidden sm:block font-display font-bold text-[19px] text-[#0F172A] leading-snug mb-1">
            We use cookies
          </h3>
          <p class="text-[11px] sm:text-[13px] text-slate-600 leading-snug sm:leading-relaxed">
            We use cookies to improve your experience and analyze traffic. Clicking <strong class="font-semibold text-slate-800">"Accept All"</strong> agrees to cookies.
            <a href="privacy-policy.html" class="text-[#034EA2] underline font-semibold hover:text-[#16a34a] transition-colors">Privacy Policy</a>
          </p>
        </div>
        <div class="flex flex-row sm:flex-col items-center gap-2 shrink-0 w-full sm:w-auto sm:min-w-[168px]">
          <button type="button" id="ultech-cookie-accept"
            class="flex-1 sm:w-full min-h-[44px] px-4 sm:px-6 py-2.5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-display font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer">
            Accept All
          </button>
          <button type="button" id="ultech-cookie-reject"
            class="flex-1 sm:w-full min-h-[44px] px-4 sm:px-6 py-2 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-400/70 font-display font-medium text-xs sm:text-sm transition-all cursor-pointer">
            Reject Cookies
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(banner);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        banner.classList.add('ultech-cookie-visible');
      });
    });

    banner.querySelector('#ultech-cookie-accept').addEventListener('click', () => {
      saveConsent('accepted');
      hideBanner(banner);
    });

    banner.querySelector('#ultech-cookie-reject').addEventListener('click', () => {
      saveConsent('rejected');
      hideBanner(banner);
    });

    banner.querySelector('#ultech-cookie-close').addEventListener('click', () => {
      try {
        sessionStorage.setItem(SESSION_DISMISS_KEY, '1');
      } catch (e) { }
      writeWindowNameConsent('dismissed');
      hideBanner(banner);
    });
  }

  function initCookieConsentBanner() {
    if (getSavedConsent() || isSessionDismissed()) return;
    setTimeout(() => createAndShowBanner(false), 250);
  }

  function updatePolicyPageStatus(status) {
    const badge = document.getElementById('cookie-consent-status-badge');
    if (!badge) return;
    if (status === 'accepted') {
      badge.textContent = 'Current Preference: All Cookies Accepted';
      badge.className = 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-[#15803d] border border-emerald-200';
    } else if (status === 'rejected') {
      badge.textContent = 'Current Preference: Non-Essential Cookies Rejected';
      badge.className = 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300';
    } else {
      badge.textContent = 'Current Preference: Not Set Yet';
      badge.className = 'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200';
    }
  }

  function initCookiePolicyPageControls() {
    const saved = getSavedConsent();
    updatePolicyPageStatus(saved ? saved.status : null);

    const btnAccept = document.getElementById('policy-accept-cookies');
    const btnReject = document.getElementById('policy-reject-cookies');
    if (btnAccept) {
      btnAccept.addEventListener('click', () => {
        saveConsent('accepted');
        const banner = document.getElementById('ultech-cookie-banner');
        if (banner) hideBanner(banner);
      });
    }
    if (btnReject) {
      btnReject.addEventListener('click', () => {
        saveConsent('rejected');
        const banner = document.getElementById('ultech-cookie-banner');
        if (banner) hideBanner(banner);
      });
    }
  }

  window.openCookieSettings = function () {
    try {
      sessionStorage.removeItem(SESSION_DISMISS_KEY);
    } catch (e) { }
    createAndShowBanner(true);
  };
})();
