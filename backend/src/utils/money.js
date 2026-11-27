// Currency-aware rounding: JPY/KRW have 0 decimals, BHD/KWD have 3, most have 2.
const cache = new Map();
export function currencyDecimals(currency = 'USD') {
  if (cache.has(currency)) return cache.get(currency);
  let d = 2;
  try {
    d = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
  } catch {
    /* unknown code – keep 2 */
  }
  cache.set(currency, d);
  return d;
}

export function roundMoney(value, currency) {
  const f = 10 ** currencyDecimals(currency);
  return Math.round((Number(value) + Number.EPSILON) * f) / f;
}

/**
 * Price a cart. Same algorithm runs in the frontend for the live preview,
 * but the server result is the one that gets stored.
 *
 * items: [{ unit_price, qty, discount (amount per line), tax_rate (percent) }]
 * cartDiscount: amount off the whole order, spread across lines by value.
 * taxInclusive: true when shelf prices already include tax.
 */
export function priceCart(items, { cartDiscount = 0, taxInclusive = false, currency = 'USD' } = {}) {
  const r = (v) => roundMoney(v, currency);
  const gross = items.map((it) => Math.max(0, r(it.unit_price * it.qty - (it.discount || 0))));
  const grossSum = gross.reduce((a, b) => a + b, 0);
  const cd = Math.min(Math.max(0, Number(cartDiscount) || 0), grossSum);

  let allocated = 0;
  const lines = items.map((it, i) => {
    // Allocate the cart discount proportionally; last line absorbs rounding.
    const share = i === items.length - 1 ? r(cd - allocated) : grossSum ? r((cd * gross[i]) / grossSum) : 0;
    allocated += share;
    const afterDiscount = Math.max(0, gross[i] - share);
    const rate = Number(it.tax_rate || 0) / 100;
    let tax, lineTotal;
    if (taxInclusive) {
      lineTotal = r(afterDiscount);
      tax = r(lineTotal - lineTotal / (1 + rate));
    } else {
      tax = r(afterDiscount * rate);
      lineTotal = r(afterDiscount + tax);
    }
    return { ...it, discount: r((it.discount || 0) + share), tax_amount: tax, line_total: lineTotal };
  });

  const taxTotal = r(lines.reduce((a, l) => a + l.tax_amount, 0));
  const total = r(lines.reduce((a, l) => a + l.line_total, 0));
  // Subtotal is shelf price × qty (includes tax when taxInclusive).
  const subtotal = r(items.reduce((a, it) => a + it.unit_price * it.qty, 0));
  const discount = r(subtotal - grossSum + cd);
  return { lines, subtotal, discount, taxTotal, total };
}
