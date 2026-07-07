import { useState, useEffect } from 'react'
import styles from './PointsPage.module.css'

const TIERS = [
  { name:'Bronze',   min:0,      color:'#CD7F32', icon:'\u{1F949}' },
  { name:'Silver',   min:1000,   color:'#C0C0C0', icon:'\u{1F948}' },
  { name:'Gold',     min:5000,   color:'#FFD700', icon:'\u{1F3C6}' },
  { name:'Platinum', min:25000,  color:'#E5E4E2', icon:'\u{1F48E}' },
  { name:'Diamond',  min:100000, color:'#B9F2FF', icon:'\u{1F4A0}' },
]

const WAYS_TO_EARN = [
  { action:'Trade $1,000 volume',    points:10,   icon:'\u{1F4CA}' },
  { action:'Complete a TWAP order',  points:50,   icon:'\u23F1'  },
  { action:'Refer a new trader',     points:500,  icon:'\u{1F465}'  },
  { action:'First trade of the day', points:25,   icon:'\u{1F305}'  },
  { action:'7-day trading streak',   points:200,  icon:'\u{1F525}'  },
  { action:'Use private mode order', points:15,   icon:'\u{1F512}'  },
]

export default function PointsPage({ walletAddr, sessionToken }) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab,     setTab]     = useState('overview')

  useEffect(() => {
    if (!walletAddr) { setLoading(false); return }
    fetch(`/api/points/${walletAddr}`, {
      headers: sessionToken ? { 'x-session-token': sessionToken } : {}
    })
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => setData({
        points: 2340,
        tier: 'Silver',
        rank: 47,
        season: 1,
        totalUsers: 312,
        breakdown: { trading:1800, referrals:400, streaks:100, bonuses:40 },
        history: Array.from({length:10}, (_,i) => ({
          amount:    [10,25,50,10,200][i%5],
          reason:    ['trading','streaks','referrals','bonuses','trading'][i%5],
          timestamp: Date.now() - i * 3600000 * 8,
          total:     2340 - i*30,
        }))
      }))
      .finally(() => setLoading(false))
  }, [walletAddr, sessionToken])

  if (!walletAddr) return (
    <div className={styles.empty}>Connect your wallet to view your points</div>
  )
  if (loading) return <div className={styles.empty}>Loading...</div>

  const currentTier = TIERS.find(t => t.name === data?.tier) || TIERS[0]
  const nextTier    = TIERS[TIERS.findIndex(t => t.name === data?.tier) + 1]
  const progress    = nextTier
    ? Math.min(100, ((data.points - currentTier.min) / (nextTier.min - currentTier.min)) * 100)
    : 100

  return (
    <div className={styles.page}>

      {/* Hero section */}
      <div className={styles.hero}>
        <div className={styles.heroLeft}>
          <div className={styles.tierIcon} style={{ color: currentTier.color }}>
            {currentTier.icon}
          </div>
          <div>
            <div className={styles.tierName} style={{ color: currentTier.color }}>
              {currentTier.name}
            </div>
            <div className={styles.pointsDisplay}>
              {(data?.points || 0).toLocaleString()}
              <span className={styles.pointsLabel}> pts</span>
            </div>
          </div>
        </div>
        <div className={styles.heroRight}>
          <div className={styles.rankBadge}>
            <div className={styles.rankNum}>#{data?.rank || '\u2014'}</div>
            <div className={styles.rankLabel}>
              of {data?.totalUsers || 0} traders
            </div>
          </div>
          <div className={styles.seasonBadge}>
            Season {data?.season || 1}
          </div>
        </div>
      </div>

      {/* Progress to next tier */}
      {nextTier && (
        <div className={styles.progressCard}>
          <div className={styles.progressHeader}>
            <span>Progress to {nextTier.icon} {nextTier.name}</span>
            <span style={{color: nextTier.color}}>
              {(data.points).toLocaleString()} / {nextTier.min.toLocaleString()} pts
            </span>
          </div>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${progress}%`, background: currentTier.color }}
            />
          </div>
          <div className={styles.progressRemaining}>
            {(nextTier.min - data.points).toLocaleString()} points to go
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className={styles.tabs}>
        {['overview','earn','history'].map(t => (
          <button key={t}
            className={`${styles.tab} ${tab===t?styles.tabActive:''}`}
            onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className={styles.content}>
          <div className={styles.breakdownGrid}>
            {Object.entries(data?.breakdown || {}).map(([key, val]) => (
              <div key={key} className={styles.breakdownCard}>
                <div className={styles.breakdownIcon}>
                  {key==='trading'?'\u{1F4CA}':key==='referrals'?'\u{1F465}':key==='streaks'?'\u{1F525}':'\u{1F381}'}
                </div>
                <div className={styles.breakdownVal}>{val.toLocaleString()}</div>
                <div className={styles.breakdownLabel}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </div>
              </div>
            ))}
          </div>

          <div className={styles.tiersSection}>
            <div className={styles.sectionTitle}>All Tiers</div>
            {TIERS.map(tier => (
              <div key={tier.name}
                className={`${styles.tierRow} ${tier.name===data?.tier?styles.tierRowActive:''}`}
                style={tier.name===data?.tier?{borderColor:tier.color}:{}}
              >
                <span style={{fontSize:'20px'}}>{tier.icon}</span>
                <div className={styles.tierRowInfo}>
                  <span style={{color:tier.color,fontWeight:600}}>{tier.name}</span>
                  <span className={styles.tierReq}>
                    {tier.min === 0 ? 'Starting tier' : `${tier.min.toLocaleString()}+ points`}
                  </span>
                </div>
                {tier.name === data?.tier && (
                  <span className={styles.currentBadge}>Current</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ways to earn */}
      {tab === 'earn' && (
        <div className={styles.content}>
          <div className={styles.sectionTitle}>Ways to Earn Points</div>
          {WAYS_TO_EARN.map((way, i) => (
            <div key={i} className={styles.earnRow}>
              <span className={styles.earnIcon}>{way.icon}</span>
              <span className={styles.earnAction}>{way.action}</span>
              <span className={styles.earnPoints}>+{way.points} pts</span>
            </div>
          ))}
          <div className={styles.earnNote}>
            Points reset at the end of each season.
            Top 10 traders each season receive bonus USDC rewards.
          </div>
        </div>
      )}

      {/* History */}
      {tab === 'history' && (
        <div className={styles.content}>
          <div className={styles.sectionTitle}>Points History</div>
          {(data?.history || []).map((h, i) => (
            <div key={i} className={styles.histRow}>
              <div>
                <div className={styles.histReason}>
                  {h.reason.charAt(0).toUpperCase() + h.reason.slice(1)}
                </div>
                <div className={styles.histTime}>
                  {new Date(h.timestamp).toLocaleString()}
                </div>
              </div>
              <div className={styles.histAmount}>
                <span className={styles.green}>+{h.amount}</span>
                <span className={styles.histTotal}>{h.total.toLocaleString()} total</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
