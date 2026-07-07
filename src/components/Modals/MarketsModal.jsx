import { useState, useEffect } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import styles from './Modal.module.css'

const MARKET_ICONS = {
  BTC: { icon: '\u20BF', color: '#F7931A' },
  ETH: { icon: '\u039E', color: '#627EEA' },
  SOL: { icon: '\u25CE', color: '#9945FF' },
  BNB: { icon: '\u25C8', color: '#F3BA2F' },
  XRP: { icon: '\u2715', color: '#346AA9' },
}

function fmtVol(n) {
  if (!n) return '\u2014'
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B'
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(0) + 'M'
  return '$' + n.toFixed(0)
}

function fmtPrice(p) {
  if (!p) return '\u2014'
  if (p >= 1) return '$' + p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return '$' + p.toFixed(4)
}

export default function MarketsModal({ onClose, onSelect }) {
  const { t } = useTranslation()
  const [markets, setMarkets] = useState([])
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('volume')

  useEffect(() => {
    async function fetchMarkets() {
      try {
        const r = await fetch('/api/markets')
        const d = await r.json()
        setMarkets(Array.isArray(d) ? d : d.markets || [])
      } catch {
        setMarkets([])
      }
    }
    fetchMarkets()
    const t = setInterval(fetchMarkets, 10000)
    return () => clearInterval(t)
  }, [])

  const filtered = markets
    .filter(m => m.pair?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'volume') return (b.volume24h || 0) - (a.volume24h || 0)
      if (sortBy === 'change') return Math.abs(b.changePercent24h || 0) - Math.abs(a.changePercent24h || 0)
      if (sortBy === 'oi') return (b.openInterest || 0) - (a.openInterest || 0)
      return 0
    })

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <span>{t('markets')}</span>
          <button onClick={onClose}>{'\u2715'}</button>
        </div>

        <div className={styles.searchWrap}>
          <input
            className={styles.search}
            placeholder={t('search_markets')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
        </div>

        <div className={styles.sortRow}>
          {['volume', 'change', 'oi'].map(s => (
            <button
              key={s}
              className={`${styles.sortBtn} ${sortBy === s ? styles.sortActive : ''}`}
              onClick={() => setSortBy(s)}
            >
              {s === 'volume' ? '24h Vol' : s === 'change' ? 'Change' : 'Open Int'}
            </button>
          ))}
        </div>

        <div className={styles.marketHeader}>
          <span>Market</span>
          <span>Price</span>
          <span>24h</span>
          <span>Volume</span>
          <span>OI</span>
        </div>

        <div className={styles.list}>
          {filtered.map(m => {
            const base = (m.baseAsset || m.pair?.split('-')[0] || '?')
            const meta = MARKET_ICONS[base] || { icon: base[0], color: '#8a8f98' }
            const chg = m.changePercent24h || 0
            const pos = chg >= 0

            return (
              <div
                key={m.pair}
                className={styles.marketRow}
                onClick={() => { onSelect(m.pair); onClose() }}
              >
                <div className={styles.marketName}>
                  <div
                    className={styles.marketIcon}
                    style={{ background: meta.color + '22', color: meta.color }}
                  >
                    {meta.icon}
                  </div>
                  <div>
                    <div className={styles.pairName}>{base} / USD</div>
                    <div className={styles.pairType}>Perpetual</div>
                  </div>
                </div>
                <span className={styles.marketPrice}>{fmtPrice(m.markPrice || m.lastPrice)}</span>
                <span className={pos ? styles.green : styles.red}>
                  {pos ? '+' : ''}{chg.toFixed(2)}%
                </span>
                <span className={styles.muted}>{fmtVol(m.volume24h)}</span>
                <span className={styles.muted}>{fmtVol(m.openInterest)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
