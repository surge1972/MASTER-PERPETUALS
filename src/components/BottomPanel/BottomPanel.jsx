import { useState } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import ADLIndicator from '../ADL/ADLIndicator'
import FundingHistory from '../FundingHistory/FundingHistory'
import PnLSummary from '../PnL/PnLSummary'
import PriceAlertsPanel from '../PriceAlerts/PriceAlertsPanel'
import FillQualityScore from '../FillQuality/FillQualityScore'
import PositionHealthBar from '../PositionHealth/PositionHealthBar'
import styles from './BottomPanel.module.css'

const MAIN_TAB_KEYS = ['balances','positions','open_orders','twap','trade_history','funding_history','order_history']
const SUB_TAB_KEYS  = ['active','history','fill_history']
const COL_KEYS      = ['col_positions','col_open_orders','col_fills','col_hidden_orders','col_blocks_total','col_funding_payment']

export default function BottomPanel({ positions, walletAddr, sessionToken, market, markPrice }) {
  const { t } = useTranslation()
  const [mainTab, setMainTab] = useState('twap')
  const [subTab, setSubTab] = useState('active')
  const [closing, setClosing] = useState({})
  const [closingAll, setClosingAll] = useState(false)

  async function closePosition(position) {
    setClosing(c => ({ ...c, [position.market]: true }))
    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': sessionToken,
        },
        body: JSON.stringify({
          pair: position.market,
          side: position.side === 'long' ? 'sell' : 'buy',
          type: 'market',
          size: position.size,
          reduceOnly: true,
          timeInForce: 'IOC',
        })
      })
    } catch (e) { console.error(e) }
    setClosing(c => ({ ...c, [position.market]: false }))
  }

  async function closeAll() {
    if (!positions?.length) return
    setClosingAll(true)
    await Promise.all(positions.map(p => closePosition(p)))
    setClosingAll(false)
  }

  function exportCSV() {
    if (!positions?.length) return
    const headers = ['Market', 'Side', 'Size', 'Entry Price', 'Unrealized PnL']
    const rows = positions.map(p => [
      p.market,
      p.side,
      p.size,
      p.entry_price?.toFixed(2) || 0,
      p.unrealized_pnl?.toFixed(2) || 0,
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `surge-positions-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={styles.wrap}>
      {/* Main tabs */}
      <div className={styles.mainTabs}>
        {MAIN_TAB_KEYS.map(key => (
          <button
            key={key}
            className={`${styles.mainTab} ${mainTab === key ? styles.mainActive : ''}`}
            onClick={() => setMainTab(key)}
          >{t(key)}</button>
        ))}
        {mainTab === 'positions' && positions?.length > 0 && (
          <button
            className={styles.closeAllBtn}
            onClick={closeAll}
            disabled={closingAll}
          >
            {closingAll ? 'Closing...' : `Close All (${positions.length})`}
          </button>
        )}
      </div>

      {/* Sub tabs */}
      <div className={styles.subTabs}>
        {SUB_TAB_KEYS.map(key => (
          <button
            key={key}
            className={`${styles.subTab} ${subTab === key ? styles.subActive : ''}`}
            onClick={() => setSubTab(key)}
          >{t(key)}</button>
        ))}
      </div>

      {/* Column headers — shown for generic tabs only */}
      {mainTab !== 'funding_history' && mainTab !== 'positions' && mainTab !== 'trade_history' && (
        <div className={styles.colHead}>
          {COL_KEYS.map(key => <span key={key}>{t(key)}</span>)}
        </div>
      )}

      {/* Content */}
      <div className={styles.content}>

        {/* TWAP */}
        {mainTab === 'twap' && subTab === 'active' && (
          <div className={styles.empty}>{t('no_twap')}</div>
        )}

        {/* Position Health Bar */}
        {mainTab === 'positions' && walletAddr && positions?.length > 0 && (
          <div style={{padding:'8px 14px'}}>
            {positions.slice(0,1).map((p,i) => <PositionHealthBar key={i} position={p} markPrice={markPrice} />)}
          </div>
        )}
        {/* Positions — PnL summary + table with close buttons */}
        {mainTab === 'positions' && walletAddr && (
          <PnLSummary walletAddr={walletAddr} sessionToken={sessionToken} />
        )}
        {mainTab === 'positions' && (
          positions?.length > 0 ? (
            <>
              <div className={`${styles.posRow} ${styles.posHeader}`}>
                <span>{t('market')}</span>
                <span>{t('side')}</span>
                <span>{t('size')}</span>
                <span>{t('entry')}</span>
                <span>{t('pnl')}</span>
                <span>ADL</span>
                <span></span>
              </div>
              {positions.map((p, i) => (
                <div key={i} className={styles.posRow}>
                  <span className={styles.posMkt}>{p.market}</span>
                  <span className={p.side === 'long' ? styles.green : styles.red}>
                    {p.side?.toUpperCase()}
                  </span>
                  <span>{p.size?.toFixed(4) || '\u2014'}</span>
                  <span>{p.entry_price ? `$${p.entry_price.toFixed(2)}` : '\u2014'}</span>
                  <span className={(p.unrealized_pnl || 0) >= 0 ? styles.green : styles.red}>
                    {p.unrealized_pnl != null ? `$${p.unrealized_pnl.toFixed(2)}` : '\u2014'}
                  </span>
                  <span>
                    <ADLIndicator
                      userId={walletAddr}
                      market={p.market || market}
                      side={p.side}
                      sessionToken={sessionToken}
                    />
                  </span>
                  <span>
                    <button
                      className={styles.closeBtn}
                      onClick={() => closePosition(p)}
                      disabled={closing[p.market]}
                    >
                      {closing[p.market] ? '...' : 'Close'}
                    </button>
                  </span>
                </div>
              ))}
            </>
          ) : (
            <div className={styles.empty}>{t('no_positions')}</div>
          )
        )}

        {/* Funding History */}
        {mainTab === 'funding_history' && (
          <FundingHistory market={market} sessionToken={sessionToken} />
        )}

        {/* Trade History — with CSV export */}
        {mainTab === 'trade_history' && (
          <div className={styles.exportBar}>
            <span className={styles.exportLabel}>{t('trade_history')}</span>
            <button className={styles.exportBtn} onClick={exportCSV}>
              {'\u2B07'} Export CSV
            </button>
          </div>
        )}

        {/* Order History — Price Alerts */}
        {mainTab === 'order_history' && (
          <PriceAlertsPanel
            walletAddr={walletAddr}
            sessionToken={sessionToken}
            markPrice={markPrice}
            market={market || 'BTC-PERP'}
          />
        )}

        {/* Balances — Fill Quality Score */}
        {mainTab === 'balances' && (
          <div style={{padding:'14px'}}>
            <FillQualityScore walletAddr={walletAddr} sessionToken={sessionToken} />
          </div>
        )}

        {/* Other tabs — empty state */}
        {mainTab !== 'twap' && mainTab !== 'positions' && mainTab !== 'funding_history' && mainTab !== 'trade_history' && mainTab !== 'order_history' && mainTab !== 'balances' && (
          <div className={styles.empty}>{t('no_data')}</div>
        )}
      </div>

      {/* Online indicator */}
      <div className={styles.statusBar}>
        <div className={styles.onlineDot} />
        <span className={styles.onlineLabel}>{t('online')}</span>
      </div>
    </div>
  )
}
