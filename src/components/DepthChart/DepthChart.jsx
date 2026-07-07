import { useMemo } from 'react'
import styles from './DepthChart.module.css'

export default function DepthChart({ orderbook, markPrice }) {
  const { askPoints, bidPoints, askFill, bidFill,
          minPrice, maxPrice, maxVol, midX } = useMemo(() => {
    const W = 560, H = 160, PAD = 40

    const asks = (orderbook?.asks || []).slice(0, 40)
    const bids = (orderbook?.bids || []).slice(0, 40)

    if (!asks.length && !bids.length) return {
      askPoints:'', bidPoints:'', askFill:'', bidFill:'',
      minPrice:0, maxPrice:0, maxVol:0, midX: W/2
    }

    // Cumulative volumes
    let askCum = 0, bidCum = 0
    const askData = asks.map(a => {
      askCum += (a.size || a.amount || 0)
      return { price: a.price, vol: askCum }
    })
    const bidData = [...bids].reverse().map(b => {
      bidCum += (b.size || b.amount || 0)
      return { price: b.price, vol: bidCum }
    }).reverse()

    const allPrices = [...askData, ...bidData].map(d => d.price)
    const minPrice  = Math.min(...allPrices) * 0.999
    const maxPrice  = Math.max(...allPrices) * 1.001
    const maxVol    = Math.max(askCum, bidCum) * 1.1 || 1
    const mid       = markPrice || (minPrice + maxPrice) / 2

    const toX = p => PAD + ((p - minPrice) / (maxPrice - minPrice)) * (W - PAD*2)
    const toY = v => (H - PAD) - (v / maxVol) * (H - PAD*2)
    const midX = toX(mid)

    // Ask area (right of mid, going up-right)
    const askPts = askData.map(d => `${toX(d.price)},${toY(d.vol)}`).join(' ')
    const askFill = `${midX},${H-PAD} ${askPts} ${toX(askData[askData.length-1]?.price||mid)},${H-PAD}`

    // Bid area (left of mid, going up-left)
    const bidPts  = bidData.map(d => `${toX(d.price)},${toY(d.vol)}`).join(' ')
    const bidFill = `${toX(bidData[0]?.price||mid)},${H-PAD} ${bidPts} ${midX},${H-PAD}`

    return { askPoints:askPts, bidPoints:bidPts, askFill, bidFill,
             minPrice, maxPrice, maxVol, midX }
  }, [orderbook, markPrice])

  const W = 560, H = 160, PAD = 40

  const fmtP = n => {
    if (!n) return ''
    if (n >= 1000) return `$${(n/1000).toFixed(0)}K`
    return `$${n.toFixed(0)}`
  }

  return (
    <div className={styles.wrap}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className={styles.svg}
      >
        {/* Bid area */}
        {bidFill && (
          <polygon
            points={bidFill}
            fill="rgba(61,214,140,0.15)"
            stroke="none"
          />
        )}
        {/* Ask area */}
        {askFill && (
          <polygon
            points={askFill}
            fill="rgba(240,63,69,0.15)"
            stroke="none"
          />
        )}
        {/* Bid line */}
        {bidPoints && (
          <polyline
            points={bidPoints}
            fill="none"
            stroke="#3dd68c"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        )}
        {/* Ask line */}
        {askPoints && (
          <polyline
            points={askPoints}
            fill="none"
            stroke="#f03f45"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        )}
        {/* Mid price line */}
        {midX > 0 && (
          <line
            x1={midX} y1={PAD}
            x2={midX} y2={H-PAD}
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="1"
            strokeDasharray="3,3"
          />
        )}
        {/* Price labels */}
        <text x={PAD} y={H-8} fontSize="10" fill="rgba(255,255,255,0.4)"
          textAnchor="start">{fmtP(minPrice)}</text>
        <text x={W-PAD} y={H-8} fontSize="10" fill="rgba(255,255,255,0.4)"
          textAnchor="end">{fmtP(maxPrice)}</text>
        {markPrice && (
          <text x={midX} y={H-8} fontSize="10" fill="rgba(255,255,255,0.6)"
            textAnchor="middle">{fmtP(markPrice)}</text>
        )}
      </svg>
    </div>
  )
}
