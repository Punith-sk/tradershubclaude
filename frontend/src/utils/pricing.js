// Estimated P&L before expiry, using Black-Scholes with zero interest rate
function cdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = (Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)) *
    t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - tail : tail;
}

export function optionValue(type, S, K, sigma, T) {
  if (T <= 0) return Math.max(type === "call" ? S - K : K - S, 0);
  const root = sigma * Math.sqrt(T);
  const d1 = (Math.log(S / K) + (sigma * sigma * T) / 2) / root;
  const d2 = d1 - root;
  return type === "call" ? S * cdf(d1) - K * cdf(d2) : K * cdf(-d2) - S * cdf(-d1);
}

// Each leg needs iv (in %) along with the usual fields
export function pnlBeforeExpiry(price, legs, yearsLeft) {
  return legs.reduce((total, leg) => {
    const value = optionValue(leg.type, price, leg.strike, leg.iv / 100, yearsLeft);
    return total + (leg.side === "buy" ? 1 : -1) * (value - leg.premium) * leg.quantity;
  }, 0);
}