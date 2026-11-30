// ☀️🌙 The day/night button left of My profile (Shuchen's idea). Until it's pressed, the app
// follows the computer's light or dark setting; a choice made with it is remembered in this
// browser. The saved choice is applied by a small script in index.html's <head>, before the
// page is drawn, so the page doesn't flash the other colors first.

const THEME_KEY = "what-can-i-cook-theme";
const themeButton = document.getElementById("theme-button");
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function isNight() {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : systemDark.matches;
}

// The button shows where it will take you: a moon in the day, a sun at night.
function showThemeButton() {
  const night = isNight();
  themeButton.querySelector(".pixel-icon").className = `pixel-icon icon-${night ? "sun" : "moon"}`;
  const label = night ? "Switch to day mode" : "Switch to night mode";
  themeButton.setAttribute("aria-label", label);
  themeButton.title = label;
}

themeButton.addEventListener("click", () => {
  const theme = isNight() ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked: the choice lasts until the page is closed.
  }
  showThemeButton();
});

// If the computer switches between light and dark while no choice was made, follow it.
systemDark.addEventListener("change", showThemeButton);
showThemeButton();
