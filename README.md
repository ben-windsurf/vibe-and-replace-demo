# Crypto Wallet — React (Vite)

A minimal **single-page** React app that visualizes a simulated crypto wallet.
- Reusable "standard" components (buttons, cards, badges) with **primary / secondary / info / warning / danger** theming via CSS variables.
- No external UI libraries; lightweight and dependency-light (React + Vite only).
- Simulated price/market data using a simple random-walk price feed updated every ~1.5s.
- Light/Dark theme toggle.
- Accessible-ish: table headers, labels, roles, and aria on sparklines.

## Run locally
```bash
npm install
npm run dev
# open the printed localhost URL
```

## Project structure
```
.
├── index.html
├── package.json
└── src
    ├── App.jsx
    ├── main.jsx
    └── theme.css
```

## Notes
- This is a demo: there are no real network calls; prices are simulated in-memory.
- The "standard components" are implemented as CSS utility classes in `theme.css` and used across the page.
