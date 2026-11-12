const base = process.env.CASHFREE_PAYOUT_BASE_URL;

const auth = await fetch(`${base}/payout/v1/authorize`, {
  method: 'POST',
  headers: {
    'X-Client-Id': process.env.CASHFREE_PAYOUT_CLIENT_ID,
    'X-Client-Secret': process.env.CASHFREE_PAYOUT_CLIENT_SECRET,
  },
});
const a = await auth.json();
if (a.status !== 'SUCCESS' || !a.data?.token) {
  console.log('authorize failed:', a.subCode, a.message);
  process.exit(1);
}

const vpa = process.argv[2] || 'success@upi';
const res = await fetch(`${base}/payout/v1/validatePayout`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${a.data.token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ transferId: `check_${Date.now()}`, vpa }),
});
const j = await res.json();
console.log({
  httpStatus: res.status,
  status: j.status,
  subCode: j.subCode,
  message: j.message,
  gotTransferToken: Boolean(j.data && (j.data.transferToken || j.data.token)),
});