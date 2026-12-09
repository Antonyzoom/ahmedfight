// Pause screen for portrait browsers. Android requests landscape at the activity level.
(() => {
  'use strict';
  const cabinet = document.getElementById('cabinet');
  if (!cabinet) return;
  const portrait = window.matchMedia('(orientation: portrait)');
  const screen = document.createElement('section');
  screen.id = 'rotate-screen';
  screen.setAttribute('aria-labelledby', 'rotate-title');
  screen.hidden = true;
  screen.innerHTML = `<div class="rotate-card">
    <div class="rotate-icon" aria-hidden="true">
      <svg viewBox="0 0 96 76" fill="none" focusable="false">
        <rect x="11" y="12" width="32" height="53" rx="6" stroke="currentColor" stroke-width="2" opacity=".36"/>
        <path d="M56 13c10 0 20 7 22 17m-7-5 8 6 6-7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="33" y="38" width="53" height="32" rx="6" stroke="currentColor" stroke-width="3"/>
        <path d="M80 49v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </div>
    <p class="rotate-kicker">АХМЕДФАЙТ</p>
    <h2 id="rotate-title" tabindex="-1">Поверни экран</h2>
    <p>Для боя нужен горизонтальный экран. Поверни телефон, чтобы открыть арену.</p>
  </div>`;
  document.body.appendChild(screen);
  let blocked = false;
  let previousFocus = null;
  window.FightLandscape = Object.freeze({get blocked() { return blocked; }});

  function update() {
    const next = portrait.matches;
    if (next === blocked) return;
    if (next && cabinet.contains(document.activeElement)) previousFocus = document.activeElement;
    blocked = next;
    screen.hidden = !blocked;
    cabinet.inert = blocked;
    cabinet.toggleAttribute('data-orientation-blocked', blocked);
    window.dispatchEvent(new CustomEvent('fight:orientation', {detail: {blocked}}));
    if (blocked) {
      screen.querySelector('h2').focus({preventScroll: true});
    } else {
      if (previousFocus?.isConnected && previousFocus.getClientRects().length) previousFocus.focus({preventScroll: true});
      previousFocus = null;
    }
  }

  if (portrait.addEventListener) portrait.addEventListener('change', update);
  else portrait.addListener(update);
  update();
})();
