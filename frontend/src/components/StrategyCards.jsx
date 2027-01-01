import { useState } from "react";
import { payoffAt } from "../utils/payoff";

// [side, type, strikes away from ATM, size]
const STRATEGIES = {
  Bullish: {
    "Buy Call": [["buy", "call", 0]],
    "Sell Put": [["sell", "put", 0]],
    "Bull Call Spread": [["buy", "call", 0], ["sell", "call", 2]],
    "Bull Put Spread": [["buy", "put", -2], ["sell", "put", 0]],
  },
  Bearish: {
    "Buy Put": [["buy", "put", 0]],
    "Sell Call": [["sell", "call", 0]],
    "Bear Put Spread": [["buy", "put", 0], ["sell", "put", -2]],
    "Bear Call Spread": [["sell", "call", 0], ["buy", "call", 2]],
  },
  Neutral: {
    "Short Straddle": [["sell", "call", 0], ["sell", "put", 0]],
    "Short Strangle": [["sell", "put", -2], ["sell", "call", 2]],
    "Iron Condor": [["buy", "put", -4], ["sell", "put", -2], ["sell", "call", 2], ["buy", "call", 4]],
    "Butterfly": [["buy", "call", -2], ["sell", "call", 0, 2], ["buy", "call", 2]],
  },
  "Big Move": {
    "Long Straddle": [["buy", "call", 0], ["buy", "put", 0]],
    "Long Strangle": [["buy", "put", -2], ["buy", "call", 2]],
  },
};

// Thumbnail shape from made-up premiums around a price of 10. Illustration only.
function shape(preset) {
  const legs = preset.map(([side, type, offset, size = 1]) => {
    const intrinsic = Math.max(type === "call" ? -offset : offset, 0);
    const premium = intrinsic + Math.max(2 - 0.4 * Math.abs(offset), 0.3);
    return { side, type, strike: 10 + offset, premium, quantity: size };
  });
  return Array.from({ length: 29 }, (_, i) => payoffAt(3 + i * 0.5, legs));
}

function Thumbnail({ preset }) {
  const ys = shape(preset);
  const max = Math.max(...ys.map(Math.abs));
  const points = ys.map((y, i) => `${i * (100 / 28)},${30 - (y / max) * 26}`).join(" ");
  return (
    <svg viewBox="0 0 100 60" style={{ width: "100%" }}>
      <clipPath id="thumb-up"><rect width="100" height="30" /></clipPath>
      <clipPath id="thumb-down"><rect y="30" width="100" height="30" /></clipPath>
      <line x1="0" x2="100" y1="30" y2="30" stroke="#475569" strokeDasharray="3" />
      <polyline points={points} fill="none" stroke="#22c55e" strokeWidth="2" clipPath="url(#thumb-up)" />
      <polyline points={points} fill="none" stroke="#ef4444" strokeWidth="2" clipPath="url(#thumb-down)" />
    </svg>
  );
}

export default function StrategyCards({ onPick }) {
  const [view, setView] = useState("Bullish");
  const card = { background: "#0f172a", color: "#e2e8f0", border: "1px solid #334155", borderRadius: "8px", padding: "0.5rem", cursor: "pointer" };

  return (
    <div style={{ marginBottom: "0.75rem" }}>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
        {Object.keys(STRATEGIES).map(v => (
          <button key={v} onClick={() => setView(v)}
            style={{ ...card, borderRadius: "999px", padding: "0.3rem 0.9rem", background: v === view ? "#f59e0b" : "#0f172a", color: v === view ? "#0f172a" : "#94a3b8" }}>
            {v}
          </button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "0.5rem" }}>
        {Object.entries(STRATEGIES[view]).map(([name, preset]) => (
          <button key={name} style={card} onClick={() => onPick(preset)}>
            <Thumbnail preset={preset} />
            <div style={{ fontSize: "0.75rem" }}>{name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}