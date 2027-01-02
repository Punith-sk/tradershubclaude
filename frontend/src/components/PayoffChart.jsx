import { useState } from "react";
import { analyze, payoffAt } from "../utils/payoff";

const money = n => (n === Infinity || n === -Infinity ? "Unlimited" : `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)}`);
const W = 600, H = 300, L = 60, R = 15, T = 40, B = 30;

export default function PayoffChart({ legs, spot, sd }) {
  const [hover, setHover] = useState(null);
  const { maxProfit, maxLoss, breakevens } = analyze(legs);
  const now = Number(spot) || null;

  // Price range: covers strikes, breakevens, current price and 2 SD
  const key = [...legs.map(l => l.strike), ...breakevens, ...(now ? [now] : [])];
  const marks = now && sd ? [-2, -1, 1, 2].map(n => ({ n, price: now + n * sd })).filter(m => m.price > 0) : [];
  const all = [...key, ...marks.map(m => m.price)];
  const lo = Math.min(...all) * 0.95, hi = Math.max(...all) * 1.05;
  const xs = [lo, ...key, hi].sort((a, b) => a - b);
  const ys = xs.map(x => payoffAt(x, legs));

  const pad = (Math.max(...ys, 0) - Math.min(...ys, 0)) * 0.1 || 1;
  const top = Math.max(...ys, 0) + pad, bottom = Math.min(...ys, 0) - pad;
  const px = x => L + ((x - lo) / (hi - lo)) * (W - L - R);
  const py = y => T + ((top - y) / (top - bottom)) * (H - T - B);
  const line = xs.map((x, i) => `${px(x)},${py(ys[i])}`).join(" ");
  const area = `${px(lo)},${py(0)} ${line} ${px(hi)},${py(0)}`;
  const steps = [0, 0.25, 0.5, 0.75, 1];

  function onMove(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    const price = lo + ((x - L) / (W - L - R)) * (hi - lo);
    setHover(price >= lo && price <= hi ? price : null);
  }

  return (
    <div>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", margin: "0.75rem 0" }}>
        {[
          ["Max profit", money(maxProfit), "#22c55e"],
          ["Max loss", money(maxLoss), "#ef4444"],
          ["Breakeven", breakevens.map(money).join(" / ") || "None", "#facc15"],
        ].map(([label, value, color]) => (
          <div key={label} style={{ flex: "1 1 140px", background: "#0f172a", border: "1px solid #334155", borderRadius: "8px", padding: "0.75rem" }}>
            <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{label}</div>
            <div style={{ fontWeight: "bold", color }}>{value}</div>
          </div>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%" }} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <clipPath id="profit"><rect x="0" y="0" width={W} height={py(0)} /></clipPath>
        <clipPath id="loss"><rect x="0" y={py(0)} width={W} height={H - py(0)} /></clipPath>

        {steps.map(s => {
          const y = bottom + s * (top - bottom), x = lo + s * (hi - lo);
          return (
            <g key={s} fill="#94a3b8" fontSize="10">
              <line x1={L} x2={W - R} y1={py(y)} y2={py(y)} stroke="#334155" />
              <text x={L - 6} y={py(y) + 3} textAnchor="end">{y.toFixed(0)}</text>
              <text x={px(x)} y={H - 10} textAnchor="middle">{x.toFixed(0)}</text>
            </g>
          );
        })}

        {marks.length > 0 && (
          <rect x={px(Math.max(now - sd, lo))} y={T} width={px(now + sd) - px(Math.max(now - sd, lo))} height={H - T - B} fill="#94a3b8" opacity="0.08" />
        )}
        {marks.map(m => (
          <g key={m.n}>
            <line x1={px(m.price)} x2={px(m.price)} y1={T} y2={H - B} stroke="#475569" />
            <text x={px(m.price)} y={T - 4} fill="#94a3b8" fontSize="10" textAnchor="middle">{m.n > 0 ? "+" : ""}{m.n}SD</text>
          </g>
        ))}

        {[["profit", "#22c55e"], ["loss", "#ef4444"]].map(([id, color]) => (
          <g key={id} clipPath={`url(#${id})`}>
            <polygon points={area} fill={color} opacity="0.15" />
            <polyline points={line} fill="none" stroke={color} strokeWidth="2" />
          </g>
        ))}
        <line x1={L} x2={W - R} y1={py(0)} y2={py(0)} stroke="#64748b" strokeDasharray="4" />

        {now && (
          <g>
            <line x1={px(now)} x2={px(now)} y1={T} y2={H - B} stroke="#f59e0b" />
            <text x={px(now)} y={T - 28} fill="#f59e0b" fontSize="10" textAnchor="middle">BTC {now.toFixed(0)}</text>
          </g>
        )}
        {breakevens.map((b, i) => (
          <g key={b} fill="#facc15">
            <line x1={px(b)} x2={px(b)} y1={T} y2={H - B} stroke="#facc15" strokeDasharray="3" />
            <circle cx={px(b)} cy={py(0)} r="4" />
            <text x={px(b)} y={i % 2 ? T + 24 : T + 12} fontSize="10" textAnchor="middle">BE {b.toFixed(0)}</text>
          </g>
        ))}
        {hover !== null && (() => {
          const pnl = payoffAt(hover, legs);
          const color = pnl >= 0 ? "#22c55e" : "#ef4444";
          const move = now ? ` (${(((hover - now) / now) * 100).toFixed(1)}%)` : "";
          const bx = Math.min(Math.max(px(hover) - 75, L), W - R - 150); // keep box inside chart
          return (
            <g pointerEvents="none">
              <line x1={px(hover)} x2={px(hover)} y1={T} y2={H - B} stroke="#e2e8f0" strokeDasharray="2" />
              <circle cx={px(hover)} cy={py(pnl)} r="4" fill={color} />
              <rect x={bx} y={H - B - 48} width="150" height="40" rx="4" fill="#0f172a" stroke={color} />
              <text x={bx + 8} y={H - B - 32} fill="#e2e8f0" fontSize="11">BTC {hover.toFixed(0)}{move}</text>
              <text x={bx + 8} y={H - B - 16} fill={color} fontSize="11" fontWeight="bold">{pnl >= 0 ? "Profit" : "Loss"}: {money(pnl)}</text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}