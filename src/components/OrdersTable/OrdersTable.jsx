import { useState } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import styles from './OrdersTable.module.css'

export default function OrdersTable({ positions, walletAddr, sessionToken }) {
  const { t } = useTranslation()
  const [tab, setTab] = useState('positions')

  return (
    <div className={styles.container}>
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab==='positions'?styles.active:''}`}
          onClick={() => setTab('positions')}
        >{t('positions')} ({positions?.length||0})</button>
        <button
          className={`${styles.tab} ${tab==='orders'?styles.active:''}`}
          onClick={() => setTab('orders')}
        >{t('open_orders')}</button>
        <button
          className={`${styles.tab} ${tab==='history'?styles.active:''}`}
          onClick={() => setTab('history')}
        >{t('history')}</button>
        <button
          className={`${styles.tab} ${tab==='fills'?styles.active:''}`}
          onClick={() => setTab('fills')}
        >{t('col_fills')}</button>
      </div>

      {tab === 'positions' && (
        <div className={styles.table}>
          {(!positions || positions.length === 0) ? (
            <div className={styles.empty}>{t('no_open_positions')}</div>
          ) : (
            <>
              <div className={`${styles.row} ${styles.headerRow}`}>
                <span>{t('market')}</span><span>{t('side')}</span><span>{t('size')}</span>
                <span>{t('entry')}</span><span>{t('mark')}</span><span>{t('pnl')}</span>
                <span>{t('privacy')}</span>
              </div>
              {positions.map((p, i) => (
                <div key={i} className={styles.row}>
                  <span className={styles.market}>{p.market}</span>
                  <span className={p.side==='long'?styles.green:styles.red}>
                    {p.side?.toUpperCase()}
                  </span>
                  <span>{p.size?.toFixed(4)}</span>
                  <span>${p.entry_price?.toFixed(2)}</span>
                  <span>{'\u2014'}</span>
                  <span className={p.unrealized_pnl>=0?styles.green:styles.red}>
                    ${p.unrealized_pnl?.toFixed(2)}
                  </span>
                  <span>
                    {p.privateMode ? '\uD83D\uDEE1' : '\u2014'}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className={styles.empty}>{t('no_open_orders')}</div>
      )}

      {tab === 'history' && (
        <div className={styles.empty}>{t('no_order_history')}</div>
      )}

      {tab === 'fills' && (
        <div className={styles.table}>
          <div className={`${styles.row} ${styles.headerRow}`}>
            <span>{t('market')}</span><span>{t('side')}</span><span>{t('size')}</span>
            <span>{t('price')}</span><span>{t('fee')}</span>
            <span>{'\uD83D\uDEE1'} {t('proof')}</span>
          </div>
          <div className={styles.empty}>{t('no_fills')}</div>
        </div>
      )}
    </div>
  )
}
