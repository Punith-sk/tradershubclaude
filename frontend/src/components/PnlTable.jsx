import { useState } from "react";
import { payoffAt } from "../utils/payoff";
import { pnlBeforeExpiry } from "../utils/pricing";

const cell = { padding: "0.5rem 0.75rem", borderBottom: "1px solid #334155" };

const money = n => `${n <= -0.005 ? "-" : ""}$${Math.abs(n).toFixed(2)}`;
const colour = n => (n >= 0 ? "#22c55e" : "#ef4444");

export default function PnlTable({ legs, spot, yearsLeft }) {
  const [step, setStep] = useState(1000);
  const now = Math.round(Number(spot)) || legs[0].strike;

  // 8 rows on each side of the current price, plus the current price itself
  const base = Math.round(now / step) * step;
  const grid = Array.from({ length: 17 }, (_, i) => base + (i - 8) * step);
  const prices = [...new Set([...grid, now])].filter(p => p > 0).sort((a, b) => a - b);

  return (
    <div>
      <label style={{ display: "block", textAlign: "right", margin: "0.5rem 0", color: "#94a3b8" }}>
        Price interval{" "}
        <select value={step} onChange={e => setStep(Number(e.target.value))}
          style={{ background: "#0f172a", color: "#e2e8f0", border: "1px solid #334155", borderRadius: "6px", padding: "0.3rem" }}>
          {[250, 500, 1000, 2000].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: "#94a3b8", fontSize: "0.75rem" }}>
            <th style={{ ...cell, textAlign: "left" }}>BTC price</th>
            <th style={{ ...cell, textAlign: "right" }}>Move</th>
            <th style={{ ...cell, textAlign: "right" }}>On target date</th>
            <th style={{ ...cell, textAlign: "right" }}>On expiry</th>
          </tr>
        </thead>
        <tbody>
          {prices.map(price => {
            const pnl = payoffAt(price, legs);
            const target = legs.every(l => l.iv > 0) ? pnlBeforeExpiry(price, legs, yearsLeft) : null;
            return (
              <tr key={price} style={{ background: price === now ? "rgba(245, 158, 11, 0.15)" : "transparent" }}>
                <td style={cell}>{price}{price === now && " (current)"}</td>
                <td style={{ ...cell, textAlign: "right", color: "#94a3b8" }}>{(((price - now) / now) * 100).toFixed(1)}%</td>
                <td style={{ ...cell, textAlign: "right", color: target === null ? "#94a3b8" : colour(target) }}>
                  {target === null ? "-" : money(target)}
                </td>
                <td style={{ ...cell, textAlign: "right", color: colour(pnl) }}>{money(pnl)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}