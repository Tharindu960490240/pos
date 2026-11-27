// Quick-start presets so a shop anywhere can localise in one click.
// [code, name, currency, locale, timezone, taxIdLabel, salesTaxName, standardRate, pricesIncludeTax]
// Rates are common standard rates for convenience only – always confirm with your local tax authority.
const RAW = [
  ['AE', 'United Arab Emirates', 'AED', 'en-AE', 'Asia/Dubai', 'TRN', 'VAT', 5, true],
  ['AR', 'Argentina', 'ARS', 'es-AR', 'America/Argentina/Buenos_Aires', 'CUIT', 'IVA', 21, true],
  ['AT', 'Austria', 'EUR', 'de-AT', 'Europe/Vienna', 'UID', 'USt', 20, true],
  ['AU', 'Australia', 'AUD', 'en-AU', 'Australia/Sydney', 'ABN', 'GST', 10, true],
  ['BD', 'Bangladesh', 'BDT', 'en-BD', 'Asia/Dhaka', 'BIN', 'VAT', 15, true],
  ['BE', 'Belgium', 'EUR', 'nl-BE', 'Europe/Brussels', 'BTW', 'BTW', 21, true],
  ['BR', 'Brazil', 'BRL', 'pt-BR', 'America/Sao_Paulo', 'CNPJ', 'ICMS', 18, true],
  ['CA', 'Canada', 'CAD', 'en-CA', 'America/Toronto', 'BN', 'HST', 13, false],
  ['CH', 'Switzerland', 'CHF', 'de-CH', 'Europe/Zurich', 'UID', 'MWST', 8.1, true],
  ['CL', 'Chile', 'CLP', 'es-CL', 'America/Santiago', 'RUT', 'IVA', 19, true],
  ['CN', 'China', 'CNY', 'zh-CN', 'Asia/Shanghai', 'USCC', 'VAT', 13, true],
  ['CO', 'Colombia', 'COP', 'es-CO', 'America/Bogota', 'NIT', 'IVA', 19, true],
  ['CZ', 'Czechia', 'CZK', 'cs-CZ', 'Europe/Prague', 'DIČ', 'DPH', 21, true],
  ['DE', 'Germany', 'EUR', 'de-DE', 'Europe/Berlin', 'USt-IdNr.', 'MwSt', 19, true],
  ['DK', 'Denmark', 'DKK', 'da-DK', 'Europe/Copenhagen', 'CVR', 'Moms', 25, true],
  ['EG', 'Egypt', 'EGP', 'ar-EG', 'Africa/Cairo', 'Tax Reg No', 'VAT', 14, true],
  ['ES', 'Spain', 'EUR', 'es-ES', 'Europe/Madrid', 'NIF', 'IVA', 21, true],
  ['FI', 'Finland', 'EUR', 'fi-FI', 'Europe/Helsinki', 'Y-tunnus', 'ALV', 25.5, true],
  ['FJ', 'Fiji', 'FJD', 'en-FJ', 'Pacific/Fiji', 'TIN', 'VAT', 15, true],
  ['FR', 'France', 'EUR', 'fr-FR', 'Europe/Paris', 'N° TVA', 'TVA', 20, true],
  ['GB', 'United Kingdom', 'GBP', 'en-GB', 'Europe/London', 'VAT No', 'VAT', 20, true],
  ['GH', 'Ghana', 'GHS', 'en-GH', 'Africa/Accra', 'TIN', 'VAT', 15, true],
  ['GR', 'Greece', 'EUR', 'el-GR', 'Europe/Athens', 'ΑΦΜ', 'ΦΠΑ', 24, true],
  ['HK', 'Hong Kong', 'HKD', 'en-HK', 'Asia/Hong_Kong', 'BR No', 'Tax', 0, true],
  ['ID', 'Indonesia', 'IDR', 'id-ID', 'Asia/Jakarta', 'NPWP', 'PPN', 11, true],
  ['IE', 'Ireland', 'EUR', 'en-IE', 'Europe/Dublin', 'VAT No', 'VAT', 23, true],
  ['IL', 'Israel', 'ILS', 'he-IL', 'Asia/Jerusalem', 'Company No', 'VAT', 18, true],
  ['IN', 'India', 'INR', 'en-IN', 'Asia/Kolkata', 'GSTIN', 'GST', 18, true],
  ['IT', 'Italy', 'EUR', 'it-IT', 'Europe/Rome', 'P. IVA', 'IVA', 22, true],
  ['JP', 'Japan', 'JPY', 'ja-JP', 'Asia/Tokyo', '登録番号', '消費税', 10, true],
  ['KE', 'Kenya', 'KES', 'en-KE', 'Africa/Nairobi', 'KRA PIN', 'VAT', 16, true],
  ['KR', 'South Korea', 'KRW', 'ko-KR', 'Asia/Seoul', '사업자등록번호', 'VAT', 10, true],
  ['LK', 'Sri Lanka', 'LKR', 'en-LK', 'Asia/Colombo', 'VAT No', 'VAT', 18, true],
  ['MA', 'Morocco', 'MAD', 'fr-MA', 'Africa/Casablanca', 'ICE', 'TVA', 20, true],
  ['MX', 'Mexico', 'MXN', 'es-MX', 'America/Mexico_City', 'RFC', 'IVA', 16, true],
  ['MY', 'Malaysia', 'MYR', 'en-MY', 'Asia/Kuala_Lumpur', 'SST No', 'SST', 10, false],
  ['NG', 'Nigeria', 'NGN', 'en-NG', 'Africa/Lagos', 'TIN', 'VAT', 7.5, true],
  ['NL', 'Netherlands', 'EUR', 'nl-NL', 'Europe/Amsterdam', 'BTW-id', 'BTW', 21, true],
  ['NO', 'Norway', 'NOK', 'nb-NO', 'Europe/Oslo', 'Org.nr', 'MVA', 25, true],
  ['NP', 'Nepal', 'NPR', 'en-NP', 'Asia/Kathmandu', 'PAN', 'VAT', 13, true],
  ['NZ', 'New Zealand', 'NZD', 'en-NZ', 'Pacific/Auckland', 'GST No', 'GST', 15, true],
  ['PE', 'Peru', 'PEN', 'es-PE', 'America/Lima', 'RUC', 'IGV', 18, true],
  ['PH', 'Philippines', 'PHP', 'en-PH', 'Asia/Manila', 'TIN', 'VAT', 12, true],
  ['PK', 'Pakistan', 'PKR', 'en-PK', 'Asia/Karachi', 'NTN', 'GST', 18, true],
  ['PL', 'Poland', 'PLN', 'pl-PL', 'Europe/Warsaw', 'NIP', 'VAT', 23, true],
  ['PT', 'Portugal', 'EUR', 'pt-PT', 'Europe/Lisbon', 'NIF', 'IVA', 23, true],
  ['QA', 'Qatar', 'QAR', 'en-QA', 'Asia/Qatar', 'CR No', 'Tax', 0, true],
  ['SA', 'Saudi Arabia', 'SAR', 'ar-SA', 'Asia/Riyadh', 'VAT No', 'VAT', 15, true],
  ['SE', 'Sweden', 'SEK', 'sv-SE', 'Europe/Stockholm', 'Momsreg.nr', 'Moms', 25, true],
  ['SG', 'Singapore', 'SGD', 'en-SG', 'Asia/Singapore', 'GST Reg No', 'GST', 9, true],
  ['TH', 'Thailand', 'THB', 'th-TH', 'Asia/Bangkok', 'Tax ID', 'VAT', 7, true],
  ['TR', 'Türkiye', 'TRY', 'tr-TR', 'Europe/Istanbul', 'VKN', 'KDV', 20, true],
  ['TW', 'Taiwan', 'TWD', 'zh-TW', 'Asia/Taipei', 'UBN', 'VAT', 5, true],
  ['TZ', 'Tanzania', 'TZS', 'en-TZ', 'Africa/Dar_es_Salaam', 'TIN', 'VAT', 18, true],
  ['UA', 'Ukraine', 'UAH', 'uk-UA', 'Europe/Kyiv', 'ЄДРПОУ', 'ПДВ', 20, true],
  ['UG', 'Uganda', 'UGX', 'en-UG', 'Africa/Kampala', 'TIN', 'VAT', 18, true],
  ['US', 'United States', 'USD', 'en-US', 'America/New_York', 'EIN', 'Sales Tax', 8, false],
  ['VN', 'Vietnam', 'VND', 'vi-VN', 'Asia/Ho_Chi_Minh', 'MST', 'VAT', 10, true],
  ['ZA', 'South Africa', 'ZAR', 'en-ZA', 'Africa/Johannesburg', 'VAT No', 'VAT', 15, true],
];

export const COUNTRIES = RAW.map(([code, name, currency, locale, timezone, taxIdLabel, taxName, taxRate, taxInclusive]) => ({
  code, name, currency, locale, timezone, taxIdLabel, taxName, taxRate, taxInclusive,
}));

export const countryByCode = (code) => COUNTRIES.find((c) => c.code === code);

const safe = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

export const CURRENCIES = safe(() => Intl.supportedValuesOf('currency'), COUNTRIES.map((c) => c.currency))
  .map((code) => ({ code, name: safe(() => new Intl.DisplayNames(['en'], { type: 'currency' }).of(code), code) }));

export const TIMEZONES = safe(() => Intl.supportedValuesOf('timeZone'), [...new Set(COUNTRIES.map((c) => c.timezone)), 'UTC']);

export const LOCALES = [...new Set([...COUNTRIES.map((c) => c.locale), 'en', 'en-US', 'es', 'fr', 'de', 'ar', 'hi-IN', 'si-LK', 'ta-IN', 'zh-CN', 'ja-JP', 'pt-PT', 'ru-RU'])].sort();
