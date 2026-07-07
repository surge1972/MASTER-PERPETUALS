import React,{useState,useEffect} from 'react'

const G='#3dd68c',R='#f03f45',A='#f5a623',BLU='#4a9eff'
const BG='#060c0f',PAN='#070e07',BDR='#1a2e1a',BDR2='#0d180d'
const TXT='#c8d8c8',MUT='#3a5a3a',DIM='#1e3e1e'
const MON="'Courier New', monospace"

const SYMS=['BTC','ETH','SOL','BNB']
const PRICES={BTC:68000,ETH:2150,SOL:133,BNB:580}
const SIDES=['BUY','SELL']

function seed(i){return((Math.sin(i*127.1+311.7)*43758.5453)%1+1)%1}

const DEMO=Array.from({length:20},(_, i)=>{
  const sym=SYMS[Math.floor(seed(i)*4)]
  const side=SIDES[Math.floor(seed(i+50)*2)]
  const mode=seed(i+100)>0.45?'PRIVATE':'PUBLIC'
  const basePrice=PRICES[sym]
  const subPrice=basePrice*(1+(seed(i+200)-0.5)*0.002)
  const pubSlip=seed(i+300)*0.12+0.02
  const privSlip=mode==='PRIVATE'?pubSlip*(0.3+seed(i+400)*0.4):pubSlip
  const fillPrice=side==='BUY'?subPrice*(1+privSlip/100):subPrice*(1-privSlip/100)
  const notional=Math.round((5000+seed(i+500)*95000)*100)/100
  const fee=Math.round(notional*0.0004*100)/100
  const hr=Math.floor(seed(i+600)*24)
  const mn=Math.floor(seed(i+700)*60)
  const sc=Math.floor(seed(i+800)*60)
  const time=`${String(hr).padStart(2,'0')}:${String(mn).padStart(2,'0')}:${String(sc).padStart(2,'0')}`
  return{id:i,sym,side,mode,subPrice:Math.round(subPrice*100)/100,fillPrice:Math.round(fillPrice*100)/100,slippage:Math.round(privSlip*10000)/10000,notional,fee,time}
})

const privateFills=DEMO.filter(f=>f.mode==='PRIVATE')
const publicFills=DEMO.filter(f=>f.mode==='PUBLIC')
const privateAvg=privateFills.length?privateFills.reduce((a,f)=>a+f.slippage,0)/privateFills.length:0
const publicAvg=publicFills.length?publicFills.reduce((a,f)=>a+f.slippage,0)/publicFills.length:0
const improvement=publicAvg>0?((publicAvg-privateAvg)/publicAvg*100):0
const score=Math.min(100,Math.round(improvement*8+20))

function fmt$(n){return n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?(n/1e3).toFixed(1)+'K':n.toFixed(2)}

function ScoreGauge({value,size=140,color}){
  const r=size/2-12
  const cx=size/2,cy=size/2+10
  const startAngle=Math.PI*0.8
  const endAngle=Math.PI*0.2
  const totalAngle=2*Math.PI-(startAngle-endAngle)
  const valAngle=startAngle-totalAngle*(value/100)
  const x1=cx+r*Math.cos(startAngle),y1=cy-r*Math.sin(startAngle)
  const x2=cx+r*Math.cos(endAngle),y2=cy-r*Math.sin(endAngle)
  const xv=cx+r*Math.cos(valAngle),yv=cy-r*Math.sin(valAngle)
  const largeArc=totalAngle*(value/100)>Math.PI?1:0
  return(
    <svg width={size} height={size} style={{display:'block',margin:'0 auto'}}>
      <path d={`M${x1},${y1} A${r},${r} 0 1,0 ${x2},${y2}`} fill="none" stroke={DIM} strokeWidth={8} strokeLinecap="round"/>
      {value>0&&<path d={`M${x1},${y1} A${r},${r} 0 ${largeArc},0 ${xv},${yv}`} fill="none" stroke={color||G} strokeWidth={8} strokeLinecap="round"/>}
      <text x={cx} y={cy-8} textAnchor="middle" fill={color||G} fontSize={28} fontFamily={MON} fontWeight="bold" style={{fontVariantNumeric:'tabular-nums'}}>{value}</text>
      <text x={cx} y={cy+10} textAnchor="middle" fill={MUT} fontSize={8} fontFamily={MON}>FILL SCORE</text>
    </svg>
  )
}

function MiniRing({value,size=36,color}){
  const r=14,cx=size/2,cy=size/2
  const circ=2*Math.PI*r
  const offset=circ*(1-value/100)
  return(
    <svg width={size} height={size}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={DIM} strokeWidth={3}/>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color||G} strokeWidth={3}
        strokeDasharray={circ} strokeDashoffset={offset}
        transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="round"/>
      <text x={cx} y={cy+3} textAnchor="middle" fill={color||G} fontSize={9} fontFamily={MON} style={{fontVariantNumeric:'tabular-nums'}}>{value}</text>
    </svg>
  )
}

export default function FillQualityBB({walletAddr}){
  const[tab,setTab]=useState('OVERVIEW')
  const[filter,setFilter]=useState('ALL')
  const[utc,setUtc]=useState(new Date().toUTCString().slice(17,25))

  useEffect(()=>{
    const iv=setInterval(()=>setUtc(new Date().toUTCString().slice(17,25)),1000)
    return()=>clearInterval(iv)
  },[])

  const filtered=filter==='ALL'?DEMO:DEMO.filter(f=>f.mode===filter)
  const maxSlip=Math.max(publicAvg,privateAvg,0.01)

  const byMarket=SYMS.map(sym=>{
    const fills=DEMO.filter(f=>f.sym===sym)
    const priv=fills.filter(f=>f.mode==='PRIVATE')
    const pub=fills.filter(f=>f.mode==='PUBLIC')
    const pAvg=priv.length?priv.reduce((a,f)=>a+f.slippage,0)/priv.length:0
    const uAvg=pub.length?pub.reduce((a,f)=>a+f.slippage,0)/pub.length:0
    const imp=uAvg>0?((uAvg-pAvg)/uAvg*100):0
    const sc=Math.min(100,Math.round(imp*8+20))
    return{sym,fills,privSlip:pAvg,pubSlip:uAvg,improvement:imp,score:sc}
  })

  const sty={
    wrap:{background:BG,color:TXT,fontFamily:MON,minHeight:'100vh',padding:0,margin:0,fontSize:11},
    topBar:{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 12px',borderBottom:`1px solid ${BDR}`,background:PAN,fontSize:9,textTransform:'uppercase',letterSpacing:1},
    banner:{background:DIM,borderBottom:`1px solid ${BDR}`,padding:'8px 16px',display:'flex',alignItems:'center',justifyContent:'center',gap:12},
    tabs:{display:'flex',gap:0,borderBottom:`1px solid ${BDR}`,background:PAN},
    tab:(active)=>({padding:'8px 20px',cursor:'pointer',fontSize:10,textTransform:'uppercase',letterSpacing:1,color:active?G:MUT,borderBottom:active?`2px solid ${G}`:'2px solid transparent',background:'transparent'}),
    panel:{background:BDR2,border:`1px solid ${BDR}`,borderRadius:2,padding:10,marginBottom:8},
    label:{fontSize:9,color:MUT,textTransform:'uppercase',letterSpacing:1,marginBottom:4},
    num:{fontVariantNumeric:'tabular-nums'},
    bottom:{display:'flex',borderTop:`2px solid ${G}`,background:PAN,padding:'8px 12px',gap:24,fontSize:10},
    th:{padding:'4px 8px',textAlign:'right',fontWeight:'normal',fontSize:9,color:MUT,textTransform:'uppercase',borderBottom:`1px solid ${BDR}`},
    td:{padding:'4px 8px',textAlign:'right',fontSize:10,borderBottom:`1px solid ${BDR2}`},
  }

  return(
    <div style={sty.wrap}>
      {/* TOP BAR */}
      <div style={sty.topBar}>
        <span style={{color:G}}>SURGE FILL ANALYTICS</span>
        <span>FILL QUALITY &mdash; {walletAddr?walletAddr.slice(0,6)+'...'+walletAddr.slice(-4):'NO WALLET'}</span>
        <span style={{color:MUT}}>UTC {utc}</span>
      </div>

      {/* PLATFORM BANNER */}
      <div style={sty.banner}>
        <span style={{fontSize:9,color:MUT}}>SURGE PRIVATE FLOW IMPROVEMENT</span>
        <span style={{fontSize:16,fontWeight:'bold',color:G,...sty.num}}>+{improvement.toFixed(1)}%</span>
        <span style={{fontSize:9,color:MUT}}>VS PUBLIC MEMPOOL</span>
      </div>

      {/* TABS */}
      <div style={sty.tabs}>
        {['OVERVIEW','FILL HISTORY','BY MARKET'].map(t=>(
          <div key={t} style={sty.tab(tab===t)} onClick={()=>setTab(t)}>{t}</div>
        ))}
      </div>

      <div style={{padding:16,minHeight:'calc(100vh - 140px)'}}>

        {/* ===== OVERVIEW ===== */}
        {tab==='OVERVIEW'&&(
          <>
            <div style={{display:'flex',gap:16,marginBottom:16}}>
              {/* SCORE GAUGE */}
              <div style={{...sty.panel,flex:'0 0 200px',textAlign:'center'}}>
                <div style={sty.label}>OVERALL FILL QUALITY</div>
                <ScoreGauge value={score} size={160} color={score>70?G:score>40?A:R}/>
              </div>

              {/* SLIPPAGE COMPARISON */}
              <div style={{...sty.panel,flex:1}}>
                <div style={sty.label}>SLIPPAGE COMPARISON (BPS)</div>
                <div style={{padding:'16px 12px'}}>
                  {[
                    {label:'PRIVATE',val:privateAvg,color:G},
                    {label:'PUBLIC',val:publicAvg,color:R},
                  ].map((b,i)=>(
                    <div key={i} style={{marginBottom:12}}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
                        <span style={{fontSize:9,color:MUT}}>{b.label}</span>
                        <span style={{fontSize:11,color:b.color,...sty.num}}>{(b.val*100).toFixed(2)} BPS</span>
                      </div>
                      <div style={{height:14,background:DIM,borderRadius:2}}>
                        <div style={{width:`${(b.val/maxSlip)*100}%`,height:'100%',background:b.color,borderRadius:2,minWidth:2}}/>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 4-STAT ROW */}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:8}}>
              {[
                {label:'PRIVATE AVG SLIP',val:(privateAvg*100).toFixed(2)+' BPS',color:G},
                {label:'PUBLIC AVG SLIP',val:(publicAvg*100).toFixed(2)+' BPS',color:R},
                {label:'IMPROVEMENT',val:'+'+improvement.toFixed(1)+'%',color:G},
                {label:'TOTAL FILLS',val:String(DEMO.length),color:BLU},
              ].map((s,i)=>(
                <div key={i} style={{...sty.panel,textAlign:'center'}}>
                  <div style={sty.label}>{s.label}</div>
                  <div style={{fontSize:16,fontWeight:'bold',color:s.color,...sty.num}}>{s.val}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ===== FILL HISTORY ===== */}
        {tab==='FILL HISTORY'&&(
          <>
            <div style={{display:'flex',gap:4,marginBottom:12}}>
              {['ALL','PRIVATE','PUBLIC'].map(f=>(
                <button key={f} onClick={()=>setFilter(f)} style={{
                  padding:'5px 14px',background:filter===f?DIM:BDR2,color:filter===f?G:MUT,
                  border:`1px solid ${filter===f?G:BDR}`,cursor:'pointer',fontFamily:MON,fontSize:9,
                  textTransform:'uppercase',letterSpacing:1
                }}>{f}</button>
              ))}
              <span style={{marginLeft:'auto',fontSize:9,color:MUT,alignSelf:'center'}}>{filtered.length} FILLS</span>
            </div>
            <div style={{...sty.panel,overflowX:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead>
                  <tr>
                    {['TIME','MARKET','SIDE','MODE','SUB PRICE','FILL PRICE','SLIPPAGE','NOTIONAL','FEE'].map(h=>(
                      <th key={h} style={sty.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(f=>(
                    <tr key={f.id} style={{background:f.mode==='PRIVATE'?'rgba(61,214,140,0.03)':'transparent'}}>
                      <td style={{...sty.td,color:MUT,...sty.num}}>{f.time}</td>
                      <td style={{...sty.td,color:BLU}}>{f.sym}</td>
                      <td style={{...sty.td,color:f.side==='BUY'?G:R}}>{f.side}</td>
                      <td style={{...sty.td,color:f.mode==='PRIVATE'?G:A}}>{f.mode}</td>
                      <td style={{...sty.td,...sty.num}}>${f.subPrice.toLocaleString(undefined,{minimumFractionDigits:2})}</td>
                      <td style={{...sty.td,...sty.num}}>${f.fillPrice.toLocaleString(undefined,{minimumFractionDigits:2})}</td>
                      <td style={{...sty.td,...sty.num,color:f.slippage<0.05?G:f.slippage<0.08?A:R}}>{(f.slippage*100).toFixed(2)} BPS</td>
                      <td style={{...sty.td,...sty.num}}>${fmt$(f.notional)}</td>
                      <td style={{...sty.td,...sty.num,color:MUT}}>${f.fee.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ===== BY MARKET ===== */}
        {tab==='BY MARKET'&&(
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            {byMarket.map(m=>(
              <div key={m.sym} style={sty.panel}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                  <div>
                    <span style={{fontSize:14,fontWeight:'bold',color:BLU}}>{m.sym}</span>
                    <span style={{fontSize:9,color:MUT,marginLeft:8}}>{m.fills.length} FILLS</span>
                  </div>
                  <MiniRing value={m.score} color={m.score>70?G:m.score>40?A:R}/>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,marginBottom:8}}>
                  <div>
                    <div style={{fontSize:8,color:MUT}}>PRIV SLIP</div>
                    <div style={{fontSize:12,color:G,...sty.num}}>{(m.privSlip*100).toFixed(2)} BPS</div>
                  </div>
                  <div>
                    <div style={{fontSize:8,color:MUT}}>PUB SLIP</div>
                    <div style={{fontSize:12,color:R,...sty.num}}>{(m.pubSlip*100).toFixed(2)} BPS</div>
                  </div>
                  <div>
                    <div style={{fontSize:8,color:MUT}}>IMPROVEMENT</div>
                    <div style={{fontSize:12,color:G,...sty.num}}>+{m.improvement.toFixed(1)}%</div>
                  </div>
                </div>
                <table style={{width:'100%',borderCollapse:'collapse',fontSize:9}}>
                  <thead>
                    <tr>
                      {['TIME','SIDE','MODE','SLIPPAGE','NOTIONAL'].map(h=>(
                        <th key={h} style={{...sty.th,fontSize:8}}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {m.fills.map(f=>(
                      <tr key={f.id}>
                        <td style={{...sty.td,color:MUT,...sty.num,fontSize:9}}>{f.time}</td>
                        <td style={{...sty.td,color:f.side==='BUY'?G:R,fontSize:9}}>{f.side}</td>
                        <td style={{...sty.td,color:f.mode==='PRIVATE'?G:A,fontSize:9}}>{f.mode}</td>
                        <td style={{...sty.td,...sty.num,fontSize:9,color:f.slippage<0.05?G:f.slippage<0.08?A:R}}>{(f.slippage*100).toFixed(2)}</td>
                        <td style={{...sty.td,...sty.num,fontSize:9}}>${fmt$(f.notional)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BOTTOM STRIP */}
      <div style={sty.bottom}>
        {[
          {label:'FILL SCORE',val:String(score)+'/100',color:score>70?G:score>40?A:R},
          {label:'PRIVATE AVG',val:(privateAvg*100).toFixed(2)+' BPS',color:G},
          {label:'PUBLIC AVG',val:(publicAvg*100).toFixed(2)+' BPS',color:R},
          {label:'IMPROVEMENT',val:'+'+improvement.toFixed(1)+'%',color:G},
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
