import { useMemo, useState } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  CartesianGrid, ReferenceLine, ResponsiveContainer
} from 'recharts'
import styles from './DepthChartRecharts.module.css'

function fmt(n) {
  if (!n) return '—'
  if (n >= 1_000_000) return `$${(n/1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `$${(n/1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const p = payload[0]?.payload
  return (
    <div style={{
      background: '#141920', border: '1px solid #1e2329',
      borderRadius: 6, padding: '8px 12px', fontSize: 12,
    }}>
      <div style={{ color: '#8a8f98', marginBottom: 4 }}>
        Price: <strong style={{ color: '#fff' }}>${label?.toLocaleString()}</strong>
      </div>
      {p?.bidVol > 0 && (
        <div style={{ color: '#3dd68c' }}>
          Bids: {fmt(p.bidVol)}
        </div>
      )}
      {p?.askVol > 0 && (
        <div style={{ color: '#f03f45' }}>
          Asks: {fmt(p.askVol)}
        </div>
      )}
    </div>
  )
}

export default function DepthChartRecharts({ orderbook, markPrice }) {
  const [zoom, setZoom] = useState(100) // % of data to show

  const { chartData, midPrice } = useMemo(() => {
    const bids = (orderbook?.bids || []).slice(0, 50)
    const asks = (orderbook?.asks || []).slice(0, 50)

    if (!bids.length && !asks.length) {
      // Generate mock data
      const base = markPrice || 68000
      const mockData = []
      let bidCum = 0, askCum = 0
      for (let i = 25; i >= 1; i--) {
        bidCum += Math.random() * 50000 + 5000
        mockData.push({ price: base - i*10, bidVol: bidCum, askVol: 0 })
      }
      for (let i = 1; i <= 25; i++) {
        askCum += Math.random() * 50000 + 5000
        mockData.push({ price: base + i*10, bidVol: 0, askVol: askCum })
      }
      return { chartData: mockData, midPrice: base }
    }

    let bidCum = 0, askCum = 0
    const bidData = [...bids].reverse().map(b => {
      bidCum += (b.size || b.amount || 0) * (b.price || markPrice || 68000)
      return { price: b.price, bidVol: bidCum, askVol: 0 }
    }).reverse()

    const askData = asks.map(a => {
      askCum += (a.size || a.amount || 0) * (a.price || markPrice || 68000)
      return { price: a.price, bidVol: 0, askVol: askCum }
    })

    const mid = markPrice || (bids[0]?.price + asks[0]?.price) / 2

    // Zoom: keep only zoom% of data around mid
    const allData = [...bidData, ...askData]
    const sliceCount = Math.round(allData.length * zoom / 100)
    const midIdx = bidData.length
    const half = Math.round(sliceCount / 2)
    const start = Math.max(0, midIdx - half)
    const end   = Math.min(allData.length, midIdx + half)
    const sliced = allData.slice(start, end)

    return {
      chartData: sliced,
      midPrice:  mid,
    }
  }, [orderbook, markPrice, zoom])

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <span className={styles.label}>Depth Chart</span>
        <div className={styles.zoomBtns}>
          {[25, 50, 100].map(z => (
            <button
              key={z}
              className={`${styles.zoomBtn} ${zoom===z?styles.zoomActive:''}`}
              onClick={() => setZoom(z)}
            >{z}%</button>
          ))}
        </div>
        <div className={styles.legend}>
          <span className={styles.legendBid}>■ Bids</span>
          <span className={styles.legendAsk}>■ Asks</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height="85%">
        <AreaChart
          data={chartData}
          margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(30,35,41,0.8)"
            vertical={false}
          />
          <XAxis
            dataKey="price"
            tick={{ fill: '#8a8f98', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `$${(v/1000).toFixed(1)}K`}
          />
          <YAxis
            tick={{ fill: '#8a8f98', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => fmt(v)}
            width={52}
          />
          <Tooltip content={<CustomTooltip />} />

          {/* Mid price reference line */}
          {midPrice && (
            <ReferenceLine
              x={midPrice}
              stroke="rgba(255,255,255,0.3)"
              strokeDasharray="4 4"
              label={{
                value: `$${midPrice.toLocaleString()}`,
                fill: 'rgba(255,255,255,0.5)',
                fontSize: 10,
                position: 'top',
              }}
            />
          )}

          <Area
            type="stepAfter"
            dataKey="bidVol"
            stroke="#3dd68c"
            strokeWidth={1.5}
            fill="rgba(61,214,140,0.12)"
            dot={false}
            activeDot={{ r: 3, fill: '#3dd68c' }}
            isAnimationActive={false}
          />
          <Area
            type="stepBefore"
            dataKey="askVol"
            stroke="#f03f45"
            strokeWidth={1.5}
            fill="rgba(240,63,69,0.12)"
            dot={false}
            activeDot={{ r: 3, fill: '#f03f45' }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
