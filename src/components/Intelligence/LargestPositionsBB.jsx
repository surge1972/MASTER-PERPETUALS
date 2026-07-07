import React,{useState,useEffect} from 'react'

const G='#3dd68c',R='#f03f45',A='#f5a623',BLU='#4a9eff'
const BG='#060c0f',PAN='#070e07',BDR='#1a2e1a',BDR2='#0d180d'
const TXT='#c8d8c8',MUT='#3a5a3a',DIM='#1e3e1e'
const MON="'Courier New', monospace"

const POSITIONS=[
  {addr:'0x7a3B..e4F1',market:'BTC/USDT',side:'LONG',openVal:4.82,upnl:187.3,upnlPct:3.88,lev:25,age:12,liqDist:8.2,cohort:'MASTER',exp:1.42},
  {addr:'0x1cD9..b8A3',market:'ETH/USDT',side:'LONG',openVal:3.15,upnl:-92.1,upnlPct:-2.92,lev:50,age:3,liqDist:3.1,cohort:'MASTER',exp:1.18},
  {addr:'0x9eF2..d1C7',market:'SOL/USDT',side:'SHORT',openVal:2.67,upnl:341.5,upnlPct:12.79,lev:20,age:8,liqDist:14.6,cohort:'MASTER',exp:0.94},
  {addr:'0x4bA8..f3E2',market:'BTC/USDT',side:'LONG',openVal:8.41,upnl:62.8,upnlPct:0.75,lev:10,age:31,liqDist:22.4,cohort:'WHALE',exp:2.87},
  {addr:'0x2dE5..a9B6',market:'ETH/USDT',side:'SHORT',openVal:1.93,upnl:-156.4,upnlPct:-8.10,lev:75,age:1,liqDist:1.8,cohort:'NOVICE',exp:0.72},
  {addr:'0x6fC1..c2D4',market:'DOGE/USDT',side:'LONG',openVal:1.24,upnl:28.9,upnlPct:2.33,lev:30,age:5,liqDist:5.7,cohort:'NOVICE',exp:0.46},
  {addr:'0x8aB7..e5F9',market:'BNB/USDT',side:'LONG',openVal:5.56,upnl:-41.2,upnlPct:-0.74,lev:15,age:18,liqDist:11.3,cohort:'MASTER',exp:1.91},
  {addr:'0x3eD4..b7A1',market:'XRP/USDT',side:'SHORT',openVal:2.08,upnl:89.7,upnlPct:4.31,lev:40,age:6,liqDist:4.5,cohort:'WHALE',exp:0.78},
  {addr:'0x5cF6..d0E8',market:'AVAX/USDT',side:'LONG',openVal:1.87,upnl:-203.6,upnlPct:-10.89,lev:100,age:0,liqDist:1.2,cohort:'NOVICE',exp:0.65},
  {addr:'0xBb92..a4C3',market:'LINK/USDT',side:'SHORT',openVal:3.34,upnl:114.2,upnlPct:3.42,lev:20,age:14,liqDist:9.8,cohort:'MASTER',exp:1.22},
]

function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v))}

export default function LargestPositionsBB(){
  const [positions,setPositions]=useState(POSITIONS)
  const [sel,setSel]=useState(0)
  const [filter,setFilter]=useState('ALL')
  const [sort,setSort]=useState('VALUE')
  const [utc,setUtc]=useState('')

  useEffect(()=>{
    const t=setInterval(()=>setUtc(new Date().toUTCString().slice(17,25)),1000)
    return ()=>clearInterval(t)
  },[])

  useEffect(()=>{
    const t=setInterval(()=>{
      setPositions(prev=>prev.map(p=>({
        ...p,
        openVal:+(p.openVal+(Math.random()*0.06-0.03)).toFixed(2),
        upnl:+(p.upnl+(Math.random()*10-5)).toFixed(1),
        upnlPct:+(p.upnlPct+(Math.random()*0.4-0.2)).toFixed(2),
        liqDist:+clamp(p.liqDist+(Math.random()*0.4-0.2),0.5,30).toFixed(1),
      })))
    },3000)
    return ()=>clearInterval(t)
  },[])

  let filtered=positions
  if(filter==='LONGS') filtered=positions.filter(p=>p.side==='LONG')
  if(filter==='SHORTS') filtered=positions.filter(p=>p.side==='SHORT')

  const sorted=[...filtered].sort((a,b)=>{
    if(sort==='VALUE') return b.openVal-a.openVal
    if(sort==='PNL') return b.upnl-a.upnl
    if(sort==='LEV') return b.lev-a.lev
    if(sort==='LIQ DIST') return a.liqDist-b.liqDist
    return 0
  })

  const maxVal=Math.max(...positions.map(p=>p.openVal))
  const p=positions[sel]

  const totalVal=positions.reduce((a,b)=>a+b.openVal,0)
  const totalPnl=positions.reduce((a,b)=>a+b.upnl,0)
  const avgLev=(positions.reduce((a,b)=>a+b.lev,0)/positions.length).toFixed(0)
  const longCount=positions.filter(p=>p.side==='LONG').length
  const atRisk=positions.filter(p=>p.liqDist<5).length
  const masterCount=positions.filter(p=>p.cohort==='MASTER').length

  const hdr=[
    {l:'TOTAL VALUE',v:'$'+totalVal.toFixed(1)+'M',c:BLU},
    {l:'NET PNL',v:(totalPnl>0?'+':'')+'$'+totalPnl.toFixed(0)+'K',c:totalPnl>0?G:R},
    {l:'AVG LEVERAGE',v:avgLev+'x',c:+avgLev>40?R:A},
    {l:'LONG / SHORT',v:`${longCount}/${positions.length-longCount}`,c:G},
    {l:'AT RISK (<5%)',v:atRisk,c:atRisk>2?R:A},
    {l:'MASTER TRADERS',v:masterCount,c:G},
  ]

  const base={fontFamily:MON,color:TXT,background:BG,fontSize:11}
  const num={fontVariantNumeric:'tabular-nums'}

  const btnStyle=(active)=>({
    padding:'2px 8px',fontSize:9,letterSpacing:0.8,cursor:'pointer',border:`1px solid ${active?G:BDR}`,
    background:active?DIM:'transparent',color:active?G:MUT,borderRadius:2,marginRight:4,
  })

  const riskLevel=p.liqDist<3?'CRITICAL':p.liqDist<6?'HIGH':p.liqDist<12?'MODERATE':'LOW'
  const riskColor=p.liqDist<3?R:p.liqDist<6?A:p.liqDist<12?BLU:G

  return(
    <div style={{...base,height:'100%',display:'flex',flexDirection:'column',overflow:'hidden',userSelect:'none'}}>
      {/* TOP BAR */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'4px 10px',borderBottom:`1px solid ${BDR}`,background:BDR2,fontSize:10}}>
        <span style={{color:MUT}}>SURGE://LARGEST-POSITIONS-MONITOR <span style={{color:G}}>■</span> LIVE</span>
        <span style={{color:MUT}}>UTC {utc}</span>
      </div>

      {/* 6-STAT HEADER */}
      <div style={{display:'flex',borderBottom:`1px solid ${BDR}`,background:BDR2}}>
        {hdr.map((h,i)=>(
          <div key={i} style={{flex:1,padding:'5px 8px',borderRight:i<5?`1px solid ${BDR}`:'none',textAlign:'center'}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:1,textTransform:'uppercase'}}>{h.l}</div>
            <div style={{fontSize:14,color:h.c,fontWeight:'bold',...num}}>{h.v}</div>
          </div>
        ))}
      </div>

      {/* FILTERS & SORTS */}
      <div style={{display:'flex',justifyContent:'space-between',padding:'4px 8px',borderBottom:`1px solid ${BDR}`,background:BDR2}}>
        <div style={{display:'flex',alignItems:'center'}}>
          <span style={{fontSize:9,color:MUT,marginRight:6,letterSpacing:0.8}}>FILTER:</span>
          {['ALL','LONGS','SHORTS'].map(f=>(
            <button key={f} style={btnStyle(filter===f)} onClick={()=>setFilter(f)}>{f}</button>
          ))}
        </div>
        <div style={{display:'flex',alignItems:'center'}}>
          <span style={{fontSize:9,color:MUT,marginRight:6,letterSpacing:0.8}}>SORT:</span>
          {['VALUE','PNL','LEV','LIQ DIST'].map(s=>(
            <button key={s} style={btnStyle(sort===s)} onClick={()=>setSort(s)}>{s}</button>
          ))}
        </div>
      </div>

      {/* MAIN */}
      <div style={{flex:1,display:'flex',overflow:'hidden'}}>
        {/* LEFT TABLE */}
        <div style={{flex:1,overflow:'auto',borderRight:`1px solid ${BDR}`}}>
          {/* TABLE HEADER */}
          <div style={{display:'flex',padding:'4px 6px',borderBottom:`1px solid ${BDR}`,background:BDR2,position:'sticky',top:0,zIndex:1}}>
            {['ADDR','MARKET','SIDE','VALUE($M)','UPNL($K)','UPNL%','LEV','AGE(D)','LIQ DIST%','COHORT'].map((c,i)=>(
              <div key={i} style={{flex:i===0?1.3:i===4?1.1:1,fontSize:9,color:MUT,letterSpacing:0.6,textTransform:'uppercase'}}>{c}</div>
            ))}
          </div>
          {sorted.map((pos,i)=>{
            const origIdx=positions.indexOf(pos)
            const isSel=origIdx===sel
            const barW=(pos.openVal/maxVal)*100
            return(
              <div key={origIdx} onClick={()=>setSel(origIdx)} style={{
                display:'flex',alignItems:'center',padding:'4px 6px',cursor:'pointer',
                borderBottom:`1px solid ${BDR2}`,position:'relative',
                borderLeft:isSel?`3px solid ${G}`:'3px solid transparent',
                background:isSel?DIM:'transparent',
              }}>
                {/* value bar bg */}
                <div style={{position:'absolute',left:0,top:0,bottom:0,width:`${barW}%`,background:pos.side==='LONG'?'rgba(61,214,140,0.04)':'rgba(240,63,69,0.04)',pointerEvents:'none'}}/>
                <div style={{flex:1.3,color:BLU,fontSize:10,...num,position:'relative'}}>{pos.addr}</div>
                <div style={{flex:1,color:isSel?G:TXT,...num,position:'relative'}}>{pos.market}</div>
                <div style={{flex:1,color:pos.side==='LONG'?G:R,fontWeight:'bold',position:'relative'}}>{pos.side}</div>
                <div style={{flex:1,...num,position:'relative',color:TXT}}>${pos.openVal.toFixed(2)}</div>
                <div style={{flex:1.1,...num,position:'relative',color:pos.upnl>=0?G:R,fontWeight:'bold'}}>
                  {pos.upnl>=0?'+':''}{pos.upnl.toFixed(1)}
                </div>
                <div style={{flex:1,...num,position:'relative',color:pos.upnlPct>=0?G:R}}>
                  {pos.upnlPct>=0?'+':''}{pos.upnlPct.toFixed(2)}%
                </div>
                <div style={{flex:1,...num,position:'relative',color:pos.lev>=75?R:pos.lev>=40?A:TXT}}>{pos.lev}x</div>
                <div style={{flex:1,...num,position:'relative',color:MUT}}>{pos.age}d</div>
                <div style={{flex:1,...num,position:'relative',color:pos.liqDist<5?R:pos.liqDist<10?A:G}}>{pos.liqDist.toFixed(1)}%</div>
                <div style={{flex:1,position:'relative',color:pos.cohort==='MASTER'?G:pos.cohort==='WHALE'?BLU:MUT,fontSize:9}}>{pos.cohort}</div>
              </div>
            )
          })}
        </div>

        {/* RIGHT PANEL */}
        <div style={{width:240,background:PAN,padding:10,overflow:'auto',display:'flex',flexDirection:'column',gap:8}}>
          <div style={{fontSize:9,color:MUT,letterSpacing:1,borderBottom:`1px solid ${BDR}`,paddingBottom:4}}>
            POSITION DETAIL — {p.addr}
          </div>

          {/* DETAIL GRID */}
          {[
            {l:'MARKET',v:p.market,c:TXT},
            {l:'SIDE',v:p.side,c:p.side==='LONG'?G:R},
            {l:'OPEN VALUE',v:'$'+p.openVal.toFixed(2)+'M',c:BLU},
            {l:'UNREALIZED PNL',v:(p.upnl>=0?'+':'')+'$'+p.upnl.toFixed(1)+'K',c:p.upnl>=0?G:R},
            {l:'PNL %',v:(p.upnlPct>=0?'+':'')+p.upnlPct.toFixed(2)+'%',c:p.upnlPct>=0?G:R},
            {l:'LEVERAGE',v:p.lev+'x',c:p.lev>=75?R:p.lev>=40?A:TXT},
            {l:'AGE',v:p.age+' DAYS',c:MUT},
            {l:'LIQ DISTANCE',v:p.liqDist.toFixed(1)+'%',c:p.liqDist<5?R:p.liqDist<10?A:G},
            {l:'COHORT',v:p.cohort,c:p.cohort==='MASTER'?G:p.cohort==='WHALE'?BLU:MUT},
            {l:'EXPOSURE RATIO',v:p.exp.toFixed(2)+'x',c:p.exp>1.5?A:TXT},
          ].map((d,i)=>(
            <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'3px 6px',borderBottom:`1px solid ${BDR2}`}}>
              <span style={{fontSize:9,color:MUT,letterSpacing:0.6}}>{d.l}</span>
              <span style={{fontSize:11,color:d.c,fontWeight:'bold',...num}}>{d.v}</span>
            </div>
          ))}

          {/* RISK ASSESSMENT */}
          <div style={{padding:'6px 8px',border:`1px solid ${riskColor}33`,background:BDR2,borderRadius:2,marginTop:4}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:0.8,marginBottom:4}}>RISK ASSESSMENT</div>
            <div style={{fontSize:12,color:riskColor,fontWeight:'bold',marginBottom:4}}>{riskLevel} RISK</div>
            <div style={{fontSize:10,color:TXT,lineHeight:1.5}}>
              {riskLevel==='CRITICAL'
                ? `POSITION AT EXTREME RISK. LIQUIDATION DISTANCE ${p.liqDist.toFixed(1)}% WITH ${p.lev}x LEVERAGE. IMMEDIATE PRICE MOVEMENT OF ${p.liqDist.toFixed(1)}% ${p.side==='LONG'?'DOWNWARD':'UPWARD'} WILL TRIGGER LIQUIDATION. MONITOR CLOSELY.`
                : riskLevel==='HIGH'
                ? `ELEVATED RISK PROFILE. ${p.lev}x LEVERAGE WITH ${p.liqDist.toFixed(1)}% TO LIQUIDATION. VOLATILE MARKET CONDITIONS COULD RAPIDLY ERODE MARGIN. CONSIDER REDUCING EXPOSURE.`
                : riskLevel==='MODERATE'
                ? `MODERATE RISK POSITION. ${p.lev}x LEVERAGE PROVIDES REASONABLE BUFFER AT ${p.liqDist.toFixed(1)}% LIQUIDATION DISTANCE. STANDARD MONITORING RECOMMENDED.`
                : `LOW RISK CONFIGURATION. CONSERVATIVE ${p.lev}x LEVERAGE WITH ${p.liqDist.toFixed(1)}% CUSHION TO LIQUIDATION. WELL-MANAGED POSITION.`
              }
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM STRIP */}
      <div style={{display:'flex',borderTop:`2px solid ${G}`,background:BDR2,padding:'4px 0'}}>
        {[
          {l:'POSITIONS',v:positions.length},
          {l:'TOTAL EXPOSURE',v:'$'+totalVal.toFixed(1)+'M',c:BLU},
          {l:'NET PNL',v:(totalPnl>0?'+':'')+'$'+totalPnl.toFixed(0)+'K',c:totalPnl>0?G:R},
          {l:'LAST UPDATE',v:'LIVE',c:G},
        ].map((st,i)=>(
          <div key={i} style={{flex:1,textAlign:'center',borderRight:i<3?`1px solid ${BDR}`:'none'}}>
            <span style={{fontSize:9,color:MUT,letterSpacing:0.8}}>{st.l}: </span>
            <span style={{fontSize:11,color:st.c||TXT,fontWeight:'bold',...num}}>{st.v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
