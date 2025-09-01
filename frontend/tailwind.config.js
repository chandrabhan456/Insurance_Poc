// tailwind.config.js
export default {
    darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  
theme: {
    extend: {
      colors: {
       
        'navbar-bg-dark': '#2d325c',
        'page-bg-light': '#BCC3D4',
        'page-bg-dark': '#1D2041',
      },
    },
  },
  plugins: [],
};
