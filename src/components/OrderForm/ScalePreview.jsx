import { useMemo, useState } from 'react'
import styles from './ScalePreview.module.css'

/**
 * Deterministic scale preview — MUST match backend logic exactly.
 * Backend: baseSizePerLevel = Math.floor((totalSize / levels) * 1e8) / 1e8
 *          last child absorbs remainder
 */
function generateScalePreview(startPrice, endPrice, levels, totalSize) {
  if (!startPrice || !endPrice || !levels || !totalSize) return null
  if (startPrice <= 0 || endPrice <= 0 || levels < 2 || levels > 100 || totalSize <= 0) return null
  if (startPrice === endPrice) return null

  const step = (endPrice - startPrice) / (levels - 1)
  const baseSize = Math.floor((totalSize / levels) * 1e8) / 1e8
  let allocated = 0
  const rows = []

  for (let i = 0; i < levels; i++) {
    const price = parseFloat((startPrice + step * i).toFixed(8))
    const size = i === levels - 1
      ? parseFloat((totalSize - allocated).toFixed(8))
      : baseSize
    allocated += size
    rows.push({ level: i + 1, price, size })
  }

  return rows
}

export default function ScalePreview({ startPrice, endPrice, levels, totalSize, side }) {
  const [showCumulative, setShowCumulative] = useState(false)

  const sp = parseFloat(startPrice) || 0
  const ep = parseFloat(endPrice) || 0
  const lv = parseInt(levels) || 0
  const sz = parseFloat(totalSize) || 0

  const rows = useMemo(
    () => generateScalePreview(sp, ep, lv, sz),
    [sp, ep, lv, sz]
  )

  if (!rows) return null

  const totalActual = rows.reduce((s, r) => s + r.size, 0)
  const isBuy = side === 'buy'
  let cumulative = 0

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>Scale Ladder Preview</span>
        <label className={styles.cumToggle}>
          <input
            type="checkbox"
            checked={showCumulative}
            onChange={e => setShowCumulative(e.target.checked)}
          />
          <span>Cumulative</span>
        </label>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Price</th>
              <th>Size</th>
              {showCumulative && <th>Cumul.</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              cumulative += row.size
              const isFirst = idx === 0
              const isLast = idx === rows.length - 1
              const pct = rows.length > 1 ? idx / (rows.length - 1) : 0
              const opacity = 0.08 + pct * 0.18

              return (
                <tr
                  key={row.level}
                  className={`${isFirst || isLast ? styles.highlight : ''}`}
                  style={{
                    background: isBuy
                      ? `rgba(61, 214, 140, ${opacity})`
                      : `rgba(234, 57, 67, ${opacity})`
                  }}
                >
                  <td className={styles.levelCell}>{row.level}</td>
                  <td className={styles.priceCell}>
                    {row.price < 1 ? row.price.toFixed(6)
                      : row.price < 100 ? row.price.toFixed(4)
                      : row.price < 10000 ? row.price.toFixed(2)
                      : row.price.toFixed(0)}
                  </td>
                  <td className={styles.sizeCell}>{row.size.toFixed(6)}</td>
                  {showCumulative && (
                    <td className={styles.sizeCell}>{cumulative.toFixed(6)}</td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.summary}>
        <span>{rows.length} orders</span>
        <span className={styles.dot} />
        <span>Total: {totalActual.toFixed(6)}</span>
        <span className={styles.dot} />
        <span>
          {sp < ep ? 'Ascending' : 'Descending'}
          {' '}
          {sp.toFixed(0)} → {ep.toFixed(0)}
        </span>
      </div>
    </div>
  )
}
