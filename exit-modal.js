/* ============================================================
   exit-modal.js — рекламное окно при уходе (кнопка «Назад»)
   ------------------------------------------------------------
   Всё редактирование — в блоке CONFIG ниже. Остальное трогать
   не нужно.
   ============================================================ */

(function () {
  'use strict';

  // ============ НАСТРОЙКИ ============
  const CONFIG = {
    // ГЛАВНЫЙ ПЕРЕКЛЮЧАТЕЛЬ.
    // true  — показывать окно
    // false — полностью отключено (guard не ставится, «Назад» работает как обычно)
    enabled: false,

    // Путь к рекламной картинке (относительно index.html).
    // Картинка растягивается на весь экран, сохраняя пропорции (contain).
    image: 'images/exit-ad.jpg',

    // Куда ведёт кнопка «Перейти» внизу.
    // Если пусто (''), кнопка будет имитировать обычный «Назад» — уход с сайта.
    // Если http(s)-ссылка — откроется в новой вкладке.
    ctaUrl: 'https://example.com',
    ctaText: 'Перейти',

    // Частота показа:
    //   'day'     — раз в сутки (по умолчанию)
    //   'session' — раз за сессию (до закрытия вкладки)
    //   'once'    — один раз навсегда
    //   'always'  — каждый раз при заходе
    frequency: 'day',

    // Только мобильные (телефон/планшет). На десктопе окно не появится.
    mobileOnly: true,

    // Сколько миллисекунд юзер должен пробыть на сайте, прежде чем
    // мы начнём перехватывать «Назад».
    // 0     — перехватывать сразу (даже если сразу нажал «Назад»)
    // 3000  — только если он осмотрелся (рекомендую так — не бесит)
    minTimeOnSiteMs: 0,

    // Цвет фона за картинкой (если пропорции не совпадают с экраном)
    backgroundColor: '#0a0a0f',
  };
  // ====================================

  const STORAGE_KEY = 'exitModalShownAt';
  let allowLeave = false;
  let shownThisSession = false;
  let modalEl = null;
  let guardInstalled = false;

  // ---- Быстрые отсечки: не запускаем вообще ----
  if (!CONFIG.enabled) return;
  if (isPwaStandalone()) return;
  if (CONFIG.mobileOnly && !isMobile()) return;
  if (alreadyShownPerFrequency()) return;

  // ---- Установка перехвата «Назад» ----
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
      // Уже показали в этой сессии — пропускаем, пусть уходит
      allowLeave = true;
      return;
    }
    shownThisSession = true;
    markShown();
    showModal();
    // Возвращаем «сторожевую» запись, чтобы браузер не ушёл со страницы
    try {
      history.pushState({ exitGuard: true }, '', location.href);
    } catch (e) {}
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
      '<button class="exit-modal-close" type="button" aria-label="Закрыть">' +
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
      .addEventListener('click', closeModal);
    modalEl.querySelector('.exit-modal-cta')
      .addEventListener('click', onCtaClick);
    document.addEventListener('keydown', onKeyDown);

    // два rAF — чтобы transition сработал после вставки в DOM
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (modalEl) modalEl.classList.add('is-visible');
      });
    });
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
    if (e.key === 'Escape') closeModal();
  }

  function onCtaClick(e) {
    if (!CONFIG.ctaUrl) {
      // Пустой ctaUrl — ведём себя как «Назад»
      e.preventDefault();
      closeModal();
      allowLeave = true;
      setTimeout(function () { history.back(); }, 80);
      return;
    }
    // Обычная навигация: закрываем модалку, браузер сам откроет ссылку.
    // При target="_blank" наша страница остаётся открытой — модалка пропадёт.
    closeModal();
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
      // 'day'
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

  // ---- Стили (инжектятся один раз, изолированы префиксом .exit-modal) ----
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
