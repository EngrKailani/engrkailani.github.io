/* One persistent appearance control for every portfolio page and the Workbench. */
(function () {
  'use strict';
  const root = document.documentElement;
  const toggles = document.querySelectorAll('.cosmic-shared-toggle');
  const preferenceKey = 'kailani-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let themeMeta = document.querySelector('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    document.head.appendChild(themeMeta);
  }
  function preference() {
    try { return localStorage.getItem(preferenceKey); } catch (_) { return null; }
  }
  function resolve(value) {
    if (value === 'dark' || value === 'light') return value;
    // A corrupt saved preference falls back to light; a new visitor follows the device.
    return value === null && system.matches ? 'dark' : 'light';
  }
  function reflect(theme) {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    const action = dark ? 'Light mode' : 'Dark mode';
    themeMeta.content = dark ? '#211a3b' : '#fffbfd';
    toggles.forEach(button => {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', 'Switch to ' + action.toLowerCase());
      button.title = 'Switch to ' + action.toLowerCase();
      button.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
      button.querySelector('.theme-label').textContent = action;
    });
  }
  // Respect the preference rendered in the head before styles load.
  let explicit = preference();
  reflect(resolve(explicit));
  toggles.forEach(button => {
    button.addEventListener('click', () => {
      explicit = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(preferenceKey, explicit); } catch (_) {}
      reflect(explicit);
    });
  });
  // Keep already-open pages and tabs in sync without reloading or resetting controls.
  window.addEventListener('storage', event => {
    if (event.key !== preferenceKey && event.key !== null) return;
    explicit = preference();
    reflect(resolve(explicit));
  });
  system.addEventListener('change', () => {
    if (explicit === null) reflect(resolve(null));
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      explicit = preference();
      reflect(resolve(explicit));
    }
  });
  // Close the mobile disclosure after navigation; keep focus on Escape.
  document.querySelectorAll('.cosmic-mobile-menu').forEach(menu => {
    const summary = menu.querySelector('summary');
    menu.querySelectorAll('.cosmic-mobile-links a').forEach(link => {
      link.addEventListener('click', () => { menu.open = false; });
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        if (summary) summary.focus();
        event.preventDefault();
      }
    });
  });
}());
