/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./app/**/*.{js,jsx,ts,tsx}",
        "./components/**/*.{js,jsx,ts,tsx}",
        "./context/**/*.{js,jsx,ts,tsx}",
    ],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                // Match your existing design tokens
                primary: { DEFAULT: "#4F46E5", dark: "#4338CA", light: "#EEF2FF" },
                teal: { DEFAULT: "#0D9488", light: "#E6FFFA" },
                amber: { DEFAULT: "#F59E0B", light: "#FFFBEB" },
                blue: { DEFAULT: "#3B82F6", light: "#EFF6FF" },
                danger: { DEFAULT: "#EF4444", light: "#FEF2F2" },
                surface: { DEFAULT: "#FFFFFF", 2: "#FAFBFC" },
                bg: "#F5F6FA",
                border: "#E4E7EC",
                "text-primary": "#101828",
                "text-secondary": "#667085",
                "text-muted": "#98A2B3",
            },
            fontFamily: {
                display: ["Poppins", "sans-serif"],
                body: ["Inter", "sans-serif"],
                mono: ["JetBrains Mono", "monospace"],
            },
            borderRadius: {
                card: "14px",
                md: "10px",
            },
            boxShadow: {
                sm: "0 1px 2px rgba(16,24,40,.06)",
                md: "0 4px 14px rgba(16,24,40,.08)",
                lg: "0 12px 28px rgba(16,24,40,.12)",
            },
            width: {
                sidebar: "260px",
            },
        },
    },
    plugins: [require("@tailwindcss/forms")],
};
