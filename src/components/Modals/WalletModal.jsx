import { useState } from 'react'
import styles from './Modal.module.css'
import w from './WalletModal.module.css'

const WALLETS = [
  { id: 'metamask',      name: 'MetaMask',        icon: '\uD83E\uDD8A', chain: 'evm',    detect: () => !!window.ethereum?.isMetaMask },
  { id: 'phantom',       name: 'Phantom',         icon: '\uD83D\uDC7B', chain: 'multi',  detect: () => !!window.phantom?.ethereum || !!window.solana?.isPhantom },
  { id: 'coinbase',      name: 'Coinbase Wallet',icon: '\uD83D\uDD35', chain: 'evm',    detect: () => !!window.ethereum?.isCoinbaseWallet || !!window.coinbaseWalletExtension },
  { id: 'trustwallet',   name: 'Trust Wallet',    icon: '\uD83D\uDEE1\uFE0F', chain: 'multi',  detect: () => !!window.trustwallet || !!window.ethereum?.isTrust },
  { id: 'okx',           name: 'OKX Wallet',      icon: '\u26AB',       chain: 'multi',  detect: () => !!window.okxwallet },
  { id: 'rabby',         name: 'Rabby',           icon: '\uD83D\uDC30', chain: 'evm',    detect: () => !!window.ethereum?.isRabby },
  { id: 'walletconnect', name: 'WalletConnect',   icon: '\uD83D\uDD17', chain: 'evm',    detect: () => true },
  { id: 'binance',       name: 'Binance Wallet',  icon: '\uD83D\uDFE1', chain: 'evm',    detect: () => !!window.BinanceChain },
  { id: 'brave',         name: 'Brave Wallet',    icon: '\uD83E\uDD81', chain: 'evm',    detect: () => !!window.ethereum?.isBraveWallet },
  { id: 'backpack',      name: 'Backpack',        icon: '\uD83C\uDF92', chain: 'multi',  detect: () => !!window.backpack },
]

function getProvider(walletId) {
  switch (walletId) {
    case 'metamask':
      if (window.ethereum?.providers) {
        return window.ethereum.providers.find(p => p.isMetaMask) || window.ethereum
      }
      return window.ethereum
    case 'phantom':
      return window.phantom?.ethereum || window.ethereum
    case 'coinbase':
      return window.coinbaseWalletExtension || window.ethereum
    case 'trustwallet':
      return window.trustwallet || window.ethereum
    case 'okx':
      return window.okxwallet || window.ethereum
    case 'rabby':
      return window.ethereum
    case 'binance':
      return window.BinanceChain || window.ethereum
    case 'brave':
      return window.ethereum
    case 'backpack':
      return window.backpack?.ethereum || window.ethereum
    case 'walletconnect':
      return window.ethereum
    default:
      return window.ethereum
  }
}

export default function WalletModal({ onClose, onConnected }) {
  const [connecting, setConnecting] = useState(null)
  const [error, setError] = useState(null)

  async function connect(wallet) {
    setConnecting(wallet.id)
    setError(null)

    try {
      const provider = getProvider(wallet.id)
      if (!provider) {
        // Wallet not installed — open install page
        const installUrls = {
          metamask: 'https://metamask.io/download/',
          phantom: 'https://phantom.app/download',
          coinbase: 'https://www.coinbase.com/wallet/downloads',
          trustwallet: 'https://trustwallet.com/download',
          okx: 'https://www.okx.com/web3',
          rabby: 'https://rabby.io/',
          binance: 'https://www.bnbchain.org/en/binance-wallet',
          brave: 'https://brave.com/wallet/',
          backpack: 'https://backpack.app/',
        }
        if (installUrls[wallet.id]) {
          window.open(installUrls[wallet.id], '_blank')
        }
        setError(`${wallet.name} not detected. Opening install page...`)
        setConnecting(null)
        return
      }

      const accounts = await provider.request({ method: 'eth_requestAccounts' })
      const addr = accounts?.[0]
      if (!addr) {
        setError('No account selected')
        setConnecting(null)
        return
      }

      // Auth flow: challenge → sign → session
      let sessionToken = null
      try {
        const challengeRes = await fetch(`/api/auth/wallet/challenge?address=${addr}`)
        const challenge = await challengeRes.json()
        if (challenge.nonce) {
          const signature = await provider.request({
            method: 'personal_sign',
            params: [challenge.message, addr],
          })
          const authRes = await fetch('/api/auth/wallet', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              address: addr,
              signature,
              timestamp: Date.now(),
              message: challenge.message,
              nonce: challenge.nonce,
            })
          })
          const authData = await authRes.json()
          if (authData.sessionToken) {
            sessionToken = authData.sessionToken
          }
        }
      } catch (authErr) {
        console.warn('[wallet] Auth flow skipped:', authErr.message)
      }

      onConnected(addr, sessionToken, wallet.id)
      onClose()
    } catch (e) {
      if (e.code === 4001) {
        setError('Connection rejected by user')
      } else {
        setError(e.message?.slice(0, 80) || 'Connection failed')
      }
      setConnecting(null)
    }
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={`${styles.modal} ${w.walletModal}`} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <span>Connect Wallet</span>
          <button onClick={onClose}>{'\u2715'}</button>
        </div>

        <div className={w.walletList}>
          {WALLETS.map(wallet => {
            const detected = wallet.detect()
            const isConnecting = connecting === wallet.id
            return (
              <button
                key={wallet.id}
                className={`${w.walletRow} ${isConnecting ? w.connecting : ''}`}
                onClick={() => connect(wallet)}
                disabled={!!connecting}
              >
                <span className={w.walletIcon}>{wallet.icon}</span>
                <div className={w.walletInfo}>
                  <span className={w.walletName}>{wallet.name}</span>
                  <span className={w.walletChain}>
                    {wallet.chain === 'multi' ? 'EVM + Solana' : 'EVM'}
                  </span>
                </div>
                <span className={w.walletStatus}>
                  {isConnecting ? (
                    <span className={w.spinner} />
                  ) : detected ? (
                    <span className={w.detected}>Detected</span>
                  ) : wallet.id === 'walletconnect' ? (
                    <span className={w.qr}>QR</span>
                  ) : (
                    <span className={w.install}>Install</span>
                  )}
                </span>
              </button>
            )
          })}
        </div>

        {error && <div className={w.error}>{error}</div>}

        <div className={w.footer}>
          By connecting, you agree to the Surge Terms of Service
        </div>
      </div>
    </div>
  )
}
