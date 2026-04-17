/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'], // class-based dark mode
  content: ['./src/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: "var(--border-color)",
        input: "var(--border-color)",
        ring: "var(--accent-color)",
        background: "var(--bg-primary)",
        foreground: "var(--text-primary)",
        
        primary: {
          DEFAULT: "var(--accent-color)", // Maps to MintZa Brand Blue
          foreground: "var(--bg-primary)", // Text on Brand Blue
        },
        
        secondary: {
          DEFAULT: "var(--bg-secondary)", // Dark Gray Panels
          foreground: "var(--text-primary)",
        },
        
        destructive: {
          DEFAULT: "var(--danger-color)", // Red
          foreground: "var(--text-primary)",
        },
        
        muted: {
          DEFAULT: "var(--bg-hover)", // Hover Backgrounds
          foreground: "var(--text-secondary)",
        },
        
        accent: {
          DEFAULT: "var(--accent-color)",
          foreground: "var(--bg-primary)",
        },
        
        card: {
          DEFAULT: "var(--bg-secondary)",
          foreground: "var(--text-primary)",
        },
      },
      borderRadius: {
        lg: "0.75rem",    // 12px - matches thumbnail/card radius
        md: "0.625rem",   // 10px - matches button/icon radius
        sm: "0.375rem",   // 6px  - matches badges/chips
      },
      height: {
        'header': 'var(--header-height)',
      },
    },
  },
  plugins: [],
};
