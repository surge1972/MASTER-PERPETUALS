import { useState } from 'react'
import styles from './ApiDocsPage.module.css'

const ENDPOINTS = {
  'Trading': [
    {
      method:'POST', path:'/order',
      desc:'Place a single order',
      auth:'x-session-token header',
      body:`{
  "pair":        "BTC-PERP",
  "side":        "buy | sell",
  "type":        "market | limit | stop_market | stop_limit | scale | twap",
  "size":        0.01,
  "price":       68000,       // required for limit orders
  "timeInForce": "GTC | IOC | FOK | POST",
  "reduceOnly":  false,
  "privateMode": false        // enable anti-frontrun encryption
}`,
      response:`{
  "orderId":  "ord_abc123",
  "status":   "filled | open | rejected",
  "fillPrice": 68001.50,
  "fillSize":  0.01,
  "fee":       0.00306
}`
    },
    {
      method:'POST', path:'/batch',
      desc:'Place multiple orders in one request (up to 20)',
      auth:'x-session-token header',
      body:'[ { ...order }, { ...order } ]',
      response:'[ { ...orderResult }, { ...orderResult } ]'
    },
    {
      method:'DELETE', path:'/order/:orderId',
      desc:'Cancel an open order',
      auth:'x-session-token header',
      response:'{ "cancelled": true, "orderId": "ord_abc123" }'
    },
    {
      method:'GET', path:'/orderbook/:pair',
      desc:'Get current orderbook snapshot',
      auth:'None',
      response:`{
  "bids": [ { "price": 67999, "size": 0.5, "count": 3 } ],
  "asks": [ { "price": 68001, "size": 0.3, "count": 1 } ],
  "timestamp": 1713456789000
}`
    },
  ],
  'Account': [
    {
      method:'GET', path:'/positions/:userId',
      desc:'Get all open positions for a user',
      auth:'x-session-token header',
      response:`{
  "positions": [
    {
      "market":        "BTC-PERP",
      "side":          "long",
      "size":          0.1,
      "entry_price":   67500.00,
      "mark_price":    68000.00,
      "unrealized_pnl": 50.00,
      "leverage":      10,
      "liquidation_price": 61000.00
    }
  ]
}`
    },
    {
      method:'GET', path:'/account/:userId',
      desc:'Get account balance and margin info',
      auth:'x-session-token header',
      response:`{
  "balance":          1000.00,
  "equity":           1050.00,
  "availableMargin":   900.00,
  "usedMargin":        100.00,
  "unrealizedPnl":      50.00
}`
    },
    {
      method:'POST', path:'/session',
      desc:'Create a session token for authenticated requests',
      auth:'None',
      body:'{ "userId": "0xYourWalletAddress", "apiKey": "your-api-key" }',
      response:'{ "sessionToken": "tok_abc123", "expiresAt": 1713456789000 }'
    },
  ],
  'Funding': [
    {
      method:'GET', path:'/funding/rates',
      desc:'Get current funding rates for all markets',
      auth:'None',
      response:`{
  "rates": [
    {
      "market":       "BTC-PERP",
      "rate":         0.0001,
      "ratePercent":  "0.0100%",
      "nextFunding":  1713456789000,
      "countdown":    27491
    }
  ]
}`
    },
    {
      method:'GET', path:'/api/funding/history/:pair',
      desc:'Get historical funding rates',
      auth:'None',
      response:'{ "history": [ { "timestamp": 1713..., "rate": 0.0001, "market": "BTC-PERP" } ] }'
    },
  ],
  'Referrals': [
    {
      method:'POST', path:'/api/referral/code',
      desc:'Generate a referral code for your account',
      auth:'x-session-token header',
      body:'{ "userId": "0xYourAddress" }',
      response:'{ "code": "SURGE1", "feeShare": 0.20 }'
    },
    {
      method:'POST', path:'/api/referral/apply',
      desc:'Apply a referral code (10% fee discount)',
      auth:'None',
      body:'{ "userId": "0xYourAddress", "code": "SURGE1" }',
      response:'{ "success": true, "discountPercent": "10%" }'
    },
    {
      method:'GET', path:'/api/referral/stats',
      desc:'Get referral earnings and stats',
      auth:'x-session-token header',
      response:'{ "referralCode": "SURGE1", "tier": "Bronze", "earnings": { "pending": 27.23 } }'
    },
  ],
}

const WS_EVENTS = [
  { event:'orderbook', dir:'←', desc:'Real-time orderbook update (every 500ms)', payload:'{ "type": "orderbook", "market": "BTC-PERP", "data": { "bids": [...], "asks": [...] } }' },
  { event:'mark_price', dir:'←', desc:'Mark price update when price changes', payload:'{ "type": "mark_price", "market": "BTC-PERP", "data": { "price": 68001.50 } }' },
  { event:'fill', dir:'←', desc:'New fill event', payload:'{ "type": "fill", "market": "BTC-PERP", "data": { "price": 68000, "size": 0.01, "side": "buy" } }' },
  { event:'subscribe', dir:'→', desc:'Subscribe to channels', payload:'{ "type": "subscribe", "channels": ["orderbook", "trades", "mark_price"], "market": "BTC-PERP" }' },
]

const methodColor = { GET:'#3dd68c', POST:'#4a9eff', DELETE:'#f03f45', PUT:'#f5a623' }

export default function ApiDocsPage() {
  const [activeSection, setActiveSection] = useState('Trading')
  const [expandedIdx,   setExpandedIdx]   = useState(0)
  const [copied,        setCopied]        = useState(null)

  function copy(text, key) {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className={styles.page}>
      <div className={styles.sidebar}>
        <div className={styles.sideTitle}>API Reference</div>
        <div className={styles.sideSubtitle}>REST + WebSocket</div>
        <div className={styles.baseUrl}>
          <span className={styles.baseLabel}>Base URL</span>
          <code className={styles.baseCode}>https://demo.surgechain.io</code>
        </div>
        <div className={styles.sideNav}>
          {Object.keys(ENDPOINTS).map(section => (
            <button key={section}
              className={`${styles.sideLink} ${activeSection===section?styles.sideLinkActive:''}`}
              onClick={() => { setActiveSection(section); setExpandedIdx(0) }}
            >{section}</button>
          ))}
          <button
            className={`${styles.sideLink} ${activeSection==='WebSocket'?styles.sideLinkActive:''}`}
            onClick={() => setActiveSection('WebSocket')}
          >WebSocket</button>
        </div>
        <div className={styles.authNote}>
          <div className={styles.authTitle}>Authentication</div>
          <div className={styles.authText}>
            POST /session to get a token. Pass as header:
          </div>
          <code className={styles.authCode}>x-session-token: tok_abc123</code>
        </div>
      </div>

      <div className={styles.content}>
        {activeSection === 'WebSocket' ? (
          <>
            <h2 className={styles.sectionTitle}>WebSocket API</h2>
            <p className={styles.sectionDesc}>
              Connect to ws://demo.surgechain.io/ws for real-time data.
              Subscribe to channels after connecting.
            </p>
            <div className={styles.wsExample}>
              <div className={styles.wsExampleTitle}>Connection example</div>
              <code className={styles.wsCode}>{`const ws = new WebSocket('wss://demo.surgechain.io/ws')

ws.onopen = () => {
  ws.send(JSON.stringify({
    type: 'subscribe',
    channels: ['orderbook', 'mark_price', 'fill'],
    market: 'BTC-PERP'
  }))
}

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  console.log(msg.type, msg.data)
}`}</code>
            </div>
            {WS_EVENTS.map((ev, i) => (
              <div key={i} className={styles.wsEvent}>
                <div className={styles.wsEventHeader}>
                  <span className={styles.wsDir}>{ev.dir}</span>
                  <span className={styles.wsEventName}>{ev.event}</span>
                  <span className={styles.wsEventDesc}>{ev.desc}</span>
                </div>
                <code className={styles.wsPayload}>{ev.payload}</code>
              </div>
            ))}
          </>
        ) : (
          <>
            <h2 className={styles.sectionTitle}>{activeSection}</h2>
            {(ENDPOINTS[activeSection] || []).map((ep, i) => (
              <div key={i} className={`${styles.endpoint} ${expandedIdx===i?styles.endpointOpen:''}`}>
                <div className={styles.endpointHeader} onClick={() => setExpandedIdx(expandedIdx===i?-1:i)}>
                  <span className={styles.method} style={{color:methodColor[ep.method]||'#fff'}}>
                    {ep.method}
                  </span>
                  <code className={styles.path}>{ep.path}</code>
                  <span className={styles.desc}>{ep.desc}</span>
                  <span className={styles.chevron}>{expandedIdx===i?'∧':'∨'}</span>
                </div>
                {expandedIdx === i && (
                  <div className={styles.endpointBody}>
                    <div className={styles.authBadge}>
                      🔑 Auth: {ep.auth}
                    </div>
                    {ep.body && (
                      <div className={styles.codeSection}>
                        <div className={styles.codeSectionHeader}>
                          <span>Request Body</span>
                          <button className={styles.copyBtn}
                            onClick={() => copy(ep.body, `body${i}`)}>
                            {copied===`body${i}`?'Copied!':'Copy'}
                          </button>
                        </div>
                        <pre className={styles.code}>{ep.body}</pre>
                      </div>
                    )}
                    <div className={styles.codeSection}>
                      <div className={styles.codeSectionHeader}>
                        <span>Response</span>
                        <button className={styles.copyBtn}
                          onClick={() => copy(ep.response, `res${i}`)}>
                          {copied===`res${i}`?'Copied!':'Copy'}
                        </button>
                      </div>
                      <pre className={styles.code}>{ep.response}</pre>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
