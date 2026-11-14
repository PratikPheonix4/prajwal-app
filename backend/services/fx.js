/**
 * Shared FX / fee calculation for wallet top-ups.
 *
 * Used by both /quote (preview) and /initiate (Razorpay charge) so the
 * preview and the actual charge can never differ. All amounts computed
 * server-side — never trusted from the client.
 */

import { getRateForCurrency } from '../services/exchangeRate.js';

export const PRAJWAL_FEE_PERCENTAGE = 1.7;
export const MAX_TOPUP_AMOUNT = 200000; // ₹2 lakh per top-up cap
export const MINIMUM_TOPUP_AMOUNT = 100; // ₹100 minimum — placeholder, set real value later
export const QUOTE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Build a quote object for a wallet top-up.
 *
 * @param {string} currencyCode - e.g. 'USD', 'GBP', ...
 * @param {number} inrAmountNum - INR amount to add to wallet
 * @returns {Promise<Object>} { currency, inrAmount, fxRate, foreignAmountMinor, foreignAmountDisplay, breakdown, expiresAt, minimumAmount }
 */
export async function buildQuoteData(currencyCode, inrAmountNum) {
  const { rate: midMarketRate, withFee: fxRate } = await getRateForCurrency(currencyCode);

  const foreignAmount = inrAmountNum * fxRate; // foreign currency the user pays
  const foreignAmountMinor = Math.round(foreignAmount * 100); // integer minor units
  const foreignAmountDisplay = parseFloat(foreignAmount.toFixed(2));

  const feeAmountForeign = inrAmountNum * midMarketRate * (PRAJWAL_FEE_PERCENTAGE / 100);
  const feeAmountInr = inrAmountNum * (PRAJWAL_FEE_PERCENTAGE / 100);

  const expiresAt = new Date(Date.now() + QUOTE_TTL_MS).toISOString();

  return {
    currency: currencyCode,
    inrAmount: inrAmountNum,
    fxRate,
    foreignAmountMinor,
    foreignAmountDisplay,
    breakdown: {
      midMarketRate,
      feePercentage: PRAJWAL_FEE_PERCENTAGE,
      feeAmountForeign: parseFloat(feeAmountForeign.toFixed(6)),
      feeAmountInr: parseFloat(feeAmountInr.toFixed(2)),
    },
    expiresAt,
    minimumAmount: MINIMUM_TOPUP_AMOUNT,
  };
}

export default {
  PRAJWAL_FEE_PERCENTAGE,
  MAX_TOPUP_AMOUNT,
  MINIMUM_TOPUP_AMOUNT,
  QUOTE_TTL_MS,
  buildQuoteData,
};

