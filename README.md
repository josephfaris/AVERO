# Avero — Wearable Warmers E-Commerce (React + Laravel)

A modern, mobile-first e-commerce store specializing in wearable blanket hoodies, ribbed thermal sets, plush winter homewear, and kids warmers — built with Laravel 11 REST API + React + Vite + Tailwind CSS.

---

## Project Structure

- `backend/` — Laravel 11 REST API + Sanctum Auth (Customer & Admin) + Variant Inventory & SKUs + Promo Codes + Customer Reviews + Queued HTML Order Emails
- `frontend/` — React + Vite + Tailwind CSS storefront, customer account portal, & mobile-friendly Admin Dashboard

> **Tip:** Set `C:\Users\USER\.gemini\antigravity\scratch\warmnest` as your active workspace in your IDE to work across both `backend` and `frontend`.

---

## Running Locally

### 1. Start the Laravel Backend (Port 8000)
```powershell
cd C:\Users\USER\.gemini\antigravity\scratch\warmnest\backend
php artisan serve --port=8000
```

### 2. Start the Queue Worker (for Order Emails)
Order confirmation and admin alert emails are queued asynchronously so checkout stays instant:
```powershell
cd C:\Users\USER\.gemini\antigravity\scratch\warmnest\backend
php artisan queue:work --tries=3
```

To reset and re-seed sample data at any time:
```powershell
php artisan migrate:fresh --seed
```

### 3. Start the React Frontend (Port 5173)
*(On Windows PowerShell, use `npm.cmd` if PowerShell script execution policy restricts `npm.ps1`.)*
```powershell
cd C:\Users\USER\.gemini\antigravity\scratch\warmnest\frontend
npm.cmd run dev
```

Open your browser at **http://localhost:5173**.

---

## Demo Accounts & Promo Codes

When `APP_ENV=local`, `php artisan db:seed` creates two demo accounts with the password `password123`
(the login pages only show these hints while running `npm run dev`):

- **Admin Panel:** http://localhost:5173/admin — `admin@avero.com`
- **Sample Customer Account:** http://localhost:5173/login — `customer@avero.com`

On any other environment, set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` and `SEED_CUSTOMER_PASSWORD` in `backend/.env`
before seeding. If a password is left empty, the seeder generates a random one and prints it once in the terminal.

- **Sample Promo Codes:**
  - `WARM15` — 15% off orders over 1,000 EGP (capped at 400 EGP)
  - `COZY100` — 100 EGP off orders over 800 EGP
- **Bilingual EN / العربية:** Toggle between English (LTR) and Arabic (RTL + Cairo font + Arabic catalog fields) from the top navigation bar or Admin Console.

---

## Sign In / Sign Up with Google Setup

Avero supports **Sign in with Google** and **Sign up with Google** via Google Identity Services (`POST /api/auth/google` verified server-side against Google `tokeninfo`):

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials) and create an **OAuth 2.0 Client ID** (Application type: **Web application**).
2. Add `http://localhost:5173` (and your production domain) under **Authorized JavaScript origins**.
3. Set `GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"` inside `backend/.env`.
4. Restart `php artisan serve` (or run `php artisan config:clear`). The official Google Sign-In / Sign-Up button appears automatically on `/login` and `/register`.

Inside the Admin Panel (`/admin`), you can:
- View revenue, order counts, customer totals, and low-stock alerts on the **Dashboard**
- Inspect incoming customer orders and update their statuses (`pending` → `confirmed` → `shipped` → `delivered` / `cancelled`, with automatic variant stock restoration on cancellation)
- Add, edit, upload images for, or manage **Variant Inventory & SKUs** per color/size under **Products**
- Manage **Promo Codes**, **Customer Reviews** moderation, **Categories**, and **Settings & Email**

---

## Production Readiness (MySQL / PostgreSQL + Queues + Caching)

- **Security checklist before going live:**
  - Set `CORS_ALLOWED_ORIGINS` (comma-separated) in `backend/.env` to your real storefront domain(s). Only those sites can call the API from a browser.
  - Set `APP_ENV=production`, `APP_DEBUG=false`, and strong `SEED_*` passwords.
  - Admin endpoints only accept tokens issued by the admin login (`/api/admin/login`). Customer and Google sign-in tokens never unlock the admin panel, even for admin accounts.
  - Customer reviews from verified buyers publish instantly; all other reviews wait for approval under **Admin → Reviews**.
- **Database:** Standard database-agnostic migrations work on **SQLite**, **MySQL 8+**, and **PostgreSQL**. Uncomment the `mysql` or `pgsql` block in `backend/.env.example` when deploying.
- **Caching:** Storefront `/api/home`, `/api/categories`, and store settings use Laravel cache (`StorefrontCache`) and automatically invalidate on admin edits, orders, or reviews.
- **Optimization Commands (Production):**
  ```powershell
  php artisan config:cache
  php artisan route:cache
  php artisan view:cache
  npm.cmd run build
  ```

---

## Receiving Real Order Emails (Gmail / Mailtrap / SMTP)

By default, `backend/.env` uses `MAIL_MAILER=log`, which writes rendered HTML order emails to `backend/storage/logs/laravel.log` so local checkouts never fail.

To send real emails to your inbox whenever a customer places an order, update `backend/.env`:

### Option A: Gmail SMTP (with App Password)
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME="your-gmail@gmail.com"
MAIL_PASSWORD="your-16-char-app-password"
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="your-gmail@gmail.com"
MAIL_FROM_NAME="Avero Store"
ADMIN_ORDER_EMAIL="your-orders-inbox@gmail.com"
```

### Option B: Mailtrap (Testing Inbox)
```env
MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME="your-mailtrap-username"
MAIL_PASSWORD="your-mailtrap-password"
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="orders@avero.store"
MAIL_FROM_NAME="Avero Store"
ADMIN_ORDER_EMAIL="admin@avero.com"
```

After editing `backend/.env`, restart `php artisan serve` and `php artisan queue:work` (or run `php artisan config:clear`).
