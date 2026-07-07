import { useState, useEffect, useRef } from 'react'
import styles from './CohortViewV2.module.css'

function fmtM(v){if(!v&&v!==0)return'\u2014';if(v>=1000)return'$'+(v/1000).toFixed(2)+'B';if(v>=1)return'$'+v.toFixed(1)+'M';return'$'+v.toFixed(2)+'M'}
function r2(n){return Math.round(n*100)/100}

const MODES=[{key:'equity',label:'By Equity',sub:'Wallet size tiers'},{key:'winrate',label:'By Win Rate',sub:'Trading performance'},{key:'pnl',label:'By PnL',sub:'Profit/loss cohorts'}]

function DrillDown({row,onClose}){
  if(!row) return null
  const total=(row.longSize||0)+(row.shortSize||0),longW=total>0?r2((row.longSize/total)*100):50
  return (
    <div className={styles.drillDown}>
      <div className={styles.ddHeader}>
        <div><span className={styles.ddEmoji}>{row.emoji}</span><span className={styles.ddName}>{row.name}</span><span className={styles.ddRange}>{row.range}</span></div>
        <button className={styles.ddClose} onClick={onClose}>{'\u2715'}</button>
      </div>
      <div className={styles.ddGrid}>
        {[{l:'Wallets',v:Number(row.wallets||0).toLocaleString(),c:'#fff'},{l:'In positions',v:`${Number(row.inPositions||0).toLocaleString()} (${(row.inPositionsPct||0).toFixed(1)}%)`,c:'#fff'},
          {l:'Total size',v:fmtM(row.totalSize),c:'#4a9eff'},{l:'In the money',v:fmtM(row.inMoney),c:'#3dd68c'},{l:'Underwater',v:fmtM(row.underwater),c:'#f03f45'},
          {l:'Near liquidation',v:fmtM(row.nearLiq),c:row.liqRisk?.color},{l:'Avg leverage',v:(row.leverage||0).toFixed(1)+'\u00D7',c:row.leverage>4?'#f03f45':row.leverage>2.5?'#f5a623':'#3dd68c'},
          {l:'Health score',v:(row.health||0)+'%',c:row.healthColor},{l:'Liq risk',v:row.liqRisk?.label+' ('+row.liqRisk?.score+'%)',c:row.liqRisk?.color},
          {l:'Bias trend',v:row.trend?.prevBias?`${row.trend.prevBias} \u2192 ${row.bias}`:row.bias,c:'#8a8f98'},
        ].map((item,i)=>(
          <div key={i} className={styles.ddItem}><div className={styles.ddItemLabel}>{item.l}</div><div className={styles.ddItemVal} style={{color:item.c}}>{item.v}</div></div>
        ))}
      </div>
      <div className={styles.ddSection}>
        <div className={styles.ddSectionTitle}>Long / Short breakdown</div>
        <div className={styles.ddLSBar}><div style={{width:`${longW}%`,height:'100%',background:'#3dd68c',borderRadius:'4px 0 0 4px'}}/><div style={{width:`${r2(100-longW)}%`,height:'100%',background:'#f03f45',borderRadius:'0 4px 4px 0'}}/></div>
        <div className={styles.ddLSSplit}><span style={{color:'#3dd68c'}}>{'\u25B2'} Long {longW}% {'\u00B7'} {fmtM(row.longSize)}</span><span style={{color:'#f03f45'}}>{'\u25BC'} Short {r2(100-longW)}% {'\u00B7'} {fmtM(row.shortSize)}</span></div>
      </div>
      <div className={styles.ddSection}>
        <div className={styles.ddSectionTitle}>Risk analysis</div>
        <div className={styles.ddRiskBar}>
          <div style={{width:`${r2((row.inMoney/(row.totalSize||1))*100)}%`,background:'#3dd68c',display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,color:'rgba(0,0,0,0.7)',fontWeight:700}}>In Money</div>
          <div style={{width:`${r2(((row.underwater-(row.nearLiq||0))/(row.totalSize||1))*100)}%`,background:'#f5a623',display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,color:'rgba(0,0,0,0.7)',fontWeight:700}}>Losing</div>
          <div style={{width:`${r2(((row.nearLiq||0)/(row.totalSize||1))*100)}%`,background:'#f03f45',display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,color:'rgba(255,255,255,0.8)',fontWeight:700}}>Near Liq</div>
        </div>
      </div>
    </div>
  )
}

export default function CohortViewV2() {
  const [mode,setMode]=useState('equity')
  const [rows,setRows]=useState([])
  const [alerts,setAlerts]=useState([])
  const [loading,setLoading]=useState(true)
  const [selected,setSelected]=useState(null)
  const [barTT,setBarTT]=useState({row:null,type:null})
  const [newFlip,setNewFlip]=useState(false)
  const timerRef=useRef(null)
  const prevAlertCount=useRef(0)

  async function fetchData(m){
    try{
      const r=await fetch(`/api/intel/cohorts-v2/${m}`);const d=await r.json()
      if(d.ok){
        setRows(d.data||[])
        const al=d.alerts||[]
        if(al.length>prevAlertCount.current){setNewFlip(true);setTimeout(()=>setNewFlip(false),5000)}
        prevAlertCount.current=al.length
        setAlerts(al)
      }
    }catch(e){console.warn('CohortV2:',e.message)}
    setLoading(false)
  }

  useEffect(()=>{setLoading(true);fetchData(mode);timerRef.current=setInterval(()=>fetchData(mode),8000);return()=>clearInterval(timerRef.current)},[mode])

  if(loading) return <div className={styles.loading}>Loading cohorts...</div>

  return (
    <div className={styles.wrap}>
      {newFlip&&alerts[0]&&(
        <div className={styles.flipAlert} style={{background:alerts[0].type==='bearish_flip'?'rgba(240,63,69,0.12)':'rgba(61,214,140,0.12)',borderColor:alerts[0].type==='bearish_flip'?'rgba(240,63,69,0.3)':'rgba(61,214,140,0.3)'}}>
          <span>{alerts[0].type==='bearish_flip'?'\u26A1':'\uD83D\uDD04'}</span>
          <span style={{flex:1,fontSize:13,color:'#fff'}}><strong>{alerts[0].cohort}</strong> flipped: {alerts[0].message}</span>
        </div>
      )}

      <div className={styles.modeBar}>
        {MODES.map(m=>(
          <button key={m.key} className={`${styles.modeBtn} ${mode===m.key?styles.modeBtnOn:''}`}
            onClick={()=>{setMode(m.key);setSelected(null)}}>
            <span className={styles.modeBtnLabel}>{m.label}</span>
            <span className={styles.modeBtnSub}>{m.sub}</span>
          </button>
        ))}
        <div className={styles.modeInfo}>
          <span className={styles.liveDot}/> 8s refresh
          {alerts.length>0&&<span className={styles.alertCount}>{alerts.length} flip{alerts.length>1?'s':''}</span>}
        </div>
      </div>

      <div className={styles.tableWrap}>
        <div className={styles.tableHead}>
          <span>Cohort</span><span>Wallets</span><span>In positions</span><span>Long / Short</span>
          <span>In Money</span><span>Underwater</span><span>Liq Risk</span><span>Health</span>
          <span>Leverage</span><span>Bias</span><span>Trend</span>
        </div>

        {rows.map((row,i)=>{
          const total=(row.longSize||0)+(row.shortSize||0),longW=total>0?r2((row.longSize/total)*100):50
          const moneyW=row.totalSize>0?r2((row.inMoney/(row.inMoney+row.underwater||1))*100):50
          const isSel=selected?.name===row.name
          return (
            <div key={i}>
              <div className={`${styles.tableRow} ${isSel?styles.tableRowSel:''}`} onClick={()=>setSelected(isSel?null:row)}>
                <div className={styles.cohortName}><span className={styles.cohortEmoji}>{row.emoji}</span><div><div className={styles.cohortNameText}>{row.name}</div><div className={styles.cohortRange}>{row.range}</div></div></div>
                <span className={styles.tableVal}>{Number(row.wallets||0).toLocaleString()}</span>
                <div className={styles.inPosCell}><div className={styles.inPosBar}><div style={{width:`${row.inPositionsPct||0}%`,height:'100%',background:'#3dd68c',borderRadius:2}}/></div><span className={styles.inPosLabel}>{Number(row.inPositions||0).toLocaleString()} ({(row.inPositionsPct||0).toFixed(1)}%)</span></div>
                <div className={styles.lsCell}><div className={styles.lsBar}><div style={{width:`${longW}%`,height:'100%',background:'#3dd68c',borderRadius:'3px 0 0 3px'}}/><div style={{width:`${r2(100-longW)}%`,height:'100%',background:'#f03f45',borderRadius:'0 3px 3px 0'}}/></div><div className={styles.lsLabels}><span style={{color:'#3dd68c'}}>{longW.toFixed(0)}%</span><span style={{color:'#f03f45'}}>{r2(100-longW).toFixed(0)}%</span></div></div>
                <div className={styles.moneyCell} onMouseEnter={()=>setBarTT({row,type:'money'})} onMouseLeave={()=>setBarTT({row:null,type:null})}>
                  <div className={styles.moneyBar}><div style={{width:`${moneyW}%`,height:'100%',background:'#3dd68c',borderRadius:3}}/></div>
                  <span style={{color:'#3dd68c',fontSize:11,fontWeight:600}}>{fmtM(row.inMoney)}</span>
                  {barTT.row?.name===row.name&&barTT.type==='money'&&(
                    <div className={styles.barTooltip}><div style={{color:'#3dd68c',fontWeight:700,fontSize:11,marginBottom:6}}>In the Money</div><div className={styles.btRow}><span>Profitable value</span><span>{fmtM(row.inMoney)}</span></div><div className={styles.btRow}><span>Avg profit/pos</span><span style={{color:'#3dd68c'}}>${Number(row.avgProfitPerPos||0).toLocaleString()}</span></div><div className={styles.btRow}><span>Health</span><span style={{color:row.healthColor}}>{row.health}%</span></div></div>
                  )}
                </div>
                <div className={styles.moneyCell} onMouseEnter={()=>setBarTT({row,type:'uw'})} onMouseLeave={()=>setBarTT({row:null,type:null})}>
                  <div className={styles.moneyBar}><div style={{width:`${r2(100-moneyW)}%`,height:'100%',background:'#f03f45',borderRadius:3}}/></div>
                  <span style={{color:'#f03f45',fontSize:11,fontWeight:600}}>{fmtM(row.underwater)}</span>
                  {barTT.row?.name===row.name&&barTT.type==='uw'&&(
                    <div className={styles.barTooltip}><div style={{color:'#f03f45',fontWeight:700,fontSize:11,marginBottom:6}}>Underwater</div><div className={styles.btRow}><span>Losing value</span><span>{fmtM(row.underwater)}</span></div><div className={styles.btRow}><span>Near liquidation</span><span style={{color:row.liqRisk?.color}}>{fmtM(row.nearLiq)} ({(row.nearLiqPct||0).toFixed(0)}%)</span></div><div className={styles.btRow}><span>Cascade risk</span><span style={{color:row.liqRisk?.color,fontWeight:700}}>{row.liqRisk?.label}</span></div></div>
                  )}
                </div>
                <div className={styles.liqRiskCell}><div className={styles.liqRiskBar}><div style={{width:`${row.liqRisk?.score||0}%`,height:'100%',background:row.liqRisk?.color,borderRadius:2}}/></div><span style={{color:row.liqRisk?.color,fontSize:10,fontWeight:700}}>{row.liqRisk?.label}</span></div>
                <div className={styles.healthCell}><svg width={30} height={30}><circle cx={15} cy={15} r={11} fill="none" stroke="#1a2535" strokeWidth={3}/><circle cx={15} cy={15} r={11} fill="none" stroke={row.healthColor} strokeWidth={3} strokeDasharray={`${2*Math.PI*11}`} strokeDashoffset={`${2*Math.PI*11*(1-(row.health||0)/100)}`} strokeLinecap="round" transform="rotate(-90 15 15)"/></svg><span style={{color:row.healthColor,fontSize:10,fontWeight:700}}>{row.health}%</span></div>
                <span className={styles.tableVal} style={{color:(row.leverage||0)>4?'#f03f45':(row.leverage||0)>2.5?'#f5a623':'#3dd68c'}}>{(row.leverage||0).toFixed(1)}{'\u00D7'}</span>
                <span className={styles.biasBadge} style={{background:row.biasStyle?.bg,color:row.biasStyle?.color,border:`1px solid ${row.biasStyle?.color}44`}}>{row.bias}</span>
                <span className={styles.trendArrow} style={{color:row.trend?.direction==='bearish'?'#f03f45':row.trend?.direction==='bullish'?'#3dd68c':'#5a6b7d'}}>{row.trend?.arrow||'\u2192'}</span>
              </div>
              {isSel&&<DrillDown row={row} onClose={()=>setSelected(null)}/>}
            </div>
          )
        })}
      </div>

      {alerts.length>0&&(
        <div className={styles.alertHistory}>
          <div className={styles.alertHistoryTitle}>Cohort flip events</div>
          {alerts.slice(0,5).map((a,i)=>(
            <div key={i} className={styles.alertHistoryItem}>
              <span style={{color:a.type==='bearish_flip'?'#f03f45':'#3dd68c',fontWeight:700,fontSize:13}}>{a.type==='bearish_flip'?'\u2193':'\u2191'}</span>
              <span style={{fontWeight:700,color:'#fff',width:100}}>{a.cohort}</span>
              <span style={{color:'#5a6b7d',flex:1}}>{a.prevBias} {'\u2192'} <strong>{a.newBias}</strong></span>
            </div>
          ))}
        </div>
      )}

      <div className={styles.footer}><span>Click row to drill down {'\u00B7'} Hover bars for details {'\u00B7'} Arrows show bias momentum</span><span style={{color:'#3a4550'}}>First-party data {'\u00B7'} No 15-minute delay</span></div>
    </div>
  )
}
