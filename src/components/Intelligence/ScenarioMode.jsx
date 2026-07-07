import { useState, useEffect, useCallback, useRef } from 'react'
import styles from './ScenarioMode.module.css'

const MARKETS = ['BTC-PERP','ETH-PERP','SOL-PERP','BNB-PERP']

function fmtPrice(n) { return '$' + Number(n).toLocaleString('en-US',{maximumFractionDigits:0}) }
function fmtM(v) {
  if(!v&&v!==0) return '\u2014'
  if(v>=1000) return '$'+(v/1000).toFixed(2)+'B'
  if(v>=1) return '$'+v.toFixed(1)+'M'
  return '$'+v.toFixed(2)+'M'
}

export default function ScenarioMode() {
  const [market,  setMarket]  = useState('BTC-PERP')
  const [delta,   setDelta]   = useState(0)
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])
  const debRef = useRef(null)

  const run = useCallback(async (mkt, d) => {
    setLoading(true)
    try {
      const r = await fetch(`/api/intel/scenario?market=${mkt}&delta=${d}`)
      const data = await r.json()
      if(data.ok) {
        setResult(data.data)
        setHistory(prev => [{market:mkt,delta:d,result:data.data,ts:Date.now()}, ...prev.slice(0,9)])
      }
    } catch(e) { console.warn('Scenario:', e.message) }
    setLoading(false)
  }, [])

  function onSlide(val) {
    setDelta(val)
    clearTimeout(debRef.current)
    debRef.current = setTimeout(() => run(market, val), 200)
  }

  useEffect(() => { run(market, 0) }, [market])

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.title}>Scenario Mode</div>
        <div className={styles.subtitle}>Stress test: what happens if price moves</div>
        <div className={styles.mktTabs}>
          {MARKETS.map(m => (
            <button key={m} className={`${styles.mktBtn} ${market===m?styles.mktBtnOn:''}`}
              onClick={() => { setMarket(m); setDelta(0) }}>
              {m.replace('-PERP','')}
            </button>
          ))}
        </div>
      </div>

      {/* Slider */}
      <div className={styles.sliderBox}>
        <div className={styles.sliderHead}>
          <span className={styles.sliderLabel}>Price change</span>
          <span className={styles.sliderVal} style={{color:delta>0?'#3dd68c':delta<0?'#f03f45':'#8a8f98'}}>
            {delta>0?'+':''}{delta.toFixed(1)}%
          </span>
          {result && (
            <span className={styles.scenPrice}>
              {fmtPrice(result.currentPrice)} {'\u2192'}{' '}
              <span style={{color:delta>0?'#3dd68c':delta<0?'#f03f45':'#fff'}}>
                {fmtPrice(result.scenarioPrice)}
              </span>
            </span>
          )}
        </div>
        <div className={styles.sliderRow}>
          <span className={styles.sliderEdge}>-15%</span>
          <div className={styles.sliderTrack}>
            <input type="range" className={styles.slider} min={-15} max={15} step={0.5}
              value={delta} onChange={e => onSlide(parseFloat(e.target.value))} />
            <div className={styles.sliderMid} />
          </div>
          <span className={styles.sliderEdge}>+15%</span>
        </div>
        <div className={styles.quickBtns}>
          {[-10,-5,-2,0,2,5,10].map(v => (
            <button key={v} className={`${styles.qBtn} ${delta===v?styles.qBtnOn:''}`}
              style={v!==0&&delta===v?{color:v>0?'#3dd68c':'#f03f45',borderColor:v>0?'#3dd68c':'#f03f45',background:v>0?'rgba(61,214,140,0.1)':'rgba(240,63,69,0.1)'}:{}}
              onClick={() => onSlide(v)}>
              {v>0?'+':''}{v}%
            </button>
          ))}
        </div>
      </div>

      {/* Result */}
      {result && !loading && (
        <div className={styles.resultArea}>
          <div className={styles.riskCard} style={{background:`${result.cascadeColor}12`,borderColor:`${result.cascadeColor}40`}}>
            <div className={styles.riskScore} style={{color:result.cascadeColor}}>
              {result.cascadeRisk.toFixed(1)}<span style={{fontSize:16,opacity:0.5}}>/10</span>
            </div>
            <div>
              <div className={styles.riskLabel} style={{color:result.cascadeColor}}>{result.cascadeLabel}</div>
              <div className={styles.riskSub}>at {delta>0?'+':''}{delta.toFixed(1)}% move</div>
            </div>
            <div className={styles.riskStats}>
              {[
                {v:fmtM(result.triggered.longValue),  l:'Long liq',     c:'#f03f45'},
                {v:fmtM(result.triggered.shortValue), l:'Short liq',    c:'#3dd68c'},
                {v:fmtM(result.triggered.totalValue),  l:'Total liq',    c:'#fff'},
                {v:(result.fundingImpact>0?'+':'')+(result.fundingImpact*100).toFixed(4)+'%', l:'Est. funding', c:result.fundingImpact>0.0001?'#3dd68c':'#f03f45'},
              ].map((s,i) => (
                <div key={i} className={styles.riskStat}>
                  <span style={{color:s.c,fontSize:15,fontWeight:800}}>{s.v}</span>
                  <span>{s.l}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.narrative}>
            <div className={styles.narTitle}>What happens:</div>
            <div className={styles.narText}>
              {delta === 0 ? 'Current state. Move the slider to simulate a price change.' :
               delta < 0 ? (
                <>If {market.replace('-PERP','')} drops <strong style={{color:'#f03f45'}}>{Math.abs(delta).toFixed(1)}%</strong> to {fmtPrice(result.scenarioPrice)}, <strong style={{color:'#f03f45'}}>{result.triggered.longs} long clusters</strong> liquidate, releasing <strong style={{color:'#f03f45'}}>{fmtM(result.triggered.longValue)}</strong> of forced selling. {result.cascadeRisk > 5 ? 'High-probability cascade \u2014 each liquidation pushes price lower, triggering more.' : 'Manageable impact.'}</>
               ) : (
                <>If {market.replace('-PERP','')} rises <strong style={{color:'#3dd68c'}}>+{delta.toFixed(1)}%</strong> to {fmtPrice(result.scenarioPrice)}, <strong style={{color:'#3dd68c'}}>{result.triggered.shorts} short clusters</strong> liquidate, releasing <strong style={{color:'#3dd68c'}}>{fmtM(result.triggered.shortValue)}</strong> of forced buying. {result.cascadeRisk > 5 ? 'Possible short squeeze cascade.' : 'Manageable squeeze risk.'}</>
               )}
            </div>
          </div>

          {history.length > 1 && (
            <div className={styles.histBox}>
              <div className={styles.histTitle}>Scenario history</div>
              {history.slice(0,5).map((h,i) => (
                <div key={i} className={styles.histItem} onClick={() => {setMarket(h.market);setDelta(h.delta);setResult(h.result)}}>
                  <span style={{color:h.delta>0?'#3dd68c':h.delta<0?'#f03f45':'#8a8f98'}}>
                    {h.delta>0?'+':''}{h.delta.toFixed(1)}%
                  </span>
                  <span style={{color:'#fff',fontWeight:700}}>{h.market.replace('-PERP','')}</span>
                  <span style={{color:h.result.cascadeColor}}>{h.result.cascadeLabel}</span>
                  <span style={{color:'#3a4550',fontSize:10}}>{fmtM(h.result.triggered.totalValue)} liq</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {loading && <div className={styles.loadBar}><div className={styles.loadFill}/></div>}
    </div>
  )
}
