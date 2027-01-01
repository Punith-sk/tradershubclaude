import { useState } from "react";
import PayoffChart from "./PayoffChart";

const box = { background: "#0f172a", color: "#e2e8f0", border: "1px solid #334155", borderRadius: "6px", padding: "0.4rem" };

export default function StrategyBuilder({ chain, spot, expiry }) {
  const [legs, setLegs] = useState([]);
  if (!chain.length) return null;

  const atm = (chain.find(r => r.isATM) || chain[0]).strike;

  function addLeg() {
    setLegs([...legs, { id: Date.now(), side: "buy", type: "call", strike: atm, quantity: 0.1 }]);
  }
  function updateLeg(id, field, value) {
    setLegs(legs.map(l => (l.id === id ? { ...l, [field]: value } : l)));
  }

  // Buyers pay the ask, sellers receive the bid
  const priced = legs.map(l => {
    const quote = chain.find(r => r.strike === l.strike)?.[l.type];
    const premium = (l.side === "buy" ? quote?.bestAsk : quote?.bestBid) || 0;
    return { ...l, premium, quantity: Number(l.quantity) };
  });
  const valid = priced.every(l => l.premium > 0 && l.quantity >= 0.1);
  const net = priced.reduce((s, l) => s + (l.side === "buy" ? 1 : -1) * l.premium * l.quantity, 0);
  const atmIv = chain.find(r => r.isATM)?.call?.iv || 0;
  const years = Math.max(expiry - Date.now(), 0) / (365 * 24 * 60 * 60 * 1000);
  const sd = spot * (atmIv / 100) * Math.sqrt(years);

  return (
    <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: "10px", padding: "1.25rem", marginBottom: "1.5rem" }}>
      <h3 style={{ marginTop: 0 }}>Strategy Builder</h3>

      {legs.map((leg, i) => (
        <div key={leg.id} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.5rem" }}>
          <select style={box} value={leg.side} onChange={e => updateLeg(leg.id, "side", e.target.value)}>
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>
          <select style={box} value={leg.type} onChange={e => updateLeg(leg.id, "type", e.target.value)}>
            <option value="call">Call</option>
            <option value="put">Put</option>
          </select>
          <select style={box} value={leg.strike} onChange={e => updateLeg(leg.id, "strike", Number(e.target.value))}>
            {chain.map(r => <option key={r.strike} value={r.strike}>{r.strike}</option>)}
          </select>
          <input style={{ ...box, width: "80px" }} type="number" min="0.1" step="0.1" value={leg.quantity}
            onChange={e => updateLeg(leg.id, "quantity", e.target.value)} />
          <span>{priced[i].premium ? `$${priced[i].premium}` : "No quote"}</span>
          <button style={box} onClick={() => setLegs(legs.filter(l => l.id !== leg.id))}>✕</button>
        </div>
      ))}

      <button style={box} onClick={addLeg} disabled={legs.length >= 4}>+ Add leg</button>

      {legs.length > 0 && (
        <p>
          {valid
            ? `Net ${net >= 0 ? "debit (you pay)" : "credit (you receive)"}: $${Math.abs(net).toFixed(2)}`
            : "Each leg needs a quote and a quantity of at least 0.1"}
        </p>
      )}
      {legs.length > 0 && valid && <PayoffChart legs={priced} spot={spot} sd={sd} />}
    </div>
  );
}