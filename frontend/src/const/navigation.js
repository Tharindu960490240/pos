import DashboardRounded from '@mui/icons-material/DashboardRounded';
import PointOfSaleRounded from '@mui/icons-material/PointOfSaleRounded';
import ReceiptLongRounded from '@mui/icons-material/ReceiptLongRounded';
import PeopleAltRounded from '@mui/icons-material/PeopleAltRounded';
import InsightsRounded from '@mui/icons-material/InsightsRounded';
import Inventory2Rounded from '@mui/icons-material/Inventory2Rounded';
import CategoryRounded from '@mui/icons-material/CategoryRounded';
import BadgeRounded from '@mui/icons-material/BadgeRounded';
import TuneRounded from '@mui/icons-material/TuneRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import LockRounded from '@mui/icons-material/LockRounded';

// ===============================
// Side menu + home dashboard cards — the same pattern as the AFC portal's const/navigation.js.
// This is the single place to edit when a page is added:
//   add an item, make sure `path` matches the route in App.jsx, and set the lowest `role` that may open it.
//
// item: { icon, label, text, path, role, ready, group?, home? }
//   - `text` is the short line shown on the home dashboard card
//   - `home: true` marks the dashboard itself (not shown as a card)
//   - `group` puts a collapsible heading above the item in the side menu
//   - `ready: false` shows the item greyed out with a "Soon" tag
// ===============================
const item = (icon, label, text, path, role = 'cashier') => ({ icon, label, text, path, role, ready: true });

const G = { sell: 'Sell', stock: 'Catalogue', insights: 'Insights', admin: 'Administration', account: 'Account' };

const ITEMS = [
  { icon: DashboardRounded, label: 'Dashboard', path: '/home', role: 'cashier', ready: true, home: true },

  { ...item(PointOfSaleRounded, 'Point of sale', 'Open the till: scan or tap products, take payment and print the receipt.', '/pos'), group: G.sell },
  item(ReceiptLongRounded, 'Sales', 'Find a sale, reprint or send the receipt. Managers can refund.', '/sales'),
  item(PeopleAltRounded, 'Customers', 'Customer details, purchase history and loyalty points.', '/customers', 'manager'),

  { ...item(Inventory2Rounded, 'Products', 'Prices, barcodes, labels, tax rates and stock levels.', '/products', 'manager'), group: G.stock },
  item(CategoryRounded, 'Categories', 'Group products for faster checkout and reporting.', '/categories', 'manager'),

  { ...item(InsightsRounded, 'Reports', 'Revenue, best sellers, busiest hours, payment mix and low stock.', '/reports', 'manager'), group: G.insights },

  { ...item(BadgeRounded, 'Staff & roles', 'Add staff, choose what each person can do and reset passwords.', '/users', 'admin'), group: G.admin },
  item(TuneRounded, 'Company & branding', 'Logo, colours, business details, currency, taxes and receipts.', '/settings', 'super_admin'),

  { ...item(PersonRounded, 'My profile', 'See and update your name and email.', '/account/profile'), group: G.account },
  item(LockRounded, 'Change password', 'Choose a new password for your account.', '/account/password'),
];

const RANK = { cashier: 1, manager: 2, admin: 3, super_admin: 4 };

/** The menu for one role. A heading is moved to the first visible item of its section. */
export function navItemsFor(role) {
  const out = [];
  let pending = null;
  for (const it of ITEMS) {
    if (it.group) pending = it.group;
    if ((RANK[role] || 0) < RANK[it.role]) continue;
    out.push(pending && !it.home ? { ...it, group: pending } : { ...it, group: undefined });
    pending = null;
  }
  return out;
}

export const ROLE_INTROS = {
  super_admin: { title: 'Owner dashboard', intro: 'Full access: branding, shop type, staff, catalogue, sales and reports.' },
  admin: { title: 'Admin dashboard', intro: 'Full access to run the shop: staff, catalogue, sales and reports.' },
  manager: { title: 'Manager dashboard', intro: 'Stock, refunds and how the shop is doing.' },
  cashier: { title: 'Cashier dashboard', intro: 'Open the till, serve customers and look up your sales.' },
};

/** The page title for the current path (used in the browser tab). */
export const labelForPath = (pathname) => ITEMS.find((i) => pathname.startsWith(i.path))?.label;
