import { useState, useEffect, useRef } from 'react'
import styles from './LargestPositions.module.css'

function fmtM(v) {
  if(!v && v!==0) return '\u2014'
  if(v>=1000) return '$'+(v/1000).toFixed(2)+'B'
  if(v>=1)    return '$'+v.toFixed(2)+'M'
  return '$'+v.toFixed(3)+'M'
}

const SORT_OPTIONS = [
  {key:'openValue', label:'Open value'},
  {key:'upnl',      label:'PnL'},
  {key:'leverage',   label:'Leverage'},
  {key:'ageDays',    label:'Age'},
  {key:'liqDist',    label:'Liq distance'},
]

export default function LargestPositions() {
  const [data,       setData]       = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [sortBy,     setSortBy]     = useState('openValue')
  const [sortDir,    setSortDir]    = useState('desc')
  const [sideFilter, setSideFilter] = useState('all')
  const [selected,   setSelected]   = useState(null)
  const timerRef = useRef(null)

  async function fetchData() {
    try {
      const r = await fetch('/api/intel/largest')
      const d = await r.json()
      if(d.ok) setData(d.data)
    } catch(e) { console.warn('Largest fetch:', e.message) }
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
    timerRef.current = setInterval(fetchData, 6000)
    return () => clearInterval(timerRef.current)
  }, [])

  if(loading) return <div className={styles.loading}>Loading positions...</div>
  if(!data) return <div className={styles.loading}>No data</div>

  const { positions, summary } = data

  const filtered = positions
    .filter(p => sideFilter === 'all' || p.side === sideFilter)
    .sort((a, b) => {
      const av = a[sortBy] ?? 0
      const bv = b[sortBy] ?? 0
      return sortDir === 'desc' ? bv - av : av - bv
    })

  function toggleSort(key) {
    if(sortBy === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortBy(key); setSortDir('desc') }
  }

  const maxValue = Math.max(...filtered.map(p => p.openValue||0), 1)

  return (
    <div className={styles.wrap}>
      {/* Summary bar */}
      <div className={styles.summaryBar}>
        {[
          {label:'Total tracked',  val:summary.total,                              color:'#fff'},
          {label:'Long positions', val:summary.longCount,                          color:'#3dd68c'},
          {label:'Short positions',val:summary.shortCount,                         color:'#f03f45'},
          {label:'Total value',    val:fmtM(summary.totalValue),                   color:'#4a9eff'},
          {label:'Profitable',     val:summary.profitableCount+'/'+summary.total,  color:'#3dd68c'},
          {label:'Avg leverage',   val:(summary.avgLeverage||0).toFixed(1)+'\u00D7', color:'#f5a623'},
        ].map((s,i) => (
          <div key={i} className={styles.sumStat}>
            <div className={styles.sumVal} style={{color:s.color}}>{s.val}</div>
            <div className={styles.sumLbl}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className={styles.controls}>
        <div className={styles.sideFilters}>
          {['all','long','short'].map(f => (
            <button key={f}
              className={`${styles.sideBtn} ${sideFilter===f?styles.sideBtnOn:''}`}
              style={sideFilter===f && f!=='all' ? {
                color: f==='long'?'#3dd68c':'#f03f45',
                borderColor: f==='long'?'#3dd68c':'#f03f45',
                background: f==='long'?'rgba(61,214,140,0.08)':'rgba(240,63,69,0.08)',
              } : {}}
              onClick={() => setSideFilter(f)}>
              {f==='long'?'\u25B2 Longs':f==='short'?'\u25BC Shorts':'All positions'}
            </button>
          ))}
        </div>
        <div className={styles.sortBtns}>
          <span className={styles.sortLabel}>Sort:</span>
          {SORT_OPTIONS.map(opt => (
            <button key={opt.key}
              className={`${styles.sortBtn} ${sortBy===opt.key?styles.sortBtnOn:''}`}
              onClick={() => toggleSort(opt.key)}>
              {opt.label}
              {sortBy===opt.key && <span>{sortDir==='desc'?'\u2193':'\u2191'}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className={styles.tableArea}>
        <div className={styles.tableHead}>
          <span>#</span><span>Address</span><span>Market</span><span>Side</span>
          <span>Open value</span><span>Unrealized PnL</span><span>Leverage</span>
          <span>Age</span><span>Liq dist</span><span>Cohort</span>
        </div>
        <div className={styles.tableBody}>
          {filtered.map((pos, i) => {
            const barW = Math.round(((pos.openValue||0)/maxValue)*100)
            const isSel = selected?.address === pos.address
            return (
              <div key={i}
                className={`${styles.tableRow} ${isSel?styles.tableRowSel:''}`}
                onClick={() => setSelected(isSel ? null : pos)}>
                <div className={styles.rowBar} style={{
                  width:`${barW}%`,
                  background: pos.side==='long'?'rgba(61,214,140,0.06)':'rgba(240,63,69,0.06)',
                }}/>
                <span className={styles.rowRank}>{i+1}</span>
                <span className={styles.rowAddr}>{pos.address}</span>
                <span className={styles.rowMarket}>{pos.market?.replace('-PERP','')}</span>
                <span className={styles.rowSide}
                  style={{color:pos.side==='long'?'#3dd68c':'#f03f45',fontWeight:700}}>
                  {pos.side==='long'?'\u25B2 LONG':'\u25BC SHORT'}
                </span>
                <span className={styles.rowVal}>{fmtM(pos.openValue)}</span>
                <span className={styles.rowPnl}
                  style={{color:(pos.upnl||0)>0?'#3dd68c':'#f03f45',fontWeight:700}}>
                  {(pos.upnl||0)>0?'+':''}{fmtM(Math.abs(pos.upnl||0))}
                  <span className={styles.rowPnlPct}>
                    ({(pos.upnlPct||0)>0?'+':''}{(pos.upnlPct||0).toFixed(1)}%)
                  </span>
                </span>
                <span className={styles.rowLev}
                  style={{color:(pos.leverage||1)>15?'#f03f45':(pos.leverage||1)>8?'#f5a623':'#8a8f98'}}>
                  {pos.leverage}\u00D7
                </span>
                <span className={styles.rowAge}>{pos.ageDays}d</span>
                <span className={styles.rowLiqDist}
                  style={{color:(pos.liqDist||10)<5?'#f03f45':(pos.liqDist||10)<10?'#f5a623':'#3dd68c'}}>
                  {(pos.liqDist||0).toFixed(1)}%
                </span>
                <span className={styles.rowCohort} style={{color:pos.cohortColor}}>
                  {pos.cohort}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className={styles.detail}>
          <div className={styles.detailHead}>
            <div>
              <span className={styles.detailAddr}>{selected.address}</span>
              <span className={styles.detailMarket}>{selected.market}</span>
            </div>
            <button className={styles.detailClose} onClick={() => setSelected(null)}>{'\u2715'}</button>
          </div>
          <div className={styles.detailGrid}>
            {[
              {l:'Side',          v:selected.side.toUpperCase(),                                     c:selected.side==='long'?'#3dd68c':'#f03f45'},
              {l:'Open value',    v:fmtM(selected.openValue),                                       c:'#fff'},
              {l:'Unrealized PnL',v:(selected.upnl>0?'+':'')+fmtM(Math.abs(selected.upnl)),         c:selected.upnl>0?'#3dd68c':'#f03f45'},
              {l:'PnL %',        v:(selected.upnlPct>0?'+':'')+selected.upnlPct?.toFixed(2)+'%',    c:selected.upnlPct>0?'#3dd68c':'#f03f45'},
              {l:'Leverage',      v:selected.leverage+'\u00D7',                                      c:selected.leverage>15?'#f03f45':selected.leverage>8?'#f5a623':'#8a8f98'},
              {l:'Liq distance',  v:selected.liqDist?.toFixed(1)+'%',                                c:selected.liqDist<5?'#f03f45':selected.liqDist<10?'#f5a623':'#3dd68c'},
              {l:'Position age',  v:selected.ageDays+'d',                                            c:'#8a8f98'},
              {l:'Equity',        v:fmtM(selected.equity),                                           c:'#8a8f98'},
              {l:'Exposure ratio',v:selected.exposureRatio?.toFixed(1)+'\u00D7',                      c:'#8a8f98'},
              {l:'Cohort',        v:selected.cohort,                                                 c:selected.cohortColor},
            ].map((item,i) => (
              <div key={i} className={styles.detailItem}>
                <span className={styles.detailLbl}>{item.l}</span>
                <span className={styles.detailVal} style={{color:item.c}}>{item.v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.footer}>
        <span className={styles.footerNote}>
          All addresses anonymized &middot; Updates every 6s &middot; Sorted by {SORT_OPTIONS.find(o=>o.key===sortBy)?.label}
        </span>
        <span className={styles.footerPrivacy}>Private mode positions hidden</span>
      </div>
    </div>
  )
}
