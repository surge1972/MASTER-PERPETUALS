import { useState, useEffect } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import styles from './TickerBar.module.css'

function Countdown({ seconds }) {
  const h = String(Math.floor(seconds / 3600)).padStart(2,'0')
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2,'0')
  const s = String(seconds % 60).padStart(2,'0')
  return <span>{h}:{m}:{s}</span>
}

export default function TickerBar({ market, markPrice, fundingRate, onOpenMarkets }) {
  const { t } = useTranslation()
  const [countdown,    setCountdown]    = useState(7 * 3600 + 28 * 60 + 11)
  const [marketData,   setMarketData]   = useState(null)

  useEffect(() => {
    async function fetchMarketData() {
      try {
        const r = await fetch('/api/markets/' + market)
        const d = await r.json()
        if (d.markPrice || d.lastPrice) setMarketData(d)
      } catch {}
    }
    fetchMarketData()
    const t = setInterval(fetchMarketData, 5000)
    return () => clearInterval(t)
  }, [market])

  useEffect(() => {
    const timer = setInterval(() => setCountdown(c => c > 0 ? c-1 : 28800), 1000)
    return () => clearInterval(timer)
  }, [])

  const icons = { BTC: '\u20BF', ETH: '\u039E', SOL: '\u25CE', BNB: '\u25C8', XRP: '\u2715' }
  const base  = market.split('-')[0]
  const fRate = fundingRate?.ratePercent || '+0.0100%'
  const fPos  = fundingRate ? parseFloat(fundingRate.rate) >= 0 : true

  return (
    <div className={styles.bar}>
      <div className={styles.pair} onClick={onOpenMarkets}>
        <div className={styles.pairIcon}>{icons[base] || base[0]}</div>
        <span className={styles.pairName}>{market}</span>
        <span className={styles.pairArrow}>{'\u25BE'}</span>
      </div>

      <div className={styles.stat}>
        <div className={styles.statLabel}>{t('mark')}</div>
        <div className={`${styles.statVal} ${styles.green}`}>
          {(marketData?.markPrice || markPrice)
            ? (marketData?.markPrice || markPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })
            : '\u2014'}
        </div>
      </div>

      <div className={styles.stat}>
        <div className={styles.statLabel}>{t('oracle')}</div>
        <div className={styles.statVal}>
          {(marketData?.oraclePrice || markPrice)
            ? (marketData?.oraclePrice || markPrice).toLocaleString('en-US', { minimumFractionDigits: 2 })
            : '\u2014'}
        </div>
      </div>

      <div className={styles.stat}>
        <div className={styles.statLabel}>{t('change_24h')}</div>
        <div className={`${styles.statVal} ${(marketData?.changePercent24h || 0) >= 0 ? styles.green : styles.red}`}>
          {marketData?.changePercent24h != null
            ? `${marketData.changePercent24h >= 0 ? '+' : ''}${marketData.changePercent24h.toFixed(2)}%`
            : '\u2014'}
        </div>
      </div>

      <div className={styles.stat}>
        <div className={styles.statLabel}>{t('volume_24h')}</div>
        <div className={styles.statVal}>
          {marketData?.volume24h
            ? (marketData.volume24h >= 1e9 ? '$' + (marketData.volume24h/1e9).toFixed(2) + 'B' : '$' + (marketData.volume24h/1e6).toFixed(0) + 'M')
            : '\u2014'}
        </div>
      </div>

      <div className={styles.stat}>
        <div className={styles.statLabel}>{t('open_interest')}</div>
        <div className={styles.statVal}>
          {marketData?.openInterest
            ? (marketData.openInterest >= 1e9 ? '$' + (marketData.openInterest/1e9).toFixed(2) + 'B' : '$' + (marketData.openInterest/1e6).toFixed(0) + 'M')
            : '\u2014'}
        </div>
      </div>

      <div className={styles.stat}>
        <div className={styles.statLabel}>{t('funding_countdown')}</div>
        <div className={`${styles.statVal} ${fPos ? styles.green : styles.red}`}>
          {fRate}{' '}<Countdown seconds={countdown} />
        </div>
      </div>
    </div>
  )
}
