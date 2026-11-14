import NodeCache from 'node-cache';
import axios from 'axios';

const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

const apiKey = process.env.EXCHANGE_RATE_API_KEY;
if (!apiKey) {
  throw new Error('Missing required environment variable: EXCHANGE_RATE_API_KEY');
}

const EXCHANGE_RATE_API_URL = `https://v6.exchangerate-api.com/v6/${apiKey}/latest/INR`;

const FALLBACK_RATES = {
  USD: 0.01203,
  GBP: 0.00948,
  EUR: 0.01109,
  AED: 0.04418,
  SGD: 0.01616,
  AUD: 0.01841
};

const PRAJWAL_FEE_PERCENTAGE = 1.7;

export function addPrajwalFee(rate) {
  return rate * (1 - PRAJWAL_FEE_PERCENTAGE / 100);
}

export { cache };

async function fetchLiveRates() {
  try {
    const response = await axios.get(EXCHANGE_RATE_API_URL);
    return response.data;
  } catch (error) {
    console.error('Error fetching exchange rates from API:', error.message);
    throw error;
  }
}

export async function getLiveRates() {
  const cachedRates = cache.get('exchangeRates');
  if (cachedRates) {
    console.log('Returning cached exchange rates');
    return cachedRates;
  }

  try {
    const data = await fetchLiveRates();
    cache.set('exchangeRates', data, 300);
    console.log('Live exchange rates fetched successfully');
    return data;
  } catch (error) {
    console.warn('API failed, using fallback rates');
    return {
      result: 'success',
      time_last_update_utc: new Date().toISOString(),
      base_code: 'INR',
      conversion_rates: FALLBACK_RATES
    };
  }
}

export async function getRateForCurrency(currency) {
  try {
    const data = await getLiveRates();
    const rate = data.conversion_rates[currency.toUpperCase()];
    if (rate === undefined) {
      throw new Error(`Rate not found for currency: ${currency}`);
    }
    const withFee = addPrajwalFee(rate);
    return {
      rate: parseFloat(rate.toFixed(6)),
      withFee: parseFloat(withFee.toFixed(6))
    };
  } catch (error) {
    console.error('Error getting rate for currency:', error);
    throw error;
  }
}
