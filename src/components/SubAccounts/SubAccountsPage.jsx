import { useState, useEffect } from 'react'
import styles from './SubAccountsPage.module.css'

export default function SubAccountsPage({ walletAddr, sessionToken }) {
  const [accounts,     setAccounts]     = useState([])
  const [loading,      setLoading]      = useState(true)
  const [showCreate,   setShowCreate]   = useState(false)
  const [creating,     setCreating]     = useState(false)
  const [newAccount,   setNewAccount]   = useState({
    name: '', marginAlloc: '', maxPositionUsd: '100000', maxLeverage: '20'
  })
  const [lastCreated,  setLastCreated]  = useState(null)

  useEffect(() => {
    if (!walletAddr) return
    fetchAccounts()
  }, [walletAddr])

  async function fetchAccounts() {
    try {
      const r = await fetch(`/api/accounts/sub?parentId=${walletAddr}`, {
        headers: { 'x-session-token': sessionToken }
      })
      const d = await r.json()
      setAccounts(d.subAccounts || [])
    } catch {
      setAccounts([])
    }
    setLoading(false)
  }

  async function createAccount() {
    if (!newAccount.name) return
    setCreating(true)
    try {
      const r = await fetch('/api/accounts/sub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-token': sessionToken },
        body: JSON.stringify({
          parentId:      walletAddr,
          name:          newAccount.name,
          marginAlloc:   parseFloat(newAccount.marginAlloc) || 0,
          maxPositionUsd:parseFloat(newAccount.maxPositionUsd) || 100000,
          maxLeverage:   parseFloat(newAccount.maxLeverage) || 20,
        })
      })
      const d = await r.json()
      if (d.apiKey) {
        setLastCreated(d)
        setShowCreate(false)
        setNewAccount({ name:'', marginAlloc:'', maxPositionUsd:'100000', maxLeverage:'20' })
        fetchAccounts()
      }
    } catch(e) { console.error(e) }
    setCreating(false)
  }

  async function deactivate(subId) {
    if (!confirm('Deactivate this sub-account?')) return
    await fetch(`/api/accounts/sub/${subId}`, {
      method: 'DELETE',
      headers: { 'x-session-token': sessionToken }
    })
    fetchAccounts()
  }

  if (!walletAddr) return (
    <div className={styles.empty}>Connect your wallet to manage sub-accounts</div>
  )

  return (
    <div className={styles.page}>

      {/* API Key Alert */}
      {lastCreated && (
        <div className={styles.apiAlert}>
          <div className={styles.apiAlertTitle}>Save your API key - it will not be shown again</div>
          <div className={styles.apiKeyBox}>
            <code className={styles.apiKey}>{lastCreated.apiKey}</code>
            <button onClick={() => { navigator.clipboard.writeText(lastCreated.apiKey) }} className={styles.copyBtn}>Copy</button>
          </div>
          <button className={styles.alertClose} onClick={() => setLastCreated(null)}>Dismiss</button>
        </div>
      )}

      {/* Header */}
      <div className={styles.header}>
        <div>
          <div className={styles.title}>Sub-Accounts</div>
          <div className={styles.subtitle}>{accounts.length}/20 sub-accounts used</div>
        </div>
        <button className={styles.createBtn} onClick={() => setShowCreate(true)}>
          + New Sub-Account
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className={styles.createForm}>
          <div className={styles.formTitle}>Create Sub-Account</div>
          <div className={styles.formGrid}>
            <div className={styles.formField}>
              <label>Name</label>
              <input className={styles.input} placeholder="e.g. BTC Desk"
                value={newAccount.name} onChange={e => setNewAccount(a=>({...a,name:e.target.value}))} />
            </div>
            <div className={styles.formField}>
              <label>Margin Allocation (USDC)</label>
              <input className={styles.input} type="number" placeholder="0"
                value={newAccount.marginAlloc} onChange={e => setNewAccount(a=>({...a,marginAlloc:e.target.value}))} />
            </div>
            <div className={styles.formField}>
              <label>Max Position (USD)</label>
              <input className={styles.input} type="number"
                value={newAccount.maxPositionUsd} onChange={e => setNewAccount(a=>({...a,maxPositionUsd:e.target.value}))} />
            </div>
            <div className={styles.formField}>
              <label>Max Leverage</label>
              <input className={styles.input} type="number"
                value={newAccount.maxLeverage} onChange={e => setNewAccount(a=>({...a,maxLeverage:e.target.value}))} />
            </div>
          </div>
          <div className={styles.formActions}>
            <button className={styles.cancelBtn} onClick={() => setShowCreate(false)}>Cancel</button>
            <button className={styles.confirmBtn} onClick={createAccount} disabled={creating}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {/* Accounts list */}
      {loading ? (
        <div className={styles.empty}>Loading...</div>
      ) : accounts.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>Sub-Accounts</div>
          <div className={styles.emptyTitle}>No sub-accounts yet</div>
          <div className={styles.emptyText}>Create sub-accounts for different trading strategies or desks</div>
          <button className={styles.createBtn} onClick={() => setShowCreate(true)}>Create your first sub-account</button>
        </div>
      ) : (
        <div className={styles.table}>
          <div className={styles.thead}>
            <span>Name</span><span>Status</span><span>Margin</span>
            <span>Max Position</span><span>Max Leverage</span><span>Actions</span>
          </div>
          {accounts.map(acc => (
            <div key={acc.subId} className={`${styles.row} ${acc.status==='inactive'?styles.rowInactive:''}`}>
              <span className={styles.accName}>{acc.name}</span>
              <span className={`${styles.status} ${acc.status==='active'?styles.statusActive:styles.statusInactive}`}>
                {acc.status}
              </span>
              <span>${(acc.marginAlloc||0).toLocaleString()}</span>
              <span>${(acc.maxPosition||acc.maxPositionUsd||0).toLocaleString()}</span>
              <span>{acc.maxLeverage}x</span>
              <div className={styles.actions}>
                {acc.status === 'active' && (
                  <button className={styles.deactivateBtn} onClick={() => deactivate(acc.subId)}>
                    Deactivate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
