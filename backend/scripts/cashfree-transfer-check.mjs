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
const transferId = `check_${Date.now()}`;
const res = await fetch(`${base}/payout/v1/directTransfer`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${a.data.token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    amount: 1,
    transferId,
    transferMode: 'upi',
    beneDetails: {
      address1: 'Sandbox Test Address',
      email: 'test@example.com',
      name: 'Sandbox Test',
      phone: '9999999999',
      vpa,
    },
  }),
});
const j = await res.json();
console.log({
  httpStatus: res.status,
  status: j.status,
  subCode: j.subCode,
  message: j.message,
  dataKeys: j.data ? Object.keys(j.data) : [],
});
