# Yasmine Beauté — Algerian Cosmetics E-Commerce (MySQL + Express + React)

Full-stack e-commerce web application built for selling cosmetics across all **58 Algerian wilayas**, backed by a **MySQL** database (`mysql2/promise`).

## Features
- **MySQL Schema & Seed (`server/db/schema.sql`, `server/db/seed.sql`)**:
  - `wilayas`: All 58 Algerian wilayas (`01 Adrar` to `58 El Meniaa`) with Home & Stop-Desk delivery fees in DZD and estimated transit times.
  - `categories` & `products`: 6 cosmetics categories, 12 curated cosmetics items priced in **DZD (DA / د.ج)**, shade variants (`shades_json`), ingredients, skin types, stock management, and customer reviews.
  - `orders` & `order_items`: Transactional checkout (`FOR UPDATE` stock verification, atomic stock decrement, promo code validation).
  - `promo_codes`: `BIENVENUE10` (10% off), `ALGERIE15` (15% off min 5000 DA), `LIVRAISON` (free shipping min 4000 DA).
  - `users`: Customer and Admin accounts with `bcryptjs` + JWT auth.
- **Trilingual Storefront (FR / AR RTL / EN)** with Algerian phone validation (`05`/`06`/`07`), Cash on Delivery, BaridiMob/CCP, and CIB/Edahabia options.
- **Order Tracking (`/track`)** & **Admin Dashboard (`/admin`)**.

## Setup & Run

1. **Configure MySQL** in `server/.env` (copied from `server/.env.example`):
   ```env
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_password
   MYSQL_DATABASE=yasmine_beaute
   ```
2. **Install dependencies**:
   ```bash
   npm run install:all
   ```
3. **Initialize MySQL schema & seed data**:
   ```bash
   npm run db:init
   ```
4. **Run in development**:
   - Terminal 1: `npm run dev:server` (API on `http://localhost:4000`)
   - Terminal 2: `npm run dev:client` (Frontend on `http://localhost:5173`)

## Demo Accounts (after `npm run db:init`)
- **Admin**: `admin@yasminebeaute.dz` / `Admin123!`
- **Client**: `amina@example.dz` / `Client123!`
