import { useState, useEffect } from 'react'
import styles from './ADLIndicator.module.css'

export default function ADLIndicator({ userId, market, side, sessionToken }) {
  const [bars, setBars] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId || !market) return
    const pair = market.replace('-PERP', 'USDT')
    fetch(`/api/adl/bars/${userId}/${pair}`, {
      headers: sessionToken ? { 'x-session-token': sessionToken } : {}
    })
      .then(r => r.json())
      .then(d => { setBars(d.bars || 0); setLoading(false) })
      .catch(() => { setBars(0); setLoading(false) })
  }, [userId, market, side, sessionToken])

  if (loading) return <div className={styles.adl}><span className={styles.loading}>{'\u00B7'}</span></div>

  return (
    <div
      className={styles.adl}
      title={`ADL Risk: ${bars}/5 \u2014 ${bars >= 4 ? 'High risk of auto-deleveraging' : bars >= 2 ? 'Moderate risk' : 'Low risk'}`}
    >
      {[1,2,3,4,5].map(i => (
        <span
          key={i}
          className={`${styles.bar} ${i <= bars ? (bars >= 4 ? styles.barHigh : bars >= 2 ? styles.barMid : styles.barLow) : ''}`}
        />
      ))}
    </div>
  )
}
