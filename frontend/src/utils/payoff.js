// Payoff at expiry. leg = { type: "call"|"put", side: "buy"|"sell", strike, premium, quantity }
const sign = leg => (leg.side === "buy" ? 1 : -1);
const round = n => Math.round(n * 100) / 100;

export function payoffAt(price, legs) {
  return round(legs.reduce((total, leg) => {
    const intrinsic = leg.type === "call"
      ? Math.max(price - leg.strike, 0)
      : Math.max(leg.strike - price, 0);
    return total + sign(leg) * (intrinsic - leg.premium) * leg.quantity;
  }, 0));
}

export function analyze(legs) {
  if (!legs.length) return null;
  // The payoff is straight lines that bend only at strikes
  const xs = [0, ...new Set(legs.map(l => l.strike))].sort((a, b) => a - b);
  const ys = xs.map(x => payoffAt(x, legs));
  // Slope above the highest strike: only calls still move
  const slope = round(legs.reduce((s, l) => s + (l.type === "call" ? sign(l) * l.quantity : 0), 0));

  const breakevens = new Set();
  for (let i = 0; i < xs.length - 1; i++) {
    const a = ys[i], b = ys[i + 1];
    if (a * b < 0) breakevens.add(round(xs[i] - a * (xs[i + 1] - xs[i]) / (b - a)));
    if (a === 0 && b !== 0 && xs[i] > 0) breakevens.add(xs[i]);
    if (b === 0 && a !== 0) breakevens.add(xs[i + 1]);
  }
  const lastX = xs[xs.length - 1], lastY = ys[ys.length - 1];
  if (slope !== 0 && lastY * slope <= 0) breakevens.add(round(lastX - lastY / slope));

  return {
    maxProfit: slope > 0 ? Infinity : Math.max(...ys),
    maxLoss: slope < 0 ? -Infinity : Math.min(...ys),
    breakevens: [...breakevens].sort((a, b) => a - b),
  };
}