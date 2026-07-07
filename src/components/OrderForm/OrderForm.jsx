import { useState, useRef, useCallback } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import { useToast } from '../Notifications/ToastContext'
import { useSoundAlerts } from '../../hooks/useSoundAlerts'
import ScalePreview from './ScalePreview'
import styles from './OrderForm.module.css'

const ORDER_TYPES = ['Market', 'Limit', 'Iceberg']
const PRO_TYPES    = ['Scale','Stop Limit','Stop Market','Take Limit','Take Market','TWAP']
const NEEDS_TRIGGER= ['Stop Limit','Stop Market','Take Limit','Take Market']

export default function OrderForm({
  market, side, setSide, markPrice, account,
  walletAddr, sessionToken, privateMode, setPrivateMode,
  leverage, setLeverage, marginMode, setMarginMode,
  positionMode, setPositionMode, onOpenDeposit
}) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { playFill, playError } = useSoundAlerts()
  const [orderType,   setOrderType]   = useState('Limit')
  const [proType,     setProType]     = useState('Stop Limit')
  const [showProMenu, setShowProMenu] = useState(false)
  const isProType = PRO_TYPES.includes(orderType)
  const needsTrigger = NEEDS_TRIGGER.includes(orderType)
  const [size,        setSize]        = useState('')
  const [price,       setPrice]       = useState('')
  const [sizePercent, setSizePercent] = useState(0)
  const [reduceOnly,  setReduceOnly]  = useState(false)
  const [tpsl,        setTpsl]        = useState(false)
  const [tpPrice,     setTpPrice]     = useState('')
  const [slPrice,     setSlPrice]     = useState('')
  const [triggerPrice, setTriggerPrice] = useState('')
  const [tif,         setTif]         = useState('GTC')
  const [visibleSize, setVisibleSize] = useState('')
  const [twapDurationH, setTwapDurationH] = useState('')
  const [twapDurationM, setTwapDurationM] = useState('')
  const [twapInterval,  setTwapInterval]  = useState('')
  const [scaleStartPrice, setScaleStartPrice] = useState('')
  const [scaleEndPrice,   setScaleEndPrice]   = useState('')
  const [scaleLevels,     setScaleLevels]     = useState('10')
  const [sizeUnit,    setSizeUnit]    = useState('BTC')
  const [submitting,  setSubmitting]  = useState(false)
  const [result,      setResult]      = useState(null)
  const [showGtcMenu, setShowGtcMenu] = useState(false)
  const [activeAction, setActiveAction] = useState('perps')

  const sliderRef = useRef(null)
  const balance   = account?.balance         ?? 0
  const avail     = account?.availableMargin ?? 0

  const makeDrag = useCallback((ref, fn) => e => {
    e.preventDefault()
    const move = ev => {
      if (!ref.current) return
      const r = ref.current.getBoundingClientRect()
      fn(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)))
    }
    move(e)
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup',
      () => window.removeEventListener('mousemove', move),
      { once: true })
  }, [])

  const onSizeDrag = useCallback(pct => {
    const p = Math.round(pct * 100)
    setSizePercent(p)
    if (balance > 0 && markPrice) {
      setSize(((balance * leverage * p) / 100 / markPrice).toFixed(4))
    }
  }, [balance, leverage, markPrice])

  async function placeOrder() {
    if (!walletAddr) {
      toast({ message: 'Connect wallet first', type: 'warning' })
      return
    }
    setSubmitting(true); setResult(null)
    try {
      // Iceberg sends type=limit with visibleSize; all others send their own type
      const wireType = orderType === 'Iceberg' ? 'limit' : orderType.toLowerCase().replace(' ', '_')
      const orderPayload = {
        pair: market,
        side: side === 'buy' ? 'buy' : 'sell',
        type: wireType,
        size: parseFloat(size) || 0,
        price: orderType !== 'Market' ? parseFloat(price) : undefined,
        timeInForce: tif,
        reduceOnly,
        privateMode,
      }
      // Iceberg: attach visibleSize for gateway validation
      if (orderType === 'Iceberg' && visibleSize) {
        orderPayload.visibleSize = parseFloat(visibleSize)
      }
      // Stop/Take: attach triggerPrice
      if (needsTrigger && triggerPrice) {
        orderPayload.triggerPrice = parseFloat(triggerPrice)
      }
      // TWAP: attach duration and interval
      if (orderType === 'TWAP') {
        const durationSec = (parseInt(twapDurationH) || 0) * 3600 + (parseInt(twapDurationM) || 0) * 60
        const intervalSec = (parseInt(twapInterval) || 0) * 60
        orderPayload.duration_sec = durationSec
        orderPayload.interval_sec = intervalSec
      }
      // Scale: attach price range and levels
      if (orderType === 'Scale') {
        orderPayload.startPrice = parseFloat(scaleStartPrice) || 0
        orderPayload.endPrice   = parseFloat(scaleEndPrice) || 0
        orderPayload.levels     = parseInt(scaleLevels) || 10
        delete orderPayload.price  // scale uses startPrice/endPrice, not single price
      }
      if (tpsl && tpPrice) orderPayload.takeProfit = parseFloat(tpPrice)
      if (tpsl && slPrice) orderPayload.stopLoss = parseFloat(slPrice)

      const endpoint = privateMode ? '/api/orders/private' : '/api/orders'
      console.log('[order] Submitting to', endpoint, orderPayload)
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': sessionToken,
        },
        body: JSON.stringify(orderPayload)
      })
      const data = await resp.json()
      console.log('[order] Response:', data)
      setResult(data)
      if (data.error) {
        toast({ message: `Order failed: ${data.error}`, type: 'error' })
        playError()
      } else {
        const sizeStr = parseFloat(size).toFixed(4)
        const icebergTag = orderType === 'Iceberg' ? ` (iceberg, visible=${visibleSize})` : ''
        const scaleTag = orderType === 'Scale' ? ` (scale, ${data.levels || scaleLevels} levels)` : ''
        toast({ message: `${side === 'buy' ? 'Buy' : 'Sell'} ${sizeStr} ${market} placed${icebergTag}${scaleTag}`, type: 'success' })
        playFill(side)
      }
    } catch(e) {
      setResult({ error: e.message })
      toast({ message: `Order error: ${e.message}`, type: 'error' })
    }
    setSubmitting(false)
  }

  const liqPrice = size && markPrice && leverage
    ? side === 'buy'
      ? (markPrice * (1 - 1/leverage + 0.005)).toFixed(2)
      : (markPrice * (1 + 1/leverage - 0.005)).toFixed(2)
    : null
  const orderVal = size && markPrice
    ? (parseFloat(size) * markPrice).toFixed(2)
    : null
  const marginReq = size && markPrice && leverage
    ? ((parseFloat(size) * markPrice) / leverage).toFixed(2)
    : null

  const leverageOptions = [5, 10, 20, 25, 50]

  return (
    <div className={styles.panel}>

      {/* Top row: Cross | 20x | One-Way */}
      <div className={styles.topRow}>
        <button
          className={styles.topBtn}
          onClick={() => setMarginMode(m => m === 'Cross' ? 'Isolated' : 'Cross')}
        >
          {marginMode}
        </button>
        <button
          className={`${styles.topBtn} ${styles.topBtnBlue}`}
          onClick={() => {
            const i = leverageOptions.indexOf(leverage)
            setLeverage(leverageOptions[(i+1) % leverageOptions.length])
          }}
        >
          {leverage}x
        </button>
        <button
          className={styles.topBtn}
          onClick={() => setPositionMode(m => m === 'One-Way' ? 'Hedge' : 'One-Way')}
        >
          {positionMode}
        </button>
      </div>

      {/* Order type tabs */}
      <div className={styles.typeTabs}>
        {ORDER_TYPES.map(t => (
          <button
            key={t}
            className={`${styles.typeTab} ${orderType===t ? styles.typeActive : ''}`}
            onClick={() => setOrderType(t)}
          >{t}</button>
        ))}
        {/* Pro dropdown tab */}
        <div className={styles.proWrap}>
          <button
            className={`${styles.typeTab} ${isProType ? styles.typeActive : ''}`}
            onClick={() => setShowProMenu(m => !m)}
          >
            {isProType ? orderType : proType}
            <span className={styles.proArrow}>
              {showProMenu ? ' \u2227' : ' \u2228'}
            </span>
          </button>
          {showProMenu && (
            <div className={styles.proMenu}>
              {PRO_TYPES.map(t => (
                <div
                  key={t}
                  className={`${styles.proOpt} ${orderType===t ? styles.proOptActive : ''}`}
                  onClick={() => {
                    setOrderType(t)
                    setProType(t)
                    setShowProMenu(false)
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Buy / Sell — both always colored */}
      <div className={styles.buySell}>
        <button
          className={`${styles.buyBtn} ${side === 'buy' ? styles.buyActive : styles.buyInactive}`}
          onClick={() => setSide('buy')}
        >
          {t('buy_long')}
        </button>
        <button
          className={`${styles.sellBtn} ${side === 'sell' ? styles.sellActive : styles.sellInactive}`}
          onClick={() => setSide('sell')}
        >
          {t('sell_short')}
        </button>
      </div>

      {/* Available / Position */}
      <div className={styles.availRow}>
        <div className={styles.availLine}>
          <span className={styles.availLabel}>{t('available_trade')}</span>
          <span className={styles.availVal}>{avail.toFixed(2)} USDC</span>
        </div>
        <div className={styles.availLine}>
          <span className={styles.availLabel}>{t('current_position')}</span>
          <span className={styles.availVal}>0.00000 {market.split('-')[0]}</span>
        </div>
      </div>

      {/* Trigger Price (stop/take orders) */}
      {needsTrigger && (
        <div className={styles.inputBox}>
          <span className={styles.inputLabel} style={{ color: 'var(--yellow)', fontSize: 11 }}>Trigger</span>
          <input
            className={styles.input}
            type="number"
            placeholder="Trigger Price (USDC)"
            value={triggerPrice}
            onChange={e => setTriggerPrice(e.target.value)}
          />
          <span className={styles.midLabel}>USDC</span>
        </div>
      )}

      {/* Price input (limit orders) */}
      {orderType !== 'Market' && (
        <div className={styles.inputBox}>
          <input
            className={styles.input}
            type="number"
            placeholder="Price (USDC)"
            value={price}
            onChange={e => setPrice(e.target.value)}
          />
          <button className={styles.midBtn}>
            {price || (markPrice?.toFixed(0) || '\u2014')}
            &nbsp;
            <span className={styles.midLabel}>Mid</span>
          </button>
        </div>
      )}

      {/* Size input */}
      <div className={styles.inputBox}>
        <span className={styles.inputLabel}>{t('size')}</span>
        <input
          className={styles.input}
          type="number"
          placeholder="0"
          value={size}
          onChange={e => setSize(e.target.value)}
        />
        <span className={styles.sizeRight}>
          <span className={styles.sizeVal}>0</span>
          <span className={styles.sizeUnit}>{sizeUnit} \u25BE</span>
        </span>
      </div>

      {/* Iceberg: visible size input */}
      {orderType === 'Iceberg' && (
        <div className={styles.inputBox}>
          <span className={styles.inputLabel}>Visible</span>
          <input
            className={styles.input}
            type="number"
            placeholder="Visible size"
            value={visibleSize}
            onChange={e => setVisibleSize(e.target.value)}
          />
          <span className={styles.midLabel}>{sizeUnit}</span>
        </div>
      )}

      {/* Size Slider */}
      <div
        className={styles.sliderWrap}
        ref={sliderRef}
        onMouseDown={makeDrag(sliderRef, onSizeDrag)}
      >
        <div className={styles.sliderTrack}>
          <div className={styles.sliderFill}
            style={{ width: `${sizePercent}%` }} />
          <div className={styles.sliderThumb}
            style={{ left: `${sizePercent}%` }} />
          {[25, 50, 75].map(p => (
            <div key={p} className={styles.sliderTick}
              style={{ left: `${p}%` }} />
          ))}
        </div>
        <div className={styles.sliderLabels}>
          <span onClick={() => setSizePercent(0)}>0</span>
          <span onClick={() => {
            setSizePercent(25)
            if (balance > 0 && markPrice) setSize(((balance*leverage*25)/100/markPrice).toFixed(4))
          }}>25</span>
          <span onClick={() => {
            setSizePercent(50)
            if (balance > 0 && markPrice) setSize(((balance*leverage*50)/100/markPrice).toFixed(4))
          }}>50</span>
          <span onClick={() => {
            setSizePercent(75)
            if (balance > 0 && markPrice) setSize(((balance*leverage*75)/100/markPrice).toFixed(4))
          }}>75</span>
          <span onClick={() => {
            setSizePercent(100)
            if (balance > 0 && markPrice) setSize(((balance*leverage)/markPrice).toFixed(4))
          }}>100</span>
        </div>
      </div>

      {/* TWAP fields */}
      {orderType === 'TWAP' && (
        <div className={styles.twapFields}>
          <div className={styles.twapRow}>
            <span>{t('running_time')}</span>
            <div className={styles.twapInputs}>
              <input className={styles.twapInput} placeholder="0" type="number"
                value={twapDurationH} onChange={e => setTwapDurationH(e.target.value)} />
              <span>H</span>
              <input className={styles.twapInput} placeholder="0" type="number"
                value={twapDurationM} onChange={e => setTwapDurationM(e.target.value)} />
              <span>M</span>
            </div>
          </div>
          <div className={styles.twapRow}>
            <span>{t('interval')}</span>
            <div className={styles.twapInputs}>
              <input className={styles.twapInput} placeholder="1" type="number"
                value={twapInterval} onChange={e => setTwapInterval(e.target.value)} />
              <span>Min</span>
            </div>
          </div>
        </div>
      )}

      {/* Scale fields */}
      {orderType === 'Scale' && (
        <>
          <div className={styles.twapFields}>
            <div className={styles.twapRow}>
              <span>Start Price</span>
              <div className={styles.twapInputs}>
                <input className={styles.twapInput} placeholder="60000" type="number"
                  value={scaleStartPrice} onChange={e => setScaleStartPrice(e.target.value)}
                  style={{ width: 90 }} />
                <span>USDC</span>
              </div>
            </div>
            <div className={styles.twapRow}>
              <span>End Price</span>
              <div className={styles.twapInputs}>
                <input className={styles.twapInput} placeholder="65000" type="number"
                  value={scaleEndPrice} onChange={e => setScaleEndPrice(e.target.value)}
                  style={{ width: 90 }} />
                <span>USDC</span>
              </div>
            </div>
            <div className={styles.twapRow}>
              <span>Levels</span>
              <div className={styles.twapInputs}>
                <input className={styles.twapInput} placeholder="10" type="number"
                  value={scaleLevels} onChange={e => setScaleLevels(e.target.value)}
                  min="2" max="100" style={{ width: 50 }} />
                <span>orders</span>
              </div>
            </div>
          </div>
          <ScalePreview
            startPrice={scaleStartPrice}
            endPrice={scaleEndPrice}
            levels={scaleLevels}
            totalSize={size}
            side={side}
          />
        </>
      )}

      {/* Checkboxes */}
      <div className={styles.checkRow}>
        <label className={styles.check}>
          <input type="checkbox"
            checked={reduceOnly}
            onChange={e => setReduceOnly(e.target.checked)} />
          <span>{t('reduce_only')}</span>
        </label>
        <div className={styles.tifGroup}>
          <button className={styles.tifBtn}>TIF</button>
          <div className={styles.gtcWrap}>
            <button
              className={styles.gtcBtn}
              onClick={() => setShowGtcMenu(m => !m)}
            >
              {tif} <span className={styles.gtcArrow}>\u25BE</span>
            </button>
            {showGtcMenu && (
              <div className={styles.gtcMenu}>
                {['GTC','IOC','FOK','POST'].map(v => (
                  <div key={v} className={styles.gtcOpt}
                    onClick={() => { setTif(v); setShowGtcMenu(false) }}>
                    {v}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <label className={styles.check} style={{ marginTop: '-2px' }}>
        <input type="checkbox"
          checked={tpsl}
          onChange={e => setTpsl(e.target.checked)} />
        <span>{t('tp_sl')}</span>
      </label>

      {tpsl && (
        <div className={styles.tpslFields}>
          <div className={styles.inputBox}>
            <span className={styles.inputLabel} style={{ color: 'var(--green)', fontSize: 11 }}>TP</span>
            <input
              className={styles.input}
              type="number"
              placeholder="Take Profit Price"
              value={tpPrice}
              onChange={e => setTpPrice(e.target.value)}
            />
            <span className={styles.midLabel}>USDC</span>
          </div>
          <div className={styles.inputBox}>
            <span className={styles.inputLabel} style={{ color: 'var(--red)', fontSize: 11 }}>SL</span>
            <input
              className={styles.input}
              type="number"
              placeholder="Stop Loss Price"
              value={slPrice}
              onChange={e => setSlPrice(e.target.value)}
            />
            <span className={styles.midLabel}>USDC</span>
          </div>
        </div>
      )}

      {/* Privacy Toggle */}
      <div className={styles.privacyRow}>
        <span className={styles.privacyIcon}>{'\uD83D\uDD12'}</span>
        <span className={styles.privacyLabel}>{t('private_label')}</span>
        <button
          className={`${styles.toggle} ${privateMode ? styles.toggleOn : ''}`}
          onClick={() => setPrivateMode(m => !m)}
          title={privateMode
            ? 'Private \u2014 orders encrypted, frontrunning impossible'
            : 'Enable private orders'}
        >
          <span className={styles.toggleThumb} />
        </button>
      </div>

      {privateMode && (
        <div className={styles.privateBanner}>
          {t('encrypted_banner')}
        </div>
      )}

      {/* Connect / Place order */}
      {walletAddr ? (
        <button
          className={`${styles.actionBtn} ${side==='buy' ? styles.actionBuy : styles.actionSell}`}
          onClick={placeOrder}
          disabled={submitting}
        >
          {submitting ? t('placing') : (side==='buy' ? t('buy_long') : t('sell_short'))}
        </button>
      ) : (
        <button className={styles.connectBtn}>{t('connect')}</button>
      )}

      {result?.error && (
        <div className={styles.errorBox}>{result.error}</div>
      )}

      {/* Trade details */}
      <div className={styles.details}>
        <div className={styles.detRow}>
          <span>{t('liq_price')}</span>
          <span>{liqPrice ? `$${liqPrice}` : 'N/A'}</span>
        </div>
        <div className={styles.detRow}>
          <span>{t('order_value')}</span>
          <span>{orderVal ? `$${orderVal}` : 'N/A'}</span>
        </div>
        <div className={styles.detRow}>
          <span>{t('margin_required')}</span>
          <span>{marginReq ? `$${marginReq}` : 'N/A'}</span>
        </div>
        <div className={styles.detRow}>
          <span>{t('fees')}</span>
          <span>0.0450% / 0.0150%</span>
        </div>
      </div>

      {/* Deposit */}
      <button className={styles.depositBtn} onClick={onOpenDeposit}>{t('deposit')}</button>

      {/* Perps / Withdraw toggle tabs */}
      <div className={styles.dualRow}>
        <button
          className={`${styles.dualBtn} ${activeAction === 'perps' ? styles.dualActive : ''}`}
          onClick={() => setActiveAction('perps')}
        >
          {t('perps_spot')}
        </button>
        <button
          className={`${styles.dualBtn} ${activeAction === 'withdraw' ? styles.dualActive : ''}`}
          onClick={() => setActiveAction('withdraw')}
        >
          {t('withdraw')}
        </button>
      </div>

      {/* Account Equity */}
      <div className={styles.equity}>
        <div className={styles.equityTitle}>{t('account_equity')}</div>
        <div className={styles.equityRow}>
          <span>{t('spot')}</span><span>$0.00</span>
        </div>
        <div className={styles.equityRow}>
          <span>{t('perps')}</span><span>$0.00</span>
        </div>
        <div className={styles.equityDivider} />
        <div className={`${styles.equityRow} ${styles.equitySection}`}>
          <span>{t('perps_overview')}</span><span></span>
        </div>
        <div className={styles.equityRow}>
          <span>{t('balance')}</span><span>$0.00</span>
        </div>
        <div className={styles.equityRow}>
          <span>{t('unrealized_pnl')}</span><span>$0.00</span>
        </div>
        <div className={styles.equityRow}>
          <span>{t('cross_margin_ratio')}</span>
          <span className={styles.green}>0.00%</span>
        </div>
        <div className={styles.equityRow}>
          <span>{t('maintenance_margin')}</span><span>$0.00</span>
        </div>
        <div className={styles.equityRow}>
          <span>{t('cross_account_leverage')}</span><span>0.00x</span>
        </div>
      </div>

    </div>
  )
}
