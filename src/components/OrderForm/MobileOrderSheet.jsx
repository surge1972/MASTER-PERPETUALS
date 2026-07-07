import { useState } from 'react'
import styles from './MobileOrderSheet.module.css'

export default function MobileOrderSheet({ market, markPrice, walletAddr, sessionToken, side, setSide }) {
  const [type,     setType]     = useState('market')
  const [size,     setSize]     = useState(0.01)
  const [price,    setPrice]    = useState('')
  const [slActive, setSlActive] = useState(false)
  const [tpActive, setTpActive] = useState(false)
  const [sl,       setSl]       = useState('')
  const [tp,       setTp]       = useState('')
  const [placing,  setPlacing]  = useState(false)
  const [expanded, setExpanded] = useState(true)

  const base     = market?.split('-')[0] || 'BTC'
  const mp       = markPrice || 0
  const fmtPrice = mp ? mp.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '\u2014'
  const notional = mp ? (size * mp).toFixed(2) : '\u2014'

  function inc() { setSize(s => parseFloat((s + 0.01).toFixed(4))) }
  function dec() { setSize(s => Math.max(0.001, parseFloat((s - 0.01).toFixed(4)))) }

  async function placeOrder(orderSide) {
    if (!walletAddr || placing) return
    setPlacing(true)
    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-token': sessionToken },
        body: JSON.stringify({
          pair: market,
          side: orderSide,
          type,
          size,
          price: type === 'market' ? undefined : parseFloat(price) || mp,
          stopLoss: slActive && sl ? parseFloat(sl) : undefined,
          takeProfit: tpActive && tp ? parseFloat(tp) : undefined,
          timeInForce: 'GTC',
        })
      })
    } catch (e) { console.error(e) }
    setPlacing(false)
  }

  return (
    <div className={styles.sheet}>
      <div className={styles.handle} onClick={() => setExpanded(e => !e)}>
        <div className={styles.handleBar} />
      </div>

      {expanded && (
        <>
          {/* Order type tabs */}
          <div className={styles.typeTabs}>
            {['market', 'limit', 'stop'].map(t => (
              <button key={t}
                className={`${styles.typeTab} ${type === t ? styles.typeTabOn : ''}`}
                onClick={() => setType(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          <div className={styles.body}>
            {/* Limit price input */}
            {type !== 'market' && (
              <div className={styles.inputRow}>
                <span className={styles.inputLabel}>Price</span>
                <input
                  className={styles.input}
                  type="number"
                  placeholder={fmtPrice}
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                />
                <span className={styles.inputUnit}>USD</span>
              </div>
            )}

            {/* Size stepper */}
            <div className={styles.stepper}>
              <button className={styles.stepBtn} onClick={dec}>&minus;</button>
              <div className={styles.stepVal}>
                <span className={styles.stepNum}>{size.toFixed(3)}</span>
                <span className={styles.stepUnit}>{base}</span>
              </div>
              <button className={styles.stepBtn} onClick={inc}>+</button>
            </div>

            {/* Quick size buttons */}
            <div className={styles.quickRow}>
              {[0.001, 0.005, 0.01, 0.05, 0.1].map(v => (
                <button key={v}
                  className={`${styles.quickBtn} ${size === v ? styles.quickBtnOn : ''}`}
                  onClick={() => setSize(v)}>
                  {v}
                </button>
              ))}
            </div>

            {/* SL / TP toggles */}
            <div className={styles.slTpRow}>
              <button
                className={`${styles.slTpBtn} ${slActive ? styles.slTpOn : ''}`}
                onClick={() => setSlActive(s => !s)}>
                SL
              </button>
              <button
                className={`${styles.slTpBtn} ${tpActive ? styles.tpOn : ''}`}
                onClick={() => setTpActive(s => !s)}>
                TP
              </button>
              {mp > 0 && (
                <span className={styles.notional}>~${notional}</span>
              )}
            </div>

            {/* SL/TP inputs */}
            {slActive && (
              <div className={styles.inputRow}>
                <span className={styles.inputLabel}>SL</span>
                <input className={styles.input} type="number"
                  placeholder={mp ? (mp * 0.97).toFixed(0) : 'Stop loss'}
                  value={sl} onChange={e => setSl(e.target.value)} />
              </div>
            )}
            {tpActive && (
              <div className={styles.inputRow}>
                <span className={styles.inputLabel}>TP</span>
                <input className={styles.input} type="number"
                  placeholder={mp ? (mp * 1.03).toFixed(0) : 'Take profit'}
                  value={tp} onChange={e => setTp(e.target.value)} />
              </div>
            )}

            {/* Buy / Sell buttons */}
            <div className={styles.actions}>
              <button
                className={styles.sellBtn}
                onClick={() => placeOrder('sell')}
                disabled={placing}>
                <span className={styles.actionLabel}>
                  {placing ? 'Placing...' : 'Sell / Short'}
                </span>
                <span className={styles.actionPrice}>{fmtPrice}</span>
              </button>
              <button
                className={styles.buyBtn}
                onClick={() => placeOrder('buy')}
                disabled={placing}>
                <span className={styles.actionLabel}>
                  {placing ? 'Placing...' : 'Buy / Long'}
                </span>
                <span className={styles.actionPrice}>{fmtPrice}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
