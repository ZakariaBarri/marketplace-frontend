# Thrift — Marketplace MVP Upgrade

## What's New

### Routing (React Router v6)
- `/` → Home feed
- `/orders` → Orders page (My Purchases + My Sales)
- `/favorites` → Saved items
- `/profile` → User profile + listings
- `/product/:id` → Product details page

### Global State (Context API + localStorage)
- `src/context/MarketplaceContext.jsx`
- Manages: `currentUser`, `favorites`, `orders`, `listings`
- All state persisted to localStorage automatically

### New Pages
- **Orders** — Tabbed purchases/sales with status badges + action buttons
- **Favorites** — Saved items grid, click to remove
- **Profile** — User info, stats, quick actions, my listings
- **ProductDetails** — Full product view, Buy Now + Save actions

### Updated Components
- **Navbar** — Now uses `<Link>` routing, Orders icon (📦), active states, badge counts
- **ProductCard** — Clicking navigates to `/product/:id`, heart synced to global favorites
- **SellModal** — Added category, size, condition selects + description + validation + success state

## Setup

```bash
npm install
npm run dev
```

> Requires Node 18+. `react-router-dom` v6 is now a dependency.

## Folder Structure

```
src/
├── App.jsx                        ← Root with <Routes>
├── main.jsx                       ← BrowserRouter + MarketplaceProvider
├── context/
│   └── MarketplaceContext.jsx     ← Global state
├── pages/
│   ├── Orders/
│   ├── Favorites/
│   ├── Profile/
│   └── ProductDetails/
├── components/
│   ├── Navbar/                    ← Updated (routing + Orders icon)
│   ├── ProductCard/               ← Updated (navigation + global favorites)
│   ├── SellModal/                 ← Updated (full form + validation)
│   ├── Feed/
│   ├── Hero/
│   ├── icons/                     ← Extended with new icons
│   └── ui/
├── constants/
│   └── data.js
└── styles/
    └── globals.css
```
