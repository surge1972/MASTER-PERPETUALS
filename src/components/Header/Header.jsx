import { useState } from 'react'
import styles from './Header.module.css'
import { useTranslation } from '../../i18n/LanguageContext'
import surgeLogo from '../../assets/surge-logo.png'

export default function Header({ walletAddr, onConnect, onOpenSettings, onNavigate, activePage, onOpenLeaderboard, wsConnected }) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const short = walletAddr
    ? walletAddr.slice(0,6) + '...' + walletAddr.slice(-4)
    : null

  function nav(page) {
    onNavigate?.(page)
    setMenuOpen(false)
  }

  const navItems = (
    <>
      <span className={`${styles.item} ${activePage==='trade'?styles.active:''}`} onClick={()=>nav('trade')}>{t('nav_perpetual')}</span>
      <a href="https://app.surgechain.io/" className={styles.item} target="_blank" rel="noreferrer">Dexview</a>
      <span className={`${styles.item} ${activePage==='docs'?styles.active:''}`} onClick={()=>nav('docs')}>API Docs</span>
      <span className={styles.item}>{t('nav_spot')}</span>
      <a href="https://app.surgechain.io/pumpfun" className={styles.item} target="_blank" rel="noreferrer">Pumpfun</a>
      <a href="https://app.surgechain.io/news" className={styles.item} target="_blank" rel="noreferrer">{t('nav_news')}</a>
      <span className={`${styles.item} ${activePage==='referral'?styles.active:''}`} onClick={()=>nav('referral')}>Referrals</span>
      <span className={styles.item} onClick={()=>{onOpenLeaderboard?.();setMenuOpen(false)}}>{t('nav_leaderboard')}</span>
      <span className={`${styles.item} ${activePage==='points'?styles.active:''}`} onClick={()=>nav('points')}>{t('nav_yield')} {'\u2726'}</span>
      <span className={`${styles.item} ${activePage==='intelligence'?styles.active:''}`} onClick={()=>nav('intelligence')}>Intelligence</span>
    </>
  )

  return (
    <header className={styles.header}>
      <img src={surgeLogo} className={styles.logo} alt="Surge Chain" />
      <nav className={styles.nav}>{navItems}</nav>
      <div className={styles.right}>
        <button className={styles.connectBtn} onClick={onConnect}>
          {short || t('connect_wallet')}
        </button>
        <span
          className={`${styles.wsDot} ${wsConnected ? styles.wsDotOn : styles.wsDotOff}`}
          title={wsConnected ? 'Live data connected' : 'Connecting to live data...'}
        />
        <button className={styles.settingsBtn} onClick={onOpenSettings}>{'\u2699'}</button>
        <button className={styles.menuBtn} onClick={()=>setMenuOpen(o=>!o)}>{menuOpen ? '\u2715' : '\u2630'}</button>
      </div>
      {menuOpen && <div className={styles.mobileNav}>{navItems}</div>}
    </header>
  )
}
