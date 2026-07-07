import { useState, useEffect, useRef, useCallback } from 'react'
import LargestPositionsBB from './LargestPositionsBB'
import SmartMoneyAlerts from './SmartMoneyAlerts'
import ScenarioModeBB from './ScenarioModeBB'
import FillQualityBB from './FillQualityBB'
import FeeSettlementDashboard from '../FeeSettlement/FeeSettlementDashboard'
import CohortViewV2 from './CohortViewV2'
import DivergenceBB from './DivergenceBB'
import styles from './IntelligencePanel.module.css'

const MARKETS = ['BTC-PERP','ETH-PERP','SOL-PERP','BNB-PERP','XRP-PERP','DOGE-PERP','AVAX-PERP','LINK-PERP']
const MARKET_OI = {
  'BTC-PERP':'$2.09B','ETH-PERP':'$932M','SOL-PERP':'$326M',
  'BNB-PERP':'$258M','XRP-PERP':'$218M','DOGE-PERP':'$138M',
  'AVAX-PERP':'$97M','LINK-PERP':'$74M'
}
const MARKET_OI_VAL = {
  'BTC-PERP':2090,'ETH-PERP':932,'SOL-PERP':326,
  'BNB-PERP':258,'XRP-PERP':218,'DOGE-PERP':138,
  'AVAX-PERP':97,'LINK-PERP':74
}
const TIME_COLS = ['1h','4h','8h','1d','3d','1w','2w','1M']
const P_COLS    = ['Entry','1h','4h','1d','3d','1w']

function rnd(a,b){ return Math.random()*(b-a)+a }
function r2(n){ return Math.round(n*100)/100 }
function fmtPct(v){ return (v>0?'+':'')+v.toFixed(2)+'%' }
function fmtM(v){
  if(!v && v!==0) return '\u2014'
  if(v>=1000) return '$'+(v/1000).toFixed(2)+'B'
  if(v>=1)    return '$'+v.toFixed(1)+'M'
  return '$'+v.toFixed(2)+'M'
}

// Dramatic cell colors — opaque RGB, not translucent alpha
function cellBg(bullish, strength) {
  const s = Math.max(0.05, Math.min(1, strength))
  if(bullish) {
    return `rgb(${Math.round(5+s*15)},${Math.round(40+s*175)},${Math.round(15+s*40)})`
  } else {
    return `rgb(${Math.round(60+s*165)},${Math.round(5+s*15)},${Math.round(5+s*15)})`
  }
}

function healthMeta(h) {
  if(h > 65) return { label:'Safe',   color:'#3dd68c', bg:'rgba(61,214,140,0.2)'  }
  if(h > 35) return { label:'Watch',  color:'#f5a623', bg:'rgba(245,166,35,0.2)'  }
  return            { label:'Danger', color:'#f03f45', bg:'rgba(240,63,69,0.28)'  }
}

function biasStyle(bias) {
  const m = {
    'Very Bullish':     {bg:'rgba(34,197,94,0.15)',  color:'#22c55e', border:'rgba(34,197,94,0.3)'   },
    'Bullish':          {bg:'rgba(61,214,140,0.12)', color:'#3dd68c', border:'rgba(61,214,140,0.25)' },
    'Slightly Bullish': {bg:'rgba(134,239,172,0.1)', color:'#86efac', border:'rgba(134,239,172,0.2)' },
    'Neutral':          {bg:'rgba(138,143,152,0.1)', color:'#8a8f98', border:'rgba(138,143,152,0.2)' },
    'Slightly Bearish': {bg:'rgba(252,165,165,0.1)', color:'#fca5a5', border:'rgba(252,165,165,0.2)' },
    'Very Bearish':     {bg:'rgba(240,63,69,0.15)',  color:'#f03f45', border:'rgba(240,63,69,0.3)'   },
  }
  return m[bias] || m['Neutral']
}

const PERSONAL_POSITIONS = [
  { name:'BTC', size:0.5,  entry:67200, mark:68400, health:82, liqDist:14.2, pnl:600,  side:'long',  lev:10 },
  { name:'ETH', size:2.0,  entry:2180,  mark:2145,  health:54, liqDist:6.8,  pnl:-70,  side:'short', lev:5  },
  { name:'SOL', size:15,   entry:128,   mark:133,   health:38, liqDist:3.9,  pnl:75,   side:'long',  lev:20 },
  { name:'AVAX',size:30,   entry:35.2,  mark:34.8,  health:91, liqDist:24.1, pnl:-12,  side:'long',  lev:3  },
]

// ── Inline tooltip — renders adjacent to cell, not fixed to viewport ──────────
function InlineTooltip({ data, type, fixedStyle }) {
  if(!data) return null
  return (
    <div className={styles.inlineTT} style={fixedStyle || {}}>
      {type === 'market' && (
        <>
          <div className={styles.ttHead}>
            <span className={styles.ttAsset}>{data.market?.replace('-PERP','')} / {data.window}</span>
            <span style={{color:data.bullish?'#3dd68c':'#f03f45',fontSize:12,fontWeight:700}}>
              {fmtPct(data.pnl||0)}
            </span>
          </div>
          <div className={styles.ttDivider} />
          <div className={styles.ttRows}>
            <div className={styles.ttRow}>
              <span>Sentiment</span>
              <span style={{color:data.bullish?'#3dd68c':'#f03f45',fontWeight:700}}>
                {data.bullish ? '\u25B2 Bullish' : '\u25BC Bearish'}
              </span>
            </div>
            <div className={styles.ttRow}>
              <span>Conviction</span>
              <span>{Math.round((data.strength||0.5)*100)}%</span>
            </div>
            <div className={styles.ttRow}>
              <span>Positions</span>
              <span>{Number(data.positions||0).toLocaleString()}</span>
            </div>
            <div className={styles.ttRow}>
              <span>Volume</span>
              <span>{fmtM(data.volume||0)}</span>
            </div>
            <div className={styles.ttRow}>
              <span>Liq distance</span>
              <span style={{color:(data.liqDist||10)<5?'#f03f45':'#3dd68c'}}>
                {(data.liqDist||0).toFixed(1)}%
              </span>
            </div>
          </div>
          <div className={styles.ttDivider} />
          <div className={styles.ttBarWrap}>
            <div className={styles.ttBar}>
              <div style={{width:`${data.longPct||50}%`,height:'100%',background:'#3dd68c',borderRadius:'3px 0 0 3px'}}/>
              <div style={{width:`${data.shortPct||50}%`,height:'100%',background:'#f03f45',borderRadius:'0 3px 3px 0'}}/>
            </div>
            <div className={styles.ttBarLabels}>
              <span style={{color:'#3dd68c'}}>\u25B2 {(data.longPct||50).toFixed(0)}% L</span>
              <span style={{color:'#f03f45'}}>\u25BC {(data.shortPct||50).toFixed(0)}% S</span>
            </div>
          </div>
        </>
      )}
      {type === 'personal' && (
        <>
          <div className={styles.ttHead}>
            <span className={styles.ttAsset}>{data.name}-PERP</span>
            <span style={{color:healthMeta(data.health).color,fontSize:11,fontWeight:700}}>
              {healthMeta(data.health).label}
            </span>
          </div>
          <div className={styles.ttDivider} />
          <div className={styles.ttRows}>
            <div className={styles.ttRow}>
              <span>Side</span>
              <span style={{color:data.side==='long'?'#3dd68c':'#f03f45',fontWeight:700}}>
                {data.side?.toUpperCase()} {data.lev}\u00D7
              </span>
            </div>
            <div className={styles.ttRow}><span>Entry</span><span>${(data.entry||0).toLocaleString()}</span></div>
            <div className={styles.ttRow}><span>Mark</span><span>${(data.mark||0).toLocaleString()}</span></div>
            <div className={styles.ttRow}>
              <span>PnL</span>
              <span style={{color:(data.pnl||0)>0?'#3dd68c':'#f03f45',fontWeight:700}}>
                {(data.pnl||0)>0?'+':''}${Math.abs(data.pnl||0).toFixed(0)}
              </span>
            </div>
            <div className={styles.ttRow}>
              <span>Liq distance</span>
              <span style={{color:healthMeta(data.health).color}}>{(data.liqDist||0).toFixed(1)}%</span>
            </div>
          </div>
          <div className={styles.ttDivider} />
          <div className={styles.ttBarWrap}>
            <div className={styles.ttBar}>
              <div style={{width:`${data.health}%`,height:'100%',background:healthMeta(data.health).color,borderRadius:3}}/>
            </div>
            <div className={styles.ttBarLabels}>
              <span style={{color:healthMeta(data.health).color}}>Health {data.health.toFixed(0)}%</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ── Single cell with self-managed hover + inline tooltip ──────────────────────
function HeatCell({ cellData, type, colIdx, totalCols }) {
  const [hovered, setHovered] = useState(false)
  const [ttStyle, setTtStyle] = useState(null)
  const cellRef = useRef(null)

  if(!cellData) return <div className={styles.cell} style={{background:'rgba(255,255,255,0.02)'}} />

  const bg = type === 'market'
    ? cellBg(cellData.bullish, cellData.strength)
    : healthMeta(cellData.h).bg
  const textColor = type === 'personal' ? healthMeta(cellData.h).color : '#fff'

  function onEnter() {
    setHovered(true)
    const el = cellRef.current
    if(!el) return
    const rect = el.getBoundingClientRect()
    const ttW = 240
    const flipLeft = rect.right + ttW + 16 > window.innerWidth
    setTtStyle({
      position: 'fixed',
      top: rect.top + rect.height / 2,
      left: flipLeft ? rect.left - ttW - 8 : rect.right + 8,
      transform: 'translateY(-50%)',
      zIndex: 99999,
      pointerEvents: 'none',
    })
  }

  return (
    <div
      ref={cellRef}
      className={`${styles.cell} ${hovered ? styles.cellHover : ''}`}
      style={{ background: bg }}
      onMouseEnter={onEnter}
      onMouseLeave={() => setHovered(false)}
    >
      {type === 'market' ? (
        <>
          <span className={styles.cellPct} style={{color:'#fff'}}>{fmtPct(cellData.pnl||0)}</span>
          <span className={styles.cellSub} style={{color:'rgba(255,255,255,0.55)'}}>
            {cellData.bullish ? '\u25B2' : '\u25BC'} {(cellData.longPct||50).toFixed(0)}% L
          </span>
        </>
      ) : (
        <>
          <span className={styles.cellPct} style={{color:textColor}}>{(cellData.h||0).toFixed(0)}%</span>
          <span className={styles.cellSub} style={{color:textColor,opacity:0.6}}>{healthMeta(cellData.h).label}</span>
        </>
      )}
      {hovered && ttStyle && (
        <InlineTooltip data={cellData} type={type} fixedStyle={ttStyle} />
      )}
    </div>
  )
}

// ── Market heatmap ─────────────────────────────────────────────────────────────
function MarketHeatmap({ heatmap, context, loading }) {
  if(loading) return <div className={styles.loading}>Loading market data...</div>
  const maxOI = Math.max(...MARKETS.map(m => MARKET_OI_VAL[m]||50))

  return (
    <div className={styles.gridWrap}>
      <div className={styles.colHeaders}>
        <div className={styles.rowLabel} />
        {TIME_COLS.map(t => <div key={t} className={styles.colH}>{t}</div>)}
      </div>
      {MARKETS.map(market => {
        const oiRatio = (MARKET_OI_VAL[market]||50) / maxOI
        const rowH = Math.round(44 + oiRatio * 20)
        const cells = TIME_COLS.map(t => heatmap?.[market]?.[t]).filter(Boolean)
        const bullCount = cells.filter(c => c.bullish).length
        const overallBull = bullCount > cells.length / 2
        const liqCtx = context?.liqProximity?.[market]
        const divCtx = context?.divergence?.[market]
        const rowBorder = liqCtx?.ringColor ? `2px solid ${liqCtx.ringColor}` : '2px solid transparent'

        return (
          <div key={market} className={styles.hmRow}
            style={{height:rowH, border:rowBorder, borderRadius:6,
              boxShadow: liqCtx?.hasDanger ? `0 0 8px ${liqCtx.ringColor}44` : 'none',
            }}>
            <div className={styles.rowLabel}>
              <div style={{display:'flex',alignItems:'center',gap:4}}>
                <div className={styles.assetName}>{market.replace('-PERP','')}</div>
                {liqCtx?.hasDanger && (
                  <div className={styles.liqPulse} style={{background:liqCtx.ringColor}} />
                )}
              </div>
              <div className={styles.assetOI}>{MARKET_OI[market]}</div>
              <div className={styles.assetBias} style={{color:overallBull?'#3dd68c':'#f03f45'}}>
                {overallBull ? '\u25B2' : '\u25BC'} {bullCount}/{TIME_COLS.length}
              </div>
              {divCtx && Math.abs(divCtx.score||0) > 1.5 && (
                <div className={styles.smartBadge} style={{
                  color: divCtx.score < 0 ? '#f03f45' : '#3dd68c',
                  borderColor: divCtx.score < 0 ? 'rgba(240,63,69,0.3)' : 'rgba(61,214,140,0.3)',
                  background: divCtx.score < 0 ? 'rgba(240,63,69,0.08)' : 'rgba(61,214,140,0.08)',
                }}>
                  M{divCtx.score < 0 ? '\u2193' : '\u2191'}
                </div>
              )}
              {/* Layer 5: Your position overlay */}
              {(() => {
                const myPos = PERSONAL_POSITIONS.find(p => p.name === market.replace('-PERP',''))
                if(!myPos) return null
                return (
                  <div className={styles.myPosBadge} style={{
                    color: myPos.side==='long'?'#3dd68c':'#f03f45',
                    background: myPos.side==='long'?'rgba(61,214,140,0.1)':'rgba(240,63,69,0.1)',
                    borderColor: myPos.side==='long'?'rgba(61,214,140,0.3)':'rgba(240,63,69,0.3)',
                  }}>
                    {myPos.side==='long'?'\u25B2':'\u25BC'} {myPos.lev}\u00D7 YOU
                  </div>
                )
              })()}
            </div>
            {TIME_COLS.map((t, colIdx) => (
              <HeatCell
                key={t}
                cellData={heatmap?.[market]?.[t] ? {...heatmap[market][t], market, window:t} : null}
                type="market"
                colIdx={colIdx}
                totalCols={TIME_COLS.length}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}

// ── Personal health ────────────────────────────────────────────────────────────
function PersonalHealth() {
  const positions = PERSONAL_POSITIONS
  const totalPnL = r2(positions.reduce((s,p)=>s+p.pnl,0))
  const atRisk   = positions.filter(p=>p.health<40).length
  const avgH     = r2(positions.reduce((s,p)=>s+p.health,0)/positions.length)

  return (
    <div className={styles.gridWrap}>
      <div className={styles.phSummary}>
        {[
          {label:'Open', val:positions.length, color:'#fff'},
          {label:'At risk', val:atRisk, color:atRisk>0?'#f03f45':'#3dd68c'},
          {label:'PnL', val:(totalPnL>0?'+':'')+'$'+Math.abs(totalPnL), color:totalPnL>0?'#3dd68c':'#f03f45'},
          {label:'Avg health', val:avgH.toFixed(0)+'%', color:avgH>65?'#3dd68c':avgH>35?'#f5a623':'#f03f45'},
        ].map((s,i)=>(
          <div key={i} className={styles.phStatCard}>
            <div className={styles.phStatVal} style={{color:s.color}}>{s.val}</div>
            <div className={styles.phStatLbl}>{s.label}</div>
          </div>
        ))}
      </div>
      <div className={styles.colHeaders}>
        <div className={styles.rowLabel} />
        {P_COLS.map(t=><div key={t} className={styles.colH}>{t}</div>)}
      </div>
      {positions.map(pos => (
        <div key={pos.name} className={styles.hmRow} style={{height:52}}>
          <div className={styles.rowLabel}>
            <div className={styles.assetName}>{pos.name}</div>
            <div className={styles.assetOI} style={{color:pos.side==='long'?'#3dd68c':'#f03f45'}}>
              {pos.side.toUpperCase()} {pos.lev}\u00D7
            </div>
          </div>
          {P_COLS.map((t,colIdx)=>{
            const h = Math.max(10, pos.health-colIdx*5+rnd(-3,3))
            return (
              <HeatCell key={t}
                cellData={{...pos, h, pnl:r2(pos.pnl*(1-colIdx*0.09)), window:t}}
                type="personal" colIdx={colIdx} totalCols={P_COLS.length} />
            )
          })}
        </div>
      ))}
    </div>
  )
}

// ── Cohort view ────────────────────────────────────────────────────────────────
function CohortView({ cohorts, loading }) {
  const [mode, setMode] = useState('equity')
  if(loading) return <div className={styles.loading}>Loading...</div>
  const rows = mode==='equity'?cohorts?.byEquity:mode==='winrate'?cohorts?.byWinrate:cohorts?.byPnl
  if(!rows?.length) return <div className={styles.loading}>No data</div>

  return (
    <div className={styles.cohortWrap}>
      <div className={styles.cohortModes}>
        <span className={styles.cohortModeLabel}>View by:</span>
        {[['equity','Equity'],['winrate','Win rate'],['pnl','PnL']].map(([k,l])=>(
          <button key={k} className={`${styles.modeBtn} ${mode===k?styles.modeBtnOn:''}`}
            onClick={()=>setMode(k)}>{l}</button>
        ))}
      </div>
      <div className={styles.cohortTable}>
        <div className={styles.cohortHead}>
          <span>Cohort</span><span>Wallets</span><span>In positions</span>
          <span>Long / Short</span><span>Total size</span><span>Leverage</span><span>Bias</span>
        </div>
        {rows.map((row,i)=>{
          const total = (row.longSize||1)+(row.shortSize||0)
          const longW = total>0?r2((row.longSize/total)*100):50
          const bs = biasStyle(row.bias)
          return (
            <div key={i} className={styles.cohortRow}>
              <div className={styles.cohortName}>
                <span className={styles.cohortDot} style={{background:row.color||'#8a8f98'}}/>
                {row.name}
                {row.range&&<span className={styles.cohortRange}>{row.range}</span>}
              </div>
              <span className={styles.cohortVal}>{Number(row.wallets||0).toLocaleString()}</span>
              <div className={styles.cohortInPos}>
                <div className={styles.cohortPosBar}>
                  <div style={{width:`${row.inPositionsPct||0}%`,height:'100%',background:'#3dd68c',borderRadius:2}}/>
                </div>
                <span>{Number(row.inPositions||0).toLocaleString()} ({(row.inPositionsPct||0).toFixed(1)}%)</span>
              </div>
              <div className={styles.cohortLSBars}>
                <div className={styles.cohortLBar}>
                  <div style={{width:`${longW}%`,height:'100%',background:'#3dd68c',borderRadius:'2px 0 0 2px'}}/>
                  <div style={{width:`${r2(100-longW)}%`,height:'100%',background:'#f03f45',borderRadius:'0 2px 2px 0'}}/>
                </div>
                <div className={styles.cohortLSLabel}>
                  <span style={{color:'#3dd68c'}}>{longW.toFixed(0)}%</span>
                  <span style={{color:'#f03f45'}}>{r2(100-longW).toFixed(0)}%</span>
                </div>
              </div>
              <span className={styles.cohortVal}>{fmtM(row.totalSize||0)}</span>
              <span className={styles.cohortVal}>{(row.leverage||2.5).toFixed(1)}\u00D7</span>
              <span className={styles.biasBadge}
                style={{background:bs.bg,color:bs.color,border:`1px solid ${bs.border}`}}>
                {row.bias}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Divergence view ────────────────────────────────────────────────────────────
function DivergenceView({ divergence, loading }) {
  if(loading) return <div className={styles.loading}>Loading signals...</div>
  const signals = divergence?.signals || []
  if(!signals.length) return <div className={styles.loading}>No signals</div>
  const btc = signals.find(s=>s.market==='BTC-PERP')||signals[0]

  return (
    <div className={styles.divWrap}>
      <div className={styles.divHero}>
        <div className={styles.divHeroLeft}>
          <div className={styles.divLabel}>BTC smart money signal</div>
          <div className={styles.divScore} style={{color:btc.signalColor}}>
            {(btc.divergenceScore||0)>0?'+':''}{(btc.divergenceScore||0).toFixed(2)}
          </div>
          <div className={styles.divSignal} style={{color:btc.signalColor}}>{btc.signal}</div>
        </div>
        <div className={styles.divHeroRight}>
          {[
            {label:'Masters (>80% winrate)', longPct:btc.masterLongPct, shortPct:btc.masterShortPct},
            {label:'Novice (<20% winrate)',  longPct:btc.noviceLongPct, shortPct:btc.noviceShortPct},
          ].map((g,i)=>(
            <div key={i} className={styles.divGroup}>
              <div className={styles.divGroupLabel}>{g.label}</div>
              <div className={styles.divGroupBar}>
                <div style={{width:`${g.longPct||50}%`,height:'100%',background:'#3dd68c',borderRadius:'3px 0 0 3px'}}/>
                <div style={{width:`${g.shortPct||50}%`,height:'100%',background:'#f03f45',borderRadius:'0 3px 3px 0'}}/>
              </div>
              <div className={styles.divGroupSplit}>
                <span style={{color:'#3dd68c'}}>{'\u25B2'} {(g.longPct||50).toFixed(0)}% long</span>
                <span style={{color:'#f03f45'}}>{'\u25BC'} {(g.shortPct||50).toFixed(0)}% short</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={styles.divTable}>
        <div className={styles.divHead}>
          <span>Market</span><span>Score</span><span>Smart money</span>
          <span>Retail</span><span>Signal</span><span>Trend</span>
        </div>
        {signals.map((sig,i)=>(
          <div key={i} className={styles.divRow}>
            <span className={styles.divMarket}>{sig.market?.replace('-PERP','')}</span>
            <span style={{color:sig.signalColor,fontWeight:700,fontVariantNumeric:'tabular-nums'}}>
              {(sig.divergenceScore||0)>0?'+':''}{(sig.divergenceScore||0).toFixed(2)}
            </span>
            <span style={{color:(sig.masterLongPct||50)>50?'#3dd68c':'#f03f45',fontSize:12}}>
              {(sig.masterLongPct||50).toFixed(0)}L / {(sig.masterShortPct||50).toFixed(0)}S
            </span>
            <span style={{color:(sig.noviceLongPct||50)>50?'#3dd68c':'#f03f45',fontSize:12}}>
              {(sig.noviceLongPct||50).toFixed(0)}L / {(sig.noviceShortPct||50).toFixed(0)}S
            </span>
            <span className={styles.biasBadge} style={{
              background:biasStyle(sig.signal).bg,
              color:biasStyle(sig.signal).color,
              border:`1px solid ${biasStyle(sig.signal).border}`,
            }}>{sig.signal}</span>
            <span style={{color:'#3a4550',fontSize:11}}>
              {sig.trend==='widening'?'\u2197 widening':'\u2198 narrowing'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function IntelligencePanel({ walletAddr }) {
  const [view,       setView]       = useState('heatmap')
  const [heatmap,    setHeatmap]    = useState(null)
  const [heatmapCtx, setHeatmapCtx] = useState(null)
  const [cohorts,    setCohorts]    = useState(null)
  const [divergence, setDivergence] = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)
  const timerRef = useRef(null)

  const fetchData = useCallback(async (v) => {
    try {
      if(v==='heatmap') {
        const [r, rc] = await Promise.all([
          fetch('/api/intel/heatmap'),
          fetch('/api/intel/heatmap-context'),
        ])
        const d = await r.json()
        const dc = await rc.json()
        if(d.ok) { setHeatmap(d.data); setLastUpdate(new Date()) }
        if(dc.ok) setHeatmapCtx(dc.data)
      } else if(v==='cohorts') {
        const r = await fetch('/api/intel/cohorts'); const d = await r.json()
        if(d.ok) { setCohorts(d.data); setLastUpdate(new Date()) }
      } else if(v==='divergence') {
        const r = await fetch('/api/intel/divergence'); const d = await r.json()
        if(d.ok) { setDivergence(d.data); setLastUpdate(new Date()) }
      }
    } catch(e) { console.warn('Intel fetch:', e.message) }
    setLoading(false)
  }, [])

  useEffect(() => {
    setLoading(true)
    fetchData(view)
    timerRef.current = setInterval(() => fetchData(view), 5000)
    return () => clearInterval(timerRef.current)
  }, [view, fetchData])

  const bullPct = heatmap
    ? Math.round(Object.values(heatmap).flatMap(m=>Object.values(m)).filter(c=>c.bullish).length / (MARKETS.length*TIME_COLS.length)*100)
    : null

  const TABS = [
    {key:'heatmap',label:'Market Heatmap'},{key:'personal',label:'My Health'},
    {key:'cohorts',label:'Cohort Intel'},{key:'divergence',label:'Smart Money Signal'},
    {key:'largest',label:'Largest Positions'},
    {key:'alerts',label:'SM Alerts'},
    {key:'scenario',label:'Scenario'},
    {key:'fillquality',label:'Fill Quality'},
    {key:'feesettlement',label:'Fee Settlement'},
  ]

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.headerL}>
          <span className={styles.eyebrow}>Surge Intelligence</span>
          <div className={styles.tabs}>
            {TABS.map(t=>(
              <button key={t.key} className={`${styles.tab} ${view===t.key?styles.tabOn:''}`}
                onClick={()=>setView(t.key)}>{t.label}</button>
            ))}
          </div>
        </div>
        <div className={styles.headerR}>
          <span className={styles.livePill}><span className={styles.liveDot}/>Live</span>
          {bullPct!==null&&(
            <span className={styles.statPill} style={{color:bullPct>50?'#3dd68c':'#f03f45'}}>
              {bullPct}% bullish
            </span>
          )}
          {lastUpdate && <span className={styles.updateTime}>Updated {lastUpdate.toLocaleTimeString()}</span>}
        </div>
      </div>

      <div className={styles.content}>
        {view==='heatmap'    && <MarketHeatmap heatmap={heatmap} context={heatmapCtx} loading={loading} />}
        {view==='personal'   && <PersonalHealth />}
        {view==='cohorts'    && <CohortViewV2 />}
        {view==='divergence' && <DivergenceBB />}
        {view==='largest'    && <LargestPositionsBB />}
        {view==='alerts'     && <SmartMoneyAlerts walletAddr={walletAddr} />}
        {view==='scenario'  && <ScenarioModeBB />}
        {view==='fillquality' && <FillQualityBB walletAddr={walletAddr} />}
        {view==='feesettlement' && <FeeSettlementDashboard />}
      </div>

      <div className={styles.footer}>
        <div className={styles.legend}>
          {[['#3dd68c','Long / Bullish'],['#f03f45','Short / Bearish'],['#f5a623','Watch']].map(([c,l])=>(
            <div key={l} className={styles.legendItem}>
              <span className={styles.legendDot} style={{background:c}}/><span>{l}</span>
            </div>
          ))}
          <span className={styles.legendNote}>Color intensity = conviction strength</span>
        </div>
        <span className={styles.footerNote}>Hover any cell for details</span>
      </div>
    </div>
  )
}
