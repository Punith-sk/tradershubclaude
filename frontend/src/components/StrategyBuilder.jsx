import { useState } from "react";
import PayoffChart from "./PayoffChart";
import StrategyCards from "./StrategyCards";
import PnlTable from "./PnlTable";
import Greeks from "./Greeks";

const box = { background: "#0f172a", color: "#e2e8f0", border: "1px solid #334155", borderRadius: "6px", padding: "0.4rem" };
const cell = { padding: "0.25rem" };

export default function StrategyBuilder({ chain, spot, expiry }) {
  const [legs, setLegs] = useState([]);
  const [tab, setTab] = useState("Payoff Chart");
  const [ahead, setAhead] = useState(0); // 0 = today, 1 = expiry
  if (!chain.length) return null;

  const atm = (chain.find(r => r.isATM) || chain[0]).strike;

  function addLeg() {
    setLegs([...legs, { id: Date.now(), side: "buy", type: "call", strike: atm, quantity: 0.1 }]);
  }
  function updateLeg(id, field, value) {
    setLegs(legs.map(l => (l.id === id ? { ...l, [field]: value } : l)));
  }

  function loadPreset(preset) {
    const at = chain.findIndex(r => r.strike === atm);
    setLegs(preset.map(([side, type, offset, size = 1], i) => ({
      id: Date.now() + i, side, type, quantity: size / 10,
      strike: chain[Math.min(Math.max(at + offset, 0), chain.length - 1)].strike,
    })));
  }

  // Buyers pay the ask, sellers receive the bid
  const priced = legs.map(l => {
    const quote = chain.find(r => r.strike === l.strike)?.[l.type];
    const premium = (l.side === "buy" ? quote?.bestAsk : quote?.bestBid) || 0;
    return { ...l, premium, iv: quote?.iv || 0, quantity: Number(l.quantity) };
  });
  const valid = priced.every(l => l.premium > 0 && l.quantity >= 0.1);
  const net = priced.reduce((s, l) => s + (l.side === "buy" ? 1 : -1) * l.premium * l.quantity, 0);
  const atmIv = chain.find(r => r.isATM)?.call?.iv || 0;
  const years = Math.max(expiry - Date.now(), 0) / (365 * 24 * 60 * 60 * 1000);
  const sd = spot * (atmIv / 100) * Math.sqrt(years);
  const yearsLeft = years * (1 - ahead);
  const targetDate = new Date(Date.now() + ahead * Math.max(expiry - Date.now(), 0))
    .toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: "10px", padding: "1.25rem", marginBottom: "1.5rem" }}>
      <h3 style={{ marginTop: 0 }}>Strategy Builder</h3>

      <StrategyCards onPick={loadPreset} />

      {legs.length > 0 && (
        <div style={{ overflowX: "auto", marginBottom: "0.75rem" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ color: "#94a3b8", fontSize: "0.75rem" }}>
                {["Buy/Sell", "Type", "Strike", "Qty (BTC)", "Premium", ""].map(h => <th key={h} style={{ padding: "0.25rem" }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {legs.map((leg, i) => (
                <tr key={leg.id}>
                  <td style={cell}>
                    <select style={{ ...box, color: leg.side === "buy" ? "#22c55e" : "#ef4444" }} value={leg.side} onChange={e => updateLeg(leg.id, "side", e.target.value)}>
                      <option value="buy">Buy</option>
                      <option value="sell">Sell</option>
                    </select>
                  </td>
                  <td style={cell}>
                    <select style={box} value={leg.type} onChange={e => updateLeg(leg.id, "type", e.target.value)}>
                      <option value="call">Call</option>
                      <option value="put">Put</option>
                    </select>
                  </td>
                  <td style={cell}>
                    <select style={box} value={leg.strike} onChange={e => updateLeg(leg.id, "strike", Number(e.target.value))}>
                      {chain.map(r => <option key={r.strike} value={r.strike}>{r.strike}</option>)}
                    </select>
                  </td>
                  <td style={cell}>
                    <input style={{ ...box, width: "80px" }} type="number" min="0.1" step="0.1" value={leg.quantity}
                      onChange={e => updateLeg(leg.id, "quantity", e.target.value)} />
                  </td>
                  <td style={cell}>{priced[i].premium ? `$${priced[i].premium}` : "No quote"}</td>
                  <td style={cell}><button style={box} onClick={() => setLegs(legs.filter(l => l.id !== leg.id))}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button style={box} onClick={addLeg} disabled={legs.length >= 4}>+ Add leg</button>

      {legs.length > 0 && (
        <p>
          {valid
            ? `Net ${net >= 0 ? "debit (you pay)" : "credit (you receive)"}: $${Math.abs(net).toFixed(2)}`
            : "Each leg needs a quote and a quantity of at least 0.1"}
        </p>
      )}
      {legs.length > 0 && valid && (
        <>
            <div style={{ display: "flex", gap: "0.5rem", margin: "0.75rem 0" }}>
            {["Payoff Chart", "P&L Table", "Greeks"].map(t => (
                <button key={t} onClick={() => setTab(t)}
                style={{ ...box, cursor: "pointer", borderColor: t === tab ? "#f59e0b" : "#334155" }}>{t}</button>
            ))}
            </div>
            {tab !== "Greeks" && (
              <label style={{ display: "block", margin: "0.5rem 0", color: "#94a3b8", fontSize: "0.8rem" }}>
                Target date: <b style={{ color: "#38bdf8" }}>{targetDate}</b>
                <input type="range" min="0" max="1" step="0.01" value={ahead} onChange={e => setAhead(Number(e.target.value))} style={{ display: "block", width: "100%" }} />
              </label>
            )}
            {tab === "Payoff Chart" && <PayoffChart legs={priced} spot={spot} sd={sd} chain={chain} yearsLeft={yearsLeft} />}
            {tab === "P&L Table" && <PnlTable legs={priced} spot={spot} yearsLeft={yearsLeft} />}
            {tab === "Greeks" && <Greeks legs={priced} chain={chain} spot={spot} expiry={expiry} />}

        </>
      )}
    </div>
  );
}