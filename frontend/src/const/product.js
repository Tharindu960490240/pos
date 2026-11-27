// The product brand. This stays the same for every client, while each shop's own name, logo,
// colours and details (set in Company & branding) appear on its screens, receipts, emails and SMS.
export const PRODUCT = {
  name: 'T&S POS',
  tagline: 'Point of sale · any shop · anywhere',
  icon: '/brand/tns-pos-icon.svg',
  logo: '/brand/tns-pos-logo.svg',          // for light backgrounds
  logoWhite: '/brand/tns-pos-logo-white.svg', // for dark backgrounds
};

// Feature switches. SMS is frozen for now: buttons are shown greyed out with "Coming soon".
// To turn it on later, set VITE_ENABLE_SMS=true in the frontend's Vercel environment variables and redeploy.
export const FEATURES = {
  sms: import.meta.env.VITE_ENABLE_SMS === 'true',
};
