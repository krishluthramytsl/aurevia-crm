// Indian money formatting helpers.
export function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

// Lakhs Per Annum, the common Indian salary unit (1 LPA = 100,000/year).
export function lpa(n: number): string {
  const v = n / 100000;
  return `${v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)} LPA`;
}
