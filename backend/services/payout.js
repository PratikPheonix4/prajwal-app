/**
 * Payout adapter — simulated provider (default).
 *
 * Cashfree does not offer UPI payouts in test, so the demo uses a simulated
 * provider by default. A real provider plugs into this same adapter interface
 * (validateVpa / payToVpa / getTransferStatus) later.
 *
 * Exports:
 *   PAYOUT_PROVIDER   - 'simulated' (only provider available for now)
 *   validateVpa(vpa)  - { valid, name }
 *   payToVpa({vpa, amountInr, referenceId})
 *                     - { status, reference, rawStatus }
 *                       status: 'success' | 'failed' | 'pending'
 *   getTransferStatus(transferId)
 *                     - { status, cfTransferId, rawStatus }
 *   payout(params)    - legacy wrapper: { ok, reference }
 */

export const PAYOUT_PROVIDER = (process.env.PAYOUT_PROVIDER || 'simulated').toLowerCase();

// Safety guard: simulated settlement must never run unnoticed against real users.
if (
  process.env.NODE_ENV === 'production' &&
  PAYOUT_PROVIDER === 'simulated' &&
  process.env.ALLOW_SIMULATED_PAYOUTS !== 'true'
) {
  throw new Error(
    'Refusing to start: simulated payout provider active in production. ' +
    'Set ALLOW_SIMULATED_PAYOUTS=true to explicitly allow it.'
  );
}

if (PAYOUT_PROVIDER === 'simulated') {
  // eslint-disable-next-line no-console
  console.warn('Payout provider: SIMULATED — no real money movement occurs.');
}

// VPA pattern: name@handle (same validation used by /api/payment/pay-upi).
const VPA_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-_]{1,256}$/;

function plausibleMerchantName(vpa) {
  const handle = String(vpa).split('@')[0] || 'account';
  return handle.charAt(0).toUpperCase() + handle.slice(1) + ' Merchant';
}

// Track simulated pending transfers so polling can resolve them after ~5s.
// transferId -> { resolveAt: number }
const simulatedPending = new Map();

/**
 * Validate a UPI VPA in the simulated provider.
 * Returns { valid, name }.
 */
export async function validateVpa(vpa) {
  if (!vpa) {
    return { valid: false, name: undefined };
  }
  if (!VPA_PATTERN.test(String(vpa))) {
    return { valid: false, name: undefined };
  }
  return { valid: true, name: plausibleMerchantName(vpa) };
}

/**
 * Simulate settlement: wait 1–2 seconds, then return a status.
 *
 * Test VPAs:
 *   success@test  -> status 'success'
 *   failure@test  -> status 'failed'
 *   pending@test  -> status 'pending', resolves to 'success' on polling after ~5s
 *   any other valid-format VPA -> status 'success'
 *
 * Returns { status, reference, rawStatus } where reference is a 12-digit bank
 * reference and status is 'success' | 'failed' | 'pending'.
 */
export async function payToVpa({ vpa, amountInr, referenceId }) {
  // Simulated settlement latency: 1 to 2 seconds.
  await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 1000));

  // 12-digit bank reference.
  const reference = String(Math.floor(100000000000 + Math.random() * 900000000000));

  const vpaString = String(vpa);

  if (vpaString === 'failure@test') {
    return { status: 'failed', reference, rawStatus: 'FAILED' };
  }

  if (vpaString === 'pending@test') {
    const transferId = String(referenceId || `sim_${Date.now()}`);
    simulatedPending.set(transferId, { resolveAt: Date.now() + 5000 });
    return { status: 'pending', reference, rawStatus: 'PENDING' };
  }

  // success@test and any other valid-format VPA succeeds.
  return { status: 'success', reference, rawStatus: 'SUCCESS' };
}

/**
 * Poll the simulated provider for transfer status.
 * pending@test transfers resolve to 'success' after ~5 seconds.
 */
export async function getTransferStatus(transferId) {
  const id = String(transferId);
  const pending = simulatedPending.get(id);
  if (pending) {
    if (Date.now() >= pending.resolveAt) {
      simulatedPending.delete(id);
      return { status: 'success', cfTransferId: id, rawStatus: 'SUCCESS' };
    }
    return { status: 'pending', cfTransferId: id, rawStatus: 'PENDING' };
  }
  return { status: 'success', cfTransferId: id, rawStatus: 'SUCCESS' };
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
    ok: result.status === 'success',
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

