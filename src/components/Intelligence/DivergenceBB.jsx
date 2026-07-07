import React,{useState,useEffect,useRef,useCallback} from 'react'

const G='#3dd68c',R='#f03f45',A='#f5a623',BLU='#4a9eff'
const BG='#060c0f',PAN='#070e07',BDR='#1a2e1a',BDR2='#0d180d'
const TXT='#c8d8c8',MUT='#3a5a3a',DIM='#1e3e1e'
const MON="'Courier New', monospace"

const SIGNALS=[
  {market:'BTC/USDT',score:82,masterL:74,noviceL:41,signal:'STRONG DIVERGENCE',trend:'BULLISH',delta:12.3},
  {market:'ETH/USDT',score:67,masterL:69,noviceL:38,signal:'MODERATE DIV',trend:'BULLISH',delta:8.7},
  {market:'SOL/USDT',score:91,masterL:81,noviceL:29,signal:'EXTREME DIVERGENCE',trend:'BULLISH',delta:18.1},
  {market:'BNB/USDT',score:34,masterL:48,noviceL:52,signal:'ALIGNED',trend:'NEUTRAL',delta:-1.2},
  {market:'XRP/USDT',score:56,masterL:62,noviceL:44,signal:'MILD DIVERGENCE',trend:'BULLISH',delta:5.4},
  {market:'DOGE/USDT',score:78,masterL:32,noviceL:71,signal:'CONTRA DIVERGENCE',trend:'BEARISH',delta:-14.6},
  {market:'AVAX/USDT',score:45,masterL:55,noviceL:50,signal:'WEAK DIVERGENCE',trend:'NEUTRAL',delta:2.1},
  {market:'LINK/USDT',score:73,masterL:70,noviceL:36,signal:'STRONG DIVERGENCE',trend:'BULLISH',delta:11.8},
]

function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v))}

export default function DivergenceBB(){
  const [signals,setSignals]=useState(SIGNALS)
  const [sel,setSel]=useState(0)
  const [utc,setUtc]=useState('')

  useEffect(()=>{
    const t=setInterval(()=>setUtc(new Date().toUTCString().slice(17,25)),1000)
    return ()=>clearInterval(t)
  },[])

  useEffect(()=>{
    const t=setInterval(()=>{
      setSignals(prev=>prev.map(s=>({
        ...s,
        score:clamp(s.score+(Math.random()*4-2),0,100),
        masterL:clamp(s.masterL+(Math.random()*2-1),10,95),
        noviceL:clamp(s.noviceL+(Math.random()*2-1),10,95),
        delta:+(s.delta+(Math.random()*1.6-0.8)).toFixed(1),
      })))
    },3000)
    return ()=>clearInterval(t)
  },[])

  const s=signals[sel]
  const sigColor=c=>{
    if(c.includes('EXTREME')||c.includes('STRONG'))return G
    if(c.includes('CONTRA'))return R
    if(c.includes('MODERATE')||c.includes('MILD'))return A
    return MUT
  }
  const trendColor=t=>t==='BULLISH'?G:t==='BEARISH'?R:A

  const avgScore=(signals.reduce((a,b)=>a+b.score,0)/signals.length).toFixed(1)
  const bullCount=signals.filter(s=>s.trend==='BULLISH').length
  const bearCount=signals.filter(s=>s.trend==='BEARISH').length
  const maxDiv=signals.reduce((a,b)=>b.score>a.score?b:a)
  const avgDelta=(signals.reduce((a,b)=>a+b.delta,0)/signals.length).toFixed(1)

  const hdr=[
    {l:'AVG DIV SCORE',v:avgScore,c:+avgScore>60?G:A},
    {l:'BULLISH MKTS',v:bullCount,c:G},
    {l:'BEARISH MKTS',v:bearCount,c:R},
    {l:'MAX DIVERGENCE',v:maxDiv.market.split('/')[0],c:G},
    {l:'AVG DELTA',v:avgDelta+'%',c:+avgDelta>0?G:R},
  ]

  const base={fontFamily:MON,color:TXT,background:BG,fontSize:11}
  const num={fontVariantNumeric:'tabular-nums'}

  return(
    <div style={{...base,height:'100%',display:'flex',flexDirection:'column',overflow:'hidden',userSelect:'none'}}>
      {/* TOP BAR */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'4px 10px',borderBottom:`1px solid ${BDR}`,background:BDR2,fontSize:10}}>
        <span style={{color:MUT}}>SURGE://SMART-MONEY-DIVERGENCE <span style={{color:G}}>■</span> LIVE</span>
        <span style={{color:MUT}}>UTC {utc}</span>
      </div>

      {/* 5-STAT HEADER */}
      <div style={{display:'flex',borderBottom:`1px solid ${BDR}`,background:BDR2}}>
        {hdr.map((h,i)=>(
          <div key={i} style={{flex:1,padding:'5px 8px',borderRight:i<4?`1px solid ${BDR}`:'none',textAlign:'center'}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:1,textTransform:'uppercase'}}>{h.l}</div>
            <div style={{fontSize:14,color:h.c,fontWeight:'bold',...num}}>{h.v}</div>
          </div>
        ))}
      </div>

      {/* MAIN */}
      <div style={{flex:1,display:'flex',overflow:'hidden'}}>
        {/* LEFT TABLE */}
        <div style={{flex:1,overflow:'auto',borderRight:`1px solid ${BDR}`}}>
          {/* TABLE HEADER */}
          <div style={{display:'flex',padding:'4px 6px',borderBottom:`1px solid ${BDR}`,background:BDR2,position:'sticky',top:0,zIndex:1}}>
            {['MARKET','DIV SCORE','MASTERS L/S','NOVICE L/S','SIGNAL','TREND','DELTA'].map((c,i)=>(
              <div key={i} style={{flex:i===0?1.2:i===4?1.4:1,fontSize:9,color:MUT,letterSpacing:0.8,textTransform:'uppercase'}}>{c}</div>
            ))}
          </div>
          {signals.map((sg,i)=>{
            const isSel=i===sel
            return(
              <div key={i} onClick={()=>setSel(i)} style={{
                display:'flex',alignItems:'center',padding:'5px 6px',cursor:'pointer',
                borderBottom:`1px solid ${BDR2}`,
                borderLeft:isSel?`3px solid ${G}`:'3px solid transparent',
                background:isSel?DIM:'transparent',
              }}>
                <div style={{flex:1.2,color:isSel?G:TXT,fontWeight:isSel?'bold':'normal',...num}}>{sg.market}</div>
                <div style={{flex:1,...num}}>
                  <span style={{color:sg.score>70?G:sg.score>40?A:R,fontWeight:'bold'}}>{sg.score.toFixed(1)}</span>
                </div>
                <div style={{flex:1,...num}}>
                  <span style={{color:G}}>{sg.masterL.toFixed(1)}%</span>
                  <span style={{color:MUT}}>/</span>
                  <span style={{color:R}}>{(100-sg.masterL).toFixed(1)}%</span>
                </div>
                <div style={{flex:1,...num}}>
                  <span style={{color:G}}>{sg.noviceL.toFixed(1)}%</span>
                  <span style={{color:MUT}}>/</span>
                  <span style={{color:R}}>{(100-sg.noviceL).toFixed(1)}%</span>
                </div>
                <div style={{flex:1.4}}>
                  <span style={{
                    padding:'1px 6px',fontSize:9,border:`1px solid ${sigColor(sg.signal)}`,
                    color:sigColor(sg.signal),borderRadius:2,letterSpacing:0.5
                  }}>{sg.signal}</span>
                </div>
                <div style={{flex:1,color:trendColor(sg.trend),fontSize:10,...num}}>{sg.trend}</div>
                <div style={{flex:1,color:sg.delta>0?G:sg.delta<0?R:MUT,...num}}>
                  {sg.delta>0?'+':''}{sg.delta}%
                </div>
              </div>
            )
          })}
        </div>

        {/* RIGHT PANEL */}
        <div style={{width:280,background:PAN,padding:10,overflow:'auto',display:'flex',flexDirection:'column',gap:10}}>
          <div style={{fontSize:9,color:MUT,letterSpacing:1,borderBottom:`1px solid ${BDR}`,paddingBottom:4}}>
            DEEP ANALYSIS — {s.market}
          </div>

          {/* LARGE SCORE */}
          <div style={{textAlign:'center',padding:'10px 0'}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:1}}>DIVERGENCE SCORE</div>
            <div style={{fontSize:38,fontWeight:'bold',color:s.score>70?G:s.score>40?A:R,...num}}>{s.score.toFixed(1)}</div>
            <div style={{fontSize:9,color:MUT}}>/ 100</div>
          </div>

          {/* MASTERS BAR */}
          <div>
            <div style={{fontSize:9,color:MUT,marginBottom:3,letterSpacing:0.8}}>MASTERS LONG / SHORT</div>
            <div style={{display:'flex',height:14,borderRadius:2,overflow:'hidden',border:`1px solid ${BDR}`}}>
              <div style={{width:`${s.masterL}%`,background:G,transition:'width 0.5s'}}/>
              <div style={{flex:1,background:R}}/>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:9,marginTop:2,...num}}>
              <span style={{color:G}}>{s.masterL.toFixed(1)}% L</span>
              <span style={{color:R}}>{(100-s.masterL).toFixed(1)}% S</span>
            </div>
          </div>

          {/* NOVICE BAR */}
          <div>
            <div style={{fontSize:9,color:MUT,marginBottom:3,letterSpacing:0.8}}>NOVICE LONG / SHORT</div>
            <div style={{display:'flex',height:14,borderRadius:2,overflow:'hidden',border:`1px solid ${BDR}`}}>
              <div style={{width:`${s.noviceL}%`,background:A,transition:'width 0.5s'}}/>
              <div style={{flex:1,background:'#5a3a1a'}}/>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:9,marginTop:2,...num}}>
              <span style={{color:A}}>{s.noviceL.toFixed(1)}% L</span>
              <span style={{color:'#5a3a1a'}}>{(100-s.noviceL).toFixed(1)}% S</span>
            </div>
          </div>

          {/* SIGNAL */}
          <div style={{padding:'6px 8px',border:`1px solid ${BDR}`,background:BDR2,borderRadius:2}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:0.8,marginBottom:3}}>SIGNAL</div>
            <div style={{color:sigColor(s.signal),fontSize:12,fontWeight:'bold'}}>{s.signal}</div>
          </div>

          {/* TREND */}
          <div style={{padding:'6px 8px',border:`1px solid ${BDR}`,background:BDR2,borderRadius:2}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:0.8,marginBottom:3}}>TREND BIAS</div>
            <div style={{color:trendColor(s.trend),fontSize:12,fontWeight:'bold'}}>{s.trend}</div>
          </div>

          {/* DELTA */}
          <div style={{padding:'6px 8px',border:`1px solid ${BDR}`,background:BDR2,borderRadius:2}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:0.8,marginBottom:3}}>POSITIONING DELTA</div>
            <div style={{color:s.delta>0?G:R,fontSize:14,fontWeight:'bold',...num}}>
              {s.delta>0?'+':''}{s.delta}%
            </div>
          </div>

          {/* INTERPRETATION */}
          <div style={{padding:'6px 8px',border:`1px solid ${BDR}`,background:BDR2,borderRadius:2,flex:1}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:0.8,marginBottom:4}}>INTERPRETATION</div>
            <div style={{fontSize:10,color:TXT,lineHeight:1.5}}>
              {s.score>70
                ? `SMART MONEY IS ${s.masterL>50?'HEAVILY LONG':'HEAVILY SHORT'} WHILE RETAIL TRADERS ARE ${s.noviceL>50?'LONG':'SHORT'}. HIGH DIVERGENCE SUGGESTS A ${s.masterL>50?'BULLISH':'BEARISH'} MOVE IS LIKELY. FOLLOW THE MASTERS.`
                : s.score>40
                ? `MODERATE DIVERGENCE DETECTED BETWEEN MASTER AND NOVICE POSITIONING. BIAS LEANS ${s.trend} BUT CONVICTION IS MODERATE. WAIT FOR CONFIRMATION.`
                : `MASTER AND NOVICE POSITIONING ARE LARGELY ALIGNED. NO SIGNIFICANT EDGE DETECTED. MARKET CONSENSUS IS ${s.trend}.`
              }
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM STRIP */}
      <div style={{display:'flex',borderTop:`2px solid ${G}`,background:BDR2,padding:'4px 0'}}>
        {[
          {l:'MARKETS TRACKED',v:signals.length},
          {l:'STRONG SIGNALS',v:signals.filter(s=>s.score>70).length,c:G},
          {l:'CONTRA SIGNALS',v:signals.filter(s=>s.signal.includes('CONTRA')).length,c:R},
          {l:'LAST REFRESH',v:'LIVE',c:G},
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
