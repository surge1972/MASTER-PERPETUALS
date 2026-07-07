import { useState, useCallback } from 'react'
import ErrorBoundary from './components/ErrorBoundary'
import ApiDocsPage from './components/ApiDocs/ApiDocsPage'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import PointsPage from './components/Points/PointsPage'
import ReferralPage from './components/Referral/ReferralPage'
import SubAccountsPage from './components/SubAccounts/SubAccountsPage'
import Header from './components/Header/Header'
import TickerBar from './components/TickerBar/TickerBar'
import ChartPanel from './components/ChartPanel/ChartPanel'
import OrderBook from './components/OrderBook/OrderBook'
import OrderForm from './components/OrderForm/OrderForm'
import BottomPanel from './components/BottomPanel/BottomPanel'
import MobileOrderSheet from './components/OrderForm/MobileOrderSheet'
import IntelligencePanel from './components/Intelligence/IntelligencePanel'
import MarketsModal from './components/Modals/MarketsModal'
import SettingsPanel from './components/Modals/SettingsPanel'
import LeaderboardPage from './components/Leaderboard/LeaderboardPage'
import DepositModal from './components/DepositModal/DepositModal'
import WalletModal from './components/Modals/WalletModal'
import { useSurgeWS } from './hooks/useSurgeWS'
import { useSurgeData } from './hooks/useSurgeData'
import './App.css'

export default function App() {
  const [market,       setMarket]       = useState(() => {
    const p = new URLSearchParams(window.location.search)
    return p.get('market') || 'BTC-PERP'
  })
  const [side,         setSide]         = useState('buy')
  const [walletAddr,   setWalletAddr]   = useState(null)
  const [privateMode,  setPrivateMode]  = useState(false)
  const [showMarkets,  setShowMarkets]  = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [sessionToken, setSessionToken] = useState(null)
  const [leverage,     setLeverage]     = useState(20)
  const [marginMode,   setMarginMode]   = useState('Cross')
  const [positionMode, setPositionMode] = useState('One-Way')
  const [activePage,   setActivePage]   = useState('trade')
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [showDeposit,     setShowDeposit]     = useState(false)
  const [showWallet,      setShowWallet]      = useState(false)
  const [connectedWallet, setConnectedWallet] = useState(null)

  const { orderbook, recentTrades, markPrice, connected } = useSurgeWS(market)
  const { positions, account, fundingRates }   = useSurgeData(market, walletAddr, sessionToken)

  useKeyboardShortcuts({
    setSide,
    onTogglePrivate: () => setPrivateMode(m => !m),
    onOpenMarkets:   () => setShowMarkets(true),
    onOpenSettings:  () => setShowSettings(true),
  })

  const connectWallet = useCallback(() => {
    if (walletAddr) {
      // Already connected — disconnect
      setWalletAddr(null)
      setSessionToken(null)
      setConnectedWallet(null)
      console.log('[wallet] Disconnected')
      return
    }
    setShowWallet(true)
  }, [walletAddr])

  const handleWalletConnected = useCallback((addr, token, walletId) => {
    setWalletAddr(addr)
    setSessionToken(token)
    setConnectedWallet(walletId)
    console.log(`[wallet] Connected via ${walletId}:`, addr)
  }, [])

  const handleMarketChange = (pair) => {
    setMarket(pair)
    const url = new URL(window.location)
    url.searchParams.set('market', pair)
    window.history.replaceState({}, '', url)
  }

  return (
    <div className="app">
      <Header
        walletAddr={walletAddr}
        onConnect={connectWallet}
        onOpenSettings={() => setShowSettings(true)}
        onNavigate={setActivePage}
        activePage={activePage}
        onOpenLeaderboard={() => setShowLeaderboard(true)}
        wsConnected={connected}
      />
      {activePage === 'referral' && (
        <div style={{flex:1,overflow:'auto'}}>
          <ReferralPage walletAddr={walletAddr} sessionToken={sessionToken} />
        </div>
      )}
      {activePage === 'subaccounts' && (
        <div style={{flex:1,overflow:'auto'}}>
          <SubAccountsPage walletAddr={walletAddr} sessionToken={sessionToken} />
        </div>
      )}
      {activePage === 'points' && (
        <div style={{flex:1,overflow:'auto'}}>
          <PointsPage walletAddr={walletAddr} sessionToken={sessionToken} />
        </div>
      )}
      {activePage === 'docs' && (
        <div style={{flex:1,overflow:'hidden',display:'flex'}}>
          <ApiDocsPage />
        </div>
      )}
      {activePage === 'intelligence' && (
        <div style={{flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
          <IntelligencePanel walletAddr={walletAddr} />
        </div>
      )}
      {activePage === 'trade' && <div className="body">
        <div className="left-col">
          <TickerBar
            market={market}
            markPrice={markPrice}
            fundingRate={fundingRates?.[market]}
            onOpenMarkets={() => setShowMarkets(true)}
          />
          <ChartPanel market={market} orderbook={orderbook} markPrice={markPrice} />
        </div>
        <div className="mid-col">
          <OrderBook
            orderbook={orderbook}
            recentTrades={recentTrades}
            markPrice={markPrice}
          />
        </div>
        <div className="right-col">
          <OrderForm
            market={market}
            side={side}
            setSide={setSide}
            markPrice={markPrice}
            account={account}
            walletAddr={walletAddr}
            sessionToken={sessionToken}
            privateMode={privateMode}
            setPrivateMode={setPrivateMode}
            leverage={leverage}
            setLeverage={setLeverage}
            marginMode={marginMode}
            setMarginMode={setMarginMode}
            positionMode={positionMode}
            setPositionMode={setPositionMode}
            onOpenDeposit={() => setShowDeposit(true)}
          />
        </div>
        <div className="bottom-col">
          <BottomPanel
            positions={positions}
            walletAddr={walletAddr}
            sessionToken={sessionToken}
            market={market}
            markPrice={markPrice}
          />
        </div>
      </div>}
      {activePage === 'trade' && (
        <MobileOrderSheet
          market={market}
          markPrice={markPrice}
          walletAddr={walletAddr}
          sessionToken={sessionToken}
          side={side}
          setSide={setSide}
        />
      )}
      {showMarkets  && <MarketsModal   onClose={() => setShowMarkets(false)}  onSelect={handleMarketChange} />}
      {showSettings && <SettingsPanel  onClose={() => setShowSettings(false)} />}
      {showLeaderboard && <LeaderboardPage walletAddr={walletAddr} onClose={() => setShowLeaderboard(false)} />}
      {showDeposit && <DepositModal walletAddr={walletAddr} sessionToken={sessionToken} onClose={() => setShowDeposit(false)} />}
      {showWallet && <WalletModal onClose={() => setShowWallet(false)} onConnected={handleWalletConnected} />}
    </div>
  )
}
