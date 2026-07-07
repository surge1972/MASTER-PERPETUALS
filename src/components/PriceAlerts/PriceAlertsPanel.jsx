import { useState, useEffect } from 'react'
import { useToast } from '../Notifications/ToastContext'
import styles from './PriceAlertsPanel.module.css'

export default function PriceAlertsPanel({ walletAddr, sessionToken, markPrice, market }) {
  const [alerts,    setAlerts]    = useState([])
  const [condition, setCondition] = useState('above')
  const [price,     setPrice]     = useState('')
  const [loading,   setLoading]   = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (!walletAddr) return
    fetchAlerts()
  }, [walletAddr])

  async function fetchAlerts() {
    const r = await fetch(`/api/alerts/${walletAddr}`, {
      headers: sessionToken ? { 'x-session-token': sessionToken } : {}
    }).catch(() => null)
    if (r) {
      const d = await r.json()
      setAlerts(d.alerts || [])
    }
  }

  async function createAlert() {
    if (!price || !walletAddr) return
    setLoading(true)
    const r = await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': sessionToken },
      body: JSON.stringify({ userId: walletAddr, market, condition, price: parseFloat(price) })
    }).catch(() => null)
    if (r?.ok) {
      const d = await r.json()
      if (d.success) {
        setAlerts(prev => [...prev, d.alert])
        setPrice('')
        toast({ message: `Alert set: ${market} ${condition} $${price}`, type: 'success' })
      }
    }
    setLoading(false)
  }

  async function deleteAlert(alertId) {
    await fetch(`/api/alerts/${walletAddr}/${alertId}`, {
      method: 'DELETE',
      headers: sessionToken ? { 'x-session-token': sessionToken } : {}
    }).catch(() => {})
    setAlerts(prev => prev.filter(a => a.id !== alertId))
  }

  return (
    <div className={styles.panel}>
      <div className={styles.title}>Price Alerts</div>
      <div className={styles.markRow}>
        <span className={styles.markLabel}>Current {market}</span>
        <span className={styles.markPrice}>${markPrice?.toLocaleString('en-US',{minimumFractionDigits:2}) || '—'}</span>
      </div>

      {/* Create alert */}
      <div className={styles.createRow}>
        <div className={styles.conditionToggle}>
          <button
            className={`${styles.condBtn} ${condition==='above'?styles.condActive:''}`}
            onClick={() => setCondition('above')}>
            ▲ Above
          </button>
          <button
            className={`${styles.condBtn} ${condition==='below'?styles.condActive:''}`}
            onClick={() => setCondition('below')}>
            ▼ Below
          </button>
        </div>
        <div className={styles.priceRow}>
          <input
            className={styles.priceInput}
            type="number"
            placeholder={markPrice?.toFixed(0) || '68000'}
            value={price}
            onChange={e => setPrice(e.target.value)}
          />
          <button
            className={styles.addBtn}
            onClick={createAlert}
            disabled={loading || !price || !walletAddr}
          >
            {loading ? '...' : '+ Alert'}
          </button>
        </div>
        {markPrice && price && (
          <div className={styles.alertPreview}>
            Alert when {market} goes {condition} ${parseFloat(price).toLocaleString()}
            {' '}({condition === 'above' ? '+' : '-'}
            {Math.abs(((parseFloat(price)/markPrice)-1)*100).toFixed(1)}%)
          </div>
        )}
      </div>

      {/* Alert list */}
      <div className={styles.alertList}>
        {alerts.length === 0 ? (
          <div className={styles.empty}>
            {walletAddr ? 'No price alerts set' : 'Connect wallet to set alerts'}
          </div>
        ) : alerts.map(a => (
          <div key={a.id}
            className={`${styles.alertRow} ${!a.active?styles.alertTriggered:''}`}>
            <div className={styles.alertInfo}>
              <span className={`${styles.alertCondition} ${a.condition==='above'?styles.green:styles.red}`}>
                {a.condition === 'above' ? '▲' : '▼'} {a.condition}
              </span>
              <span className={styles.alertPrice}>${a.price.toLocaleString()}</span>
              <span className={styles.alertMarket}>{a.market}</span>
            </div>
            <div className={styles.alertMeta}>
              {a.triggeredAt ? (
                <span className={styles.triggered}>✅ Triggered</span>
              ) : (
                <span className={styles.alertStatus}>Active</span>
              )}
              <button className={styles.deleteBtn} onClick={() => deleteAlert(a.id)}>✕</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
