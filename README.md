<p align="center">
  <img src="frontend/public/brand/tns-pos-stacked.png" alt="T&S POS" width="320">
</p>

<h3 align="center">Point of sale for any shop, anywhere</h3>

<p align="center">
  Grocery · food stall · café · bakery · pharmacy · hardware · fashion · electronics · salon · anything else
</p>

---

T&S POS is a white-label point-of-sale system. **T&S POS** is the product name. Each client shop sets its **own** name, logo, colours, address and tax details, and these appear on its screens, receipts and emails.

| | |
|---|---|
| **Frontend** | React 19 · Material UI 9 · MUI X Data Grid & Charts · Vite |
| **Backend** | Node.js 20+ · Express 5 · JWT authentication |
| **Database** | PostgreSQL 14+ (Neon recommended on Vercel) |
| **Hosting** | Two separate Vercel projects: `backend/` and `frontend/` |

---

Demo logins (password for all: Admin@123)
  super_admin  superadmin@pos.demo    Alex Morgan
  admin        admin@pos.demo         Jordan Lee
  manager      manager@pos.demo       Sam Rivera
  cashier      cashier@pos.demo       Taylor Kim

  
## Contents
- [Features](#features)
- [Roles and permissions](#roles-and-permissions)
- [Project structure](#project-structure)
- [Run locally](#run-locally)
- [Deploy to Vercel](#deploy-to-vercel)
- [Environment variables](#environment-variables)
- [Email setup (Gmail)](#email-setup-gmail)
- [SMS (currently frozen)](#sms-currently-frozen)
- [Database scripts](#database-scripts)
- [Demo data and logins](#demo-data-and-logins)
- [Branding: T&S POS vs. the client](#branding-ts-pos-vs-the-client)
- [API overview](#api-overview)
- [Troubleshooting](#troubleshooting)

---

## Features

### Point of sale (till)
- Product grid with category filters (Material UI icons) and search
- **Barcode scanning** with USB or Bluetooth scanners (they type the code and press Enter), or with the **device camera** on phones, tablets and laptops (EAN-13/8, UPC, Code 128/39, QR, ITF)
- **Items sold by weight or measure** (kg, L, m) entered on a number keypad
- Discounts per order (percent or amount), and parking and resuming sales
- Customer lookup and quick-add, with loyalty points (1 point per currency unit)
- Payment by cash (quick-cash buttons and change), card, mobile wallet, bank transfer or other
- **Food stalls and cafés:** daily order numbers, takeaway / dine-in (table) / delivery, and **kitchen tickets** without prices
- Keyboard shortcuts: **F2** search, **F4** pay

### Receipts
- **Print** on 80 mm or 58 mm thermal paper or A4, with auto-print after each sale as an option. Works with any printer the browser can use.
- **Email** a branded receipt
- **Online receipt** link (`/r/<code>`) that the customer can open, print or save as a PDF
- Invoice barcode on every receipt: scan it on the Sales page to find the sale for a return

### Management
- **Dashboard** (home): cards grouped like the menu, plus a "today so far" summary for managers
- **Reports:** revenue trend, sales by category, busiest hours, top products, payment mix, staff performance, low stock
- **Products:** prices, cost and margin, tax rates, barcodes (scan or generate), stock receive/remove/count with history, archiving, CSV export
- **Barcode labels:** A4 sheet (24 per page) or 50×30 mm label roll
- **Categories**, **Customers** (history and points) and **Sales** (filters, reprint, refund, CSV export)

### Staff and security
- Four roles (see the next section), enforced in the **API**, not just hidden in the menus
- **Invite staff by email** (they set their own password) or set a password for them
- **Password reset:** "Forgot password?" on the sign-in page, and admins can send a reset link with one click
- **Password strength checker** (ported from the AFC portal); the same rules are enforced by the API
- "Your password was changed" email after every change

### Works anywhere
- **Shop types** set up the right features in one click: Grocery, Food stall, Café, Bakery, Retail, Pharmacy, Hardware, Fashion, Electronics, Salon/services, Other
- About 60 **country presets** (currency, number and date format, time zone, tax label)
- Any ISO currency, any IANA time zone, prices **with or without tax** included, and multiple tax rates
- Money rounding follows the currency (e.g. no decimals for JPY, 3 for KWD)
- Reports and date filters use the **shop's** time zone

### Interface
- **Dark mode by default**, with a light mode toggle remembered per user
- Navigation in the AFC portal style: top header, collapsible grouped side menu, drawer on phones
- AFC **snackbar** (toasts) and **loading spinner**, coloured with the client's brand
- Material UI icons throughout, no emoji
- Installable as an app on tablets and phones (web app manifest)

---

## Roles and permissions

| What they can do | Owner (super admin) | Admin | Manager | Cashier |
|---|:-:|:-:|:-:|:-:|
| Use the till, print and email receipts | ✓ | ✓ | ✓ | ✓ |
| See sales | All | All | All | **Own only** |
| Refund a sale | ✓ | ✓ | ✓ | ✗ |
| Add and edit products, stock, labels, categories | ✓ | ✓ | ✓ | ✗ |
| Delete products and categories | ✓ | ✓ | ✗ | ✗ |
| Customers page (view, edit, delete) | ✓ | ✓ | ✓ | ✗ |
| Reports and CSV exports | ✓ | ✓ | ✓ | ✗ |
| Add staff, send reset links, disable staff | Anyone | Managers and cashiers | ✗ | ✗ |
| Company & branding, shop type, taxes, receipts, email settings | ✓ | ✗ | ✗ | ✗ |
| My profile, change password, theme | ✓ | ✓ | ✓ | ✓ |

Safety rules:
- Nobody can disable themselves or change their own role.
- At least one Owner must always remain active.
- Staff with sales are **disabled** instead of deleted, and sold products are **archived** instead of deleted.

---

## Project structure

```
tns-pos/
├── backend/                     → Vercel project #1 (API)
│   ├── api/index.js             Vercel serverless entry
│   ├── src/
│   │   ├── app.js               Express app (routes, CORS, errors)
│   │   ├── db.js                PostgreSQL pool (serverless-friendly)
│   │   ├── routes/              auth, settings, products, catalog, customers, sales, users, reports, public
│   │   ├── services/            messaging (email/SMS), emailTemplates, accounts (invites/resets)
│   │   └── utils/               money, password rules, phone numbers, http helpers
│   ├── db/schema.sql            Full schema (safe to re-run)
│   ├── scripts/                 migrate, seed, create-owner, shift-dates
│   ├── vercel.json
│   └── .env.example
└── frontend/                    → Vercel project #2 (web app)
    ├── public/brand/            T&S POS logo set (SVG + PNG)
    ├── src/
    │   ├── pages/               Home, POS, Sales, Products, Categories, Customers, Reports, Users, Settings, Account, Public pages
    │   ├── components/          Layout, TopHeader, SideNav, Receipt, BarcodeScanner, LabelPrinter, ui/ (snackbar, spinner, password)
    │   ├── const/               navigation, product (brand + feature switches), shopTypes, categoryIcons
    │   ├── context/             Auth and Settings (theme, formatting)
    │   └── styles/              AFC-style CSS + brand variables
    ├── vercel.json
    └── .env.example
```

---

## Run locally

Requirements: **Node.js 20+** and **PostgreSQL 14+**.

```bash
# 1. Database
createdb pos

# 2. Backend
cd backend
cp .env.example .env            # set DATABASE_URL and JWT_SECRET
npm install
npm run db:setup                # tables + demo data
npm run dev                     # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env            # VITE_API_URL=http://localhost:4000
npm install
npm run dev                     # http://localhost:5173
```

---

## Deploy to Vercel

You'll create **three things**: a Neon database, a backend project and a frontend project. Both projects come from this one GitHub repository.

### 1. Push to GitHub
```bash
git init && git add . && git commit -m "T&S POS"
git branch -M main
git remote add origin https://github.com/<you>/tns-pos.git
git push -u origin main
```
`.env` files and `node_modules` are excluded by `.gitignore`.

### 2. Backend project
1. In Vercel, choose **Add New → Project** and import the repo.
2. Set **Root Directory** to `backend` and **Framework Preset** to **Other**. Leave the build settings empty.
3. Deploy. Name it e.g. `tns-pos-api`.

### 3. Database (Neon)
1. In the backend project, open **Storage / Marketplace → Neon → Install**, choose a region near your shops, and connect it.
2. This adds `DATABASE_URL` (pooled, used by the app) and `DATABASE_URL_UNPOOLED` (for the setup commands).

### 4. Backend environment variables
Add the variables listed under [Backend](#backend-project) (at least `JWT_SECRET`, `DATABASE_SSL=true`, `CORS_ORIGIN`, `APP_URL`), then **Redeploy**.

### 5. Create the tables (from your computer)
```bash
cd backend
npm install
export DATABASE_URL="<DATABASE_URL_UNPOOLED from Vercel>"     # PowerShell: $env:DATABASE_URL="..."

# Demo store:
npm run db:setup                         # or: SEED_TYPE=food npm run db:setup

# Real shop (no demo data):
npm run db:migrate
OWNER_NAME="Shop Owner" OWNER_EMAIL=owner@shop.com OWNER_PASSWORD='Strong@Pass1' npm run create-owner
```
To check it worked, open `https://<backend>.vercel.app/api/health`. It should say `"db":"connected"`.

### 6. Frontend project
1. Choose **Add New → Project** and import the **same repo** again.
2. Set **Root Directory** to `frontend` (Vite is detected automatically).
3. Add `VITE_API_URL` = `https://<backend>.vercel.app` (no trailing `/`) and `VITE_SHOW_DEMO_LOGINS=false` for real shops.
4. Deploy.

### 7. Connect the two
In the **backend** project, set `CORS_ORIGIN` and `APP_URL` to the frontend address (e.g. `https://tns-pos.vercel.app`), then **Redeploy**.

### Custom domains (optional)
For example, `pos.yourshop.com` for the frontend and `api.yourshop.com` for the backend (**Settings → Domains**). Update `VITE_API_URL`, `CORS_ORIGIN` and `APP_URL` to match and redeploy both.

### Updates
Every `git push` redeploys both projects. If an update changes the database, run `npm run db:migrate` again; it's safe to repeat.

> **One shop = one backend + one frontend + one database.** Each client's data stays completely separate. Use a different `JWT_SECRET` for every shop.

---

## Environment variables

After adding or changing a variable, **redeploy** that project. In Vercel, turn on **Sensitive** for every secret.

### Backend project

**Secrets** (Sensitive: on)

| Variable | Needed? | Notes |
|---|---|---|
| `DATABASE_URL` | Required | Added automatically by Neon (pooled connection) |
| `JWT_SECRET` | Required | Long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `SMTP_USER` | For email | Mail account login |
| `SMTP_PASS` | For email | Mail password (Gmail: an app password) |
| `TWILIO_ACCOUNT_SID` | For SMS (frozen) | Starts with `AC…` |
| `TWILIO_AUTH_TOKEN` | For SMS (frozen) | Never share it |
| `SMS_WEBHOOK_URL` | For SMS (frozen) | Any other SMS gateway |
| `SMS_WEBHOOK_TOKEN` | Optional | Sent as `Authorization: Bearer …` |

**Config** (Sensitive: off)

| Variable | Needed? | Example |
|---|---|---|
| `DATABASE_SSL` | Required | `true` |
| `CORS_ORIGIN` | Required | `https://tns-pos.vercel.app` |
| `APP_URL` | Required | `https://tns-pos.vercel.app` (links in emails) |
| `JWT_EXPIRES_IN` | Optional | `12h` |
| `DATABASE_POOL_MAX` | Optional | `3` |
| `ALLOW_NEGATIVE_STOCK` | Optional | `false` |
| `API_URL` | Optional | `https://tns-pos-api.vercel.app` (detected automatically) |
| `SMTP_HOST` | For email | `smtp.gmail.com` |
| `SMTP_PORT` | For email | `587` |
| `MAIL_FROM` | For email | `T&S POS <yourshop@gmail.com>` |
| `TWILIO_FROM` | For SMS (frozen) | `+14722281169` |
| `SMS_FROM` | Optional | `MyShop` |

### Frontend project
Config only. **Never put secrets here**: `VITE_` values are built into the website and are public.

| Variable | Needed? | Example |
|---|---|---|
| `VITE_API_URL` | Required | `https://tns-pos-api.vercel.app` |
| `VITE_SHOW_DEMO_LOGINS` | Optional | `false` |
| `VITE_ENABLE_SMS` | Optional | `false` (SMS frozen; set `true` to turn SMS on) |

### Only used on your computer (not in Vercel)
`SEED_COUNTRY`, `SEED_TYPE`, `SEED_DAYS`, `OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PASSWORD`, `PORT`

---

## Email setup (Gmail)

1. Turn on **2-Step Verification**: https://myaccount.google.com/security
2. Create an **app password**: https://myaccount.google.com/apppasswords (name it "T&S POS" and copy the 16 characters)
3. Add these to the backend in Vercel:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=yourshop@gmail.com          (Sensitive)
   SMTP_PASS=<16-char app password>      (Sensitive, no spaces)
   MAIL_FROM=T&S POS <yourshop@gmail.com>
   ```
4. Redeploy, then open **Company & branding → Email & SMS → Send test**.

`MAIL_FROM` must use the same address as `SMTP_USER`. Changing the Google password cancels app passwords; create a new one when that happens.

Other providers work too: Microsoft 365 (`smtp.office365.com`), Brevo (`smtp-relay.brevo.com`), SendGrid (`smtp.sendgrid.net`, user `apikey`), Mailgun, Amazon SES.

Until email is set up, nothing is sent. Every email (invites, resets, receipts) is saved as a **preview** you can open under **Email & SMS**.

---

## SMS (currently frozen)

SMS is switched **off** for now. The SMS buttons are shown greyed out as "Coming soon".

To turn it on later:
1. Set `VITE_ENABLE_SMS=true` in the **frontend** project and redeploy.
2. Add an SMS provider to the **backend**:
   - **Twilio:** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`
   - **Any other gateway** (ClickSend, Notify.lk, Text.lk, MSG91…): `SMS_WEBHOOK_URL` (receives `POST { to, message, from }`), plus optional `SMS_WEBHOOK_TOKEN` and `SMS_FROM`

Phone numbers can be typed the local way (`0415 909 858`). They're converted to international format (`+61415909858`) using the shop's country before sending.

Twilio **trial** accounts can only text verified numbers (and new trials may be limited to US numbers). Use a paid account or a local gateway for real customers.

---

## Database scripts

Run these in the `backend` folder with `DATABASE_URL` set:

| Command | What it does |
|---|---|
| `npm run db:migrate` | Create or update tables (safe to re-run) |
| `npm run db:seed` | Add demo data (refuses if sales already exist) |
| `npm run db:setup` | Migrate + seed |
| `npm run db:reset` | **Wipe everything** and reseed the demo |
| `npm run db:refresh-dates` | Move demo sales forward so "today" has data |
| `npm run create-owner` | Create or reset a real shop's owner login (`OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PASSWORD`) |

Seed options:
```bash
SEED_COUNTRY=LK npm run db:seed -- --force   # AU NZ US CA GB DE FR IN LK AE SG JP ZA BR MX
SEED_TYPE=food  npm run db:seed -- --force   # food stall demo instead of grocery
SEED_DAYS=180   npm run db:seed -- --force   # length of sales history
```

---

## Demo data and logins

- **Nova Mart** (grocery, default): 117 products in 12 categories (including weighed items), 90 customers, 7 staff and about 3,700 sales over 120 days
- **Spice Street Kitchen** (`SEED_TYPE=food`): 36 menu items, order numbers, dine-in/takeaway/delivery, kitchen tickets

All demo accounts use the password **`Admin@123`**:

| Role | Email |
|---|---|
| Owner (super admin) | `superadmin@pos.demo` |
| Admin | `admin@pos.demo` |
| Manager | `manager@pos.demo` |
| Cashier | `cashier@pos.demo` (also `priya@`, `marco@`, `chloe@`) |

> For a real shop, run `create-owner`, set `VITE_SHOW_DEMO_LOGINS=false`, and don't use the demo accounts.

---

## Branding: T&S POS vs. the client

| | Where it appears |
|---|---|
| **T&S POS** (product, permanent) | Browser tab icon and title, app icon, "Powered by T&S POS" on the sign-in page and side menu, a small line at the bottom of receipts and the online receipt, "Sent with T&S POS" in email footers |
| **Client shop** (set in *Company & branding*) | Logo, name, tagline and colours across the app; logo, name, address, phone, tax ID, header and footer on receipts; logo, colours and address in emails (sent as the shop's name) |

The logo files are in `frontend/public/brand/`. Names and paths are set in `frontend/src/const/product.js`. Brand colours: Navy `#0F1F4B` · Royal `#1D3A8A` · Emerald `#10B981`.

---

## API overview

Base path `/api`. Everything except login, password reset, public settings, the logo and public receipts needs `Authorization: Bearer <token>`.

| Endpoint | Access |
|---|---|
| `POST /auth/login`, `GET/PUT /auth/me`, `PUT /auth/password` | Signed in |
| `POST /auth/forgot`, `GET /auth/reset/:token`, `POST /auth/reset` | Public |
| `GET /settings/public`, `GET /settings/logo` | Public |
| `GET /settings` · `PUT /settings` | Signed in · Owner |
| `GET /settings/messaging`, `POST /settings/messaging/test` | Admin+ |
| `/products` (+ `/lookup/:code`, `/:id/stock`, `/:id/barcode`) | Read: all · Write: manager+ · Delete: admin+ |
| `/categories`, `/tax-rates` | Read: all · Write: manager+ / admin+ |
| `/customers` | Search/add: all · View/edit/delete: manager+ |
| `/sales`, `/sales/:id`, `/sales/:id/email`, `/sales/:id/sms` | All (cashiers: own sales only) |
| `POST /sales/:id/refund` | Manager+ |
| `/users` (+ `/:id/send-reset`) | Admin+ |
| `GET /reports/dashboard?days=30` | Manager+ |
| `GET /public/receipts/:token` | Public (long random token) |
| `GET /api/health` | Public |

The server **reprices every sale** from the database inside a transaction, so changed prices from the browser are ignored. Invoice numbers come from a Postgres sequence, which is safe with several tills selling at once.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Cannot reach the server" on the sign-in page | `VITE_API_URL` is wrong, or the frontend wasn't redeployed after setting it (it's read at build time) |
| CORS error in the browser console | `CORS_ORIGIN` must exactly match the frontend address, including `https://`; then redeploy the backend |
| `/api/health` shows an error | Check `DATABASE_URL` and `DATABASE_SSL=true`, then redeploy |
| Can't sign in | Run `db:setup` (demo) or `create-owner` (real shop) |
| Email links open `localhost` | Set `APP_URL` on the backend |
| Emails not arriving | **Email & SMS → Send test**; the message log there shows the exact error |
| Logo missing in emails | Upload a PNG or JPG logo (SVG is converted automatically); set `API_URL` if needed |
| Camera scanner doesn't start | The site must be on **https** (Vercel is) and the browser needs camera permission |
| Receipt prints too wide or narrow | Set **Receipts & printing → Receipt paper** to match the printer; in the print window set margins to **None** |

---

<p align="center">
  <img src="frontend/public/brand/tns-pos-icon.svg" alt="" width="40"><br>
  <sub>© T&S POS · Built with React, Material UI, Node.js and PostgreSQL</sub>
</p>
