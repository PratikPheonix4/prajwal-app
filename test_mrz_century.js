// Quick test for MRZ date century conversion logic
// DOB: try 20YY first; if in the future, use 19YY.
// Expiry: always 20YY.

const now = new Date();

const mrzDateToIso = (yyMMdd, isExpiry = false) => {
  const yy = Number(yyMMdd.slice(0, 2));
  const mm = Number(yyMMdd.slice(2, 4));
  const dd = Number(yyMMdd.slice(4, 6));
  let year = 2000 + yy;
  if (!isExpiry) {
    const d20 = new Date(year, mm - 1, dd);
    if (d20 > now) {
      year = 1900 + yy;
    }
  }
  return `${String(year).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
};

let passed = 0;
let failed = 0;

function assert(actual, expected, label) {
  if (actual === expected) {
    console.log(`PASS: ${label} => ${actual}`);
    passed++;
  } else {
    console.log(`FAIL: ${label} => got ${actual}, expected ${expected}`);
    failed++;
  }
}

// DOB 450312 -> 2045 is in the future, so fall back to 1945
assert(mrzDateToIso('450312'), '1945-03-12', 'DOB 450312 should be 1945-03-12');

// DOB 120312 -> 2012 is in the past, keep 20YY
assert(mrzDateToIso('120312'), '2012-03-12', 'DOB 120312 should be 2012-03-12');

// Expiry 450312 -> always 20YY, even if in the future
assert(mrzDateToIso('450312', true), '2045-03-12', 'Expiry 450312 should be 2045-03-12');

// Expiry 120312 -> 2012
assert(mrzDateToIso('120312', true), '2012-03-12', 'Expiry 120312 should be 2012-03-12');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
