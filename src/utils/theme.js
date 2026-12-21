
const palettes = {
  dark: {
    bg: "#0a0a0f",
    surface: "#12121a",
    card: "#181824",
    text: "#ffffff",
    muted: "#a1a1aa",
    border: "#2a2a38",
    accent: "#10b981",
  },
  ocean: {
    bg: "#0a1628",
    surface: "#10243d",
    card: "#16304d",
    text: "#e2e8f0",
    muted: "#94a3b8",
    border: "#294665",
    accent: "#3b82f6",
  },
  purple: {
    bg: "#0f0520",
    surface: "#1b1030",
    card: "#261640",
    text: "#f3e8ff",
    muted: "#c4b5fd",
    border: "#493064",
    accent: "#a855f7",
  },
  sunset: {
    bg: "#1a0a0a",
    surface: "#291313",
    card: "#351b18",
    text: "#fef3c7",
    muted: "#d6a99a",
    border: "#593027",
    accent: "#f97316",
  },
  light: {
    bg: "#f8fafc",
    surface: "#ffffff",
    card: "#ffffff",
    text: "#0f172a",
    muted: "#64748b",
    border: "#e2e8f0",
    accent: "#0ea5e9",
  },
};

export function applyTheme(themeId) {
  let selected = themeId;

  if (themeId === "system") {
    selected = window.matchMedia(
      "(prefers-color-scheme: light)"
    ).matches ? "light" : "dark";
  }

  const palette = palettes[selected] || palettes.dark;
  const root = document.documentElement;

  root.dataset.theme = selected;

  Object.entries(palette).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value);
  });

  root.style.colorScheme = selected === "light" ? "light" : "dark";

  localStorage.setItem("mintza-theme", themeId);
}
