import React, { useEffect, useMemo, useRef, useState } from 'react'

// ---- utils: fake price feed ----
function randomWalk(start = 100, steps = 32, vol = 0.02) {
  const pts = [start]
  for (let i = 1; i < steps; i++) {
    const shock = (Math.random() - 0.5) * vol * start
    pts.push(Math.max(0.0001, pts[i - 1] + shock))
  }
  return pts
}

function useSimPrices(symbols) {
  const staticPrices = useRef(null)
  const [timestamps, setTimestamps] = useState(() => {
    const now = Date.now()
    const book = {}
    symbols.forEach(sym => {
      book[sym] = now
    })
    return book
  })

  // Initialize static prices only once with realistic crypto prices
  if (!staticPrices.current) {
    const realisticData = {
      'BTC': { price: 67420.50, openPrice: 65890.25 },
      'ETH': { price: 2645.80, openPrice: 2598.40 },
      'SOL': { price: 142.35, openPrice: 138.90 },
      'USDC': { price: 1.0001, openPrice: 0.9999 },
      'ARB': { price: 0.5847, openPrice: 0.5692 }
    }
    
    const book = {}
    symbols.forEach(sym => {
      const data = realisticData[sym] || { price: 50, openPrice: 48 }
      // Create realistic price history from open to current
      const history = []
      const steps = 40
      const totalChange = data.price - data.openPrice
      
      for (let i = 0; i < steps; i++) {
        const progress = i / (steps - 1)
        const basePrice = data.openPrice + (totalChange * progress)
        // Add some realistic volatility
        const noise = (Math.random() - 0.5) * (data.price * 0.02)
        history.push(Math.max(0.0001, basePrice + noise))
      }
      
      book[sym] = {
        price: data.price,
        history: history
      }
    })
    staticPrices.current = book
  }

  useEffect(() => {
    const id = setInterval(() => {
      setTimestamps(prev => {
        const next = { ...prev }
        Object.keys(next).forEach(sym => {
          next[sym] = Date.now()
        })
        return next
      })
    }, 1500)
    return () => clearInterval(id)
  }, [])

  // Combine static prices with dynamic timestamps
  const ticks = {}
  symbols.forEach(sym => {
    ticks[sym] = {
      ...staticPrices.current[sym],
      updatedAt: timestamps[sym]
    }
  })

  return ticks
}

// ---- UI helpers ----
function Sparkline({ data }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const norm = v => (1 - (v - min) / (max - min || 1)) * 28
  const points = data.map((v, i) => `${(i / (data.length - 1)) * 80},${norm(v)}`).join(' ')
  const up = data[data.length - 1] >= data[0]
  return (
    <svg className="spark" viewBox="0 0 80 28" preserveAspectRatio="none" aria-label="sparkline">
      <polyline fill="none" stroke={up ? 'currentColor' : 'currentColor'} strokeOpacity={up ? 1 : .55} strokeWidth="2" points={points} />
    </svg>
  )
}

function formatUSD(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n)
}

function pct(a, b) {
  return ((a - b) / (b || 1)) * 100
}

// ---- App ----
export default function App() {
  const [theme, setTheme] = useState('dark')
  const holdings = useMemo(() => ([
    { symbol: 'BTC', name: 'Bitcoin', amount: 0.247 },
    { symbol: 'ETH', name: 'Ethereum', amount: 3.85 },
    { symbol: 'SOL', name: 'Solana', amount: 26.2 },
    { symbol: 'USDC', name: 'USD Coin', amount: 1200.00 },
    { symbol: 'ARB', name: 'Arbitrum', amount: 410.0 },
  ]), [])

  const prices = useSimPrices(holdings.map(h => h.symbol))

  const rows = holdings.map(h => {
    const p = prices[h.symbol]?.price ?? 0
    const hist = prices[h.symbol]?.history ?? [0]
    const open = hist[0]
    const change = p - open
    const changePct = pct(p, open)
    return { ...h, price: p, history: hist, value: p * h.amount, change, changePct }
  })

  const totals = rows.reduce((acc, r) => {
    acc.value += r.value
    acc.cost += (r.history[0] || r.price) * r.amount
    return acc
  }, { value: 0, cost: 0 })
  const pnl = totals.value - totals.cost
  const pnlPct = pct(totals.value, totals.cost)

  return (
    <div className={theme === 'light' ? 'light' : ''}>
      <div className="container">
        <header className="row" style={{marginBottom: 16}}>
          <div style={{display:'flex', alignItems:'center', gap:12}}>
            <div className="badge primary">Crypto Wallet</div>
            <div className="tag">demo • simulated quotes</div>
          </div>
          <div className="row" style={{gap:8}}>
            <button className="button red" onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}>
              {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
            </button>
            <button className="button primary">Primary</button>
            <button className="button secondary">Secondary</button>
          </div>
        </header>

        <div className="grid">
          {/* Left: Portfolio overview + table */}
          <section className="card" aria-labelledby="portfolio-heading">
            <div className="row" style={{marginBottom: 10}}>
              <div>
                <div className="h2">Total Balance</div>
                <div className="h1">{formatUSD(totals.value)}</div>
              </div>
              <div style={{textAlign:'right'}}>
                <div className="h2">P&L (session)</div>
                <div className="h1" style={{color: pnl >= 0 ? 'var(--secondary)' : 'var(--danger)'}}>
                  {pnl >= 0 ? '▲' : '▼'} {formatUSD(pnl)} ({pnlPct.toFixed(2)}%)
                </div>
              </div>
            </div>

            <div className="row" style={{gap:8, marginBottom: 14}}>
              <span className="badge info">Info</span>
              <span className="badge warn">Warning</span>
              <span className="badge danger red">Danger</span>
            </div>

            <table className="table" role="grid">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th className="num">Price</th>
                  <th className="num">Holdings</th>
                  <th className="num">Value</th>
                  <th className="num">24h</th>
                  <th>Trend</th>
                  <th className="num">Updated</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.symbol}>
                    <td>
                      <div style={{display:'flex', alignItems:'center', gap:10}}>
                        <div style={{width:28, height:28, borderRadius:8, background:'rgba(148,163,184,.2)', display:'grid', placeItems:'center', fontWeight:800}}>
                          {r.symbol[0]}
                        </div>
                        <div>
                          <div style={{fontWeight:700}}>{r.name}</div>
                          <div className="tag">{r.symbol}</div>
                        </div>
                      </div>
                    </td>
                    <td className="num">{formatUSD(r.price)}</td>
                    <td className="num">{r.amount}</td>
                    <td className="num">{formatUSD(r.value)}</td>
                    <td className="num" style={{color: r.change >= 0 ? 'var(--secondary)' : 'var(--danger)'}}>
                      {r.change >= 0 ? '▲' : '▼'} {r.changePct.toFixed(2)}%
                    </td>
                    <td><Sparkline data={r.history} /></td>
                    <td className="num">{new Date().toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Right: Actions / details */}
          <aside className="card" style={{display: 'flex', flexDirection: 'column'}}>
            <div>
              <div className="h2" style={{marginBottom: 12}}>Quick Actions</div>
              <div style={{display:'grid', gap:10}}>
                <button className="button primary block">Buy</button>
                <button className="button secondary block">Sell</button>
                <button className="button red">Receive</button>
                <button className="button red">Send</button>
              </div>

              <div style={{height:1, background:'rgba(148,163,184,.2)', margin:'18px 0'}} />

              <div className="h2" style={{marginBottom: 12}}>Wallet Details</div>
              <div className="kv">
                <div className="label">Network</div><div className="value">Multi-chain (demo)</div>
                <div className="label">Owner</div><div className="value">0xDEMO...C0DE</div>
                <div className="label">Risk</div><div className="value"><span className="badge warn">Moderate</span></div>
              </div>
            </div>
            
            <div style={{marginTop: 'auto', paddingTop: 16}}>
              <button className="button red" style={{width: '100%'}}>Delete Account</button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
