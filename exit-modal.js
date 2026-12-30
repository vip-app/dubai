/* ============================================================
   exit-modal.js — рекламное окно при уходе (кнопка «Назад»)
   ------------------------------------------------------------
   Полностью автономный файл: настройки + логика + рекламный
   баннер. Ничего больше подключать не нужно.
   ============================================================ */

(function () {
  'use strict';

  // ============ НАСТРОЙКИ ============
  const CONFIG = {
    // ГЛАВНЫЙ ПЕРЕКЛЮЧАТЕЛЬ.
    // true  — показывать окно
    // false — полностью отключено
    enabled: true,

    // Частота показа: 'day' | 'session' | 'once' | 'always'
    frequency: 'day',

    // Только мобильные. На десктопе окно не появится.
    mobileOnly: true,

    // Сколько миллисекунд юзер должен пробыть на сайте, прежде чем
    // перехватывать «Назад».
    // 0    — перехватывать сразу
    // 3000 — только если он осмотрелся (рекомендую так — не бесит)
    minTimeOnSiteMs: 0,

    // Цвет фона за iframe (виден на время fade-анимации).
    // Должен совпадать с body-фоном внутри BANNER_HTML.
    backgroundColor: '#1a1a1a',
  };
  // ====================================

  // ============ РЕКЛАМНЫЙ БАННЕР (HTML) ============
  // Внимание: правки только здесь. В CTA-ссылке обязателен
  // target="_blank" — иначе она откроется внутри iframe.
  const BANNER_HTML = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Баннер — Изучаем арабский</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<style>
    * { box-sizing: border-box; margin: 0; padding: 0; }

    html, body {
        width: 100%;
        min-height: 100vh;
        background: #1a1a1a;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Nunito', 'Segoe UI', Tahoma, sans-serif;
        padding: 20px;
    }

    .banner {
        position: relative;
        width: min(1080px, 100%);
        aspect-ratio: 9 / 16;
        max-height: 96vh;
        background: linear-gradient(160deg, #ffffff 0%, #f0fbe8 45%, #e2f7d4 100%);
        border-radius: 28px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        box-shadow: 0 30px 80px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255,255,255,0.04);
        isolation: isolate;
    }

    .banner::before {
        content: 'ع';
        position: absolute;
        right: -8%;
        top: -10%;
        font-family: 'Noto Naskh Arabic', serif;
        font-size: 62vmin;
        font-weight: 700;
        color: rgba(88, 204, 2, 0.07);
        line-height: 1;
        pointer-events: none;
        z-index: 0;
    }
    .banner::after {
        content: '';
        position: absolute;
        left: -20%;
        bottom: -15%;
        width: 70%;
        height: 70%;
        background: radial-gradient(circle, rgba(28, 176, 246, 0.14), transparent 65%);
        pointer-events: none;
        z-index: 0;
    }

    .header {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 5% 7% 0;
    }
    .brand {
        display: flex;
        align-items: center;
        gap: 2.2%;
    }
    .brand-mark {
        width: clamp(36px, 6vmin, 72px);
        height: clamp(36px, 6vmin, 72px);
        background: linear-gradient(135deg, #58cc02, #7ed321);
        color: white;
        border-radius: 24%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Noto Naskh Arabic', serif;
        font-size: clamp(1.1rem, 2.6vmin, 2.2rem);
        font-weight: 700;
        box-shadow: 0 3px 0 #46a302;
    }
    .brand-name {
        font-weight: 900;
        font-size: clamp(0.95rem, 2vmin, 1.6rem);
        color: #3c3c3c;
        letter-spacing: -0.02em;
    }
    .badge-top {
        background: #ffc800;
        color: #3c3c3c;
        font-weight: 900;
        font-size: clamp(0.6rem, 1.1vmin, 0.95rem);
        padding: 0.45em 0.9em;
        border-radius: 999px;
        box-shadow: 0 2px 0 #d9a600;
        letter-spacing: 0.02em;
        text-transform: uppercase;
    }

    .hero {
        position: relative;
        z-index: 2;
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 0 8%;
    }

    .arabic-greeting {
        font-family: 'Noto Naskh Arabic', serif;
        direction: rtl;
        font-size: clamp(1.6rem, 4.5vmin, 3.5rem);
        font-weight: 700;
        color: #58cc02;
        line-height: 1.2;
        margin-bottom: 2.5%;
        text-shadow: 0 2px 0 rgba(70, 163, 2, 0.15);
    }

    .headline {
        font-size: clamp(1.8rem, 5.5vmin, 4.2rem);
        font-weight: 900;
        color: #3c3c3c;
        line-height: 1.05;
        letter-spacing: -0.03em;
        margin-bottom: 3%;
    }
    .headline .accent {
        color: #58cc02;
        position: relative;
        white-space: nowrap;
    }
    .headline .accent::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: -0.08em;
        height: 0.18em;
        background: rgba(88, 204, 2, 0.25);
        border-radius: 999px;
        z-index: -1;
    }

    .subtitle {
        font-size: clamp(0.85rem, 1.7vmin, 1.35rem);
        color: #7a7a7a;
        line-height: 1.45;
        font-weight: 600;
        max-width: 85%;
        margin-bottom: 5%;
    }

    .features {
        display: flex;
        gap: 2%;
        width: 100%;
        max-width: 92%;
        margin-bottom: 6%;
    }
    .feature {
        flex: 1;
        background: white;
        border: 2px solid #e8f7dc;
        border-radius: 16px;
        padding: 3.5% 2%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4%;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    }
    .feature-icon {
        font-size: clamp(1.1rem, 2.8vmin, 2.2rem);
        line-height: 1;
    }
    .feature-num {
        font-size: clamp(0.95rem, 2.2vmin, 1.8rem);
        font-weight: 900;
        color: #58cc02;
        line-height: 1;
    }
    .feature-label {
        font-size: clamp(0.55rem, 1.05vmin, 0.9rem);
        font-weight: 800;
        color: #7a7a7a;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        text-align: center;
    }

    .cta {
        display: inline-flex;
        align-items: center;
        gap: 0.5em;
        background: #58cc02;
        color: white;
        font-weight: 900;
        font-size: clamp(0.95rem, 2.2vmin, 1.75rem);
        padding: 0.85em 2.2em;
        border-radius: 18px;
        box-shadow: 0 6px 0 #46a302;
        letter-spacing: 0.01em;
        text-decoration: none;
        transition: all 0.15s;
        animation: pulse 2s ease-in-out infinite;
    }
    .cta:hover {
        background: #4caf00;
        transform: translateY(-2px);
        box-shadow: 0 8px 0 #46a302;
    }
    .cta:active {
        transform: translateY(4px);
        box-shadow: 0 2px 0 #46a302;
    }

    @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.03); }
    }

    .footer {
        position: relative;
        z-index: 2;
        padding: 3.5% 7%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3%;
        color: #7a7a7a;
        font-size: clamp(0.65rem, 1.2vmin, 1rem);
        font-weight: 700;
        border-top: 2px solid rgba(88, 204, 2, 0.15);
        margin-top: auto;
    }
    .footer-item {
        display: flex;
        align-items: center;
        gap: 0.4em;
    }
    .footer-dot {
        width: 4px;
        height: 4px;
        background: #58cc02;
        border-radius: 50%;
    }

    @media (max-width: 380px) {
        .banner { border-radius: 18px; }
    }
</style>
</head>
<body>

<div class="banner">

    <div class="header">
        <div class="brand">
            <div class="brand-mark">ع</div>
            <div class="brand-name">Арабский</div>
        </div>
    </div>

    <div class="hero">
        <div class="arabic-greeting">أَهْلاً وَسَهْلاً</div>

        <h1 class="headline">
            Изучай <span class="accent">арабский</span><br>
            играючи
        </h1>

        <p class="subtitle">
            Короткие упражнения, стрики, монеты — как в игре, только вместо очков — настоящий арабский.
        </p>

        <div class="features">
            <div class="feature">
                <div class="feature-icon">📚</div>
                <div class="feature-num">20+</div>
                <div class="feature-label">Уроков</div>
            </div>
            <div class="feature">
                <div class="feature-icon">✍️</div>
                <div class="feature-num">1000+</div>
                <div class="feature-label">Заданий</div>
            </div>
            <div class="feature">
                <div class="feature-icon">🎓</div>
                <div class="feature-num">150+</div>
                <div class="feature-label">Вопросов</div>
            </div>
        </div>

        <a href="https://kalimat.pwa5.ru" target="_blank" rel="noopener noreferrer" class="cta">Начать учиться →</a>
    </div>

    <div class="footer">
        <div class="footer-item">🪙 Монеты</div>
        <div class="footer-dot"></div>
        <div class="footer-item">🔥 Стрик</div>
        <div class="footer-dot"></div>
        <div class="footer-item">🌙 Мединский курс</div>
    </div>

</div>

</body>
</html>`;
  // ================================================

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

  // ---- Установка перехвата ----
  if (CONFIG.minTimeOnSiteMs > 0) {
    setTimeout(installGuard, CONFIG.minTimeOnSiteMs);
  } else {
    installGuard();
  }

   function installGuard() {
     if (guardInstalled) return;
     guardInstalled = true;
   
     // Если после reload мы уже на «сторожевой» записи — не push'им вторую.
     // history.state переживает reload страницы.
     if (history.state && history.state.exitGuard) {
       window.addEventListener('popstate', onPopState);
       return;
     }
   
     try {
       history.pushState({ exitGuard: true }, '', location.href);
     } catch (e) {}
     window.addEventListener('popstate', onPopState);
   }

  function onPopState() {
    if (allowLeave) return;
    if (shownThisSession) {
      allowLeave = true;
      return;
    }
    shownThisSession = true;
    markShown();
    showModal();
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

    modalEl.innerHTML =
      '<iframe class="exit-modal-frame" ' +
        'frameborder="0" loading="eager" ' +
      '></iframe>' +
      '<button class="exit-modal-close" type="button" aria-label="Закрыть и перейти">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" ' +
        'stroke="currentColor" stroke-width="2.5" stroke-linecap="round" ' +
        'stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
      '</button>';

    const frame = modalEl.querySelector('.exit-modal-frame');
    frame.srcdoc = BANNER_HTML;

    // Escape внутри iframe (когда фокус переехал в него)
    frame.addEventListener('load', function () {
      try {
        var doc = frame.contentDocument;
        if (doc) {
          doc.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeAndLeave();
          });
        }
      } catch (e) {}
    });

    document.body.appendChild(modalEl);
    document.body.style.overflow = 'hidden';

    modalEl.querySelector('.exit-modal-close')
      .addEventListener('click', closeAndLeave);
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
    try { history.back(); } catch (e) {}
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
      '.exit-modal{position:fixed;inset:0;z-index:10000;opacity:0;',
      'transition:opacity .25s ease}',
      '.exit-modal.is-visible{opacity:1}',
      '.exit-modal-frame{position:absolute;inset:0;width:100%;height:100%;',
      'border:none;display:block;background:transparent;z-index:1}',
      '.exit-modal-close{position:absolute;top:calc(env(safe-area-inset-top,0px) + 12px);',
      'right:12px;width:44px;height:44px;border-radius:50%;',
      'background:rgba(0,0,0,.55);color:#fff;display:flex;align-items:center;',
      'justify-content:center;cursor:pointer;border:none;padding:0;',
      '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);',
      'z-index:2;transition:transform .15s ease}',
      '.exit-modal-close:active{transform:scale(.9)}',
    ].join('');
    document.head.appendChild(style);
  }
})();
