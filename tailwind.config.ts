import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sand: "#f6efe4",
        wool: "#fffaf0",
        ink: "#17211b",
        olive: "#566b3f",
      },
      boxShadow: {
        soft: "0 24px 80px rgba(23, 33, 27, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
