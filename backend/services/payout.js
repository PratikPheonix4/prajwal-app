/**
 * Payout adapter supporting 'simulated' (default) and 'cashfree' providers.
 *
 * Provider is selected by PAYOUT_PROVIDER env var (default: 'simulated').
 *
 * Cashfree Payouts v2 flow (validate-then-process):
 *   1. POST /payout/validatePayout   -> transfer_token (single-use, valid 1 hour)
 *   2. POST /payout/transfers        -> process payout using the token
 *   3. GET  /payout/transfers        -> poll transfer status
 *
 * All Cashfree credentials and the base URL are read only from process.env.
 * Secrets are never logged.
 *
 * Exports:
 *   PAYOUT_PROVIDER   - 'simulated' | 'cashfree'
 *   validateVpa(vpa)  - { valid, nameAtBank, transferToken }
 *   payToVpa({vpa, amountInr, referenceId})
 *                     - { ok, status, reference, cfTransferId, rawStatus }
 *                       status: 'success' | 'failed' | 'processing'
 *   getTransferStatus(transferId)
 *                     - { status, cfTransferId, rawStatus, ... }
 *   payout(params)    - legacy wrapper: { ok, reference }
 */

export const PAYOUT_PROVIDER = (process.env.PAYOUT_PROVIDER || 'simulated').toLowerCase();
const API_VERSION = '2024-01-01';
const REQUEST_TIMEOUT_MS = 10000;

function baseUrl() {
  let url = (process.env.CASHFREE_PAYOUT_BASE_URL || '').replace(/\/$/, '');
  if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
    url = `https://${url}`;
  }
  return url;
}

function cashfreeAuthHeaders() {
  return {
    'x-client-id': process.env.CASHFREE_PAYOUT_CLIENT_ID,
    'x-client-secret': process.env.CASHFREE_PAYOUT_CLIENT_SECRET,
    'x-api-version': API_VERSION,
  };
}

function cashfreeJsonHeaders() {
  return {
    ...cashfreeAuthHeaders(),
    'Content-Type': 'application/json',
  };
}

function requireCashfreeCredentials() {
  if (PAYOUT_PROVIDER !== 'cashfree') return;
  const missing = [];
  if (!process.env.CASHFREE_PAYOUT_CLIENT_ID) missing.push('CASHFREE_PAYOUT_CLIENT_ID');
  if (!process.env.CASHFREE_PAYOUT_CLIENT_SECRET) missing.push('CASHFREE_PAYOUT_CLIENT_SECRET');
  if (!process.env.CASHFREE_PAYOUT_BASE_URL) missing.push('CASHFREE_PAYOUT_BASE_URL');
  if (missing.length > 0) {
    throw new Error(`Cashfree provider selected but missing env: ${missing.join(', ')}`);
  }
}

// Cashfree transfer_id: letters, numbers, underscores only; max 40 chars.
function sanitizeTransferId(id) {
  return String(id).replace(/[^A-Za-z0-9_]/g, '_').slice(0, 40);
}

// Map Cashfree status strings to our internal status.
function mapCashfreeStatus(rawStatus) {
  const s = String(rawStatus || '').toUpperCase();
  if (s === 'SUCCESS' || s === 'COMPLETED') return 'success';
  if (s === 'FAILED' || s === 'REJECTED' || s === 'REVERSED' || s === 'MANUALLY_REJECTED') return 'failed';
  // PENDING, RECEIVED, QUEUED, APPROVAL_PENDING -> still processing
  return 'processing';
}

async function fetchWithTimeout(url, options = {}, ms = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Request timed out after ${ms}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Validate a UPI VPA with Cashfree (Validate Payout v2).
 * Returns { valid, nameAtBank, transferToken }.
 */
export async function validateVpa(vpa) {
  if (!vpa) {
    return { valid: false, nameAtBank: undefined, transferToken: '' };
  }

  if (PAYOUT_PROVIDER === 'simulated') {
    // Simulated sandbox: any VPA validates. Test VPAs mirror Cashfree docs:
    //   success@upi  -> successful payout
    //   failure@upi  -> failed payout (handled in payToVpa)
    return {
      valid: true,
      nameAtBank: 'SIMULATED ACCOUNT HOLDER',
      transferToken: `sim_token_${Date.now()}`,
    };
  }

  requireCashfreeCredentials();

  const transferId = sanitizeTransferId(`vp_${Date.now()}`);
  let response;
  try {
    response = await fetchWithTimeout(`${baseUrl()}/payout/validatePayout`, {
      method: 'POST',
      headers: cashfreeJsonHeaders(),
      body: JSON.stringify({ transfer_id: transferId, vpa: String(vpa) }),
    });
  } catch (error) {
    throw new Error(`VPA validation request failed: ${error.message}`);
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `VPA validation failed: HTTP ${response.status}`);
  }

  const data = await response.json();
  return {
    valid: data.account_status === 'VALID',
    nameAtBank: data.name_at_bank,
    transferToken: data.transfer_token || '',
  };
}

/**
 * Validate-then-process a UPI payout (Cashfree Payouts v2).
 * Returns { ok, status, reference, cfTransferId, rawStatus }.
 * status: 'success' | 'failed' | 'processing'
 */
export async function payToVpa({ vpa, amountInr, referenceId }) {
  if (PAYOUT_PROVIDER === 'simulated') {
    // Simulate settlement latency.
    await new Promise((resolve) => setTimeout(resolve, 400));
    const reference = `PREF_${Math.random().toString(36).substr(2, 9)}${Date.now()}`;
    // Cashfree sandbox test VPA: failure@upi -> failed payout.
    if (String(vpa) === 'failure@upi') {
      return {
        ok: false,
        status: 'failed',
        reference,
        cfTransferId: undefined,
        rawStatus: 'FAILED',
      };
    }
    return {
      ok: true,
      status: 'success',
      reference,
      cfTransferId: undefined,
      rawStatus: 'SUCCESS',
    };
  }

  requireCashfreeCredentials();

  const transferId = sanitizeTransferId(referenceId);

  // Step 1: validate VPA to obtain a single-use transfer_token.
  let validation;
  try {
    validation = await validateVpa(vpa);
  } catch (error) {
    throw new Error(`VPA validation failed: ${error.message}`);
  }
  if (!validation.valid || !validation.transferToken) {
    return {
      ok: false,
      status: 'failed',
      reference: transferId,
      cfTransferId: undefined,
      rawStatus: 'INVALID_VPA',
    };
  }

  // Step 2: process the payout using the token. No blind retries.
  let response;
  try {
    response = await fetchWithTimeout(`${baseUrl()}/payout/transfers`, {
      method: 'POST',
      headers: cashfreeJsonHeaders(),
      body: JSON.stringify({
        transfer_amount: String(amountInr),
        transfer_id: transferId,
        transfer_token: validation.transferToken,
        transfer_mode: 'upi',
        transfer_remarks: `Payout to ${vpa}`,
      }),
    });
  } catch (error) {
    throw new Error(`Payout process request failed: ${error.message}`);
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Payout process failed: HTTP ${response.status}`);
  }

  const data = await response.json();
  const status = mapCashfreeStatus(data.status);
  return {
    ok: status === 'success',
    status,
    reference: data.cf_transfer_id || data.transfer_id || transferId,
    cfTransferId: data.cf_transfer_id,
    rawStatus: data.status,
  };
}

/**
 * Poll the payout provider for transfer status (Get Transfer Status v2).
 */
export async function getTransferStatus(transferId) {
  if (PAYOUT_PROVIDER === 'simulated') {
    return { status: 'success', cfTransferId: undefined, rawStatus: undefined };
  }

  requireCashfreeCredentials();

  const sanitizedId = sanitizeTransferId(transferId);
  let response;
  try {
    response = await fetchWithTimeout(
      `${baseUrl()}/payout/transfers?transfer_id=${encodeURIComponent(sanitizedId)}`,
      {
        method: 'GET',
        headers: cashfreeAuthHeaders(),
      }
    );
  } catch (error) {
    throw new Error(`Transfer status request failed: ${error.message}`);
  }

  if (response.status === 404) {
    return { status: 'not_found', cfTransferId: undefined, rawStatus: 'NOT_FOUND' };
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Transfer status failed: HTTP ${response.status}`);
  }

  const data = await response.json();
  const status = mapCashfreeStatus(data.status);
  return {
    status,
    cfTransferId: data.cf_transfer_id,
    rawStatus: data.status,
    statusDescription: data.status_description,
    transferAmount: data.transfer_amount,
    transferUtr: data.transfer_utr,
  };
}

/**
 * Legacy-compatible payout wrapper.
 * Returns { ok: boolean, reference: string }.
 */
export async function payout(params) {
  const result = await payToVpa({
    vpa: params.upiId,
    amountInr: params.amountInr,
    referenceId: params.transactionId,
  });
  return {
    ok: result.ok,
    reference: result.reference,
  };
}

export default {
  PAYOUT_PROVIDER,
  validateVpa,
  payToVpa,
  getTransferStatus,
  payout,
};
