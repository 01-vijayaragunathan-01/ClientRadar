// ─── Currency by country ──────────────────────────────────────────────────────
// Discovery works anywhere in the world, so a lead carries the currency its
// market actually quotes in. Without this an international lead would silently
// inherit rupees and every budget comparison would be wrong by ~85x.

interface CurrencyInfo {
  code: string;
  symbol: string;
  /** Rough multiplier against INR, used only to compare a project estimate
   *  against the provider's stated budget. Not a live FX rate. */
  perInr: number;
}

const CURRENCIES: Record<string, CurrencyInfo> = {
  in: { code: 'INR', symbol: '₹', perInr: 1 },
  us: { code: 'USD', symbol: '$', perInr: 0.012 },
  gb: { code: 'GBP', symbol: '£', perInr: 0.0095 },
  ca: { code: 'CAD', symbol: 'C$', perInr: 0.016 },
  au: { code: 'AUD', symbol: 'A$', perInr: 0.018 },
  nz: { code: 'NZD', symbol: 'NZ$', perInr: 0.02 },
  ae: { code: 'AED', symbol: 'AED', perInr: 0.044 },
  sa: { code: 'SAR', symbol: 'SAR', perInr: 0.045 },
  sg: { code: 'SGD', symbol: 'S$', perInr: 0.016 },
  my: { code: 'MYR', symbol: 'RM', perInr: 0.056 },
  lk: { code: 'LKR', symbol: 'Rs', perInr: 3.6 },
  bd: { code: 'BDT', symbol: '৳', perInr: 1.43 },
  np: { code: 'NPR', symbol: 'NRs', perInr: 1.6 },
  pk: { code: 'PKR', symbol: 'Rs', perInr: 3.3 },
  za: { code: 'ZAR', symbol: 'R', perInr: 0.22 },
  jp: { code: 'JPY', symbol: '¥', perInr: 1.8 },
  cn: { code: 'CNY', symbol: '¥', perInr: 0.086 },
  ch: { code: 'CHF', symbol: 'CHF', perInr: 0.0105 },
  se: { code: 'SEK', symbol: 'kr', perInr: 0.13 },
  no: { code: 'NOK', symbol: 'kr', perInr: 0.13 },
  dk: { code: 'DKK', symbol: 'kr', perInr: 0.082 },
  pl: { code: 'PLN', symbol: 'zł', perInr: 0.048 },
  br: { code: 'BRL', symbol: 'R$', perInr: 0.065 },
  mx: { code: 'MXN', symbol: 'MX$', perInr: 0.22 },
};

/** Countries on the euro. Listed separately so the table above stays readable. */
const EURO_ZONE = [
  'de', 'fr', 'es', 'it', 'nl', 'be', 'at', 'pt', 'ie', 'fi',
  'gr', 'sk', 'si', 'lt', 'lv', 'ee', 'lu', 'cy', 'mt', 'hr',
];

const EUR: CurrencyInfo = { code: 'EUR', symbol: '€', perInr: 0.011 };
const FALLBACK: CurrencyInfo = { code: 'USD', symbol: '$', perInr: 0.012 };

export function currencyForCountry(countryCode: string): CurrencyInfo {
  const code = countryCode.toLowerCase();
  if (EURO_ZONE.includes(code)) return EUR;
  return CURRENCIES[code] ?? FALLBACK;
}

/** Converts an INR-denominated estimate into the lead's local currency. */
export function convertFromInr(amountInr: number, countryCode: string): number {
  return Math.round(amountInr * currencyForCountry(countryCode).perInr);
}

export function isIndia(countryCode: string): boolean {
  return countryCode.toLowerCase() === 'in';
}
