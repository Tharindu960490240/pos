/**
 * Turn a phone number typed the local way into international (E.164) format,
 * using the shop's country. SMS providers only accept E.164.
 *
 *   AU shop:  0415 909 858     → +61415909858
 *             +61 0415 909 858 → +61415909858   (stray trunk 0 removed)
 *             0061 415 909 858 → +61415909858
 *   LK shop:  077 123 4567     → +94771234567
 *   US shop:  (212) 555-0142   → +12125550142
 */
export const CALLING_CODES = {
  AE: '971', AR: '54', AT: '43', AU: '61', BD: '880', BE: '32', BR: '55', CA: '1', CH: '41', CL: '56', CN: '86', CO: '57',
  CZ: '420', DE: '49', DK: '45', EG: '20', ES: '34', FI: '358', FJ: '679', FR: '33', GB: '44', GH: '233', GR: '30', HK: '852',
  ID: '62', IE: '353', IL: '972', IN: '91', IT: '39', JP: '81', KE: '254', KR: '82', LK: '94', MA: '212', MX: '52', MY: '60',
  NG: '234', NL: '31', NO: '47', NP: '977', NZ: '64', PE: '51', PH: '63', PK: '92', PL: '48', PT: '351', QA: '974', SA: '966',
  SE: '46', SG: '65', TH: '66', TR: '90', TW: '886', TZ: '255', UA: '380', UG: '256', US: '1', VN: '84', ZA: '27',
};

// Countries where the leading 0 is part of the number and must be kept after the country code.
const KEEP_ZERO = new Set(['IT']);

export function toE164(raw, country = 'US') {
  let s = String(raw || '').trim();
  if (!s) return '';
  const plus = s.startsWith('+');
  let digits = s.replace(/\D/g, '');
  if (!digits) return '';
  const cc = CALLING_CODES[String(country).toUpperCase()];

  if (!plus && digits.startsWith('00')) return normaliseIntl(digits.slice(2), country);   // 0061 …
  if (plus) return normaliseIntl(digits, country);                                       // +61 …
  if (!cc) return `+${digits}`;

  if (cc === '1') {                                   // US / Canada: 10 digits, or 11 starting with 1
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  }
  if (digits.startsWith('0')) {                       // local format: 0415 …
    return `+${cc}${KEEP_ZERO.has(country) ? digits : digits.replace(/^0+/, '')}`;
  }
  if (digits.startsWith(cc) && digits.length > cc.length + 6) return `+${digits}`; // 61415… typed without +
  return `+${cc}${digits}`;                           // 415 909 858 typed without the 0
}

// "+61 0415…" → "+61415…" for any country we know (except where the 0 belongs to the number).
function normaliseIntl(digits, shopCountry) {
  for (const [iso, code] of Object.entries(CALLING_CODES)) {
    if (digits.startsWith(code + '0') && !KEEP_ZERO.has(iso) && (iso === shopCountry || code !== '1')) {
      return `+${code}${digits.slice(code.length).replace(/^0+/, '')}`;
    }
  }
  return `+${digits}`;
}
