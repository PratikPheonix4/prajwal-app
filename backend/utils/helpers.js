// Utility functions for PRAJWAL backend
// Add helper functions as needed

/**
 * Format number to fixed decimal places without rounding
 * @param {number} num - Number to format
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted number string
 */
export function truncateDecimal(num, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.trunc(num * factor) / factor;
}

/**
 * Validate UPI ID format (basic validation)
 * @param {string} upiId - UPI ID to validate
 * @returns {boolean} True if valid UPI ID format
 */
export function isValidUPIId(upiId) {
  // Basic UPI ID format: contains @ and no spaces
  const upiPattern = /^\S+@\S+$/;
  return upiPattern.test(upiId);
}

/**
 * Generate random string for IDs
 * @param {number} length - Length of the random string
 * @returns {string} Random string
 */
export function generateRandomString(length) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}


