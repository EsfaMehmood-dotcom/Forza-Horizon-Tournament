// ============================================
// FORZA HORIZON THEME MANAGER
// ============================================

const API_BASE = "http://localhost:3000/api";

// Theme Configuration Object
const THEMES = {
  dark: {
    name: "Forza Dark Mode",
    description: "Dark high-contrast Horizon racing aesthetic",
    colors: {
      background: "#0f0f1e",
      cardBg: "#1a1a2e",
      text: "#ffffff",
      accent1: "#00f0ff", // Cyan
      accent2: "#ff0055", // Pink
      accent3: "#ffff00", // Yellow
    },
  },
  light: {
    name: "Horizon Light Mode",
    description: "Bright festival racing aesthetic",
    colors: {
      background: "#f5f5f5",
      cardBg: "#ffffff",
      text: "#000000",
      accent1: "#0088ff", // Blue
      accent2: "#ff1166", // Dark Pink
      accent3: "#ff9900", // Orange
    },
  },
};

// ============================================
// INITIALIZATION - Prevent Flash on Page Load
// ============================================

(function () {
  const savedTheme = localStorage.getItem("userInterfaceTheme") || "dark";
  if (savedTheme === "light") {
    document.documentElement.setAttribute("data-theme", "light");
    document.body.classList.add("light-theme");
  } else {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();

// ============================================
// DOM READY - Sync UI Elements
// ============================================

document.addEventListener("DOMContentLoaded", function () {
  syncThemeInterfaceUI();
  loadUserThemeFromDatabase();
});

// ============================================
// PRIMARY TOGGLE FUNCTION
// ============================================

function toggleThemePreference() {
  const body = document.body;
  const htmlElement = document.documentElement;
  let currentMode = "dark";

  if (!body.classList.contains("light-theme")) {
    // Switch to light mode
    body.classList.add("light-theme");
    htmlElement.setAttribute("data-theme", "light");
    currentMode = "light";
  } else {
    // Switch to dark mode
    body.classList.remove("light-theme");
    htmlElement.setAttribute("data-theme", "dark");
    currentMode = "dark";
  }

  // Save to localStorage (immediate)
  localStorage.setItem("userInterfaceTheme", currentMode);

  // Save to database if user is logged in (asynchronous)
  saveThemeToDatabase(currentMode);

  // Update UI indicators
  syncThemeInterfaceUI();

  // Emit custom event for other components to listen
  window.dispatchEvent(
    new CustomEvent("themeChanged", { detail: { theme: currentMode } })
  );
}

// ============================================
// UI SYNCHRONIZATION
// ============================================

function syncThemeInterfaceUI() {
  const savedTheme = localStorage.getItem("userInterfaceTheme") || "dark";
  const settingsBtn = document.getElementById("settingsThemeBtn");
  const subtitle = document.getElementById("settingsSubtitle");
  const themeIndicator = document.getElementById("themeIndicator");

  if (settingsBtn) {
    if (savedTheme === "light") {
      settingsBtn.innerText = "🌙 ACTIVATE DARK MODE";
      settingsBtn.className = "mainframe-toggle-btn active-light-btn";
      settingsBtn.style.borderColor = "#0088ff";

      if (subtitle) {
        subtitle.style.color = "#0088ff";
        subtitle.innerText = "Light Mode Active - Festival Brightness";
      }
    } else {
      settingsBtn.innerText = "☀️ ACTIVATE LIGHT MODE";
      settingsBtn.className = "mainframe-toggle-btn";
      settingsBtn.style.borderColor = "#ff0055";

      if (subtitle) {
        subtitle.style.color = "#ff0055";
        subtitle.innerText = "Dark Mode Active - Night Racing";
      }
    }
  }

  if (themeIndicator) {
    themeIndicator.innerText = savedTheme === "light" ? "🌞 LIGHT" : "🌙 DARK";
    themeIndicator.style.color =
      savedTheme === "light" ? "#0088ff" : "#ff0055";
  }
}

// ============================================
// DATABASE PERSISTENCE
// ============================================

async function saveThemeToDatabase(theme) {
  try {
    const response = await fetch(`${API_BASE}/theme-preference`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ themePreference: theme }),
    });

    if (response.ok) {
      console.log("✅ Theme preference saved to database");
    }
  } catch (error) {
    console.log("Theme not synced to database (user may not be logged in)");
  }
}

async function loadUserThemeFromDatabase() {
  try {
    const response = await fetch(`${API_BASE}/theme-preference`, {
      credentials: "include",
    });

    if (response.ok) {
      const data = await response.json();
      const dbTheme = data.themePreference;
      const localTheme = localStorage.getItem("userInterfaceTheme") || "dark";

      // If database theme differs from local, apply database theme
      if (dbTheme && dbTheme !== localTheme) {
        applyTheme(dbTheme);
      }
    }
  } catch (error) {
    console.log("Could not load theme from database");
  }
}

// ============================================
// THEME APPLICATION
// ============================================

function applyTheme(themeName) {
  const body = document.body;
  const htmlElement = document.documentElement;

  localStorage.setItem("userInterfaceTheme", themeName);

  if (themeName === "light") {
    body.classList.add("light-theme");
    htmlElement.setAttribute("data-theme", "light");
  } else {
    body.classList.remove("light-theme");
    htmlElement.setAttribute("data-theme", "dark");
  }

  syncThemeInterfaceUI();

  // Emit event for other listeners
  window.dispatchEvent(
    new CustomEvent("themeChanged", { detail: { theme: themeName } })
  );
}

// ============================================
// THEME UTILITIES
// ============================================

function getCurrentTheme() {
  return localStorage.getItem("userInterfaceTheme") || "dark";
}

function getThemeConfig(themeName = null) {
  const theme = themeName || getCurrentTheme();
  return THEMES[theme] || THEMES.dark;
}

function getThemeColor(colorKey, themeName = null) {
  const config = getThemeConfig(themeName);
  return config.colors[colorKey] || "#ffffff";
}

// ============================================
// SYSTEM PREFERENCE DETECTION
// ============================================

function detectSystemTheme() {
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function applySystemTheme() {
  const systemTheme = detectSystemTheme();
  const savedTheme = localStorage.getItem("userInterfaceTheme");

  // Only apply system theme if user hasn't manually set one
  if (!savedTheme) {
    applyTheme(systemTheme);
  }
}

// Listen for system theme changes
if (window.matchMedia) {
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", (e) => {
      const newTheme = e.matches ? "dark" : "light";
      // Only auto-apply if user is using system preference (no saved preference)
      if (!localStorage.getItem("userInterfaceTheme")) {
        applyTheme(newTheme);
      }
    });
}

// ============================================
// THEME ANIMATION TRANSITIONS
// ============================================

function enableThemeTransitions() {
  const style = document.createElement("style");
  style.innerHTML = `
    * {
      transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;
    }
  `;
  document.head.appendChild(style);
}

// Optional: Enable smooth transitions
// enableThemeTransitions();

// ============================================
// EXPORT FOR EXTERNAL USE
// ============================================

window.ThemeManager = {
  toggle: toggleThemePreference,
  apply: applyTheme,
  getCurrent: getCurrentTheme,
  getConfig: getThemeConfig,
  getColor: getThemeColor,
};
