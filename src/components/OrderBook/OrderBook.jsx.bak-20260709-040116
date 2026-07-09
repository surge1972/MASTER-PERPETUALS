import { useState, useMemo } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import styles from './OrderBook.module.css'

function fmt(n) {
  if (!n && n !== 0) return '—'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + 'M'
  if (n >= 1_000)     return (n / 1_000).toFixed(2) + 'K'
  return n.toFixed(2)
}
function fmtPrice(n) {
  if (!n && n !== 0) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

const IconBoth = () => (
  <svg width="18" height="18" viewBox="0 0 18 18">
    <rect x="2" y="2"  width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="10" y="2" width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="2" y="5"  width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="10" y="5" width="4" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="2" y="9"  width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="10" y="9" width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="2" y="12" width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="10" y="12" width="4" height="2" fill="#3dd68c" rx="0.5"/>
  </svg>
)
const IconBids = () => (
  <svg width="18" height="18" viewBox="0 0 18 18">
    <rect x="2" y="2"  width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="10" y="2" width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="2" y="5"  width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="10" y="5" width="4" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="2" y="9"  width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="10" y="9" width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="2" y="12" width="6" height="2" fill="#3dd68c" rx="0.5"/>
    <rect x="10" y="12" width="4" height="2" fill="#3dd68c" rx="0.5"/>
  </svg>
)
const IconAsks = () => (
  <svg width="18" height="18" viewBox="0 0 18 18">
    <rect x="2" y="2"  width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="10" y="2" width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="2" y="5"  width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="10" y="5" width="4" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="2" y="9"  width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="10" y="9" width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="2" y="12" width="6" height="2" fill="#f03f45" rx="0.5"/>
    <rect x="10" y="12" width="4" height="2" fill="#f03f45" rx="0.5"/>
  </svg>
)

function BookRow({ price, size, total, maxTotal, side }) {
  const depthPct = maxTotal > 0 ? (total / maxTotal) * 100 : 0
  return (
    <div className={styles.row}>
      <span className={side === 'ask' ? styles.askPrice : styles.bidPrice}>
        {fmtPrice(price)}
      </span>
      <span className={styles.sizeCell}>{fmt(size)}</span>
      <span className={styles.totalCell}>
        <span className={styles.totalText}>{fmt(total)}</span>
        <span
          className={side === 'ask' ? styles.depthAsk : styles.depthBid}
          style={{ width: Math.min(depthPct, 100) + '%' }}
        />
      </span>
    </div>
  )
}

const GROUP_OPTIONS = [0.1, 0.5, 1, 5, 10, 50, 100]
const UNIT_OPTIONS  = ['USDT', 'BTC', 'ETH']

export default function OrderBook({ orderbook, recentTrades, markPrice }) {
  const { t } = useTranslation()
  const [tab,          setTab]          = useState('book')
  const [mode,         setMode]         = useState('both')
  const [group,        setGroup]        = useState(10)
  const [unit,         setUnit]         = useState('USDT')
  const [showGroupMenu,setShowGroupMenu]= useState(false)
  const [showUnitMenu, setShowUnitMenu] = useState(false)
  const [groupMenuPos, setGroupMenuPos] = useState({ top: 0, left: 0 })
  const [unitMenuPos,  setUnitMenuPos]  = useState({ top: 0, left: 0 })
  const [hideOthers,   setHideOthers]   = useState(false)

  const rowsPerSide = mode === 'both' ? 18 : 36

  const asks = useMemo(() => {
    let cum = 0
    return (orderbook.asks || []).slice(0, rowsPerSide).map(a => {
      const size = (a.size || a.amount || 0) * (unit === 'USDT' && markPrice ? markPrice : 1)
      cum += size
      return { price: a.price, size, cum }
    })
  }, [orderbook.asks, rowsPerSide, unit, markPrice])

  const bids = useMemo(() => {
    let cum = 0
    return (orderbook.bids || []).slice(0, rowsPerSide).map(b => {
      const size = (b.size || b.amount || 0) * (unit === 'USDT' && markPrice ? markPrice : 1)
      cum += size
      return { price: b.price, size, cum }
    })
  }, [orderbook.bids, rowsPerSide, unit, markPrice])

  // Mock orderbook if no WS data yet
  const basePrice = markPrice || 77000
  const mockAsks = useMemo(() => {
    let cum = 0
    return Array.from({ length: 20 }, (_, i) => {
      const size = (Math.random() * 2 + 0.01) * basePrice
      cum += size
      return { price: basePrice + (i + 1) * group, size, cum }
    })
  }, [basePrice, group])

  const mockBids = useMemo(() => {
    let cum = 0
    return Array.from({ length: 20 }, (_, i) => {
      const size = (Math.random() * 2 + 0.01) * basePrice
      cum += size
      return { price: basePrice - (i + 1) * group, size, cum }
    })
  }, [basePrice, group])

  const displayAsks = asks.length > 0 ? asks : mockAsks
  const displayBids = bids.length > 0 ? bids : mockBids

  const maxCum   = Math.max(displayAsks[displayAsks.length-1]?.cum || 1, displayBids[displayBids.length-1]?.cum || 1)
  const spread   = displayAsks[0] && displayBids[0] ? (displayAsks[0].price - displayBids[0].price).toFixed(1) : null
  const oracle   = markPrice ? (markPrice * 1.0002).toFixed(1) : null

  // Mock trades if no WS data yet
  const trades = recentTrades.length > 0
    ? recentTrades.slice(0, 50)
    : Array.from({ length: 40 }, (_, i) => ({
        price:     (markPrice || 77000) + (Math.random() - 0.5) * 80,
        size:      Math.random() * 400000 + 10000,
        side:      Math.random() > 0.5 ? 'buy' : 'sell',
        timestamp: Date.now() - i * 2500,
      }))

  return (
    <div className={styles.wrap}>

      {/* Top bar — icons + dropdowns */}
      <div className={styles.topBar}>
        <div className={styles.iconGroup}>
          <button className={`${styles.iconBtn} ${mode==='both'?styles.iconActive:''}`}
            onClick={() => setMode('both')} title="Both">
            <IconBoth />
          </button>
          <button className={`${styles.iconBtn} ${mode==='bids'?styles.iconActive:''}`}
            onClick={() => setMode('bids')} title="Bids only">
            <IconBids />
          </button>
          <button className={`${styles.iconBtn} ${mode==='asks'?styles.iconActive:''}`}
            onClick={() => setMode('asks')} title="Asks only">
            <IconAsks />
          </button>
        </div>
        <div className={styles.selectors}>
          <div className={styles.selWrap}>
            <button className={styles.sel}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                setGroupMenuPos({ top: r.bottom + 4, left: r.left })
                setShowGroupMenu(m=>!m)
                setShowUnitMenu(false)
              }}>
              {group} <span className={styles.arr}>∨</span>
            </button>
            {showGroupMenu && (
              <div className={styles.menu} style={{ top: groupMenuPos.top, left: groupMenuPos.left }}>
                {GROUP_OPTIONS.map(g => (
                  <div key={g}
                    className={`${styles.opt} ${group===g?styles.optActive:''}`}
                    onClick={() => { setGroup(g); setShowGroupMenu(false) }}>
                    {g}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className={styles.selWrap}>
            <button className={styles.sel}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                setUnitMenuPos({ top: r.bottom + 4, left: r.left })
                setShowUnitMenu(m=>!m)
                setShowGroupMenu(false)
              }}>
              {unit} <span className={styles.arr}>∨</span>
            </button>
            {showUnitMenu && (
              <div className={styles.menu} style={{ top: unitMenuPos.top, left: unitMenuPos.left }}>
                {UNIT_OPTIONS.map(u => (
                  <div key={u}
                    className={`${styles.opt} ${unit===u?styles.optActive:''}`}
                    onClick={() => { setUnit(u); setShowUnitMenu(false) }}>
                    {u}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tab row */}
      <div className={styles.tabRow}>
        <button
          className={`${styles.tabBtn} ${tab==='book'?styles.tabActive:''}`}
          onClick={() => setTab('book')}>
          {t('order_book')}
        </button>
        <button
          className={`${styles.tabBtn} ${tab==='trades'?styles.tabActive:''}`}
          onClick={() => setTab('trades')}>
          {t('trades')}
        </button>
      </div>

      {/* ── TRADES PANEL ───────────────────────────── */}
      {tab === 'trades' && (
        <div className={styles.tradesWrap}>
          <div className={styles.colHead}>
            <span>{t('price')} (USDT)</span>
            <span>{t('size')} (USDT)</span>
            <span>{t('time')}</span>
          </div>
          <div className={styles.tradesList}>
            {trades.map((t, i) => (
              <div key={i} className={styles.tradeRow}>
                <span className={t.side==='buy' ? styles.bidPrice : styles.askPrice}>
                  {fmtPrice(t.price)}
                </span>
                <span className={styles.sizeCell}>{fmt(t.size)}</span>
                <span className={styles.tradeTime}>
                  {new Date(t.timestamp || Date.now()).toLocaleTimeString('en-US',{
                    hour12:false, hour:'2-digit', minute:'2-digit', second:'2-digit'
                  })}
                  <span className={styles.tradeLink}> 🔗</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ORDERBOOK PANEL ────────────────────────── */}
      {tab === 'book' && (
        <>
          <div className={styles.colHead}>
            <span>{t('price')} ({unit})</span>
            <span>{t('size')} ({unit})</span>
            <span>Total ({unit})</span>
          </div>

          <div className={styles.bookBody}>

            {/* ASKS */}
            {(mode === 'both' || mode === 'asks') && (
              <div className={styles.asksSide}>
                {[...displayAsks].reverse().map((a, i) => (
                  <BookRow key={i} price={a.price} size={a.size}
                    total={a.cum} maxTotal={maxCum} side="ask" />
                ))}
              </div>
            )}

            {/* SPREAD */}
            {mode === 'both' && (
              <div className={styles.spreadRow}>
                <span className={styles.spreadMark}>{fmtPrice(markPrice)}</span>
                {oracle && <span className={styles.spreadOracle}>{oracle}</span>}
                {spread && <span className={styles.spreadVal}>{t('spread')} {spread}</span>}
              </div>
            )}

            {/* MARK ROW for single-side modes */}
            {mode !== 'both' && markPrice && (
              <div className={styles.spreadRow}>
                <span className={styles.spreadMark}>{fmtPrice(markPrice)}</span>
                {oracle && <span className={styles.spreadOracle}>{oracle}</span>}
              </div>
            )}

            {/* BIDS */}
            {(mode === 'both' || mode === 'bids') && (
              <div className={styles.bidsSide}>
                {displayBids.map((b, i) => (
                  <BookRow key={i} price={b.price} size={b.size}
                    total={b.cum} maxTotal={maxCum} side="bid" />
                ))}
              </div>
            )}

          </div>
        </>
      )}

      {/* Bottom bar */}
      <div className={styles.bottomBar}>
        <span className={styles.allInstr}>
          {t('all_instruments')} <span className={styles.arr}>∨</span>
        </span>
        <label className={styles.hideLabel}>
          <input type="checkbox" checked={hideOthers}
            onChange={e => setHideOthers(e.target.checked)} />
          {t('hide_other_symbols')}
        </label>
      </div>

    </div>
  )
}
