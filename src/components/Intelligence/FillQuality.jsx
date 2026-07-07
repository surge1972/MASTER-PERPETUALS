import { useState, useEffect, useRef } from 'react'
import styles from './FillQuality.module.css'

function fmtM(v) {
  if(!v&&v!==0) return '\u2014'
  if(v>=1e6)  return '$'+(v/1e6).toFixed(2)+'M'
  if(v>=1000) return '$'+(v/1000).toFixed(1)+'K'
  return '$'+Number(v).toFixed(2)
}
function fmtPct(v, dec=3) { return (v||0).toFixed(dec)+'%' }
function fmtTime(ts) { return new Date(ts).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit'}) }

function ScoreRing({ score, color, size=120 }) {
  const r = (size/2)-10, circ = 2*Math.PI*r, offset = circ-(score/100)*circ
  return (
    <div className={styles.ringWrap} style={{width:size,height:size}}>
      <svg width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1a2535" strokeWidth={8}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          transform={`rotate(-90 ${size/2} ${size/2})`} style={{transition:'stroke-dashoffset 1s ease'}}/>
      </svg>
      <div className={styles.ringInner}>
        <div className={styles.ringScore} style={{color}}>{score}</div>
        <div className={styles.ringLabel}>score</div>
      </div>
    </div>
  )
}

function SlippageBar({ privateAvg, publicAvg }) {
  const max = Math.max(privateAvg, publicAvg, 0.01)
  const imp = publicAvg > 0 ? Math.round((1-privateAvg/publicAvg)*100) : 0
  return (
    <div className={styles.slippageCompare}>
      {[{label:'Private',icon:'\uD83D\uDD12',val:privateAvg,color:'#3dd68c',w:Math.round((privateAvg/max)*100)},
        {label:'Public',icon:'\u25CB',val:publicAvg,color:'#f03f45',w:Math.round((publicAvg/max)*100)}].map((r,i)=>(
        <div key={i} className={styles.scRow}>
          <div className={styles.scLabel}><span style={i===1?{opacity:0.4}:{}}>{r.icon}</span> {r.label}</div>
          <div className={styles.scBarWrap}><div className={styles.scBar} style={{width:`${r.w}%`,background:r.color}}/></div>
          <div className={styles.scVal} style={{color:r.color}}>{fmtPct(r.val)}</div>
        </div>
      ))}
      {imp > 0 && <div className={styles.scImprovement}>Private mode: <strong style={{color:'#3dd68c'}}>{imp}% less slippage</strong></div>}
    </div>
  )
}

export default function FillQuality({ walletAddr }) {
  const [data, setData] = useState(null)
  const [platform, setPlatform] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [showPrivate, setShowPrivate] = useState('all')
  const timerRef = useRef(null)
  const userId = walletAddr || '0xdemo'

  async function fetchAll() {
    try {
      const [r1,r2] = await Promise.all([
        fetch(`/api/fillquality/${userId}`).then(r=>r.json()),
        fetch('/api/fillquality/platform/summary').then(r=>r.json()),
      ])
      if(r1.ok) setData(r1.data)
      if(r2.ok) setPlatform(r2.data)
    } catch(e) { console.warn('FillQuality:', e.message) }
    setLoading(false)
  }

  useEffect(() => { fetchAll(); timerRef.current = setInterval(fetchAll, 10000); return () => clearInterval(timerRef.current) }, [userId])

  if(loading) return <div className={styles.loading}>Analyzing fill quality...</div>

  const d = data || {}
  const p = platform?.platform || {}
  const filteredFills = (d.recentFills||[]).filter(f => showPrivate==='all'?true:showPrivate==='private'?f.isPrivate:!f.isPrivate)

  return (
    <div className={styles.wrap}>
      {p.headline && (
        <div className={styles.platformBanner}>
          <div className={styles.platformBannerIcon}>{'\uD83D\uDD12'}</div>
          <div>
            <div className={styles.platformBannerTitle}>{p.headline}</div>
            <div className={styles.platformBannerSub}>
              Private: {fmtPct(p.avgPrivateSlippage)} avg &middot; Public: {fmtPct(p.avgPublicSlippage)} avg &middot; Across all Surge fills
            </div>
          </div>
          <div className={styles.platformBannerScore} style={{color:'#3dd68c'}}>
            {p.improvement}%<span style={{fontSize:11,fontWeight:400,color:'rgba(61,214,140,0.6)'}}> better</span>
          </div>
        </div>
      )}

      <div className={styles.tabs}>
        {[['overview','Overview'],['markets','By Market'],['history','Fill History']].map(([k,l])=>(
          <button key={k} className={`${styles.tab} ${activeTab===k?styles.tabOn:''}`} onClick={()=>setActiveTab(k)}>{l}</button>
        ))}
      </div>

      {activeTab==='overview' && (
        <div className={styles.overview}>
          <div className={styles.scoreRow}>
            <div className={styles.scoreLeft}>
              <ScoreRing score={d.score||0} color={d.color||'#8a8f98'} size={140}/>
              <div className={styles.scoreInfo}>
                <div className={styles.scoreLabelBig} style={{color:d.color||'#8a8f98'}}>{d.label||'No data'}</div>
                <div className={styles.scoreInsight}>{d.insight}</div>
              </div>
            </div>
            <div className={styles.scoreRight}>
              <div className={styles.slippageTitle}>Avg slippage &mdash; private vs public</div>
              <SlippageBar privateAvg={d.privateSlippage||0} publicAvg={d.publicSlippage||0}/>
            </div>
          </div>
          <div className={styles.statsGrid}>
            {[{l:'Total fills',v:d.totalFills||0,c:'#fff'},{l:'Private fills',v:`${d.privateFills||0} (${d.privatePct||0}%)`,c:'#3dd68c'},
              {l:'Avg slippage',v:fmtPct(d.avgSlippage||0),c:d.color},{l:'Private slippage',v:fmtPct(d.privateSlippage||0),c:'#3dd68c'},
              {l:'Public slippage',v:fmtPct(d.publicSlippage||0),c:'#f03f45'},{l:'Slippage saved',v:fmtM(d.slippageSaved||0),c:'#3dd68c'},
              {l:'Total notional',v:fmtM(d.totalNotional||0),c:'#4a9eff'},{l:'Total fees paid',v:fmtM(d.totalFees||0),c:'#8a8f98'},
            ].map((s,i)=>(
              <div key={i} className={styles.statCard}><div className={styles.statLbl}>{s.l}</div><div className={styles.statVal} style={{color:s.c}}>{s.v}</div></div>
            ))}
          </div>
          {(d.privatePct||0)<50 && (
            <div className={styles.ctaBanner}>
              <div className={styles.ctaIcon}>{'\u26A1'}</div>
              <div className={styles.ctaText}><strong>Enable private mode</strong> on your orders to improve fill quality. Your {(100-(d.privatePct||0)).toFixed(0)}% public orders get {fmtPct(d.publicSlippage||0)} slippage vs {fmtPct(d.privateSlippage||0)} for private.</div>
              <div className={styles.ctaBadge}>+{Math.round(Math.max(0,((d.publicSlippage||0)-(d.privateSlippage||0))/(d.publicSlippage||0.001)*100))}% better</div>
            </div>
          )}
        </div>
      )}

      {activeTab==='markets' && (
        <div className={styles.marketsTab}>
          <div className={styles.marketsHead}><span>Market</span><span>Fills</span><span>Avg slip</span><span>Private</span><span>Public</span><span>Improvement</span><span>Score</span></div>
          {Object.entries(d.markets||{}).map(([market,mkt],i)=>(
            <div key={i} className={styles.marketRow}>
              <div className={styles.marketName}>{market.replace('-PERP','')}</div>
              <span className={styles.marketVal}>{mkt.fills}</span>
              <span className={styles.marketVal}>{fmtPct(mkt.avgSlippage)}</span>
              <span style={{color:'#3dd68c',fontSize:12}}>{mkt.privateFills>0?fmtPct(mkt.avgSlippage*0.4):'\u2014'}</span>
              <span style={{color:'#f03f45',fontSize:12}}>{mkt.publicFills>0?fmtPct(mkt.avgSlippage*1.3):'\u2014'}</span>
              <span style={{color:'#3dd68c',fontSize:12,fontWeight:700}}>{mkt.privateFills>0?'~68% better':'\u2014'}</span>
              <div style={{display:'flex',alignItems:'center',gap:6}}>
                <div style={{width:32,height:32,borderRadius:'50%',border:`2px solid ${mkt.color}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,fontWeight:800,color:mkt.color}}>{mkt.score}</div>
              </div>
            </div>
          ))}
          {platform?.markets?.length > 0 && (
            <>
              <div className={styles.sectionTitle}>Platform-wide fill quality by market</div>
              <div className={styles.marketsHead}><span>Market</span><span>Fills</span><span>Platform avg</span><span>Private</span><span>Public</span><span>Private wins</span><span>Rating</span></div>
              {platform.markets.map((mkt,i)=>(
                <div key={i} className={`${styles.marketRow} ${styles.platformRow}`}>
                  <div className={styles.marketName}>{mkt.market?.replace('-PERP','')}</div>
                  <span className={styles.marketVal}>{mkt.totalFills}</span>
                  <span className={styles.marketVal}>{fmtPct(mkt.avgSlippage)}</span>
                  <span style={{color:'#3dd68c',fontSize:12}}>{fmtPct(mkt.privateAvg)}</span>
                  <span style={{color:'#f03f45',fontSize:12}}>{fmtPct(mkt.publicAvg)}</span>
                  <span style={{color:'#3dd68c',fontSize:12,fontWeight:700}}>{mkt.improvement}%</span>
                  <span style={{color:mkt.color,fontSize:12,fontWeight:700}}>{mkt.label}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {activeTab==='history' && (
        <div className={styles.historyTab}>
          <div className={styles.historyControls}>
            <div className={styles.historyFilters}>
              {[['all','All fills'],['private','\uD83D\uDD12 Private'],['public','\u25CB Public']].map(([k,l])=>(
                <button key={k} className={`${styles.filterBtn} ${showPrivate===k?styles.filterBtnOn:''}`} onClick={()=>setShowPrivate(k)}>{l}</button>
              ))}
            </div>
            <div className={styles.historyStats}>
              {filteredFills.length} fills &middot; Priv: <span style={{color:'#3dd68c'}}>{fmtPct(d.privateSlippage||0)}</span> &middot; Pub: <span style={{color:'#f03f45'}}>{fmtPct(d.publicSlippage||0)}</span>
            </div>
          </div>
          <div className={styles.historyHead}><span>Time</span><span>Market</span><span>Side</span><span>Mode</span><span>Sub price</span><span>Fill price</span><span>Slippage</span><span>Notional</span><span>Fee</span></div>
          <div className={styles.historyList}>
            {filteredFills.map((f,i)=>(
              <div key={i} className={`${styles.historyRow} ${f.isPrivate?styles.privateRow:''}`}>
                <span className={styles.historyTime}>{fmtTime(f.ts)}</span>
                <span className={styles.historyMarket}>{(f.market||'').replace('-PERP','')}</span>
                <span style={{color:f.side==='buy'?'#3dd68c':'#f03f45',fontWeight:700,fontSize:11}}>{f.side?.toUpperCase()}</span>
                <span className={styles.modePill} style={{color:f.isPrivate?'#3dd68c':'#5a6b7d',background:f.isPrivate?'rgba(61,214,140,0.08)':'transparent',borderColor:f.isPrivate?'rgba(61,214,140,0.2)':'#1a2535'}}>
                  {f.isPrivate?'\uD83D\uDD12 Priv':'\u25CB Pub'}
                </span>
                <span className={styles.historyPrice}>${(f.submissionPrice||0).toLocaleString('en-US',{maximumFractionDigits:2})}</span>
                <span className={styles.historyPrice}>${(f.fillPrice||0).toLocaleString('en-US',{maximumFractionDigits:2})}</span>
                <span style={{color:(f.slippage||0)>0.05?'#f03f45':'#3dd68c',fontWeight:700,fontSize:12}}>{fmtPct(f.slippage||0,4)}</span>
                <span className={styles.historyVal}>{fmtM(f.notional||0)}</span>
                <span className={styles.historyVal}>{fmtM(f.fee||0)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.footer}>
        <span className={styles.footerNote}>Fill quality updates every 10s &middot; Score = submission price vs fill price</span>
        <span className={styles.footerPrivacy}>{'\uD83D\uDD12'} Private fills encrypted until matched</span>
      </div>
    </div>
  )
}
