import { useState } from 'react'
import { useToast } from '../Notifications/ToastContext'
import styles from './DepositModal.module.css'

const CHAINS = [
  { id: 'ethereum', name: 'Ethereum', icon: 'ETH', color: '#627EEA' },
  { id: 'arbitrum', name: 'Arbitrum', icon: 'ARB', color: '#28A0F0' },
  { id: 'base',     name: 'Base',     icon: 'BASE', color: '#0052FF' },
  { id: 'polygon',  name: 'Polygon',  icon: 'MATIC', color: '#8247E5' },
  { id: 'optimism', name: 'Optimism', icon: 'OP', color: '#FF0420' },
]

const TOKENS = [
  { symbol: 'USDC', name: 'USD Coin', decimals: 6 },
  { symbol: 'USDT', name: 'Tether', decimals: 6 },
  { symbol: 'ETH',  name: 'Ethereum', decimals: 18 },
]

export default function DepositModal({ onClose, walletAddr, sessionToken }) {
  const { toast } = useToast()
  const [chain,     setChain]     = useState(CHAINS[0])
  const [token,     setToken]     = useState(TOKENS[0])
  const [amount,    setAmount]    = useState('')
  const [loading,   setLoading]   = useState(false)

  async function handleDeposit() {
    if (!walletAddr) {
      toast({ message: 'Connect wallet first', type: 'warning' })
      return
    }
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) {
      toast({ message: 'Enter a valid amount', type: 'warning' })
      return
    }

    setLoading(true)
    try {
      const resp = await fetch('/api/bridge/deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': sessionToken,
        },
        body: JSON.stringify({
          chain: chain.id,
          token: token.symbol,
          amount: amt,
          wallet: walletAddr,
        })
      })
      const data = await resp.json()
      if (data.error) {
        toast({ message: data.error, type: 'error' })
      } else {
        toast({ message: `Deposit of ${amt} ${token.symbol} initiated from ${chain.name}`, type: 'success' })
        onClose()
      }
    } catch (e) {
      toast({ message: `Deposit failed: ${e.message}`, type: 'error' })
    }
    setLoading(false)
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h3 className={styles.title}>Bridge Deposit</h3>
          <button className={styles.closeBtn} onClick={onClose}>{'\u2715'}</button>
        </div>

        {/* Chain selector */}
        <div className={styles.section}>
          <label className={styles.label}>Source Chain</label>
          <div className={styles.chainGrid}>
            {CHAINS.map(c => (
              <button
                key={c.id}
                className={`${styles.chainBtn} ${chain.id===c.id?styles.chainActive:''}`}
                style={chain.id===c.id ? { borderColor: c.color } : {}}
                onClick={() => setChain(c)}
              >
                <span className={styles.chainIcon} style={{ background: c.color }}>{c.icon[0]}</span>
                <span className={styles.chainName}>{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Token selector */}
        <div className={styles.section}>
          <label className={styles.label}>Token</label>
          <div className={styles.tokenRow}>
            {TOKENS.map(t => (
              <button
                key={t.symbol}
                className={`${styles.tokenBtn} ${token.symbol===t.symbol?styles.tokenActive:''}`}
                onClick={() => setToken(t)}
              >
                {t.symbol}
              </button>
            ))}
          </div>
        </div>

        {/* Amount input */}
        <div className={styles.section}>
          <label className={styles.label}>Amount</label>
          <div className={styles.amountBox}>
            <input
              className={styles.amountInput}
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={e => setAmount(e.target.value)}
            />
            <span className={styles.amountToken}>{token.symbol}</span>
          </div>
          <div className={styles.quickAmounts}>
            {[100, 500, 1000, 5000].map(v => (
              <button key={v} className={styles.quickBtn}
                onClick={() => setAmount(String(v))}>${v}</button>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div className={styles.summary}>
          <div className={styles.summaryRow}>
            <span>From</span>
            <span>{chain.name}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>To</span>
            <span>Surge</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Est. Time</span>
            <span>~2-5 min</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Bridge Fee</span>
            <span>~$0.50</span>
          </div>
        </div>

        <button
          className={styles.depositBtn}
          onClick={handleDeposit}
          disabled={loading || !amount}
        >
          {loading ? 'Processing...' : `Deposit ${amount || '0'} ${token.symbol}`}
        </button>
      </div>
    </div>
  )
}
