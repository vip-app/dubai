/* ============================================================
   exit-modal.js — рекламное окно при уходе (кнопка «Назад»)
   ------------------------------------------------------------
   Всё редактирование — в блоке CONFIG ниже.
   ============================================================ */

(function () {
  'use strict';

  // ============ НАСТРОЙКИ ============
  const CONFIG = {
    // ГЛАВНЫЙ ПЕРЕКЛЮЧАТЕЛЬ.
    // true  — показывать окно
    // false — полностью отключено
    enabled: false,

    // Путь к рекламной картинке (относительно index.html).
    image: 'images/exit-ad.jpg',

    // Куда ведёт кнопка «Перейти».
    // Если пусто ('') — ведёт себя как крестик (уход назад).
    // Если http(s) — откроется в новой вкладке.
    ctaUrl: 'https://example.com',
    ctaText: 'Перейти',

    // Частота показа: 'day' | 'session' | 'once' | 'always'
    frequency: 'day',

    // Только мобильные. На десктопе окно не появится.
    mobileOnly: true,

    // Сколько миллисекунд юзер должен пробыть на сайте, прежде чем
    // перехватывать «Назад».
    // 0    — перехватывать сразу
    // 3000 — только если он осмотрелся (рекомендую так — не бесит)
    minTimeOnSiteMs: 0,

    // Цвет фона за картинкой
    backgroundColor: '#0a0a0f',
  };
  // ====================================

  const STORAGE_KEY = 'exitModalShownAt';
  let allowLeave = false;
  let shownThisSession = false;
  let modalEl = null;
  let guardInstalled = false;

  // ---- Быстрые отсечки ----
  if (!CONFIG.enabled) return;
  if (isPwaStandalone()) return;
  if (CONFIG.mobileOnly && !isMobile()) return;
  if (alreadyShownPerFrequency()) return;

  // Если неоткуда возвращаться (открыли напрямую в новой вкладке) —
  // перехватывать «Назад» бессмысленно.
  if (history.length <= 1) return;

  // ---- Установка перехвата ----
  if (CONFIG.minTimeOnSiteMs > 0) {
    setTimeout(installGuard, CONFIG.minTimeOnSiteMs);
  } else {
    installGuard();
  }

  function installGuard() {
    if (guardInstalled) return;
    guardInstalled = true;
    try {
      history.pushState({ exitGuard: true }, '', location.href);
    } catch (e) { /* Safari private mode иногда кидает */ }
    window.addEventListener('popstate', onPopState);
  }

  function onPopState() {
    if (allowLeave) return;
    if (shownThisSession) {
      // Уже показали в этой сессии — пропускаем.
      // Пользователь уходит (cross-document), окно не мешает.
      allowLeave = true;
      return;
    }
    shownThisSession = true;
    markShown();
    showModal();
    // НЕ делаем pushState! Пользователь остаётся на индекс N-1.
    // Следующий Back (или клик X) уводит на индекс N-2 — реальный уход.
  }

  // ---- Модалка ----
  function showModal() {
    if (modalEl) return;
    injectStyles();

    modalEl = document.createElement('div');
    modalEl.className = 'exit-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Рекламное предложение');
    modalEl.style.background = CONFIG.backgroundColor;

    const isExternal = /^https?:\/\//i.test(CONFIG.ctaUrl || '');
    const ctaHref = CONFIG.ctaUrl || '#';

    modalEl.innerHTML =
      '<div class="exit-modal-bg"></div>' +
      '<button class="exit-modal-close" type="button" aria-label="Закрыть и перейти">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
        'stroke="currentColor" stroke-width="2.5" stroke-linecap="round" ' +
        'stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
      '</button>' +
      '<a class="exit-modal-cta" href="' + escapeAttr(ctaHref) + '"' +
        (isExternal ? ' target="_blank" rel="noopener noreferrer"' : '') +
      '>' + escapeHtml(CONFIG.ctaText) + '</a>';

    modalEl.querySelector('.exit-modal-bg').style.backgroundImage =
      'url("' + CONFIG.image.replace(/"/g, '%22') + '")';

    document.body.appendChild(modalEl);
    document.body.style.overflow = 'hidden';

    modalEl.querySelector('.exit-modal-close')
      .addEventListener('click', closeAndLeave);
    modalEl.querySelector('.exit-modal-cta')
      .addEventListener('click', onCtaClick);
    document.addEventListener('keydown', onKeyDown);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (modalEl) modalEl.classList.add('is-visible');
      });
    });
  }

  // Крестик = закрыть окно и уйти на предыдущую страницу.
  function closeAndLeave() {
    closeModal();
    allowLeave = true;
    try {
      history.back();
    } catch (e) {}
  }

  function onCtaClick(e) {
    if (!CONFIG.ctaUrl) {
      // CTA без ссылки ведёт себя как крестик
      e.preventDefault();
      closeAndLeave();
      return;
    }
    // Обычный <a>: браузер откроет ссылку сам (target="_blank").
    // Наша модалка закрывается, наша вкладка остаётся на сайте.
    closeModal();
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.remove('is-visible');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKeyDown);
    const el = modalEl;
    modalEl = null;
    setTimeout(function () { el.remove(); }, 250);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') closeAndLeave();
  }

  // ---- Проверки ----
  function isPwaStandalone() {
    return (window.matchMedia &&
            window.matchMedia('(display-mode: standalone)').matches) ||
           window.navigator.standalone === true;
  }

  function isMobile() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      return true;
    }
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  }

  function alreadyShownPerFrequency() {
    if (CONFIG.frequency === 'always') return false;
    try {
      if (CONFIG.frequency === 'session') {
        return sessionStorage.getItem(STORAGE_KEY) === '1';
      }
      if (CONFIG.frequency === 'once') {
        return localStorage.getItem(STORAGE_KEY) != null;
      }
      const v = localStorage.getItem(STORAGE_KEY);
      if (!v) return false;
      return new Date(v).toDateString() === new Date().toDateString();
    } catch (e) {
      return false;
    }
  }

  function markShown() {
    try {
      if (CONFIG.frequency === 'session') {
        sessionStorage.setItem(STORAGE_KEY, '1');
      } else {
        localStorage.setItem(STORAGE_KEY, new Date().toISOString());
      }
    } catch (e) {}
  }

  // ---- Стили ----
  function injectStyles() {
    if (document.getElementById('exit-modal-styles')) return;
    const style = document.createElement('style');
    style.id = 'exit-modal-styles';
    style.textContent = [
      '.exit-modal{position:fixed;inset:0;z-index:10000;display:flex;',
      'flex-direction:column;opacity:0;transition:opacity .25s ease;',
      'font-family:-apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif}',
      '.exit-modal.is-visible{opacity:1}',
      '.exit-modal-bg{position:absolute;inset:0;background-size:contain;',
      'background-position:center;background-repeat:no-repeat}',
      '.exit-modal-close{position:absolute;top:calc(env(safe-area-inset-top,0px) + 16px);',
      'right:16px;width:44px;height:44px;border-radius:50%;',
      'background:rgba(0,0,0,.55);color:#fff;display:flex;align-items:center;',
      'justify-content:center;cursor:pointer;border:none;padding:0;',
      '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);',
      'z-index:2;transition:transform .15s ease}',
      '.exit-modal-close:active{transform:scale(.9)}',
      '.exit-modal-cta{position:absolute;left:16px;right:16px;',
      'bottom:calc(env(safe-area-inset-bottom,0px) + 24px);',
      'padding:16px 20px;background:var(--accent-grad,',
      'linear-gradient(135deg,#ff6b35 0%,#ffb84d 100%));color:#fff;',
      'text-align:center;text-decoration:none;border-radius:16px;',
      'font-weight:800;font-size:16px;letter-spacing:-.2px;',
      'box-shadow:0 8px 28px rgba(255,107,53,.5);z-index:2;',
      'transition:transform .15s ease;display:block}',
      '.exit-modal-cta:active{transform:scale(.97)}',
    ].join('');
    document.head.appendChild(style);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;',
               '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escapeAttr(s) { return escapeHtml(s); }
})();
