/**
 * =========================================================
 * theme.js
 * =========================================================
 * Tema claro / oscuro con persistencia.
 */

(() => {
  const STORAGE_KEY = 'nexus-theme';
  let initialized = false;

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved === 'dark' || saved === 'light') {
        return saved;
      }

      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      return systemDark ? 'dark' : 'light';
    } catch (error) {
      return 'dark';
    }
  }

  function updateToggleUi(theme) {
    const toggles = document.querySelectorAll('[data-theme-toggle]');

    toggles.forEach((toggle) => {
      const icon = toggle.querySelector('[data-theme-icon]');
      const text = toggle.querySelector('[data-theme-text]');
      const isDark = theme === 'dark';

      toggle.setAttribute(
        'aria-label',
        isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro',
      );

      toggle.setAttribute(
        'title',
        isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro',
      );

      if (icon) {
        icon.textContent = isDark ? '☀️' : '🌙';
      }

      if (text) {
        text.textContent = isDark ? 'Claro' : 'Oscuro';
      }
    });
  }

  function applyTheme(theme) {
    const safeTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', safeTheme);

    try {
      localStorage.setItem(STORAGE_KEY, safeTheme);
    } catch (error) {}

    updateToggleUi(safeTheme);
  }

  function toggleTheme() {
    const current =
      document.documentElement.getAttribute('data-theme') || 'dark';

    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function bindToggleButtons() {
    const toggles = document.querySelectorAll('[data-theme-toggle]');

    toggles.forEach((toggle) => {
      if (toggle.dataset.boundTheme === '1') return;

      toggle.addEventListener('click', () => {
        toggleTheme();
      });

      toggle.dataset.boundTheme = '1';
    });

    updateToggleUi(
      document.documentElement.getAttribute('data-theme') || 'dark',
    );
  }

  function initTheme() {
    if (initialized) {
      bindToggleButtons();
      return;
    }

    initialized = true;
    applyTheme(getPreferredTheme());
    bindToggleButtons();
  }

  window.NexusTheme = {
    applyTheme,
    toggleTheme,
    getPreferredTheme,
    initTheme,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTheme);
  } else {
    initTheme();
  }
})();