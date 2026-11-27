# T&S POS

<img src="frontend/public/brand/tns-pos-logo.svg" alt="T&S POS" height="64">

**T&S POS** is a point-of-sale system any shop, anywhere, can use under its own name.

## Branding: T&S POS and each client
| | Where it shows |
|---|---|
| **T&S POS** (the product, permanent) | Browser tab icon and title, installed-app icon, "Powered by T&S POS" on the sign-in page, at the bottom of the side menu, as a small line on receipts and the online receipt page, and in email footers ("Sent with T&S POS") |
| **The client's own brand** (set by the client's owner in *Company & branding*) | Their logo, name, tagline and colours across the app; logo, name, address, phone, tax ID, header and footer on **receipts**; logo, colours, name and address in **emails**, which are sent as the shop's name; the shop name at the start of every **SMS** |

The logo files are in `frontend/public/brand/` (SVG plus PNGs at 512, 192 and 180 px, and favicons). Their names and paths are set in `frontend/src/const/product.js`.

| Part | Stack | Folder |
|---|---|---|
| Frontend | React 19, Material UI 9, MUI X Data Grid & Charts, Vite | `frontend/` |
| Backend | Node.js 20+, Express 5, JWT auth | `backend/` |
| Database | PostgreSQL 14+ | `backend/db/schema.sql` |

Each folder is a separate Vercel project.

---

## Features

### Works for any kind of shop
**Company & branding → Shop type** sets everything up in one click for a grocery or supermarket, a food stall or takeaway, a café or restaurant, a bakery, a pharmacy, a hardware store, a clothing shop, a phone shop, a salon, or anything else. It also adds starter categories if you want them.

| Need | How it works |
|---|---|
| Fruit & veg, deli, bulk goods, timber or cable | Turn on **Sold by weight / measure** on a product. The till then asks for the kg, L or m on a keypad, and stock is kept to 3 decimals. |
| Food stall, café or restaurant | **Order numbers** restart at 1 every day. Each order is **takeaway, dine-in (table number) or delivery**, and a **kitchen ticket** without prices can be printed. |
| Services, or made-to-order food | Stock tracking can be turned off per product. Shop types that don't need it have it off by default. |

### Roles
| Role | Can do |
|---|---|
| **Owner (super admin)** | Everything, including company branding, shop type, receipts and email/SMS settings |
| **Admin** | Full access to run the shop: staff, products, stock, customers, all sales, refunds and reports |
| **Manager** (optional) | Products, stock, labels, customers, refunds and reports. Cannot manage staff. |
| **Cashier** | **Sales only**: the till, their own sales (reprint, email or SMS the receipt), their profile and password |

The API enforces these rules too, not just the menus.

### Staff accounts, invites and password resets
- **Add staff:** either **email an invite** (a branded welcome email with a link to set their own password, valid 72 h) or set a password yourself. The staff list shows "Invite pending" until they activate.
- **Reset a password:** admins can **email a reset link** (one click on the staff list), type a new password, or resend an invite.
- **Forgot password?** on the sign-in page emails a reset link that works once and expires in 60 minutes. The page doesn't reveal which emails have accounts.
- Every password change sends a "your password was changed" email. The same strength rules apply everywhere: the PasswordStrength checker on screen, and the API.
- **Email templates** (`backend/src/services/emailTemplates.js`): welcome/invite, password reset, password changed, receipt and test. They use the shop's logo, colours, address and footer, and are built with tables and inline styles so they display correctly in Gmail, Outlook, Apple Mail and on phones.

### Barcodes
- **USB or Bluetooth scanners** work at the till straight away: they type the code and press Enter in the search box.
- **Camera scanning** works on phones, tablets and laptops (EAN-13/8, UPC, Code 128/39, QR, ITF). It uses the browser's built-in BarcodeDetector where available and falls back to ZXing (iPhone Safari, Firefox). It beeps, vibrates, keeps scanning, and lets you switch cameras.
- **Products:** scan a pack to fill in its barcode, or press **Generate** to create an in-store EAN-13 starting with "2", which never clashes with manufacturer codes.
- **Print barcode labels:** on an A4 sheet (24 per page) or a 50×30 mm label roll, with name and price, choosing how many copies of each.
- **Receipts** carry the invoice number as a barcode. Scan it on the Sales page to find the sale for a return.

### Receipts: print, email, SMS
- **Print:** choose **80 mm or 58 mm thermal** or **A4** paper, auto-print after every sale, and logo/barcode on or off. It prints through the browser, so any USB, network or Bluetooth printer works. For silent printing, run Chrome with `--kiosk-printing`.
- **Email:** a branded receipt with every line item and a "View or print receipt" button.
- **SMS:** a short text with the total and a link.
- **Online receipt** `/r/<code>`: a public page the customer can open, print or save as a PDF. The code is long and random, so receipts can't be guessed.
- Email and SMS can also be sent later from **Sales**. Everything sent is logged under **Company & branding → Email & SMS**, with a preview of each message.

### Email and SMS setup (backend environment variables)
| | Variables |
|---|---|
| Email (any SMTP: Gmail/Workspace app password, Microsoft 365, SendGrid, Brevo, Mailgun, Amazon SES…) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` |
| Links in emails | `APP_URL` = your frontend URL, e.g. `https://my-pos.vercel.app` |
| SMS via Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` |
| SMS via any other gateway (Notify.lk, Dialog, MSG91, Africa's Talking, ClickSend…) | `SMS_WEBHOOK_URL` (we POST `{ to, message, from }`), optional `SMS_WEBHOOK_TOKEN`, `SMS_FROM` |

Until these are set, nothing is sent. Messages are saved as **previews**, so you can try every flow in the demo. Use **Send test** on the Email & SMS tab to check the connection.

### More

- **Point of sale:** product grid with category filters, search, and barcode scanning (scan + Enter). You can apply per-order discounts (percent or amount), pick or quick-add a customer, park and resume sales, and take payment by cash (with quick-cash buttons and change), card, mobile wallet, bank or other. After payment you get a printable 80 mm receipt. Keyboard shortcuts: **F2** search, **F4** pay. Works on phones and tablets too.
- **Reports:** today vs yesterday, period revenue and growth, average order value, a revenue trend chart, sales by category, busiest hours, top products, payment mix, staff performance, recent sales and low stock.
- **Products:** server-side paged grid with search and filters, margin, multiple tax rates, stock tracking, stock receive/remove/count with a movement history, archiving, and CSV export.
- **Categories:** each with an icon and colour.
- **Customers:** lifetime spend, visit count, loyalty points (1 per currency unit), purchase history and CSV export.
- **Sales:** filter by date (in the shop's time zone), status or payment method. View or reprint receipts, process refunds (which restock the items), and export CSV.
- **Staff and roles:** Super Admin › Admin › Manager › Cashier. Cashiers only see their own sales. A user can only manage roles below their own.
- **Company & branding (Super Admin only):**
  - **Brand:** logo upload (auto-resized and stored in the database), company name, tagline, primary and accent colours, quick palettes and default light/dark theme. The logo and colours update everywhere live: login page, sidebar, browser tab icon, receipts.
  - **Business details:** legal name, address, contact details, and a tax ID with its own label (ABN, VAT No, GSTIN, EIN…).
  - **Region & currency:** about 60 country presets that fill in currency, locale, time zone and tax label in one click. You can also pick any ISO currency and any IANA time zone. There is a tax-inclusive (VAT/GST) or tax-exclusive (US sales tax) switch, and money rounding follows the currency (for example 0 decimals for JPY, 3 for KWD).
  - **Taxes:** any number of tax rates, with one set as the default.
  - **Receipts:** header, footer, invoice prefix, and whether to show the logo, with a live preview.
- **Dark mode by default.** The sun/moon button in the top bar switches to light mode, and each user's choice is remembered. The owner can change the default for everyone under Company & branding → Branding.
- **Material UI icons only, no emoji.** Category icons are stored as Material icon names (e.g. `LocalDrink`, `BakeryDining`) and chosen from a picker. The list is in `frontend/src/const/categoryIcons.jsx`, and running the migration converts any older emoji icons.

### Shared UI from the AFC portal
These are ported from the AFC agent management project (`afc_frontend`), with the same look and behaviour. The AFC navy and red are replaced by the shop's own primary and accent colours, so everything still follows the branding set by the super admin.

| Piece | File | Used for |
|---|---|---|
| **CustomSnackbar** (toast with icon, title, close button and shrinking timer bar) | `frontend/src/components/ui/CustomSnackbar.jsx` | Every success, error and warning message. Call `const { enqueueSnackbar } = useSnackbar()`; messages queue one at a time. |
| **LoadingSpinner** (blurred modal with a spinning gradient ring around the shop logo and "Loading…" dots) | `frontend/src/components/ui/LoadingSpinner.jsx` | Signing in and out, taking payment, refunds, saving settings and staff, and page loading. Call `const loading = useLoading(); await loading.run(promise, 'Saving')`. `<InlineSpinner />` is the non-blocking version. |
| **PasswordStrength** (five-step bar and checklist) | `frontend/src/components/ui/PasswordStrength.jsx` | Change password, plus the new and reset password fields on Staff & roles. The API enforces the same rule (`backend/src/utils/password.js`): 8–72 characters with upper and lower case letters, a number and one of `@ $ ! % * ? &`. |
| **Navigation** | `frontend/src/const/navigation.js`, `components/TopHeader.jsx`, `components/SideNav.jsx`, `pages/Home.jsx` | The full-width top header has the logo, the theme toggle and a profile menu ("Welcome, name", My profile, Change password, Sign out). The sticky side menu has collapsible group headings and a Collapse button that shrinks it to icons; both choices are remembered. On phones the menu becomes a drawer. The Dashboard is a home page of cards grouped like the menu. To add a page, add one line to `navigation.js` and its route in `App.jsx`. |

The colours these use are CSS variables with the same names as in the AFC portal (`--brand-navy`, `--side-nav-bg` and so on). `frontend/src/styles/BrandVariables.jsx` sets them from the current theme.

## Demo data

`npm run db:seed` creates a complete demo store called **Nova Mart**:
- 115 products in 12 categories, with barcodes, costs, a mix of tax rates and realistic stock (some low or out)
- 90 customers
- 7 staff
- about 3,700 sales (about 11,500 line items) over 120 days, with lunch and evening peaks, busier weekends, growth over time, discounts, refunds and mixed payment methods

All accounts use the password **`Admin@123`**:

| Role | Email |
|---|---|
| Super Admin | superadmin@pos.demo |
| Admin | admin@pos.demo |
| Manager | manager@pos.demo |
| Cashier | cashier@pos.demo (also priya@, marco@, chloe@) |

You can seed for a different country, with prices scaled to the local currency:

```bash
SEED_COUNTRY=GB npm run db:seed -- --force   # AU NZ US CA GB DE FR IN LK AE SG JP ZA BR MX
SEED_TYPE=food  npm run db:seed -- --force   # "Spice Street Kitchen" food stall demo instead of the grocery store
```

The grocery demo includes weighed items (bananas, apples, tomatoes, sliced ham and olives by the kg). The food demo has 36 menu items with order numbers, dine-in/takeaway/delivery and kitchen tickets.

---

## Run locally

```bash
# 1. Database
createdb pos

# 2. Backend
cd backend
cp .env.example .env          # set DATABASE_URL and JWT_SECRET
npm install
npm run db:setup              # create tables + demo data
npm run dev                   # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:4000
npm install
npm run dev                   # http://localhost:5173
```

## Deploy to Vercel (two projects)

### 1. Create a Postgres database
Any hosted Postgres works, for example Neon (via the Vercel Marketplace), Supabase or AWS RDS. Copy the **pooled** connection string; it should end with `?sslmode=require`.

Create the tables and demo data from your computer:
```bash
cd backend
DATABASE_URL="postgres://…?sslmode=require" npm run db:setup
```

### 2. Backend project
1. Push the repo to GitHub. In Vercel, choose **Add New → Project**, select the repo and set **Root Directory = `backend`**. Leave the Framework preset as **Other**.
2. Add these environment variables:
   - `DATABASE_URL`: your pooled connection string
   - `JWT_SECRET`: a long random string (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - `CORS_ORIGIN`: your frontend URL, e.g. `https://my-pos.vercel.app` (add this after step 3; `*` works in the meantime)
   - `APP_URL`: the same frontend URL, used for links in emails
   - Optional: the email and SMS variables above
3. Deploy, then open `https://<backend>.vercel.app/api/health`. It should return `{"status":"ok","db":"connected"}`.

### 3. Frontend project
1. Create another Vercel project from the same repo with **Root Directory = `frontend`**. Vite is detected automatically.
2. Add the environment variables:
   - `VITE_API_URL` = `https://<backend>.vercel.app`
   - `VITE_SHOW_DEMO_LOGINS` = `false` for a real shop (this hides the demo login buttons)
3. Deploy. Then set `CORS_ORIGIN` on the backend to this URL and redeploy the backend.

### Going live for a real shop
1. Sign in as `superadmin@pos.demo` and go to **Company & Branding**. Upload the logo, set the name and colours, pick the country, and check the tax rates and receipt text.
2. Go to **Staff & Roles**. Create the real staff accounts and a new super admin, then disable or remove the demo accounts. Change your own password from the avatar menu.
3. Replace the demo catalogue. You can delete products in the UI, or start clean by running `db:migrate` only (no seed) against a fresh database. In that case, create the first super admin with:
   ```sql
   INSERT INTO users (name, email, password_hash, role)
   VALUES ('Owner', 'owner@myshop.com', '<bcrypt hash>', 'super_admin');
   ```
   (Generate a hash with `node -e "console.log(require('bcryptjs').hashSync('YourPassword',10))"` inside `backend/`.)

### Useful scripts (backend)
| Command | What it does |
|---|---|
| `npm run db:migrate` | Create or update tables (safe to re-run) |
| `npm run db:seed` | Add demo data (refuses if sales already exist) |
| `npm run db:reset` | Wipe everything and reseed |
| `npm run db:refresh-dates` | Shift demo data forward so "today" has sales again; handy for a hosted demo |

---

## API overview

All routes are under `/api`, and all except login, health and public settings need `Authorization: Bearer <token>`.

| Method & path | Who |
|---|---|
| `POST /auth/login`, `GET /auth/me`, `PUT /auth/password` | anyone / signed in |
| `GET /settings/public` · `GET /settings` · `PUT /settings` | public · signed in · **super admin** |
| `GET/POST/PUT/DELETE /products`, `GET /products/lookup/:barcode`, `POST /products/:id/stock` | read: all · write: manager+ · delete: admin+ |
| `GET/POST/PUT/DELETE /categories`, `/tax-rates` | read: all · write: manager+/admin+ |
| `GET/POST/PUT/DELETE /customers` | all (delete: manager+) |
| `GET /sales`, `GET /sales/:id`, `POST /sales`, `POST /sales/:id/refund` | all (cashiers see their own) · refund: manager+ |
| `GET/POST/PUT/DELETE /users` | admin+ |
| `GET /reports/dashboard?days=30` | manager+ |

The server always reprices a sale from the database (prices, tax rates, stock) inside a transaction, so a tampered client can't change totals. Invoice numbers come from a Postgres sequence, so several tills can sell at once safely.

## Notes and ideas for next steps
- The UI text is in English. Numbers, currency, dates and time zones follow the configured locale. For full translation, add `react-i18next` and wrap the strings.
- One deployment serves one business. For multi-tenant SaaS, add a `tenant_id` column to every table plus a tenants table.
- The logo is stored as a data URL in the database because Vercel functions have no persistent disk. For product photos at scale, use Vercel Blob or S3 and store the URL in `products.image_url`.
#   p o s  
 