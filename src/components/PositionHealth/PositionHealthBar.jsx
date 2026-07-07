import styles from './PositionHealthBar.module.css'

export default function PositionHealthBar({ position, markPrice }) {
  if (!position) return null

  const entry   = position.entry_price   || 0
  const liq     = position.liquidation_price || 0
  const current = markPrice || position.mark_price || entry
  const size    = position.size || 0
  const leverage= position.leverage || 1

  // Health score: 100 = safe, 0 = liquidated
  const distToLiq = position.side === 'long'
    ? current - liq
    : liq - current
  const maxDist   = position.side === 'long'
    ? entry - liq
    : liq - entry
  const health    = liq > 0 && maxDist > 0
    ? Math.max(0, Math.min(100, (distToLiq / maxDist) * 100))
    : 100

  // Margin utilization
  const notional  = size * current
  const margin    = leverage > 0 ? notional / leverage : notional
  const equity    = position.equity || margin
  const utilPct   = equity > 0 ? Math.min(100, (margin / equity) * 100) : 0

  const healthColor = health > 60 ? '#3dd68c' : health > 30 ? '#f5a623' : '#f03f45'
  const healthLabel = health > 60 ? 'Healthy' : health > 30 ? 'At Risk' : 'Critical'

  return (
    <div className={styles.wrap}>
      <div className={styles.scoreRow}>
        <div className={styles.scoreBlock}>
          <div className={styles.scoreLabel}>Health</div>
          <div className={styles.scoreVal} style={{ color: healthColor }}>
            {health.toFixed(0)}%
          </div>
          <div className={styles.scoreStatus} style={{ color: healthColor }}>
            {healthLabel}
          </div>
        </div>
        <div className={styles.bars}>
          <div className={styles.barRow}>
            <span className={styles.barLabel}>Health</span>
            <div className={styles.bar}>
              <div className={styles.barFill}
                style={{ width: `${health}%`, background: healthColor }} />
            </div>
            <span className={styles.barVal}>{health.toFixed(0)}%</span>
          </div>
          <div className={styles.barRow}>
            <span className={styles.barLabel}>Margin</span>
            <div className={styles.bar}>
              <div className={styles.barFill}
                style={{ width: `${utilPct}%`, background: utilPct > 80 ? '#f03f45' : '#4a9eff' }} />
            </div>
            <span className={styles.barVal}>{utilPct.toFixed(0)}%</span>
          </div>
        </div>
      </div>
      <div className={styles.details}>
        <div className={styles.detail}>
          <span>Liq. Distance</span>
          <span style={{ color: distToLiq < 500 ? '#f03f45' : '#3dd68c' }}>
            {liq > 0 ? `$${Math.abs(distToLiq).toFixed(0)} (${((Math.abs(distToLiq)/current)*100).toFixed(1)}%)` : 'N/A'}
          </span>
        </div>
        <div className={styles.detail}>
          <span>Liq. Price</span>
          <span style={{ color: '#f03f45' }}>{liq > 0 ? `$${liq.toFixed(2)}` : 'N/A'}</span>
        </div>
        <div className={styles.detail}>
          <span>Leverage</span>
          <span>{leverage}×</span>
        </div>
      </div>
    </div>
  )
}
