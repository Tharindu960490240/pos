-- ============================================================
--  T&S POS  ·  PostgreSQL schema
--  Safe to re-run: every object uses IF NOT EXISTS.
-- ============================================================

-- Single-row table holding everything that makes the POS "yours":
-- branding, business details, localisation and receipt options.
CREATE TABLE IF NOT EXISTS settings (
  id               SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  company_name     TEXT        NOT NULL DEFAULT 'My Store',
  legal_name       TEXT,
  tagline          TEXT,
  logo             TEXT,                       -- data URL (base64) so it works on serverless hosts
  primary_color    TEXT        NOT NULL DEFAULT '#4F46E5',
  secondary_color  TEXT        NOT NULL DEFAULT '#14B8A6',
  theme_mode       TEXT        NOT NULL DEFAULT 'dark' CHECK (theme_mode IN ('light','dark')),
  email            TEXT,
  phone            TEXT,
  website          TEXT,
  address_line1    TEXT,
  address_line2    TEXT,
  city             TEXT,
  state            TEXT,
  postal_code      TEXT,
  country          TEXT        NOT NULL DEFAULT 'US',   -- ISO 3166-1 alpha-2
  tax_id_label     TEXT        NOT NULL DEFAULT 'Tax ID', -- e.g. ABN, VAT No, GSTIN, EIN
  tax_id           TEXT,
  currency         TEXT        NOT NULL DEFAULT 'USD',  -- ISO 4217
  locale           TEXT        NOT NULL DEFAULT 'en-US',-- BCP 47
  timezone         TEXT        NOT NULL DEFAULT 'UTC',  -- IANA
  tax_inclusive    BOOLEAN     NOT NULL DEFAULT FALSE,  -- prices already include tax (AU/EU/UK style)
  receipt_header   TEXT,
  receipt_footer   TEXT        DEFAULT 'Thank you for shopping with us!',
  receipt_show_logo BOOLEAN    NOT NULL DEFAULT TRUE,
  invoice_prefix   TEXT        NOT NULL DEFAULT 'INV-',
  low_stock_threshold INTEGER  NOT NULL DEFAULT 10,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  role          TEXT        NOT NULL DEFAULT 'cashier'
                CHECK (role IN ('super_admin','admin','manager','cashier')),
  pin           TEXT,
  active        BOOLEAN     NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tax_rates (
  id         SERIAL PRIMARY KEY,
  name       TEXT          NOT NULL,
  rate       NUMERIC(6,3)  NOT NULL DEFAULT 0,   -- percent, e.g. 10.000
  is_default BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id         SERIAL PRIMARY KEY,
  name       TEXT        NOT NULL UNIQUE,
  color      TEXT        NOT NULL DEFAULT '#64748B',
  icon       TEXT        NOT NULL DEFAULT 'Inventory2', -- Material UI icon name
  sort_order INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  sku         TEXT          NOT NULL UNIQUE,
  barcode     TEXT          UNIQUE,
  name        TEXT          NOT NULL,
  description TEXT,
  category_id INTEGER       REFERENCES categories(id) ON DELETE SET NULL,
  tax_rate_id INTEGER       REFERENCES tax_rates(id)  ON DELETE SET NULL,
  price       NUMERIC(14,2) NOT NULL DEFAULT 0,
  cost        NUMERIC(14,2) NOT NULL DEFAULT 0,
  stock       INTEGER       NOT NULL DEFAULT 0,
  track_stock BOOLEAN       NOT NULL DEFAULT TRUE,
  unit        TEXT          NOT NULL DEFAULT 'pc',
  image_url   TEXT,
  active      BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_name     ON products(lower(name));

CREATE TABLE IF NOT EXISTS customers (
  id             SERIAL PRIMARY KEY,
  name           TEXT        NOT NULL,
  email          TEXT,
  phone          TEXT,
  address        TEXT,
  country        TEXT,
  notes          TEXT,
  loyalty_points INTEGER     NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales (
  id               SERIAL PRIMARY KEY,
  invoice_no       TEXT          NOT NULL UNIQUE,
  customer_id      INTEGER       REFERENCES customers(id) ON DELETE SET NULL,
  user_id          INTEGER       REFERENCES users(id)     ON DELETE SET NULL,
  subtotal         NUMERIC(14,2) NOT NULL DEFAULT 0,  -- before discount & excl. tax
  discount         NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_total        NUMERIC(14,2) NOT NULL DEFAULT 0,
  total            NUMERIC(14,2) NOT NULL DEFAULT 0,
  amount_tendered  NUMERIC(14,2) NOT NULL DEFAULT 0,
  change_due       NUMERIC(14,2) NOT NULL DEFAULT 0,
  payment_method   TEXT          NOT NULL DEFAULT 'cash'
                   CHECK (payment_method IN ('cash','card','mobile','bank','other')),
  status           TEXT          NOT NULL DEFAULT 'completed'
                   CHECK (status IN ('completed','refunded','void')),
  currency         TEXT          NOT NULL DEFAULT 'USD',
  note             TEXT,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sales_created  ON sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id);

CREATE TABLE IF NOT EXISTS sale_items (
  id          SERIAL PRIMARY KEY,
  sale_id     INTEGER       NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id  INTEGER       REFERENCES products(id) ON DELETE SET NULL,
  name        TEXT          NOT NULL,
  sku         TEXT,
  qty         NUMERIC(12,3) NOT NULL,
  unit_price  NUMERIC(14,2) NOT NULL,
  discount    NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_rate    NUMERIC(6,3)  NOT NULL DEFAULT 0,
  tax_amount  NUMERIC(14,2) NOT NULL DEFAULT 0,
  line_total  NUMERIC(14,2) NOT NULL              -- what the customer pays for this line
);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale    ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_product ON sale_items(product_id);

CREATE TABLE IF NOT EXISTS stock_movements (
  id         SERIAL PRIMARY KEY,
  product_id INTEGER     NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  change     INTEGER     NOT NULL,
  reason     TEXT        NOT NULL,       -- sale | refund | restock | adjustment | damage
  reference  TEXT,
  user_id    INTEGER     REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_stock_mov_product ON stock_movements(product_id);

-- Invoice numbers come from a sequence so concurrent tills never collide.
CREATE SEQUENCE IF NOT EXISTS invoice_seq START 1;

INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ============================================================
--  v2: shop types, weighed items, food orders, receipts by email/SMS,
--      password reset & staff invites. All idempotent.
-- ============================================================

-- What kind of shop this is: changes defaults and which till features are shown.
ALTER TABLE settings ADD COLUMN IF NOT EXISTS business_type   TEXT    NOT NULL DEFAULT 'grocery';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS order_types     BOOLEAN NOT NULL DEFAULT FALSE; -- dine-in / takeaway / delivery + order numbers
ALTER TABLE settings ADD COLUMN IF NOT EXISTS kitchen_ticket  BOOLEAN NOT NULL DEFAULT FALSE; -- print a ticket without prices for the kitchen
ALTER TABLE settings ADD COLUMN IF NOT EXISTS receipt_paper   TEXT    NOT NULL DEFAULT '80mm'; -- 58mm | 80mm | A4
ALTER TABLE settings ADD COLUMN IF NOT EXISTS auto_print      BOOLEAN NOT NULL DEFAULT FALSE; -- open print dialog after every sale
ALTER TABLE settings ADD COLUMN IF NOT EXISTS receipt_barcode BOOLEAN NOT NULL DEFAULT TRUE;  -- invoice barcode at the bottom (scan it to find the sale)
ALTER TABLE settings ADD COLUMN IF NOT EXISTS ask_receipt     BOOLEAN NOT NULL DEFAULT TRUE;  -- offer print / email / SMS after a sale

-- Weighed items (fruit by the kg, deli by the 100 g…): fractional stock.
ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_by_weight BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ALTER COLUMN stock TYPE NUMERIC(12,3);
ALTER TABLE stock_movements ALTER COLUMN change TYPE NUMERIC(12,3);

-- Food orders + shareable e-receipt link.
ALTER TABLE sales ADD COLUMN IF NOT EXISTS order_type    TEXT CHECK (order_type IN ('dine_in','takeaway','delivery'));
ALTER TABLE sales ADD COLUMN IF NOT EXISTS order_number  INTEGER;  -- resets daily, shown big on food receipts
ALTER TABLE sales ADD COLUMN IF NOT EXISTS order_ref     TEXT;     -- table number or customer name
ALTER TABLE sales ADD COLUMN IF NOT EXISTS receipt_token TEXT;
UPDATE sales SET receipt_token = md5(random()::text || id::text || clock_timestamp()::text) WHERE receipt_token IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_sales_receipt_token ON sales(receipt_token);

-- Password reset and invite links (only a hash of the token is stored).
CREATE TABLE IF NOT EXISTS password_tokens (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT        NOT NULL UNIQUE,
  purpose    TEXT        NOT NULL CHECK (purpose IN ('reset','invite')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_set BOOLEAN NOT NULL DEFAULT TRUE; -- false until an invited user picks a password

-- Every email / SMS the system sends (or tried to send).
CREATE TABLE IF NOT EXISTS message_log (
  id         SERIAL PRIMARY KEY,
  channel    TEXT        NOT NULL CHECK (channel IN ('email','sms')),
  recipient  TEXT        NOT NULL,
  subject    TEXT,
  kind       TEXT        NOT NULL,           -- invite | reset | password_changed | receipt | test
  status     TEXT        NOT NULL,           -- sent | failed | preview (provider not configured)
  error      TEXT,
  body       TEXT,                            -- HTML for email / text for SMS (kept for preview)
  user_id    INTEGER     REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_message_log_created ON message_log(created_at DESC);

-- T&S POS default colours for brand-new installs (each shop changes them in Company & branding).
ALTER TABLE settings ALTER COLUMN primary_color   SET DEFAULT '#1D3A8A';
ALTER TABLE settings ALTER COLUMN secondary_color SET DEFAULT '#10B981';

-- v3: dark mode by default; category icons are Material UI icon names instead of emoji.
ALTER TABLE settings   ALTER COLUMN theme_mode SET DEFAULT 'dark';
ALTER TABLE categories ALTER COLUMN icon       SET DEFAULT 'Inventory2';
UPDATE categories SET icon = CASE icon
    WHEN '🥤' THEN 'LocalDrink'
    WHEN '🍿' THEN 'Fastfood'
    WHEN '🥐' THEN 'BakeryDining'
    WHEN '🥛' THEN 'Egg'
    WHEN '🥦' THEN 'Spa'
    WHEN '🧊' THEN 'AcUnit'
    WHEN '🧽' THEN 'CleaningServices'
    WHEN '🧴' THEN 'Soap'
    WHEN '🔌' THEN 'ElectricalServices'
    WHEN '✏️' THEN 'Edit'
    WHEN '🐾' THEN 'Pets'
    WHEN '🥪' THEN 'LunchDining'
    WHEN '🍔' THEN 'LunchDining'
    WHEN '🌯' THEN 'KebabDining'
    WHEN '🍜' THEN 'RamenDining'
    WHEN '🍟' THEN 'Fastfood'
    WHEN '🍨' THEN 'Icecream'
    WHEN '🍱' THEN 'SetMeal'
    WHEN '📦' THEN 'Inventory2'
    ELSE 'Inventory2' END
 WHERE icon !~ '^[A-Za-z0-9]+$';
