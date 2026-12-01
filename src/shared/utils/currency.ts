/**
 * Utility for currency conversion and rounding.
 */

const EXCHANGE_RATE = 120; // 1 USD = 120 BDT

/**
 * Converts BDT to USD and rounds to the nearest 5.
 * Requested format: "set alwais last number 0 or 5 not 1 2 no need to get . after any number"
 * 
 * @param bdtAmount Amount in BDT
 * @returns Rounded amount in USD
 */
export const convertBDTToUSD = (bdtAmount: number): number => {
  if (!bdtAmount || bdtAmount <= 0) return 0;

  const usdAmount = bdtAmount / EXCHANGE_RATE;

  // Round to nearest 5
  // Example: 416.66 / 5 = 83.33 -> 83 * 5 = 415
  // Example: 418 / 5 = 83.6 -> 84 * 5 = 420
  return Math.round(usdAmount / 5) * 5;
};

/**
 * Converts USD to Stripe cents.
 * 
 * @param usdAmount Amount in USD
 * @returns Amount in Stripe cents (integer)
 */
export const toStripeCents = (usdAmount: number): number => {
  return Math.round(usdAmount * 100);
};

/**
 * Helper to convert BDT directly to Stripe cents in USD.
 * 
 * @param bdtAmount Amount in BDT
 * @returns Amount in Stripe cents in USD
 */
export const bdtToStripeCents = (bdtAmount: number): number => {
  const usd = convertBDTToUSD(bdtAmount);
  return toStripeCents(usd);
};
