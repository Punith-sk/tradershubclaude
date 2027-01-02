// Black-Scholes Greeks with zero interest rate
const pdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

function cdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = pdf(x) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - tail : tail;
}

function greeks(type, S, K, sigma, T) {
  const root = sigma * Math.sqrt(T);
  const d1 = (Math.log(S / K) + (sigma * sigma * T) / 2) / root;
  return {
    delta: type === "call" ? cdf(d1) : cdf(d1) - 1,
    gamma: pdf(d1) / (S * root),
    theta: -(S * pdf(d1) * sigma) / (2 * Math.sqrt(T)) / 365, // $ per day
    vega: (S * pdf(d1) * Math.sqrt(T)) / 100, // $ per 1% change in IV
  };
}

const NAMES = ["delta", "theta", "gamma", "vega"];
const digits = { delta: 4, theta: 2, gamma: 6, vega: 2 };
const cell = { padding: "0.5rem 0.75rem", borderBottom: "1px solid #334155", textAlign: "right" };

export default function Greeks({ legs, chain, spot, expiry }) {
  const T = (expiry - Date.now()) / (365 * 24 * 60 * 60 * 1000);

  const rows = legs.map(leg => {
    const iv = chain.find(r => r.strike === leg.strike)?.[leg.type]?.iv / 100;
    if (!(iv > 0 && T > 0 && spot > 0)) return { leg, values: null };
    const g = greeks(leg.type, Number(spot), leg.strike, iv, T);
    const size = (leg.side === "buy" ? 1 : -1) * leg.quantity;
    return { leg, values: Object.fromEntries(NAMES.map(n => [n, g[n] * size])) };
  });
  const complete = rows.every(r => r.values);
  const show = (values, n) => (values ? values[n].toFixed(digits[n]) : "-");
  const total = complete
    ? Object.fromEntries(NAMES.map(n => [n, rows.reduce((s, r) => s + r.values[n], 0)]))
    : null;

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: "#94a3b8", fontSize: "0.75rem" }}>
            <th style={{ ...cell, textAlign: "left" }}>Leg</th>
            {["Delta", "Theta / day", "Gamma", "Vega"].map(h => <th key={h} style={cell}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ leg, values }) => (
            <tr key={leg.id}>
              <td style={{ ...cell, textAlign: "left" }}>
                <b style={{ color: leg.side === "buy" ? "#22c55e" : "#ef4444" }}>{leg.side === "buy" ? "B" : "S"}</b>{" "}
                {leg.quantity} × {leg.strike} {leg.type}
              </td>
              {NAMES.map(n => <td key={n} style={cell}>{show(values, n)}</td>)}
            </tr>
          ))}
          <tr style={{ fontWeight: "bold" }}>
            <td style={{ ...cell, textAlign: "left" }}>Total</td>
            {NAMES.map(n => <td key={n} style={cell}>{show(total, n)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}