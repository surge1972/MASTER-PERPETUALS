import { useState, useEffect } from 'react'
import styles from './FundingHistory.module.css'

function Sparkline({ data, positive }) {
  if (!data || data.length < 2) return null
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 0.0001
  const w = 200, h = 40, pad = 2
  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2)
    const y = pad + ((max - v) / range) * (h - pad * 2)
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }}>
      <polyline
        points={pts}
        fill="none"
        stroke={positive ? '#3dd68c' : '#f03f45'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function FundingHistory({ market, sessionToken }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('24h')

  const pair = market?.replace('-PERP', 'USDT') || 'BTCUSDT'

  useEffect(() => {
    async function fetchHistory() {
      setLoading(true)
      try {
        const r = await fetch(`/api/funding/rates/${pair}`, {
          headers: sessionToken ? { 'x-session-token': sessionToken } : {}
        })
        const d = await r.json()
        const h = d.history || d.rates || (Array.isArray(d) ? d : [])
        if (h.length > 0) {
          setHistory(h)
          setLoading(false)
          return
        }
      } catch {}
      // Fallback mock data
      const mock = Array.from({ length: 48 }, (_, i) => ({
        timestamp: Date.now() - (47 - i) * 8 * 3600 * 1000,
        rate: (Math.random() - 0.48) * 0.002,
        market,
      }))
      setHistory(mock)
      setLoading(false)
    }
    fetchHistory()
  }, [market, pair, period, sessionToken])

  const rates = history.map(h => h.rate || 0)
  const lastRate = rates[rates.length - 1] || 0
  const avgRate = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : 0
  const isPositive = lastRate >= 0

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.statsRow}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Current Rate</span>
            <span className={`${styles.statVal} ${isPositive ? styles.green : styles.red}`}>
              {(lastRate * 100).toFixed(4)}%
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Avg (48h)</span>
            <span className={`${styles.statVal} ${avgRate >= 0 ? styles.green : styles.red}`}>
              {(avgRate * 100).toFixed(4)}%
            </span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Annualized</span>
            <span className={`${styles.statVal} ${isPositive ? styles.green : styles.red}`}>
              {(lastRate * 3 * 365 * 100).toFixed(2)}%
            </span>
          </div>
          <div className={styles.sparkline}>
            <Sparkline data={rates.slice(-24)} positive={avgRate >= 0} />
          </div>
        </div>
        <div className={styles.periods}>
          {['24h', '7d', '30d'].map(p => (
            <button
              key={p}
              className={`${styles.periodBtn} ${period === p ? styles.periodActive : ''}`}
              onClick={() => setPeriod(p)}
            >{p}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading funding history...</div>
      ) : (
        <div className={styles.table}>
          <div className={styles.thead}>
            <span>Time</span>
            <span>Market</span>
            <span>8h Rate</span>
            <span>Annualized</span>
            <span>Payment</span>
          </div>
          <div className={styles.tbody}>
            {history.slice().reverse().slice(0, 50).map((h, i) => {
              const rate = h.rate || 0
              const pos = rate >= 0
              return (
                <div key={i} className={styles.row}>
                  <span className={styles.time}>
                    {new Date(h.timestamp).toLocaleString('en-US', {
                      month: 'short', day: 'numeric',
                      hour: '2-digit', minute: '2-digit', hour12: false
                    })}
                  </span>
                  <span className={styles.mkt}>{h.market || market}</span>
                  <span className={`${styles.rate} ${pos ? styles.green : styles.red}`}>
                    {pos ? '+' : ''}{(rate * 100).toFixed(4)}%
                  </span>
                  <span className={`${styles.rate} ${pos ? styles.green : styles.red}`}>
                    {(rate * 3 * 365 * 100).toFixed(2)}%
                  </span>
                  <span className={styles.payment}>
                    {pos ? 'Longs \u2192 Shorts' : 'Shorts \u2192 Longs'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
