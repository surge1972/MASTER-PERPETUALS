import { useState, useEffect } from 'react'
import styles from './LeaderboardPage.module.css'

const PERIODS = ['24h','7d','30d','All Time']
const TABS    = ['PnL','Volume','ROI']

function Crown({ rank }) {
  if (rank === 1) return <span title="1st Place">{'\uD83D\uDC51'}</span>
  if (rank === 2) return <span title="2nd Place">{'\uD83E\uDD48'}</span>
  if (rank === 3) return <span title="3rd Place">{'\uD83E\uDD49'}</span>
  return null
}

function mockLeaderboard() {
  const names = [
    '0x4f3a...8c1d','0x7b2e...3f91','0xa1c9...5e44',
    '0x2d8f...7a11','0x9e63...1b72','0x5f4c...8d33',
    '0x1a7b...9c55','0x8e2d...4f66','0x3c1a...7b77',
    '0x6d4e...2a88','0x0f9b...5c99','0x4a2c...8e11',
    '0x7f5d...1b22','0xb3e8...9c33','0x2a6f...4d44',
    '0x5c9b...7e55','0x8a1e...3f66','0xd4c2...6a77',
    '0x1f8d...9b88','0x3e5a...2c99',
  ]
  return names.map((addr, i) => ({
    rank:   i + 1,
    address:addr,
    pnl:    (Math.random() * 500000 - 50000),
    volume: Math.random() * 10000000,
    roi:    (Math.random() * 300 - 20),
    trades: Math.floor(Math.random() * 1000) + 10,
    winRate:Math.random() * 40 + 50,
  }))
}

export default function LeaderboardPage({ walletAddr, onClose }) {
  const [period,  setPeriod]  = useState('24h')
  const [tab,     setTab]     = useState('PnL')
  const [data,    setData]    = useState([])
  const [loading, setLoading] = useState(true)
  const [myRank,  setMyRank]  = useState(null)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/leaderboard?period=${period}&metric=${tab.toLowerCase()}`)
      .then(r => r.json())
      .then(d => {
        setData(d.leaders || mockLeaderboard())
        setMyRank(d.myRank || null)
      })
      .catch(() => {
        setData(mockLeaderboard())
      })
      .finally(() => setLoading(false))
  }, [period, tab])

  const fmtPnl = n => {
    const abs = Math.abs(n)
    const str = abs >= 1000 ? `$${(abs/1000).toFixed(1)}K` : `$${abs.toFixed(0)}`
    return n >= 0 ? `+${str}` : `-${str}`
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.page} onClick={e => e.stopPropagation()}>
        <div className={styles.pageHeader}>
          <div>
            <div className={styles.pageTitle}>Leaderboard</div>
            <div className={styles.pageSubtitle}>Top traders ranked by performance</div>
          </div>
          <div className={styles.headerRight}>
            {myRank && (
              <div className={styles.myRankBadge}>
                Your Rank: <strong>#{myRank}</strong>
              </div>
            )}
            <button className={styles.closeBtn} onClick={onClose}>{'\u2715'}</button>
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.tabs}>
            {TABS.map(t => (
              <button key={t} className={`${styles.tab} ${tab===t?styles.tabActive:''}`}
                onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <div className={styles.periods}>
            {PERIODS.map(p => (
              <button key={p} className={`${styles.period} ${period===p?styles.periodActive:''}`}
                onClick={() => setPeriod(p)}>{p}</button>
            ))}
          </div>
        </div>

        {/* Top 3 podium */}
        {!loading && data.length >= 3 && (
          <div className={styles.podium}>
            {[data[1], data[0], data[2]].map((trader, i) => {
              const positions = [2, 1, 3]
              const rank = positions[i]
              return (
                <div key={rank} className={`${styles.podiumItem} ${rank===1?styles.podiumFirst:''}`}>
                  <Crown rank={rank} />
                  <div className={styles.podiumAddr}>{trader.address}</div>
                  <div className={`${styles.podiumVal} ${trader.pnl>=0?styles.green:styles.red}`}>
                    {tab==='PnL' ? fmtPnl(trader.pnl) :
                     tab==='Volume' ? `$${(trader.volume/1000).toFixed(0)}K` :
                     `${trader.roi.toFixed(1)}%`}
                  </div>
                  <div className={styles.podiumRank}>#{rank}</div>
                </div>
              )
            })}
          </div>
        )}

        {/* Table */}
        <div className={styles.tableWrap}>
          <div className={styles.thead}>
            <span>#</span>
            <span>Trader</span>
            <span>{tab}</span>
            <span>Volume</span>
            <span>Trades</span>
            <span>Win Rate</span>
          </div>
          {loading ? (
            <div className={styles.loading}>Loading rankings...</div>
          ) : (
            data.map(trader => (
              <div
                key={trader.rank}
                className={`${styles.row} ${trader.address.includes(walletAddr?.slice(2,6)||'XXXXX')?styles.myRow:''}`}
              >
                <span className={styles.rank}>
                  {trader.rank <= 3
                    ? <Crown rank={trader.rank} />
                    : `#${trader.rank}`}
                </span>
                <span className={styles.addr}>{trader.address}</span>
                <span className={`${styles.metric} ${
                  tab==='ROI'
                    ? trader.roi>=0?styles.green:styles.red
                    : trader.pnl>=0?styles.green:styles.red
                }`}>
                  {tab==='PnL'    ? fmtPnl(trader.pnl) :
                   tab==='Volume' ? `$${(trader.volume/1000).toFixed(0)}K` :
                   `${trader.roi.toFixed(1)}%`}
                </span>
                <span className={styles.vol}>${(trader.volume/1000).toFixed(0)}K</span>
                <span>{trader.trades}</span>
                <span className={trader.winRate>=50?styles.green:styles.red}>
                  {trader.winRate.toFixed(0)}%
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
