import React,{useState,useEffect,useRef,useCallback} from 'react'

const G='#3dd68c',R='#f03f45',A='#f5a623',BLU='#4a9eff'
const BG='#060c0f',PAN='#070e07',BDR='#1a2e1a',BDR2='#0d180d'
const TXT='#c8d8c8',MUT='#3a5a3a',DIM='#1e3e1e'
const MON="'Courier New', monospace"

const MARKETS=[
  {sym:'BTC',price:68000,longCluster:1.2e9,shortCluster:0.8e9,fundingBase:0.012},
  {sym:'ETH',price:2150,longCluster:420e6,shortCluster:310e6,fundingBase:0.008},
  {sym:'SOL',price:133,longCluster:180e6,shortCluster:95e6,fundingBase:0.015},
  {sym:'BNB',price:580,longCluster:90e6,shortCluster:65e6,fundingBase:0.006},
]

function simulate(market,pctMove){
  const dir=pctMove<0?'down':'up'
  const absPct=Math.abs(pctMove)
  const newPrice=market.price*(1+pctMove/100)
  const longTriggered=dir==='down'?Math.min(market.longCluster,market.longCluster*(absPct/12)):market.longCluster*0.05*absPct
  const shortTriggered=dir==='up'?Math.min(market.shortCluster,market.shortCluster*(absPct/12)):market.shortCluster*0.05*absPct
  const longLiqVal=longTriggered*0.85
  const shortLiqVal=shortTriggered*0.85
  const totalLiq=longLiqVal+shortLiqVal
  const cascade=Math.min(10,((longTriggered+shortTriggered)/(market.longCluster+market.shortCluster))*10*Math.pow(absPct/5,0.7))
  const fundingImpact=market.fundingBase*(1+absPct*0.3)*(dir==='down'?-1:1)
  const narrative=buildNarrative(market.sym,pctMove,cascade,longTriggered,shortTriggered,dir)
  return{newPrice,longTriggered,shortTriggered,longLiqVal,shortLiqVal,totalLiq,cascade:Math.round(cascade*10)/10,fundingImpact:Math.round(fundingImpact*1000)/1000,narrative}
}

function buildNarrative(sym,pct,cascade,lt,st,dir){
  if(Math.abs(pct)<1)return`${sym} minimal movement. No significant liquidation cascades expected. Market structure stable.`
  const severity=cascade>7?'CRITICAL':cascade>4?'ELEVATED':'MODERATE'
  const primary=dir==='down'?'LONG':'SHORT'
  const val=dir==='down'?lt:st
  return`${severity} CASCADE RISK: A ${Math.abs(pct).toFixed(1)}% ${dir.toUpperCase()} move in ${sym} triggers ~$${fmt(val)} in ${primary} liquidations. ${cascade>6?'Secondary cascade effects likely as margin calls propagate. ':''}Funding rate ${dir==='down'?'inverts negative':'spikes positive'}. ${cascade>8?'MARKET HALT RISK ELEVATED.':''}`
}

function fmt(n){if(n>=1e9)return(n/1e9).toFixed(2)+'B';if(n>=1e6)return(n/1e6).toFixed(1)+'M';if(n>=1e3)return(n/1e3).toFixed(1)+'K';return n.toFixed(2)}

export default function ScenarioModeBB(){
  const[sel,setSel]=useState(0)
  const[pct,setPct]=useState(0)
  const[result,setResult]=useState(()=>simulate(MARKETS[0],0))
  const[history,setHistory]=useState([])
  const[utc,setUtc]=useState(new Date().toUTCString().slice(17,25))
  const timerRef=useRef(null)
  const debounceRef=useRef(null)

  useEffect(()=>{
    const iv=setInterval(()=>setUtc(new Date().toUTCString().slice(17,25)),1000)
    return()=>clearInterval(iv)
  },[])

  const runSim=useCallback((mktIdx,p)=>{
    const r=simulate(MARKETS[mktIdx],p)
    setResult(r)
  },[])

  const handleSlider=useCallback((e)=>{
    const v=parseFloat(e.target.value)
    setPct(v)
    clearTimeout(debounceRef.current)
    debounceRef.current=setTimeout(()=>runSim(sel,v),150)
  },[sel,runSim])

  const applyQuick=(v)=>{
    setPct(v)
    runSim(sel,v)
    setHistory(h=>[{sym:MARKETS[sel].sym,pct:v,cascade:simulate(MARKETS[sel],v).cascade,ts:new Date().toUTCString().slice(17,25)},...h].slice(0,12))
  }

  const selectMarket=(i)=>{
    setSel(i)
    runSim(i,pct)
  }

  const replayHistory=(item)=>{
    const idx=MARKETS.findIndex(m=>m.sym===item.sym)
    if(idx>=0){setSel(idx);setPct(item.pct);runSim(idx,item.pct)}
  }

  const cascadeColor=result.cascade>7?R:result.cascade>4?A:G
  const QUICKS=[-10,-5,-2,0,2,5,10]

  const sty={
    wrap:{background:BG,color:TXT,fontFamily:MON,minHeight:'100vh',padding:0,margin:0,fontSize:11},
    topBar:{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 12px',borderBottom:`1px solid ${BDR}`,background:PAN,fontSize:9,textTransform:'uppercase',letterSpacing:1},
    main:{display:'flex',gap:0,minHeight:'calc(100vh - 56px)'},
    left:{width:320,borderRight:`1px solid ${BDR}`,padding:12,background:PAN,flexShrink:0},
    right:{flex:1,padding:16,background:BG},
    bottom:{display:'flex',borderTop:`2px solid ${G}`,background:PAN,padding:'8px 12px',gap:24,fontSize:10},
    panel:{background:BDR2,border:`1px solid ${BDR}`,borderRadius:2,padding:10,marginBottom:8},
    label:{fontSize:9,color:MUT,textTransform:'uppercase',letterSpacing:1,marginBottom:4},
    num:{fontVariantNumeric:'tabular-nums'},
  }

  return(
    <div style={sty.wrap}>
      {/* TOP BAR */}
      <div style={sty.topBar}>
        <span style={{color:G}}>SURGE SCENARIO ENGINE</span>
        <span>SCENARIO MODE &mdash; LIQUIDATION CASCADE SIMULATOR</span>
        <span style={{color:MUT}}>UTC {utc}</span>
      </div>

      <div style={sty.main}>
        {/* LEFT PANEL */}
        <div style={sty.left}>
          <div style={sty.label}>MARKET SELECT</div>
          <div style={{display:'flex',gap:4,marginBottom:12}}>
            {MARKETS.map((m,i)=>(
              <button key={m.sym} onClick={()=>selectMarket(i)} style={{
                flex:1,padding:'6px 0',background:sel===i?DIM:BDR2,color:sel===i?G:MUT,
                border:`1px solid ${sel===i?G:BDR}`,cursor:'pointer',fontFamily:MON,fontSize:10,
                textTransform:'uppercase',letterSpacing:1
              }}>{m.sym}</button>
            ))}
          </div>

          <div style={sty.panel}>
            <div style={sty.label}>PRICE SCENARIO</div>
            <div style={{textAlign:'center',fontSize:20,color:pct>0?G:pct<0?R:TXT,fontWeight:'bold',marginBottom:4,...sty.num}}>
              {pct>0?'+':''}{pct.toFixed(1)}%
            </div>
            <div style={{textAlign:'center',fontSize:12,color:MUT,marginBottom:8,...sty.num}}>
              ${MARKETS[sel].price.toLocaleString()} &rarr; ${(MARKETS[sel].price*(1+pct/100)).toLocaleString(undefined,{maximumFractionDigits:0})}
            </div>
            <input type="range" min={-15} max={15} step={0.5} value={pct} onChange={handleSlider}
              style={{width:'100%',accentColor:G,background:DIM,height:4,cursor:'pointer'}}/>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:8,color:MUT,marginTop:2}}>
              <span>-15%</span><span>0</span><span>+15%</span>
            </div>
          </div>

          <div style={sty.panel}>
            <div style={sty.label}>QUICK SCENARIOS</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
              {QUICKS.map(v=>(
                <button key={v} onClick={()=>applyQuick(v)} style={{
                  flex:'1 0 28%',padding:'5px 0',background:v===pct?DIM:BDR2,
                  color:v>0?G:v<0?R:TXT,border:`1px solid ${BDR}`,cursor:'pointer',
                  fontFamily:MON,fontSize:10,...sty.num
                }}>{v>0?'+':''}{v}%</button>
              ))}
            </div>
          </div>

          <div style={sty.panel}>
            <div style={sty.label}>SCENARIO HISTORY</div>
            <div style={{maxHeight:200,overflowY:'auto'}}>
              {history.length===0&&<div style={{color:MUT,fontSize:9,padding:4}}>NO SCENARIOS RUN</div>}
              {history.map((h,i)=>(
                <div key={i} onClick={()=>replayHistory(h)} style={{
                  display:'flex',justifyContent:'space-between',padding:'4px 6px',
                  borderBottom:`1px solid ${BDR2}`,cursor:'pointer',fontSize:10,
                  ':hover':{background:DIM}
                }}>
                  <span style={{color:BLU}}>{h.sym}</span>
                  <span style={{color:h.pct>=0?G:R,...sty.num}}>{h.pct>0?'+':''}{h.pct}%</span>
                  <span style={{color:h.cascade>7?R:h.cascade>4?A:G,...sty.num}}>{h.cascade}</span>
                  <span style={{color:MUT}}>{h.ts}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={sty.right}>
          <div style={{display:'flex',gap:16,marginBottom:16}}>
            {/* CASCADE SCORE */}
            <div style={{...sty.panel,flex:'0 0 180px',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
              <div style={sty.label}>CASCADE RISK SCORE</div>
              <div style={{fontSize:52,fontWeight:'bold',color:cascadeColor,lineHeight:1,...sty.num}}>
                {result.cascade.toFixed(1)}
              </div>
              <div style={{fontSize:9,color:cascadeColor,marginTop:4,textTransform:'uppercase'}}>
                {result.cascade>7?'CRITICAL':result.cascade>4?'ELEVATED':'MODERATE'}
              </div>
              <div style={{width:'100%',height:4,background:DIM,marginTop:8,borderRadius:2}}>
                <div style={{width:`${result.cascade*10}%`,height:'100%',background:cascadeColor,borderRadius:2}}/>
              </div>
            </div>

            {/* 6-STAT GRID */}
            <div style={{flex:1,display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
              {[
                {label:'LONG CLUSTERS TRIGGERED',val:'$'+fmt(result.longTriggered),color:G},
                {label:'SHORT CLUSTERS TRIGGERED',val:'$'+fmt(result.shortTriggered),color:R},
                {label:'LONG LIQ VALUE',val:'$'+fmt(result.longLiqVal),color:G},
                {label:'SHORT LIQ VALUE',val:'$'+fmt(result.shortLiqVal),color:R},
                {label:'TOTAL LIQUIDATION',val:'$'+fmt(result.totalLiq),color:A},
                {label:'FUNDING IMPACT',val:(result.fundingImpact>0?'+':'')+result.fundingImpact.toFixed(3)+'%',color:result.fundingImpact>0?G:R},
              ].map((s,i)=>(
                <div key={i} style={{...sty.panel,textAlign:'center'}}>
                  <div style={sty.label}>{s.label}</div>
                  <div style={{fontSize:16,fontWeight:'bold',color:s.color,...sty.num}}>{s.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* NARRATIVE */}
          <div style={{...sty.panel}}>
            <div style={sty.label}>SCENARIO ANALYSIS</div>
            <div style={{fontSize:11,lineHeight:1.6,color:TXT,padding:4}}>
              {result.narrative}
            </div>
          </div>

          {/* MARKET REFERENCE TABLE */}
          <div style={{...sty.panel}}>
            <div style={sty.label}>MARKET REFERENCE — BASE VALUES</div>
            <table style={{width:'100%',borderCollapse:'collapse',fontSize:10}}>
              <thead>
                <tr style={{borderBottom:`1px solid ${BDR}`,color:MUT,fontSize:9}}>
                  {['MARKET','PRICE','LONG CLUSTER','SHORT CLUSTER','FUNDING BASE'].map(h=>(
                    <th key={h} style={{padding:'4px 8px',textAlign:'right',fontWeight:'normal',textTransform:'uppercase'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MARKETS.map((m,i)=>(
                  <tr key={m.sym} style={{borderBottom:`1px solid ${BDR2}`,background:i===sel?DIM:'transparent'}}>
                    <td style={{padding:'4px 8px',color:i===sel?G:BLU,textAlign:'right'}}>{m.sym}</td>
                    <td style={{padding:'4px 8px',textAlign:'right',...sty.num}}>${m.price.toLocaleString()}</td>
                    <td style={{padding:'4px 8px',textAlign:'right',color:G,...sty.num}}>${fmt(m.longCluster)}</td>
                    <td style={{padding:'4px 8px',textAlign:'right',color:R,...sty.num}}>${fmt(m.shortCluster)}</td>
                    <td style={{padding:'4px 8px',textAlign:'right',...sty.num}}>{m.fundingBase}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* BOTTOM STRIP */}
      <div style={sty.bottom}>
        {[
          {label:'ACTIVE MARKET',val:MARKETS[sel].sym,color:BLU},
          {label:'SCENARIO',val:(pct>0?'+':'')+pct.toFixed(1)+'%',color:pct>=0?G:R},
          {label:'CASCADE SCORE',val:result.cascade.toFixed(1)+'/10',color:cascadeColor},
          {label:'TOTAL LIQ EXPOSURE',val:'$'+fmt(result.totalLiq),color:A},
        ].map((s,i)=>(
          <div key={i} style={{flex:1,borderTop:`2px solid ${G}`,paddingTop:4}}>
            <div style={{fontSize:8,color:MUT,textTransform:'uppercase',letterSpacing:1}}>{s.label}</div>
            <div style={{fontSize:13,fontWeight:'bold',color:s.color,...sty.num}}>{s.val}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
