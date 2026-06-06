# 🛍️ Thrift — Marketplace Frontend

A modern second-hand fashion marketplace built with **React 19** and **Vite**, connected to a **Laravel Sanctum** backend.

---

## ✨ Features

- 🏠 **Home Feed** — Browse listings with category chips and hero search
- 🔍 **Search & Filters** — Full-text search with price range and category filters
- 📦 **Product Details** — Image gallery, seller info, and purchase flow
- 🛒 **Checkout** — Address management and order placement
- ❤️ **Favorites** — Save and manage liked products
- 📋 **Orders** — Separate views for purchases and sales with status timeline
- 👤 **Profile** — Edit personal info, avatar, and address book
- 🗂️ **My Products** — Create, edit, and manage your listings
- 🔔 **Notifications** — Real-time bell via Laravel Echo + Pusher
- 🔐 **Auth** — Login / Register modal with Bearer token (Sanctum)
- 🛡️ **Admin Panel** — Dashboard, Users, Products, and Categories management

---

## 🗂️ Project Structure

```
src/
├── admin/                  # Admin panel (layout, pages, API)
│   ├── api/
│   ├── components/
│   ├── context/
│   ├── layout/
│   └── pages/              # Dashboard, Users, Products, Categories
├── api/                    # API layer (auth, products, orders, ...)
├── components/             # Shared UI components
│   ├── AuthModal/
│   ├── EditProductModal/
│   ├── Feed/
│   ├── Hero/
│   ├── Navbar/
│   ├── NotificationBell/
│   ├── ProductCard/
│   ├── ProductGallery/
│   ├── SellModal/
│   └── ui/
├── context/                # React context (Marketplace, Auth)
├── hooks/                  # Custom hooks (products, orders, profile...)
├── pages/                  # Route-level pages
│   ├── Checkout/
│   ├── Favorites/
│   ├── MyProducts/
│   ├── Orders/
│   ├── ProductDetails/
│   ├── Profile/
│   └── SearchResults/
├── services/               # Echo / Pusher real-time service
├── styles/                 # Global CSS
└── utils/                  # Helpers (date, image, price, ...)
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18
- A running **Laravel backend** (default: `http://127.0.0.1:8000`)

### Installation

```bash
# Clone the repository
git clone https://github.com/ZakariaBarri/marketplace-frontend.git
cd marketplace-frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## ⚙️ Configuration

The API base URL is set in `src/api/client.js`:

```js
export const BASE_URL = "http://127.0.0.1:8000/api";
```

For real-time notifications, configure your Pusher credentials in `src/services/echoService.js`.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build |

---

## 🛠️ Tech Stack

| Technology | Role |
|---|---|
| [React 19](https://react.dev/) | UI library |
| [Vite 7](https://vitejs.dev/) | Build tool & dev server |
| [React Router v6](https://reactrouter.com/) | Client-side routing |
| [Laravel Echo](https://laravel.com/docs/broadcasting) + [Pusher](https://pusher.com/) | Real-time notifications |
| [clsx](https://github.com/lukeed/clsx) | Conditional class names |
| Custom CSS | Styling (no CSS framework) |

---

## 🔗 Backend

This project is connected to a separate Laravel backend.

👉 **Backend Repository:** [https://github.com/ZakariaBarri/marketplace-backend](https://github.com/ZakariaBarri/marketplace-backend)

---

## 🔐 Authentication

Authentication uses **Laravel Sanctum** with Bearer tokens. The token is stored in `localStorage` under the key `thrift_token`. A 401 response automatically triggers logout and redirects to the auth modal.

---

## 🛡️ Admin Panel

The admin panel is accessible at `/admin` and is protected by an `AdminRoute` guard. It includes:

- **Dashboard** — Overview stats
- **Users** — User management
- **Products** — Product moderation
- **Categories** — Category CRUD
