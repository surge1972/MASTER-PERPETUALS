import { useState, useEffect, useRef, useCallback } from 'react'

export function useSurgeWS(market) {
  const [orderbook,    setOrderbook]    = useState({ bids: [], asks: [] })
  const [recentTrades, setRecentTrades] = useState([])
  const [markPrice,    setMarkPrice]    = useState(null)
  const [connected,    setConnected]    = useState(false)
  const ws      = useRef(null)
  const retryRef= useRef(null)
  const mktRef  = useRef(market)
  mktRef.current = market

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return

    // Use protocol-relative WS via nginx (wss:// on HTTPS, ws:// on HTTP)
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const hosts = [
      `${proto}//${window.location.host}/ws`,
    ]
    let hostIdx = 0

    function tryConnect() {
      if (hostIdx >= hosts.length) {
        // All failed — retry after 5s
        retryRef.current = setTimeout(connect, 5000)
        return
      }
      const url = hosts[hostIdx++]
      const sock = new WebSocket(url)

      sock.onopen = () => {
        ws.current = sock
        setConnected(true)
        // Subscribe to each channel individually (backend expects channel:market format)
        const mkt = mktRef.current
        const channels = [`orderbook:${mkt}`, `trades:${mkt}`, `mark:${mkt}`]
        channels.forEach(ch => {
          sock.send(JSON.stringify({ type: 'subscribe', channel: ch }))
        })
        console.log('[ws] Connected:', url, '| Subscribed:', channels.join(', '))
      }

      sock.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data)
          switch(msg.type) {
            case 'orderbook': {
              // Backend sends: { type:'orderbook', symbol, bids:[], asks:[], ts }
              const bids = msg.bids || msg.data?.bids || []
              const asks = msg.asks || msg.data?.asks || []
              if (bids.length || asks.length) {
                setOrderbook({ bids, asks })
                if (bids[0] && asks[0]) {
                  const mid = ((bids[0].price || bids[0][0]) + (asks[0].price || asks[0][0])) / 2
                  setMarkPrice(p => p || mid)
                }
              }
              break
            }
            case 'trade':
            case 'fill': {
              const trade = msg.data || msg
              if (trade.price) {
                setRecentTrades(prev => [trade, ...prev].slice(0, 100))
              }
              break
            }
            case 'mark_price': {
              // Backend sends: { type:'mark_price', symbol, markPrice, indexPrice, ts }
              const price = msg.markPrice || msg.data?.price || msg.data?.markPrice
              if (price) setMarkPrice(price)
              break
            }
            case 'subscribed':
            case 'pong':
              break // control messages, ignore
            default:
              break
          }
        } catch {}
      }

      sock.onerror = (err) => {
        console.warn('[ws] Connection error on', url, err)
        sock.close()
        tryConnect() // try next host
      }

      sock.onclose = () => {
        setConnected(false)
        if (sock === ws.current) {
          ws.current = null
          retryRef.current = setTimeout(connect, 3000)
        }
      }
    }

    tryConnect()
  }, [])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(retryRef.current)
      ws.current?.close()
    }
  }, [connect])

  // Resubscribe when market changes
  useEffect(() => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      const channels = [`orderbook:${market}`, `trades:${market}`, `mark:${market}`]
      channels.forEach(ch => {
        ws.current.send(JSON.stringify({ type: 'subscribe', channel: ch }))
      })
      console.log('[ws] Resubscribed for market:', market)
    }
  }, [market])

  return { orderbook, recentTrades, markPrice, connected }
}
