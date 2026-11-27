import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';
import BakeryDiningRounded from '@mui/icons-material/BakeryDiningRounded';
import CheckroomRounded from '@mui/icons-material/CheckroomRounded';
import ContentCutRounded from '@mui/icons-material/ContentCutRounded';
import FastfoodRounded from '@mui/icons-material/FastfoodRounded';
import HandymanRounded from '@mui/icons-material/HandymanRounded';
import LocalCafeRounded from '@mui/icons-material/LocalCafeRounded';
import LocalGroceryStoreRounded from '@mui/icons-material/LocalGroceryStoreRounded';
import LocalPharmacyRounded from '@mui/icons-material/LocalPharmacyRounded';
import SmartphoneRounded from '@mui/icons-material/SmartphoneRounded';
import StorefrontRounded from '@mui/icons-material/StorefrontRounded';

// Shop types (Material UI icons): one click sets sensible defaults so the same POS fits a supermarket, a food stall, a salon…
// Everything can still be changed one by one afterwards.
export const SHOP_TYPES = [
  {
    value: 'grocery', icon: LocalGroceryStoreRounded, label: 'Grocery / supermarket',
    text: 'Barcode scanning, fruit & veg sold by the kg, stock tracking and shelf labels.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: '80mm' }, trackStock: true,
    categories: [['Fruit & Veg', 'Spa', '#22C55E'], ['Dairy & Eggs', 'Egg', '#FACC15'], ['Bakery', 'BakeryDining', '#D97706'], ['Meat & Seafood', 'SetMeal', '#EF4444'], ['Pantry', 'Inventory2', '#F97316'], ['Drinks', 'LocalDrink', '#0EA5E9'], ['Snacks', 'Fastfood', '#F59E0B'], ['Frozen', 'AcUnit', '#38BDF8'], ['Household', 'CleaningServices', '#8B5CF6'], ['Personal Care', 'Soap', '#EC4899']],
  },
  {
    value: 'food', icon: FastfoodRounded, label: 'Food stall / takeaway',
    text: 'Daily order numbers, takeaway / dine-in / delivery, kitchen tickets. Stock not tracked.',
    settings: { order_types: true, kitchen_ticket: true, receipt_paper: '80mm', ask_receipt: true }, trackStock: false,
    categories: [['Mains', 'DinnerDining', '#EF4444'], ['Burgers & Wraps', 'LunchDining', '#F59E0B'], ['Rice & Noodles', 'RamenDining', '#D97706'], ['Sides', 'Fastfood', '#FACC15'], ['Drinks', 'LocalDrink', '#0EA5E9'], ['Desserts', 'Icecream', '#EC4899'], ['Combos', 'SetMeal', '#8B5CF6']],
  },
  {
    value: 'cafe', icon: LocalCafeRounded, label: 'Café / restaurant',
    text: 'Table numbers, dine-in or takeaway, kitchen and bar tickets, order numbers.',
    settings: { order_types: true, kitchen_ticket: true, receipt_paper: '80mm' }, trackStock: false,
    categories: [['Coffee', 'LocalCafe', '#92400E'], ['Tea & Other', 'EmojiFoodBeverage', '#16A34A'], ['Cold Drinks', 'LocalDrink', '#0EA5E9'], ['Breakfast', 'BreakfastDining', '#F59E0B'], ['Lunch', 'LunchDining', '#EF4444'], ['Cakes & Pastries', 'Cake', '#EC4899']],
  },
  {
    value: 'bakery', icon: BakeryDiningRounded, label: 'Bakery / sweets',
    text: 'Items by the piece or by weight, pre-orders by name, labels for packed goods.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: '80mm' }, trackStock: true,
    categories: [['Bread', 'BakeryDining', '#D97706'], ['Pastries', 'BakeryDining', '#F59E0B'], ['Cakes', 'Cake', '#EC4899'], ['Sweets by weight', 'Cookie', '#8B5CF6'], ['Drinks', 'LocalDrink', '#0EA5E9']],
  },
  {
    value: 'retail', icon: StorefrontRounded, label: 'Convenience / general retail',
    text: 'Fast barcode checkout, stock levels and low-stock alerts.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: '80mm' }, trackStock: true,
    categories: [['Drinks', 'LocalDrink', '#0EA5E9'], ['Snacks', 'Fastfood', '#F59E0B'], ['Tobacco & Lottery', 'ConfirmationNumber', '#64748B'], ['Household', 'CleaningServices', '#8B5CF6'], ['Phone & Electronics', 'Smartphone', '#6366F1'], ['Stationery', 'Edit', '#14B8A6']],
  },
  {
    value: 'pharmacy', icon: LocalPharmacyRounded, label: 'Pharmacy / health',
    text: 'Barcode scanning, stock tracking, A4 tax invoices if needed.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: '80mm' }, trackStock: true,
    categories: [['Medicines', 'Medication', '#EF4444'], ['Vitamins', 'Science', '#22C55E'], ['First Aid', 'MedicalServices', '#F97316'], ['Baby', 'ChildFriendly', '#EC4899'], ['Personal Care', 'Soap', '#8B5CF6']],
  },
  {
    value: 'hardware', icon: HandymanRounded, label: 'Hardware / building',
    text: 'Items by the metre or kg, big catalogues, A4 invoices for trade customers.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: 'A4' }, trackStock: true,
    categories: [['Tools', 'Hardware', '#F59E0B'], ['Fasteners', 'Build', '#64748B'], ['Paint', 'FormatPaint', '#EC4899'], ['Plumbing', 'Plumbing', '#0EA5E9'], ['Electrical', 'Lightbulb', '#FACC15'], ['Timber & Cable (per m)', 'Straighten', '#92400E']],
  },
  {
    value: 'fashion', icon: CheckroomRounded, label: 'Clothing / shoes / gifts',
    text: 'Barcode labels for every item, stock tracking, exchanges and refunds.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: '80mm' }, trackStock: true,
    categories: [['Women', 'Woman', '#EC4899'], ['Men', 'Man', '#0EA5E9'], ['Kids', 'Toys', '#F59E0B'], ['Shoes', 'Checkroom', '#64748B'], ['Accessories', 'Diamond', '#8B5CF6']],
  },
  {
    value: 'electronics', icon: SmartphoneRounded, label: 'Phones / electronics',
    text: 'Barcode / serial lookups, stock tracking, A4 invoices with tax ID.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: 'A4' }, trackStock: true,
    categories: [['Phones', 'Smartphone', '#6366F1'], ['Accessories', 'Headphones', '#0EA5E9'], ['Computers', 'Computer', '#64748B'], ['Repairs', 'Handyman', '#F97316']],
  },
  {
    value: 'services', icon: ContentCutRounded, label: 'Salon / services',
    text: 'Sell services and a few products, no stock for services, receipts by SMS.',
    settings: { order_types: false, kitchen_ticket: false, receipt_paper: '80mm' }, trackStock: false,
    categories: [['Hair', 'ContentCut', '#EC4899'], ['Nails', 'Brush', '#F43F5E'], ['Beauty', 'Face', '#8B5CF6'], ['Retail products', 'Soap', '#14B8A6']],
  },
  {
    value: 'other', icon: AutoAwesomeRounded, label: 'Something else',
    text: 'Start from the general defaults and switch features on as you need them.',
    settings: {}, trackStock: true, categories: [],
  },
];

export const shopType = (v) => SHOP_TYPES.find((t) => t.value === v) || SHOP_TYPES[SHOP_TYPES.length - 1];
