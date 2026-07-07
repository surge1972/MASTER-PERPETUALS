import { useState, useEffect } from 'react'

export function useSurgeData(market, walletAddr, sessionToken) {
  const [positions,    setPositions]    = useState([])
  const [account,      setAccount]      = useState(null)
  const [fundingRates, setFundingRates] = useState({})

  // Funding rates — fetched from /api/markets, no auth needed
  useEffect(() => {
    async function fetchFunding() {
      try {
        const r = await fetch('/api/markets')
        const d = await r.json()
        const list = Array.isArray(d) ? d : d.markets || []
        const map = {}
        list.forEach(m => {
          const key = m.pair || m.market
          map[key] = {
            ...m,
            market: key,
            rate: m.fundingRate || 0.0001,
            ratePercent: ((m.fundingRate || 0.0001) * 100).toFixed(4) + '%',
          }
        })
        setFundingRates(map)
      } catch(e) {}
    }
    fetchFunding()
    const t = setInterval(fetchFunding, 8000)
    return () => clearInterval(t)
  }, [])

  // Positions and account — need wallet
  useEffect(() => {
    if (!walletAddr) return
    const headers = sessionToken ? { 'x-session-token': sessionToken } : {}

    async function fetchData() {
      try {
        const [posResp, accResp] = await Promise.all([
          fetch(`/api/positions/${walletAddr}`, { headers }),
          fetch(`/api/account/${walletAddr}`,  { headers }),
        ])
        const posData = await posResp.json()
        const accData = await accResp.json()
        setPositions(posData.positions || [])
        setAccount(accData)
      } catch(e) { console.warn('[data] Fetch positions/account error:', e.message) }
    }

    fetchData()
    const t = setInterval(fetchData, 2000)
    return () => clearInterval(t)
  }, [walletAddr, sessionToken])

  return { positions, account, fundingRates }
}
