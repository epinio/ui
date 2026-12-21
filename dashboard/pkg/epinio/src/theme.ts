import { ref } from 'vue';

// Same key the extension-side ThemeToggle used, so a saved choice carries over.
const STORAGE_KEY = 'user-theme-preference';

export const isDark = ref(false);

export function setTheme(dark: boolean): void {
  isDark.value = dark;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
}

// Call before mount so the page doesn't flash the wrong theme.
export function initTheme(): void {
  const saved = localStorage.getItem(STORAGE_KEY);
  const dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;

  isDark.value = dark;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
}
