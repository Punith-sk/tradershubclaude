import { useState } from "react";
import { analyze, payoffAt } from "../utils/payoff";
import { pnlBeforeExpiry } from "../utils/pricing";

const money = n => (n === Infinity || n === -Infinity ? "Unlimited" : `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)}`);
const W = 600, H = 300, L = 60, R = 15, T = 40, B = 30;

export default function PayoffChart({ legs, spot, sd, chain = [], yearsLeft }) {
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

  // Target date curve is smooth, so it needs many points
  const showTarget = legs.every(l => l.iv > 0) && yearsLeft >= 0;
  const curve = showTarget
    ? Array.from({ length: 81 }, (_, i) => {
        const x = lo + (i / 80) * (hi - lo);
        return [x, pnlBeforeExpiry(x, legs, yearsLeft)];
      })
    : [];
  const values = [...ys, ...curve.map(c => c[1]), 0];

  const pad = (Math.max(...values) - Math.min(...values)) * 0.1 || 1;
  const top = Math.max(...values) + pad, bottom = Math.min(...values) - pad;
  const px = x => L + ((x - lo) / (hi - lo)) * (W - L - R);
  const py = y => T + ((top - y) / (top - bottom)) * (H - T - B);
  const line = xs.map((x, i) => `${px(x)},${py(ys[i])}`).join(" ");
  const area = `${px(lo)},${py(0)} ${line} ${px(hi)},${py(0)}`;
  const steps = [0, 0.25, 0.5, 0.75, 1];

  // Open interest bars: only strikes inside the visible price range
  const visible = chain.filter(r => r.strike >= lo && r.strike <= hi);
  const maxOi = Math.max(...visible.flatMap(r => [r.call?.openInterest || 0, r.put?.openInterest || 0]), 1);
  const barH = oi => ((oi || 0) / maxOi) * (H - T - B) * 0.45;
  const gap = Math.min(...visible.slice(1).map((r, i) => px(r.strike) - px(visible[i].strike)), 20);
  const barW = Math.max(gap * 0.4, 1);
  const near = hover === null || !visible.length
    ? null
    : visible.reduce((a, b) => (Math.abs(b.strike - hover) < Math.abs(a.strike - hover) ? b : a));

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
      <div style={{ fontSize: "0.75rem", color: "#94a3b8", minHeight: "1.2em" }}>
        <span style={{ color: "#ef4444" }}>■</span> Call OI{near && `: ${near.call?.openInterest ?? 0}`}{"  "}
        <span style={{ color: "#22c55e", marginLeft: "0.75rem" }}>■</span> Put OI{near && `: ${near.put?.openInterest ?? 0} at ${near.strike}`}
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

        {visible.map(r => (
          <g key={r.strike} opacity={near?.strike === r.strike ? 0.7 : 0.3}>
            <rect x={px(r.strike) - barW} y={H - B - barH(r.call?.openInterest)} width={barW} height={barH(r.call?.openInterest)} fill="#ef4444" />
            <rect x={px(r.strike)} y={H - B - barH(r.put?.openInterest)} width={barW} height={barH(r.put?.openInterest)} fill="#22c55e" />
          </g>
        ))}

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
        {showTarget && (
          <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={curve.map(([x, y]) => `${px(x)},${py(y)}`).join(" ")} />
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
              <rect x={bx} y={H - B - 64} width="150" height="56" rx="4" fill="#0f172a" stroke={color} />
              <text x={bx + 8} y={H - B - 48} fill="#e2e8f0" fontSize="11">BTC {hover.toFixed(0)}{move}</text>
              <text x={bx + 8} y={H - B - 16} fill={color} fontSize="11" fontWeight="bold">On expiry: {money(pnl)}</text>
              {showTarget && <text x={bx + 8} y={H - B - 32} fill="#38bdf8" fontSize="11">Target date: {money(pnlBeforeExpiry(hover, legs, yearsLeft))}</text>}
            </g>
          );
        })()}
      </svg>
    </div>
  );
}