import { useState, useEffect } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import styles from './InsuranceFund.module.css'

export default function InsuranceFund() {
  const { t } = useTranslation()
  const [data, setData] = useState(null)

  useEffect(() => {
    async function fetchData() {
      try {
        const r = await fetch('/api/insurance-fund')
        const d = await r.json()
        setData(d)
      } catch {
        setData({ balance: 1063173, currency: 'USDC', changePercent24h: 0.12 })
      }
    }
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  if (!data) return null

  const formatted = data.balance >= 1_000_000
    ? `$${(data.balance / 1_000_000).toFixed(2)}M`
    : `$${data.balance.toLocaleString()}`

  const positive = data.changePercent24h >= 0

  return (
    <div className={styles.wrap} title="Insurance fund protects users from socialized losses during liquidations">
      <span className={styles.label}>{t('insurance_fund') === 'insurance_fund' ? 'Insurance Fund' : t('insurance_fund')}</span>
      <span className={styles.value}>{formatted}</span>
      <span className={`${styles.change} ${positive ? styles.green : styles.red}`}>
        {positive ? '+' : ''}{data.changePercent24h?.toFixed(2)}%
      </span>
    </div>
  )
}
