// Demo data used by seed.js. Prices are in "USD-ish" units and scaled per country.

export const COUNTRY_PRESETS = {
  AU: { currency: 'AUD', locale: 'en-AU', timezone: 'Australia/Sydney', taxLabel: 'ABN', taxId: '51 824 753 556', inclusive: true, scale: 1.5,
    rates: [['GST', 10, true], ['GST-free', 0]], reducedFor: 'GST-free', city: 'Sydney', state: 'NSW', postal: '2000', street: '120 George Street', phone: '+61 2 9000 1234' },
  NZ: { currency: 'NZD', locale: 'en-NZ', timezone: 'Pacific/Auckland', taxLabel: 'GST No', taxId: '123-456-789', inclusive: true, scale: 1.6,
    rates: [['GST', 15, true], ['Exempt', 0]], reducedFor: 'GST', city: 'Auckland', state: '', postal: '1010', street: '55 Queen Street', phone: '+64 9 300 1234' },
  US: { currency: 'USD', locale: 'en-US', timezone: 'America/New_York', taxLabel: 'EIN', taxId: '12-3456789', inclusive: false, scale: 1,
    rates: [['Sales Tax', 8.875, true], ['Tax Exempt', 0]], reducedFor: 'Tax Exempt', city: 'New York', state: 'NY', postal: '10001', street: '350 5th Avenue', phone: '+1 212 555 0142' },
  CA: { currency: 'CAD', locale: 'en-CA', timezone: 'America/Toronto', taxLabel: 'BN', taxId: '123456789 RT0001', inclusive: false, scale: 1.35,
    rates: [['HST', 13, true], ['Zero-rated', 0]], reducedFor: 'Zero-rated', city: 'Toronto', state: 'ON', postal: 'M5H 2N2', street: '100 King Street W', phone: '+1 416 555 0199' },
  GB: { currency: 'GBP', locale: 'en-GB', timezone: 'Europe/London', taxLabel: 'VAT No', taxId: 'GB 123 4567 89', inclusive: true, scale: 0.8,
    rates: [['VAT Standard', 20, true], ['VAT Reduced', 5], ['VAT Zero', 0]], reducedFor: 'VAT Zero', city: 'London', state: '', postal: 'SW1A 1AA', street: '10 Market Street', phone: '+44 20 7946 0123' },
  DE: { currency: 'EUR', locale: 'de-DE', timezone: 'Europe/Berlin', taxLabel: 'USt-IdNr.', taxId: 'DE123456789', inclusive: true, scale: 0.95,
    rates: [['MwSt 19%', 19, true], ['MwSt 7%', 7]], reducedFor: 'MwSt 7%', city: 'Berlin', state: 'BE', postal: '10117', street: 'Friedrichstraße 43', phone: '+49 30 1234567' },
  FR: { currency: 'EUR', locale: 'fr-FR', timezone: 'Europe/Paris', taxLabel: 'N° TVA', taxId: 'FR12345678901', inclusive: true, scale: 0.95,
    rates: [['TVA 20%', 20, true], ['TVA 5,5%', 5.5]], reducedFor: 'TVA 5,5%', city: 'Paris', state: '', postal: '75001', street: '12 Rue de Rivoli', phone: '+33 1 23 45 67 89' },
  IN: { currency: 'INR', locale: 'en-IN', timezone: 'Asia/Kolkata', taxLabel: 'GSTIN', taxId: '27AAPFU0939F1ZV', inclusive: true, scale: 60,
    rates: [['GST 18%', 18, true], ['GST 5%', 5], ['GST 0%', 0]], reducedFor: 'GST 5%', city: 'Mumbai', state: 'MH', postal: '400001', street: '21 Marine Drive', phone: '+91 22 4000 1234' },
  LK: { currency: 'LKR', locale: 'en-LK', timezone: 'Asia/Colombo', taxLabel: 'VAT No', taxId: '123456789-7000', inclusive: true, scale: 250,
    rates: [['VAT', 18, true], ['Exempt', 0]], reducedFor: 'Exempt', city: 'Colombo', state: 'Western', postal: '00300', street: '45 Galle Road', phone: '+94 11 234 5678' },
  AE: { currency: 'AED', locale: 'en-AE', timezone: 'Asia/Dubai', taxLabel: 'TRN', taxId: '100123456700003', inclusive: true, scale: 3.6,
    rates: [['VAT', 5, true], ['Zero-rated', 0]], reducedFor: 'VAT', city: 'Dubai', state: '', postal: '', street: 'Sheikh Zayed Road', phone: '+971 4 123 4567' },
  SG: { currency: 'SGD', locale: 'en-SG', timezone: 'Asia/Singapore', taxLabel: 'GST Reg No', taxId: 'M2-1234567-8', inclusive: true, scale: 1.35,
    rates: [['GST', 9, true], ['Exempt', 0]], reducedFor: 'GST', city: 'Singapore', state: '', postal: '238859', street: '391 Orchard Road', phone: '+65 6123 4567' },
  JP: { currency: 'JPY', locale: 'ja-JP', timezone: 'Asia/Tokyo', taxLabel: '登録番号', taxId: 'T1234567890123', inclusive: true, scale: 150,
    rates: [['消費税 10%', 10, true], ['軽減税率 8%', 8]], reducedFor: '軽減税率 8%', city: 'Tokyo', state: '', postal: '100-0005', street: '1-1 Marunouchi', phone: '+81 3 1234 5678' },
  ZA: { currency: 'ZAR', locale: 'en-ZA', timezone: 'Africa/Johannesburg', taxLabel: 'VAT No', taxId: '4123456789', inclusive: true, scale: 18,
    rates: [['VAT', 15, true], ['Zero-rated', 0]], reducedFor: 'Zero-rated', city: 'Cape Town', state: 'WC', postal: '8001', street: '1 Long Street', phone: '+27 21 123 4567' },
  BR: { currency: 'BRL', locale: 'pt-BR', timezone: 'America/Sao_Paulo', taxLabel: 'CNPJ', taxId: '12.345.678/0001-95', inclusive: true, scale: 5,
    rates: [['ICMS', 18, true], ['Isento', 0]], reducedFor: 'Isento', city: 'São Paulo', state: 'SP', postal: '01310-100', street: 'Av. Paulista, 1000', phone: '+55 11 3000 1234' },
  MX: { currency: 'MXN', locale: 'es-MX', timezone: 'America/Mexico_City', taxLabel: 'RFC', taxId: 'XAXX010101000', inclusive: true, scale: 18,
    rates: [['IVA', 16, true], ['Tasa 0%', 0]], reducedFor: 'Tasa 0%', city: 'Ciudad de México', state: 'CDMX', postal: '06600', street: 'Paseo de la Reforma 222', phone: '+52 55 1234 5678' },
};

// [name, color, icon, reducedTax?, products: [name, basePrice, unit?]]
export const CATALOG = [
  ['Beverages', '#0EA5E9', 'LocalDrink', false, [
    ['Sparkling Water 500ml', 1.5], ['Cola 375ml Can', 1.8], ['Orange Juice 1L', 3.9], ['Apple Juice 1L', 3.6], ['Iced Tea Lemon 500ml', 2.2],
    ['Cold Brew Coffee 250ml', 3.5], ['Energy Drink 250ml', 2.9], ['Coconut Water 330ml', 2.7], ['Kombucha Ginger 330ml', 4.2], ['Spring Water 1.5L', 1.9],
    ['Oat Milk Latte 300ml', 3.8], ['Green Tea 20 Bags', 4.5], ['Ground Coffee 250g', 8.9], ['Hot Chocolate 400g', 6.5]]],
  ['Snacks', '#F59E0B', 'Fastfood', false, [
    ['Sea Salt Potato Chips 150g', 2.9], ['Salted Peanuts 200g', 3.2], ['Dark Chocolate 70% 100g', 3.5], ['Milk Chocolate Bar 50g', 1.6], ['Trail Mix 250g', 5.4],
    ['Rice Crackers 100g', 2.4], ['Popcorn Butter 100g', 2.1], ['Protein Bar Peanut', 2.8], ['Gummy Bears 200g', 2.5], ['Pretzels 175g', 2.3],
    ['Granola Bar Honey 6pk', 4.6], ['Cashews Roasted 150g', 5.9], ['Tortilla Chips 200g', 3.1]]],
  ['Bakery', '#D97706', 'BakeryDining', true, [
    ['Sourdough Loaf', 5.5], ['Butter Croissant', 2.4], ['Blueberry Muffin', 2.9], ['Whole Wheat Bread', 3.8], ['Bagels 4pk', 4.2],
    ['Cinnamon Roll', 3.2], ['Baguette', 2.8], ['Chocolate Chip Cookie', 1.5], ['Banana Bread Slice', 3.4], ['Multigrain Rolls 6pk', 4.5]]],
  ['Dairy & Eggs', '#FACC15', 'Egg', true, [
    ['Full Cream Milk 2L', 3.4], ['Greek Yogurt 500g', 4.6], ['Cheddar Cheese 250g', 5.8], ['Free Range Eggs 12pk', 6.2], ['Salted Butter 250g', 4.1],
    ['Mozzarella 200g', 4.4], ['Cream Cheese 250g', 3.9], ['Skim Milk 1L', 2.1], ['Parmesan 150g', 6.9], ['Vanilla Yogurt 4pk', 4.0]]],
  ['Fresh Produce', '#22C55E', 'Spa', true, [
    ['Bananas', 2.9, 'kg'], ['Red Apples', 4.5, 'kg'], ['Avocado', 1.9], ['Tomatoes', 5.5, 'kg'], ['Baby Spinach 120g', 3.2],
    ['Carrots 1kg Bag', 2.4], ['Lemons', 0.8], ['Strawberries 250g', 4.9], ['Broccoli', 2.6], ['Potatoes 2kg Bag', 4.2],
    ['Brown Onions 1kg', 2.8], ['Blueberries 125g', 4.5]]],
  ['Frozen', '#38BDF8', 'AcUnit', false, [
    ['Vanilla Ice Cream 1L', 6.5], ['Frozen Peas 500g', 2.6], ['Margherita Pizza', 7.9], ['Fish Fingers 400g', 6.2], ['Mixed Berries 500g', 6.9],
    ['Chicken Nuggets 1kg', 9.5], ['Hash Browns 750g', 4.4], ['Veggie Dumplings 600g', 7.2]]],
  ['Household', '#8B5CF6', 'CleaningServices', false, [
    ['Dishwashing Liquid 500ml', 3.4], ['Laundry Detergent 2L', 12.9], ['Paper Towels 4pk', 5.6], ['Toilet Paper 12pk', 9.9], ['Trash Bags 30pk', 4.8],
    ['All-Purpose Cleaner 750ml', 4.2], ['Sponges 5pk', 2.9], ['Aluminium Foil 30m', 4.5], ['Cling Wrap 60m', 3.6], ['Light Bulb LED 9W', 5.9]]],
  ['Personal Care', '#EC4899', 'Soap', false, [
    ['Shampoo 400ml', 7.5], ['Conditioner 400ml', 7.5], ['Toothpaste 110g', 3.9], ['Toothbrush Soft 2pk', 4.2], ['Body Wash 500ml', 6.4],
    ['Deodorant Roll-on', 4.9], ['Hand Soap 250ml', 3.5], ['Sunscreen SPF50 200ml', 12.9], ['Lip Balm', 3.2], ['Cotton Pads 100pk', 2.7]]],
  ['Electronics', '#6366F1', 'ElectricalServices', false, [
    ['USB-C Cable 1m', 12.9], ['Wireless Earbuds', 49.0], ['Phone Charger 20W', 24.9], ['AA Batteries 8pk', 9.9], ['Power Bank 10000mAh', 34.9],
    ['Bluetooth Speaker Mini', 39.0], ['HDMI Cable 2m', 14.5], ['Phone Case Clear', 15.0]]],
  ['Stationery', '#14B8A6', 'Edit', false, [
    ['A5 Notebook Ruled', 4.5], ['Ballpoint Pens 10pk', 3.9], ['Sticky Notes 3pk', 3.2], ['Highlighters 4pk', 4.8], ['Scissors', 5.5],
    ['Glue Stick', 1.9], ['Printer Paper A4 500', 8.9], ['Envelopes 25pk', 3.4]]],
  ['Pet Supplies', '#F97316', 'Pets', false, [
    ['Dry Dog Food 3kg', 24.9], ['Cat Food Pouches 12pk', 13.5], ['Dog Treats 200g', 6.9], ['Cat Litter 10L', 11.9], ['Chew Toy', 7.5]]],
  ['Deli & Ready Meals', '#EF4444', 'LunchDining', false, [
    ['Chicken Caesar Wrap', 7.9], ['Sushi Pack 8pc', 9.5], ['Pasta Salad 300g', 6.5], ['Ham & Cheese Sandwich', 6.9], ['Hummus 200g', 3.9],
    ['Roast Chicken Whole', 12.9], ['Sliced Leg Ham', 18.9, 'kg'], ['Olives Mixed', 14.5, 'kg'], ['Vegetable Soup 500ml', 5.9], ['Falafel Bowl', 10.5]]],
];

export const FIRST_NAMES = ['Olivia', 'Liam', 'Emma', 'Noah', 'Aisha', 'Mateo', 'Sofia', 'Hiroshi', 'Priya', 'Lucas', 'Chloe', 'Arjun', 'Mia',
  'Ethan', 'Fatima', 'Kenji', 'Isabella', 'Omar', 'Zara', 'Leo', 'Ava', 'Diego', 'Amara', 'Ravi', 'Grace', 'Yuki', 'Hannah', 'Tariq',
  'Elena', 'Kwame', 'Lily', 'Mohammed', 'Nina', 'Samuel', 'Mei', 'Jack', 'Ana', 'Felix', 'Nadia', 'Kai', 'Chen', 'Ruby', 'Ibrahim',
  'Charlotte', 'Thabo', 'Freya', 'Santiago', 'Leila', 'Oscar', 'Ingrid'];
export const LAST_NAMES = ['Smith', 'Nguyen', 'Garcia', 'Patel', 'Tanaka', 'Müller', 'Silva', 'Kim', 'Johnson', 'Rossi', 'Okafor', 'Brown',
  'Fernandes', 'Wilson', 'Chen', 'Hassan', 'Martin', 'Kowalski', 'Perera', 'Dubois', 'Anderson', 'Ali', 'Lopez', 'Sato', 'Williams',
  'Mensah', 'Novak', 'Haddad', 'Taylor', 'Jensen', 'Costa', 'Singh', 'Ivanova', 'Murphy', 'Yamamoto', 'Khan', 'Clarke', 'Moreau'];

export const STAFF = [
  ['Alex Morgan', 'superadmin@pos.demo', 'super_admin'],
  ['Jordan Lee', 'admin@pos.demo', 'admin'],
  ['Sam Rivera', 'manager@pos.demo', 'manager'],
  ['Taylor Kim', 'cashier@pos.demo', 'cashier'],
  ['Priya Shah', 'priya@pos.demo', 'cashier'],
  ['Marco Bianchi', 'marco@pos.demo', 'cashier'],
  ['Chloe Martin', 'chloe@pos.demo', 'cashier'],
];

export function demoLogo(primary = '#4F46E5', secondary = '#14B8A6') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${primary}"/><stop offset="1" stop-color="${secondary}"/></linearGradient></defs>
  <rect width="160" height="160" rx="40" fill="url(#g)"/>
  <path d="M44 112V48h14l44 40V48h14v64h-14L58 72v40z" fill="#fff"/>
  <circle cx="122" cy="40" r="10" fill="#fff" opacity=".85"/>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// Food stall / takeaway demo (SEED_TYPE=food). Stock isn't tracked for made-to-order food.
export const FOOD_CATALOG = [
  ['Burgers', '#EF4444', 'LunchDining', false, [
    ['Classic Beef Burger', 9.5], ['Double Cheeseburger', 12.5], ['Crispy Chicken Burger', 10.5], ['BBQ Bacon Burger', 12.9],
    ['Veggie Bean Burger', 9.9], ['Spicy Fish Burger', 10.9]]],
  ['Wraps & Rolls', '#F59E0B', 'KebabDining', false, [
    ['Chicken Shawarma Wrap', 10.5], ['Falafel Wrap', 9.5], ['Lamb Kebab Roll', 11.5], ['Paneer Tikka Roll', 9.9], ['Kottu Roti', 11.0]]],
  ['Rice & Noodles', '#D97706', 'RamenDining', false, [
    ['Chicken Fried Rice', 11.5], ['Pad Thai', 12.5], ['Nasi Goreng', 12.0], ['Beef Pho', 13.5], ['Vegetable Biryani', 11.0], ['Chicken Biryani', 13.0]]],
  ['Sides', '#FACC15', 'Fastfood', false, [
    ['Fries (Regular)', 3.9], ['Fries (Large)', 5.5], ['Onion Rings', 4.9], ['Chicken Wings 6pc', 8.5], ['Spring Rolls 4pc', 5.5], ['Garden Salad', 5.9]]],
  ['Drinks', '#0EA5E9', 'LocalDrink', false, [
    ['Soft Drink Can', 2.8], ['Bottled Water', 2.5], ['Fresh Lime Juice', 4.5], ['Mango Lassi', 5.5], ['Iced Coffee', 5.0], ['Masala Chai', 3.5]]],
  ['Desserts', '#EC4899', 'Icecream', false, [
    ['Soft Serve Cone', 2.5], ['Chocolate Brownie', 4.5], ['Watalappan', 5.0], ['Mango Sticky Rice', 6.5]]],
  ['Combos', '#8B5CF6', 'SetMeal', false, [
    ['Burger + Fries + Drink', 15.9], ['Wrap + Fries + Drink', 14.9], ['Family Feast (4 people)', 49.0]]],
];

export function demoLogoLetter(letter, primary, secondary) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${primary}"/><stop offset="1" stop-color="${secondary}"/></linearGradient></defs>
  <rect width="160" height="160" rx="40" fill="url(#g)"/>
  <text x="80" y="108" font-family="Arial, Helvetica, sans-serif" font-size="88" font-weight="800" fill="#fff" text-anchor="middle">${letter}</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}
