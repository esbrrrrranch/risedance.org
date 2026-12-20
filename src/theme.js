const themeKey = "rise-theme";
const themeLifetime = 12 * 60 * 60 * 1000;
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;
let temporaryChoice;
let preference;
let expiryTimer;

const readPreference = () => {
  if (temporaryChoice?.expiresAt > Date.now()) return temporaryChoice;
  temporaryChoice = null;
  try {
    const stored = localStorage.getItem(themeKey);
    if (stored === null) return null;
    let saved;
    try {
      saved = JSON.parse(stored);
    } catch {
      // Older versions saved a theme name without an expiration time.
      localStorage.removeItem(themeKey);
      return null;
    }
    const remaining = saved?.expiresAt - Date.now();
    if (
      ["light", "dark"].includes(saved?.theme) &&
      Number.isFinite(saved.expiresAt) &&
      remaining > 0 &&
      remaining <= themeLifetime
    ) {
      return saved;
    }
    localStorage.removeItem(themeKey);
    return null;
  } catch {
    return null;
  }
};

const applyTheme = () => {
  clearTimeout(expiryTimer);
  if (preference) {
    expiryTimer = setTimeout(refreshTheme, preference.expiresAt - Date.now());
  }
  root.dataset.theme =
    preference?.theme ?? (systemTheme.matches ? "dark" : "light");
  const toggle = document.querySelector(".theme-toggle");
  if (toggle) {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    toggle.title = `Switch to ${next} mode`;
    toggle.setAttribute("aria-label", toggle.title);
  }
};

const refreshTheme = () => {
  preference = readPreference();
  applyTheme();
};

refreshTheme();
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".theme-toggle");
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    preference = {
      expiresAt: Date.now() + themeLifetime,
      theme: root.dataset.theme === "light" ? "dark" : "light",
    };
    try {
      localStorage.setItem(themeKey, JSON.stringify(preference));
      temporaryChoice = null;
    } catch {
      temporaryChoice = preference;
    }
    applyTheme();
  });
  refreshTheme();
});

systemTheme.addEventListener("change", refreshTheme);
window.addEventListener("storage", (event) => {
  if (event.key === themeKey || event.key === null) refreshTheme();
});
window.addEventListener("pageshow", refreshTheme);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshTheme();
});
