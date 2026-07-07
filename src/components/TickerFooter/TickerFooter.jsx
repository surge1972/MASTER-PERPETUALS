import { useTranslation } from '../../i18n/LanguageContext'
import InsuranceFund from '../InsuranceFund/InsuranceFund'
import styles from './TickerFooter.module.css'
const MARKETS = ['BTC-PERP','ETH-PERP','SOL-PERP','BNB-PERP','XRP-PERP']
export default function TickerFooter({ fundingRates }) {
  const { t } = useTranslation()
  return (
    <div className={styles.footer}>
      <div className={styles.scroll}>
        {MARKETS.concat(MARKETS).map((m, i) => {
          const fr = fundingRates?.[m]
          return (
            <span key={i} className={styles.item}>
              <span className={styles.name}>{m}</span>
              {fr && <span className={fr.rate>=0?styles.green:styles.red}>{fr.ratePercent}</span>}
            </span>
          )
        })}
      </div>
      <InsuranceFund />
      <div className={styles.right}>
        <a href="https://surgechain.io/proof" target="_blank" rel="noreferrer" className={styles.proofLink}>
          {'\uD83D\uDD12'} {t('emergency_exit')}
        </a>
      </div>
    </div>
  )
}
