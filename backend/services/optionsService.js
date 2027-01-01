const DERIBIT_BASE = "https://www.deribit.com/api/v2/public";

// Get all active BTC option expiries
async function getExpiries() {
  const res = await fetch(
    `${DERIBIT_BASE}/get_instruments?currency=BTC&kind=option&expired=false`
  );
  const data = await res.json();
  const instruments = data.result;

  // Get unique expiry dates
  const expiries = [...new Set(instruments.map(i => i.expiration_timestamp))]
    .sort((a, b) => a - b)
    .slice(0, 6) // next 6 expiries only
    .map(ts => ({
      timestamp: ts,
      label: new Date(ts).toLocaleDateString("en-IN", {
        day: "2-digit", month: "short", year: "numeric"
      }),
    }));

  return expiries;
}

// Get options chain for a specific expiry

// ... keep your existing DERIBIT_BASE and getExpiries function at the top ...

async function getJson(path) {
  const data = await (await fetch(`${DERIBIT_BASE}/${path}`)).json();
  if (!data.result) throw new Error(data.error?.message || "Deribit error");
  return data.result;
}

const pdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
function cdf(x) { // normal distribution, approximation
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const p = pdf(x) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - p : p;
}

async function getOptionsChain(expiryTimestamp) {
  const expiry = parseInt(expiryTimestamp);
  const [all, summaries, index] = await Promise.all([
    getJson("get_instruments?currency=BTC&kind=option&expired=false"),
    getJson("get_book_summary_by_currency?currency=BTC&kind=option"),
    getJson("get_index_price?index_name=btc_usd"),
  ]);
  const btcPrice = index.index_price;
  const quotes = new Map(summaries.map(s => [s.instrument_name, s]));
  const instruments = all.filter(i => i.expiration_timestamp === expiry
    && i.strike >= btcPrice * 0.8 && i.strike <= btcPrice * 1.2);

  const T = Math.max(expiry - Date.now(), 60000) / (365 * 24 * 3600 * 1000);
  const usd = v => (v ? +(v * btcPrice).toFixed(2) : 0);

  function build(inst) {
    const q = inst && quotes.get(inst.instrument_name);
    if (!q) return null;
    const S = q.underlying_price || btcPrice;
    const v = (q.mark_iv || 0) / 100;
    const d1 = v > 0 ? (Math.log(S / inst.strike) + (v * v / 2) * T) / (v * Math.sqrt(T)) : 0;
    return {
      instrument: inst.instrument_name,
      iv: +(q.mark_iv || 0).toFixed(2),
      delta: +(inst.option_type === "call" ? cdf(d1) : cdf(d1) - 1).toFixed(4),
      gamma: v > 0 ? +(pdf(d1) / (S * v * Math.sqrt(T))).toFixed(6) : 0,
      theta: +(-S * pdf(d1) * v / (2 * Math.sqrt(T)) / 365).toFixed(4),
      vega: +(S * pdf(d1) * Math.sqrt(T) / 100).toFixed(4),
      markPrice: usd(q.mark_price),
      bestBid: usd(q.bid_price),
      bestAsk: usd(q.ask_price),
      volume: q.volume || 0,
      openInterest: q.open_interest || 0,
    };
  }

  const strikes = [...new Set(instruments.map(i => i.strike))].sort((a, b) => a - b);
  const atm = strikes.reduce((best, s) => Math.abs(s - btcPrice) < Math.abs(best - btcPrice) ? s : best, strikes[0]);
  const chain = strikes.map(strike => ({
    strike,
    isATM: strike === atm,
    call: build(instruments.find(i => i.strike === strike && i.option_type === "call")),
    put: build(instruments.find(i => i.strike === strike && i.option_type === "put")),
  }));

  return { chain, btcPrice };
}

// Get live ticker for a specific instrument
async function getOptionTicker(instrumentName) {
  const res = await fetch(
    `${DERIBIT_BASE}/get_order_book?instrument_name=${instrumentName}&depth=1`
  );
  const data = await res.json();
  return data.result;
}

module.exports = { getExpiries, getOptionsChain, getOptionTicker };

