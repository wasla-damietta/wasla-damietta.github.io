/* وصلة — تثبيت التطبيق + حالة النت + التحديثات
   الملف ده بيتحمّل في كل الصفحات. */

(function () {
  'use strict';

  const standalone = () =>
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let deferred = null;
  let installed = standalone();

  let chip = null;
  function ensureChip() {
    if (chip) return chip;
    chip = document.createElement('div');
    chip.className = 'pwa-chip';
    chip.id = 'pwaChip';
    chip.hidden = true;
    document.body.appendChild(chip);
    return chip;
  }

  function showChip(html, onClick, cls) {
    const el = ensureChip();
    el.className = 'pwa-chip' + (cls ? ' ' + cls : '') + (document.querySelector('.bottomnav') ? '' : ' no-nav');
    el.innerHTML = html;
    el.hidden = false;
    if (onClick) {
      const b = el.querySelector('[data-act]');
      if (b) b.onclick = onClick;
    }
  }

  function hideChip() {
    if (chip) chip.hidden = true;
  }

  function refreshInstallUI() {
    const row = document.getElementById('accInstall');
    const can = !!deferred && !installed;
    if (row) row.hidden = !can;
  }

  async function promptInstall() {
    if (!deferred) return false;
    const ev = deferred;
    deferred = null;
    try {
      ev.prompt();
      const choice = await ev.userChoice;
      hideChip();
      refreshInstallUI();
      return choice && choice.outcome === 'accepted';
    } catch (_) {
      return false;
    }
  }

  window.waslaInstall = { canInstall: () => !!deferred && !installed, prompt: promptInstall, isStandalone: standalone };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    installed = standalone();
    refreshInstallUI();
    if (installed) return;
    showChip(
      '<span class="pwa-chip-t">ثبّت وصلة على شاشتك</span><button class="pwa-chip-b" data-act="1">ثبّت</button>',
      promptInstall
    );
  });

  window.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
    hideChip();
    refreshInstallUI();
    try { localStorage.setItem('wasla_installed', '1'); } catch (_) {}
  });

  function maybeShowIOSHint() {
    if (!isIOS || standalone()) return;
    let seen = null;
    try { seen = localStorage.getItem('wasla_ios_hint'); } catch (_) {}
    if (seen === 'off') return;
    showChip(
      '<span class="pwa-chip-t">ثبّت وصلة: <b>شارك</b> ← <b>إضافة إلى الشاشة الرئيسية</b></span>' +
      '<button class="pwa-chip-b" data-act="1">تمام</button>',
      () => {
        try { localStorage.setItem('wasla_ios_hint', 'off'); } catch (_) {}
        hideChip();
      }
    );
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-pwa-install]');
    if (!t) return;
    e.preventDefault();
    if (deferred) return void promptInstall();
    if (isIOS) {
      showChip(
        '<span class="pwa-chip-t">على الآيفون: <b>شارك</b> ← <b>إضافة إلى الشاشة الرئيسية</b></span><button class="pwa-chip-b" data-act="1">تمام</button>',
        hideChip
      );
    }
  });

  let banner = null;
  function ensureBanner() {
    if (banner) return banner;
    banner = document.createElement('div');
    banner.className = 'offline-banner';
    banner.id = 'offlineBanner';
    banner.textContent = 'مفيش نت — بتشوف النسخة المحفوظة من التطبيق';
    banner.hidden = true;
    document.body.appendChild(banner);
    return banner;
  }

  function syncOnline() {
    const off = !navigator.onLine;
    document.documentElement.classList.toggle('is-offline', off);
    ensureBanner().hidden = !off;
    document.querySelectorAll('.leaflet-container').forEach((m) => m.classList.toggle('map-offline', off));
  }

  window.addEventListener('online', syncOnline);
  window.addEventListener('offline', syncOnline);

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol === 'file:') return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            showChip(
              '<span class="pwa-chip-t">في تحديث جديد لوصلّة</span><button class="pwa-chip-b" data-act="1">حدّث</button>',
              () => { nw.postMessage({ type: 'SKIP_WAITING' }); }
            );
          }
        });
      });
    }).catch(() => {});
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      location.reload();
    });
  }

  function init() {
    syncOnline();
    refreshInstallUI();
    if (installed) return;
    maybeShowIOSHint();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  setInterval(refreshInstallUI, 1500);

  registerSW();
})();
