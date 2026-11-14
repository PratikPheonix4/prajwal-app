import express from 'express';
import { getLiveRates, cache } from '../services/exchangeRate.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const ratesData = await getLiveRates();

    // Handle both API response and fallback structure
    const conversionRates = ratesData.conversion_rates || ratesData.rates || {};

    const currencies = ['USD', 'GBP', 'EUR', 'AED', 'SGD', 'AUD'];
    const processedRates = {};

    for (const currency of currencies) {
      const rawRate = conversionRates[currency];
      if (rawRate !== undefined) {
        processedRates[currency] = {
          rate: parseFloat(rawRate.toFixed(6)),
          withFee: parseFloat((rawRate * (1 - 1.7/100)).toFixed(6))
        };
      }
    }

    return res.json({
      success: true,
      base: 'INR',
      lastUpdated: ratesData.time_last_update_utc || new Date().toISOString(),
      rates: processedRates
    });
  } catch (error) {
    console.error('Error in rates endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch exchange rates'
    });
  }
});

// Cache busting endpoint to refresh exchange rates
router.get('/refresh', async (req, res) => {
  try {
    cache.flushAll();
    console.log('Exchange rate cache cleared');
    // Now fetch fresh rates
    const ratesData = await getLiveRates();
    // process and return same as /api/rates
    res.json({ success: true, message: 'Rates refreshed' });
  } catch (error) {
    console.error('Error refreshing rates:', error);
    res.status(500).json({ success: false, message: 'Failed to refresh rates' });
  }
});

export default router;

