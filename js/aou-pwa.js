/* ============================================================
   allofus.one · install as an app (Dec 18 2026, sw v163)
   Safe on every page. Shows no UI by itself.
   - registers /sw.js after the page has loaded (same file and scope as /world/ and aou-push.js, so it is one shared worker)
   - keeps the browser's install offer (beforeinstallprompt) so our own button can use it
   - window.aouPWA = { canInstall(), isInstalled(), isIOS(), install(), onChange(fn) }
   - any element with the attribute data-aou-install becomes an install button: hidden once installed;
     where the browser offers no install prompt (iPhone/iPad, Firefox, Safari on Mac, or not offered yet) it opens /install/
   ============================================================ */
(() => {
  try {
    if (window.aouPWA) return; /* loaded twice: keep the first */
    let deferred = null; let installed = false; const subs = new Set();
    const gaEvent = (name, params) => { try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { } };
    const isIOS = () => { try { return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (e) { return false; } };
    const isInstalled = () => {
      if (installed) return true;
      try { if (window.matchMedia && ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'].some((m) => window.matchMedia('(display-mode: ' + m + ')').matches)) return true; } catch (e) { }
      try { if (navigator.standalone === true) return true; } catch (e) { }
      return false;
    };
    const canInstall = () => !!deferred && !isInstalled();
    const emit = () => { const st = { canInstall: canInstall(), isInstalled: isInstalled(), isIOS: isIOS() }; subs.forEach((fn) => { try { fn(st); } catch (e) { } }); try { wireButtons(); } catch (e) { } };
    const install = async () => {
      try {
        if (!deferred || isInstalled()) return 'unavailable';
        const ev = deferred; deferred = null; gaEvent('pwa_install_prompt');
        await ev.prompt();
        let outcome = 'dismissed'; try { const ch = await ev.userChoice; outcome = (ch && ch.outcome) === 'accepted' ? 'accepted' : 'dismissed'; } catch (e) { }
        if (outcome === 'accepted') gaEvent('pwa_install_accepted');
        emit(); return outcome;
      } catch (e) { deferred = null; try { emit(); } catch (er) { } return 'unavailable'; }
    };
    const onChange = (fn) => { if (typeof fn !== 'function') return () => { }; subs.add(fn); return () => subs.delete(fn); };
    window.aouPWA = { canInstall, isInstalled, isIOS, install, onChange };

    window.addEventListener('beforeinstallprompt', (e) => { try { e.preventDefault(); deferred = e; emit(); } catch (er) { } });
    window.addEventListener('appinstalled', () => { try { installed = true; deferred = null; gaEvent('pwa_installed'); emit(); } catch (e) { } });
    try { const mq = window.matchMedia && window.matchMedia('(display-mode: standalone)'); if (mq && mq.addEventListener) mq.addEventListener('change', () => emit()); } catch (e) { }

    /* buttons marked data-aou-install */
    function wireButtons() {
      document.querySelectorAll('[data-aou-install]').forEach((b) => {
        try {
          if (isInstalled()) { b.hidden = true; return; }
          if (b.dataset.aouInstallWired === '1') return; b.dataset.aouInstallWired = '1';
          b.addEventListener('click', async (ev) => {
            try {
              ev.preventDefault();
              const r = canInstall() ? await install() : 'unavailable';
              if (r === 'unavailable' && location.pathname !== '/install/') location.href = '/install/';
              else if (r === 'unavailable') { const t = document.getElementById('steps') || document.querySelector('[data-aou-steps]'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            } catch (e) { try { location.href = '/install/'; } catch (er) { } }
          });
        } catch (e) { }
      });
    }
    /* a button drawn after the re-check window still works: one page-level listener covers it (a link falls through to /install/ when no prompt is on offer) */
    try { document.addEventListener('click', (ev) => { try { const b = ev.target && ev.target.closest && ev.target.closest('[data-aou-install]'); if (!b || b.dataset.aouInstallWired === '1') return; if (canInstall()) { ev.preventDefault(); install(); } } catch (e) { } }, true); } catch (e) { }
    /* buttons can arrive later (the feed renders after load): re-check for a short while, then on demand via onChange */
    const startWire = () => { try { wireButtons(); let n = 0; const t = setInterval(() => { try { wireButtons(); } catch (e) { } if (++n > 20) clearInterval(t); }, 1500); } catch (e) { } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startWire, { once: true }); else startWire();

    /* the service worker (push, the 3D world cache and the offline page all live in /sw.js); registering the same URL again is harmless */
    const register = () => { try { if (!('serviceWorker' in navigator) || !window.isSecureContext) return; navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => { }); } catch (e) { } };
    if (document.readyState === 'complete') register(); else window.addEventListener('load', register, { once: true });
  } catch (e) { }
})();
