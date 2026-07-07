import { useState, useEffect, useRef, useCallback } from 'react'
import styles from './ReferralPage.module.css'

// ── Animated counter ──────────────────────────────────────────────────────────
function AnimatedNumber({ value, prefix = '$', decimals = 2, duration = 600 }) {
  const [display, setDisplay] = useState(0)
  const startRef = useRef(null)
  const fromRef  = useRef(0)

  useEffect(() => {
    const from = fromRef.current
    const to   = value
    const start = performance.now()
    startRef.current = start

    function tick(now) {
      if (startRef.current !== start) return
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const ease = 1 - Math.pow(1 - progress, 3) // cubic ease-out
      setDisplay(from + (to - from) * ease)
      if (progress < 1) requestAnimationFrame(tick)
      else fromRef.current = to
    }
    requestAnimationFrame(tick)
  }, [value, duration])

  const formatted = display >= 1_000_000
    ? prefix + (display / 1_000_000).toFixed(decimals) + 'M'
    : display >= 1_000
    ? prefix + (display / 1_000).toFixed(decimals) + 'K'
    : prefix + display.toFixed(decimals)

  return <span>{formatted}</span>
}

// ── Tier config ───────────────────────────────────────────────────────────────
const TIERS = [
  {
    name:     'Bronze',
    badge:    '🥉',
    share:    0.15,
    sharePct: '15%',
    minVol:   0,
    maxVol:   1_000_000,
    color:    '#CD7F32',
    glow:     'rgba(205,127,50,0.15)',
    border:   'rgba(205,127,50,0.3)',
    desc:     'Start earning immediately',
  },
  {
    name:     'Silver',
    badge:    '🥈',
    share:    0.20,
    sharePct: '20%',
    minVol:   1_000_000,
    maxVol:   10_000_000,
    color:    '#C0C0C0',
    glow:     'rgba(192,192,192,0.12)',
    border:   'rgba(192,192,192,0.3)',
    desc:     '$1M referred volume',
  },
  {
    name:     'Gold',
    badge:    '🥇',
    share:    0.25,
    sharePct: '25%',
    minVol:   10_000_000,
    maxVol:   100_000_000,
    color:    '#FFD700',
    glow:     'rgba(255,215,0,0.12)',
    border:   'rgba(255,215,0,0.3)',
    desc:     '$10M referred volume',
  },
  {
    name:     'Whale',
    badge:    '🐋',
    share:    0.30,
    sharePct: '30%',
    minVol:   100_000_000,
    maxVol:   Infinity,
    color:    '#3dd68c',
    glow:     'rgba(61,214,140,0.15)',
    border:   'rgba(61,214,140,0.4)',
    desc:     '$100M referred volume',
  },
]

const COMPARISON = [
  { volume: '$10K fees/yr',   hl: 1_000,  surge15: 1_500, surge30: 3_000  },
  { volume: '$50K fees/yr',   hl: 5_000,  surge15: 7_500, surge30: 15_000 },
  { volume: '$100K fees/yr',  hl: 10_000, surge15: 15_000,surge30: 30_000 },
  { volume: '$500K fees/yr',  hl: 50_000, surge15: 75_000,surge30: 150_000},
]

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ReferralPage({ walletAddr, sessionToken }) {
  const [stats,       setStats]       = useState(null)
  const [loading,     setLoading]     = useState(false)
  const [applyCode,   setApplyCode]   = useState('')
  const [applyMsg,    setApplyMsg]    = useState(null)
  const [copied,      setCopied]      = useState(false)
  const [claiming,    setClaiming]    = useState(false)
  const [claimMsg,    setClaimMsg]    = useState(null)
  const [calcVolume,  setCalcVolume]  = useState(500_000) // $500K default
  const [calcReferrals, setCalcReferrals] = useState(5)
  const [activeTab,   setActiveTab]   = useState('overview')

  // Earnings calculator
  const avgFeeRate  = 0.00045 // 0.045% taker
  const totalFees   = calcVolume * calcReferrals * avgFeeRate
  const tierForCalc = TIERS.slice().reverse().find(t => calcVolume >= t.minVol) || TIERS[0]
  const surgeEarn   = totalFees * tierForCalc.share
  const hlEarn      = totalFees * 0.10
  const multiplier  = surgeEarn / (hlEarn || 1)

  useEffect(() => {
    if (!walletAddr) { setLoading(false); return }
    fetchStats()
  }, [walletAddr])

  async function fetchStats() {
    try {
      const r = await fetch('/api/referral/stats', {
        headers: { 'x-session-token': sessionToken }
      })
      setStats(await r.json())
    } catch {
      setStats({
        referralCode: 'SURGE1',
        referralLink: 'https://demo.surgechain.io?ref=SURGE1',
        tier: 'Bronze',
        feeShare: 0.15,
        feeSharePercent: '15%',
        refereeCount: 3,
        totalVolume: 234000,
        earnings: { total: 47.23, claimed: 20.00, pending: 27.23 },
        nextTier: { name:'Silver', requiredVolume:1_000_000, remaining:766_000 },
      })
    }
    setLoading(false)
  }

  async function generateCode() {
    try {
      const r = await fetch('/api/referral/code', {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'x-session-token':sessionToken },
        body: JSON.stringify({ userId: walletAddr })
      })
      const d = await r.json()
      if (d.code) fetchStats()
    } catch(e) { console.error(e) }
  }

  async function applyReferral() {
    if (!applyCode.trim()) return
    try {
      const r = await fetch('/api/referral/apply', {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ userId: walletAddr, code: applyCode.trim().toUpperCase() })
      })
      const d = await r.json()
      setApplyMsg(d.success
        ? { type:'success', text:`Applied! You get ${d.discountPercent} off all fees forever` }
        : { type:'error',   text:`${d.error}` })
    } catch {
      setApplyMsg({ type:'error', text:'Failed to apply code' })
    }
  }

  async function claimEarnings() {
    if ((stats?.earnings?.pending || 0) < 1) return
    setClaiming(true)
    try {
      const r = await fetch('/api/referral/claim', {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'x-session-token':sessionToken },
        body: JSON.stringify({ userId: walletAddr })
      })
      const d = await r.json()
      if (d.success) {
        setClaimMsg({ type:'success', text:`Claimed $${d.claimed} USDC` })
        fetchStats()
      } else {
        setClaimMsg({ type:'error', text:`${d.error}` })
      }
    } catch { setClaimMsg({ type:'error', text:'Claim failed' }) }
    setClaiming(false)
  }

  function copyLink() {
    navigator.clipboard.writeText(stats?.referralLink || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const currentTier = TIERS.find(t => t.name === stats?.tier) || TIERS[0]
  const nextTier    = TIERS[TIERS.findIndex(t => t.name === stats?.tier) + 1]
  const progress    = nextTier && stats
    ? Math.min(100, (stats.totalVolume / nextTier.minVol) * 100)
    : 100

  const fmtVol = n => {
    if (n >= 1e9) return '$' + (n/1e9).toFixed(1) + 'B'
    if (n >= 1e6) return '$' + (n/1e6).toFixed(1) + 'M'
    if (n >= 1e3) return '$' + (n/1e3).toFixed(0) + 'K'
    return '$' + n.toFixed(0)
  }
  const fmtMoney = n => n >= 1000
    ? '$' + (n/1000).toFixed(1) + 'K'
    : '$' + n.toFixed(2)

  return (
    <div className={styles.page}>

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <div className={styles.hero}>
        <div className={styles.heroGrid}>
          {/* Left: headline */}
          <div className={styles.heroLeft}>
            <div className={styles.heroBadge}>REFERRAL PROGRAM</div>
            <h1 className={styles.heroTitle}>
              Earn up to<br />
              <span className={styles.heroAccent}>30% fee share</span>
            </h1>
            <p className={styles.heroSub}>
              Every time your referrals trade, you earn.<br />
              No caps. No expiry. Paid weekly.
            </p>
            <div className={styles.heroPill}>
              <span className={styles.heroPillDot} />
              3x more than Hyperliquid's 10%
            </div>
          </div>

          {/* Right: stats summary */}
          <div className={styles.heroRight}>
            <div className={styles.heroStat}>
              <div className={styles.heroStatVal}>30%</div>
              <div className={styles.heroStatLabel}>Max fee share</div>
            </div>
            <div className={styles.heroStatDivider} />
            <div className={styles.heroStat}>
              <div className={styles.heroStatVal}>10%</div>
              <div className={styles.heroStatLabel}>Referee discount</div>
            </div>
            <div className={styles.heroStatDivider} />
            <div className={styles.heroStat}>
              <div className={styles.heroStatVal}>&infin;</div>
              <div className={styles.heroStatLabel}>Earnings duration</div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.body}>

        {/* ── EARNINGS CALCULATOR ──────────────────────────────────────────── */}
        <div className={styles.calcCard}>
          <div className={styles.calcHeader}>
            <div>
              <div className={styles.sectionLabel}>Earnings Calculator</div>
              <div className={styles.sectionTitle}>
                How much will you make?
              </div>
            </div>
            <div className={styles.calcTierBadge} style={{ color: tierForCalc.color, borderColor: tierForCalc.border }}>
              {tierForCalc.badge} {tierForCalc.name} &middot; {tierForCalc.sharePct}
            </div>
          </div>

          <div className={styles.calcInputs}>
            <div className={styles.calcInput}>
              <div className={styles.calcInputLabel}>
                Average referral monthly volume
                <span className={styles.calcInputVal}>{fmtVol(calcVolume)}</span>
              </div>
              <input
                type="range"
                className={styles.calcSlider}
                min={10000}
                max={10_000_000}
                step={10000}
                value={calcVolume}
                onChange={e => setCalcVolume(Number(e.target.value))}
              />
              <div className={styles.calcSliderLabels}>
                <span>$10K</span><span>$100K</span><span>$1M</span><span>$10M</span>
              </div>
            </div>
            <div className={styles.calcInput}>
              <div className={styles.calcInputLabel}>
                Number of active referrals
                <span className={styles.calcInputVal}>{calcReferrals} traders</span>
              </div>
              <input
                type="range"
                className={styles.calcSlider}
                min={1}
                max={100}
                step={1}
                value={calcReferrals}
                onChange={e => setCalcReferrals(Number(e.target.value))}
              />
              <div className={styles.calcSliderLabels}>
                <span>1</span><span>25</span><span>50</span><span>100</span>
              </div>
            </div>
          </div>

          {/* Results row */}
          <div className={styles.calcResults}>
            <div className={styles.calcResult}>
              <div className={styles.calcResultLabel}>Monthly fees generated</div>
              <div className={styles.calcResultVal}>
                <AnimatedNumber value={totalFees} decimals={0} />
              </div>
            </div>
            <div className={styles.calcResultArrow}>&rarr;</div>
            <div className={`${styles.calcResult} ${styles.calcResultSurge}`}>
              <div className={styles.calcResultLabel}>Your Surge earnings/mo</div>
              <div className={`${styles.calcResultVal} ${styles.calcResultGreen}`}>
                <AnimatedNumber value={surgeEarn} decimals={0} />
              </div>
              <div className={styles.calcResultYearly}>
                <AnimatedNumber value={surgeEarn * 12} decimals={0} /> / year
              </div>
            </div>
            <div className={styles.calcVs}>vs</div>
            <div className={`${styles.calcResult} ${styles.calcResultHL}`}>
              <div className={styles.calcResultLabel}>Hyperliquid earnings/mo</div>
              <div className={`${styles.calcResultVal} ${styles.calcResultMuted}`}>
                <AnimatedNumber value={hlEarn} decimals={0} />
              </div>
              <div className={styles.calcResultYearly} style={{ color:'#5a6b7d' }}>
                <AnimatedNumber value={hlEarn * 12} decimals={0} /> / year
              </div>
            </div>
            <div className={styles.calcMultiplier}>
              <span className={styles.calcMultiplierNum}>
                {multiplier.toFixed(1)}x
              </span>
              <span className={styles.calcMultiplierLabel}>more with Surge</span>
            </div>
          </div>
        </div>

        {/* ── COMPARISON TABLE ─────────────────────────────────────────────── */}
        <div className={styles.compareCard}>
          <div className={styles.sectionLabel}>Earnings Comparison</div>
          <div className={styles.sectionTitle}>Your referrals' fees = your income</div>
          <p className={styles.sectionSub}>
            Based on annual fees generated by your referrals
          </p>

          <div className={styles.compareTable}>
            <div className={styles.compareHead}>
              <span>Referral fees/year</span>
              <span style={{ color:'#8a8f98' }}>Hyperliquid (10%)</span>
              <span style={{ color: TIERS[0].color }}>Surge Bronze (15%)</span>
              <span style={{ color: TIERS[3].color }}>Surge Whale (30%)</span>
            </div>
            {COMPARISON.map((row, i) => (
              <div key={i} className={styles.compareRow}>
                <span className={styles.compareVolume}>{row.volume}</span>
                <span className={styles.compareHL}>{fmtMoney(row.hl)}</span>
                <span className={styles.compareSurge} style={{ color: TIERS[0].color }}>
                  {fmtMoney(row.surge15)}
                </span>
                <span className={styles.compareSurge} style={{ color: TIERS[3].color }}>
                  {fmtMoney(row.surge30)}
                  <span className={styles.compareMulti}>
                    {(row.surge30 / row.hl).toFixed(0)}x
                  </span>
                </span>
              </div>
            ))}
          </div>
          <div className={styles.compareNote}>
            Fees calculated at 0.045% taker rate.
            Surge Whale tier requires $100M+ referred volume.
          </div>
        </div>

        {/* ── TABS ─────────────────────────────────────────────────────────── */}
        <div className={styles.tabBar}>
          {['overview','your-code','apply','tiers'].map(t => (
            <button
              key={t}
              className={`${styles.tab} ${activeTab===t?styles.tabActive:''}`}
              onClick={() => setActiveTab(t)}
            >
              {t === 'overview'   ? 'Overview'
               : t === 'your-code' ? 'Your Code'
               : t === 'apply'     ? 'Apply a Code'
               : 'Tier Guide'}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW TAB ─────────────────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className={styles.overviewGrid}>

            {/* How it works */}
            <div className={styles.stepsCard}>
              <div className={styles.cardTitle}>How It Works</div>
              <div className={styles.steps}>
                {[
                  { n:'01', icon:'🔗', title:'Get your code', body:'Generate a unique 6-character referral code. Share it anywhere — Twitter, Discord, Telegram.' },
                  { n:'02', icon:'👥', title:'Friends sign up', body:'They apply your code and get 10% off all trading fees. Forever. No expiry.' },
                  { n:'03', icon:'💰', title:'Earn every fill', body:'Every trade they make, you earn 15–30% of their fee. Instantly credited. Claim weekly.' },
                  { n:'04', icon:'🏆', title:'Tier up', body:'The more volume your referrals generate, the higher your tier — and the higher your cut.' },
                ].map((step, i) => (
                  <div key={i} className={styles.step}>
                    <div className={styles.stepNum}>{step.n}</div>
                    <div className={styles.stepIcon}>{step.icon}</div>
                    <div>
                      <div className={styles.stepTitle}>{step.title}</div>
                      <div className={styles.stepBody}>{step.body}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Your earnings summary */}
            {walletAddr && stats && (
              <div className={styles.earningsCard}>
                <div className={styles.cardTitle}>Your Earnings</div>
                <div className={styles.earningsGrid}>
                  <div className={styles.earningBlock}>
                    <div className={styles.earningAmt}>
                      ${(stats.earnings?.total || 0).toFixed(2)}
                    </div>
                    <div className={styles.earningLabel}>Total Earned</div>
                  </div>
                  <div className={styles.earningBlock}>
                    <div className={styles.earningAmt}>
                      ${(stats.earnings?.claimed || 0).toFixed(2)}
                    </div>
                    <div className={styles.earningLabel}>Claimed</div>
                  </div>
                  <div className={`${styles.earningBlock} ${styles.earningPending}`}>
                    <div className={`${styles.earningAmt} ${styles.green}`}>
                      ${(stats.earnings?.pending || 0).toFixed(2)}
                    </div>
                    <div className={styles.earningLabel}>Pending</div>
                  </div>
                </div>

                <button
                  className={styles.claimBtn}
                  onClick={claimEarnings}
                  disabled={claiming || (stats.earnings?.pending || 0) < 1}
                >
                  {claiming
                    ? 'Claiming...'
                    : `Claim $${(stats.earnings?.pending || 0).toFixed(2)} USDC`}
                </button>
                {(stats.earnings?.pending || 0) < 1 && (
                  <div className={styles.claimNote}>Minimum claim: $1.00</div>
                )}
                {claimMsg && (
                  <div className={`${styles.msg} ${claimMsg.type==='success'?styles.msgSuccess:styles.msgError}`}>
                    {claimMsg.text}
                  </div>
                )}

                <div className={styles.earningStats}>
                  <div className={styles.earningStat}>
                    <span>{stats.refereeCount || 0}</span>
                    <span>Referrals</span>
                  </div>
                  <div className={styles.earningStat}>
                    <span>{fmtVol(stats.totalVolume || 0)}</span>
                    <span>Volume Referred</span>
                  </div>
                  <div className={styles.earningStat}>
                    <span style={{ color: currentTier.color }}>{stats.tier}</span>
                    <span>Current Tier</span>
                  </div>
                </div>

                {/* Tier progress */}
                {nextTier && (
                  <div className={styles.tierProgress}>
                    <div className={styles.tierProgressLabel}>
                      <span>Progress to {nextTier.badge} {nextTier.name}</span>
                      <span style={{ color: nextTier.color }}>{nextTier.sharePct}</span>
                    </div>
                    <div className={styles.tierProgressBar}>
                      <div
                        className={styles.tierProgressFill}
                        style={{ width:`${progress}%`, background: currentTier.color }}
                      />
                    </div>
                    <div className={styles.tierProgressMeta}>
                      {fmtVol(stats.totalVolume || 0)} / {fmtVol(nextTier.minVol)} volume
                    </div>
                  </div>
                )}
              </div>
            )}

            {!walletAddr && (
              <div className={styles.connectPrompt}>
                <div className={styles.connectPromptIcon}>🔗</div>
                <div className={styles.connectPromptTitle}>Connect your wallet</div>
                <div className={styles.connectPromptSub}>
                  Connect to generate your referral code and track your earnings
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── YOUR CODE TAB ────────────────────────────────────────────────── */}
        {activeTab === 'your-code' && (
          <div className={styles.codeCard}>
            {!walletAddr ? (
              <div className={styles.connectPrompt}>
                <div className={styles.connectPromptIcon}>🔗</div>
                <div className={styles.connectPromptTitle}>Connect wallet to get your code</div>
              </div>
            ) : !stats?.referralCode ? (
              <div className={styles.generateSection}>
                <div className={styles.generateIcon}>&#10022;</div>
                <div className={styles.generateTitle}>No referral code yet</div>
                <div className={styles.generateSub}>
                  Generate your code and start earning 15% of every fee your referrals pay
                </div>
                <button className={styles.generateBtn} onClick={generateCode}>
                  Generate My Code
                </button>
              </div>
            ) : (
              <>
                <div className={styles.codeDisplay}>
                  <div className={styles.codeLabel}>Your referral code</div>
                  <div className={styles.codeValue}>{stats.referralCode}</div>
                  <div className={styles.codeTier} style={{ color: currentTier.color }}>
                    {currentTier.badge} {currentTier.name} — {currentTier.sharePct} fee share
                  </div>
                </div>

                <div className={styles.linkSection}>
                  <div className={styles.linkLabel}>Share link</div>
                  <div className={styles.linkBox}>
                    <span className={styles.linkText}>{stats.referralLink}</span>
                    <button className={styles.copyBtn} onClick={copyLink}>
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className={styles.shareButtons}>
                  <div className={styles.shareLabel}>Share on</div>
                  <div className={styles.shareBtns}>
                    {[
                      { label:'Twitter / X', emoji:'\ud835\udd4f',
                        url:`https://twitter.com/intent/tweet?text=I'm earning ${currentTier.sharePct} of trading fees on @SurgeChain — 3x more than Hyperliquid. Use my code ${stats.referralCode} for 10% off: ${stats.referralLink}` },
                      { label:'Telegram', emoji:'\u2708\ufe0f',
                        url:`https://t.me/share/url?url=${stats.referralLink}&text=Earn 10% off trading fees on Surge. Code: ${stats.referralCode}` },
                      { label:'Discord', emoji:'\ud83c\udfae',
                        url:null },
                    ].map((s, i) => (
                      <button
                        key={i}
                        className={styles.shareBtn}
                        onClick={() => s.url && window.open(s.url, '_blank')}
                      >
                        <span>{s.emoji}</span>
                        <span>{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.codeStats}>
                  <div className={styles.codeStat}>
                    <span className={styles.codeStatVal}>{stats.refereeCount || 0}</span>
                    <span className={styles.codeStatLabel}>Total referrals</span>
                  </div>
                  <div className={styles.codeStat}>
                    <span className={styles.codeStatVal}>{fmtVol(stats.totalVolume || 0)}</span>
                    <span className={styles.codeStatLabel}>Volume generated</span>
                  </div>
                  <div className={styles.codeStat}>
                    <span className={`${styles.codeStatVal} ${styles.green}`}>
                      ${(stats.earnings?.total || 0).toFixed(2)}
                    </span>
                    <span className={styles.codeStatLabel}>Total earned</span>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── APPLY CODE TAB ───────────────────────────────────────────────── */}
        {activeTab === 'apply' && (
          <div className={styles.applyCard}>
            <div className={styles.applyHero}>
              <div className={styles.applyDiscount}>10%</div>
              <div className={styles.applyDiscountLabel}>off all trading fees</div>
              <div className={styles.applyDiscountSub}>Forever. No expiry. Applies instantly.</div>
            </div>
            <div className={styles.applyForm}>
              <div className={styles.applyLabel}>Enter referral code</div>
              <div className={styles.applyRow}>
                <input
                  className={styles.applyInput}
                  type="text"
                  placeholder="e.g. SURGE1"
                  value={applyCode}
                  onChange={e => setApplyCode(e.target.value.toUpperCase().slice(0, 6))}
                  maxLength={6}
                />
                <button
                  className={styles.applyBtn}
                  onClick={applyReferral}
                  disabled={!applyCode.trim() || !walletAddr}
                >
                  Apply Code
                </button>
              </div>
              {applyMsg && (
                <div className={`${styles.msg} ${applyMsg.type==='success'?styles.msgSuccess:styles.msgError}`}>
                  {applyMsg.text}
                </div>
              )}
              {!walletAddr && (
                <div className={styles.applyNote}>Connect your wallet to apply a code</div>
              )}
            </div>
            <div className={styles.applyBenefits}>
              <div className={styles.applyBenefit}>
                <span>&#10003;</span><span>10% discount on every trade</span>
              </div>
              <div className={styles.applyBenefit}>
                <span>&#10003;</span><span>Applies to all markets</span>
              </div>
              <div className={styles.applyBenefit}>
                <span>&#10003;</span><span>Permanent — never expires</span>
              </div>
              <div className={styles.applyBenefit}>
                <span>&#10003;</span><span>Combined with other promotions</span>
              </div>
            </div>
          </div>
        )}

        {/* ── TIER GUIDE TAB ───────────────────────────────────────────────── */}
        {activeTab === 'tiers' && (
          <div className={styles.tiersGrid}>
            {TIERS.map((tier, i) => (
              <div
                key={tier.name}
                className={`${styles.tierCard} ${stats?.tier===tier.name?styles.tierCardActive:''}`}
                style={stats?.tier===tier.name ? {
                  borderColor: tier.border,
                  boxShadow:  `0 0 32px ${tier.glow}`,
                } : {}}
              >
                {stats?.tier === tier.name && (
                  <div className={styles.tierCurrentBadge} style={{ background: tier.color }}>
                    Current Tier
                  </div>
                )}
                <div className={styles.tierEmoji}>{tier.badge}</div>
                <div className={styles.tierName} style={{ color: tier.color }}>
                  {tier.name}
                </div>
                <div className={styles.tierShare} style={{ color: tier.color }}>
                  {tier.sharePct}
                  <span className={styles.tierShareLabel}> fee share</span>
                </div>
                <div className={styles.tierReq}>
                  {tier.name === 'Bronze'
                    ? 'Start immediately'
                    : `${fmtVol(tier.minVol)}+ referred volume`}
                </div>
                <div className={styles.tierDesc}>{tier.desc}</div>
                <div className={styles.tierDivider} />
                <div className={styles.tierExample}>
                  <div className={styles.tierExampleLabel}>
                    Example: $100K/mo fees
                  </div>
                  <div className={styles.tierExampleVal} style={{ color: tier.color }}>
                    +${(100_000 * tier.share).toLocaleString()}/mo
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}