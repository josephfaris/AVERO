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

- **Admin Panel:** http://localhost:5173/admin — `admin@avero-eg.com`
- **Sample Customer Account:** http://localhost:5173/login — `customer@avero-eg.com`

On any other environment, set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` and `SEED_CUSTOMER_PASSWORD` in `backend/.env`
before seeding. If a password is left empty, the seeder generates a random one and prints it once in the terminal.

- **Sample Promo Codes:**
  - `WARM15` — 15% off orders over 1,000 EGP (capped at 400 EGP)
  - `COZY100` — 100 EGP off orders over 800 EGP
- **Bilingual EN / العربية:** Toggle between English (LTR) and Arabic (RTL + Cairo font + Arabic catalog fields) from the top navigation bar or Admin Console.

---

## Sign In / Sign Up with Google Setup

Avero supports **Sign in with Google** and **Sign up with Google** via Google Identity Services (`POST /api/auth/google`; the token is checked on the server against Google's signing keys):

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials) and create an **OAuth 2.0 Client ID** (Application type: **Web application**).
2. Under **Authorized JavaScript origins** add `https://avero-eg.com` and `https://www.avero-eg.com`. For local work, use a separate client with `http://localhost` and `http://localhost:5173`. No redirect URI or client secret is needed.
3. Under **Audience**, publish the app so any Google account can sign in.
4. Set `GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"` inside `backend/.env`, then run `php artisan config:clear` (or `config:cache` in production). The button appears on `/login` and `/register` within a minute; until then customers only see the email form.

How accounts are matched:
- A Google account is linked to an existing customer only when Google hosts that email address (Gmail or Google Workspace). Otherwise the customer signs in with their password.
- If the existing account never proved it owns the email, linking replaces its password and signs it out everywhere. The customer can set a new password with **Forgot password**.
- Admin accounts are never linked to Google.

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

### Live site: Resend
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.resend.com
MAIL_PORT=465
MAIL_USERNAME=resend
MAIL_PASSWORD="your-resend-api-key"
MAIL_FROM_ADDRESS="orders@avero-eg.com"
MAIL_FROM_NAME="Avero"
MAIL_REPLY_TO_ADDRESS="mailbox-that-gets-customer-replies@gmail.com"
```
Verify `avero-eg.com` in Resend first. Its records sit on `send`, `rsend` and `resend._domainkey`, so the domain's own SPF and DMARC records stay as they are. Port 465 is always encrypted, and Oracle Cloud blocks only port 25.

New order alerts go to the address in **Admin → Settings**. `avero-eg.com` can send mail but has no mailbox to receive it, so use a real inbox there (and for the admin account, or its password reset email bounces).

### Option A: Gmail SMTP (with App Password)
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME="your-gmail@gmail.com"
MAIL_PASSWORD="your-16-char-app-password"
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
MAIL_FROM_ADDRESS="orders@avero-eg.com"
MAIL_FROM_NAME="Avero Store"
ADMIN_ORDER_EMAIL="admin@avero-eg.com"
```

After editing `backend/.env`, restart `php artisan serve` and `php artisan queue:work` (or run `php artisan config:clear`).
