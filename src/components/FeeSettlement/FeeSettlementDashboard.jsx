import { useState, useEffect, useRef } from 'react'

const G='#3dd68c',R='#f03f45',A='#f5a623',BLU='#4a9eff',PUR='#a78bfa'
const BG='#060c0f',PAN='#070e07',BDR='#1a2e1a',BDR2='#0d180d'
const TXT='#c8d8c8',MUT='#3a5a3a',DIM='#1e3e1e'
const MON="'Courier New', monospace"

const SOURCE_META = {
  mm_tier1:   { label:'MM Tier 1',    color:G,   split:'44/44/11', desc:'Wintermute \u00b7 GSR \u00b7 Jump' },
  mm_tier2:   { label:'MM Tier 2',    color:BLU, split:'55/33/11', desc:'Mid-size algorithmic desks' },
  mm_tier3:   { label:'MM Tier 3',    color:'#86efac', split:'70/25/5', desc:'Smaller quoting desks' },
  insurance:  { label:'Insurance MM', color:A,   split:'100/0/0',  desc:'Surge backstop + 30bps premium' },
  public:     { label:'Public',       color:MUT, split:'100/0/0',  desc:'Retail + untagged orders' },
  internal:   { label:'Internal',     color:PUR, split:'100/0/0',  desc:'Surge liquidity program' },
}

const fmtM = v => {
  if(!v&&v!==0) return '\u2014'
  if(v>=1e9)  return '$'+(v/1e9).toFixed(2)+'B'
  if(v>=1e6)  return '$'+(v/1e6).toFixed(2)+'M'
  if(v>=1000) return '$'+(v/1000).toFixed(1)+'K'
  return '$'+Number(v).toFixed(4)
}
const fmtD = (v,d=4) => '$'+Number(v||0).toFixed(d)
const r2 = n => Math.round(n*100)/100

function FeeSplitBar({ surge, mm, ref_, color }) {
  return (
    <div style={{display:'flex',flexDirection:'column',gap:3}}>
      <div style={{display:'flex',height:12,borderRadius:2,overflow:'hidden',gap:1}}>
        <div style={{width:`${surge}%`, background:color,
          display:'flex',alignItems:'center',justifyContent:'center'}}>
          {surge >= 20 && <span style={{fontSize:8,color:'#000',fontWeight:'bold'}}>{surge}%</span>}
        </div>
        {mm > 0 && <div style={{width:`${mm}%`, background:PUR,
          display:'flex',alignItems:'center',justifyContent:'center'}}>
          {mm >= 10 && <span style={{fontSize:8,color:'#fff',fontWeight:'bold'}}>{mm}%</span>}
        </div>}
        {ref_ > 0 && <div style={{width:`${ref_}%`, background:'#475569',
          display:'flex',alignItems:'center',justifyContent:'center'}}>
          {ref_ >= 8 && <span style={{fontSize:8,color:'#fff',fontWeight:'bold'}}>{ref_}%</span>}
        </div>}
      </div>
      <div style={{display:'flex',gap:8,fontSize:9}}>
        <span style={{color}}>{'\u25a0'} Surge {surge}%</span>
        {mm>0 && <span style={{color:PUR}}>{'\u25a0'} MM {mm}%</span>}
        {ref_>0 && <span style={{color:'#475569'}}>{'\u25a0'} Ref {ref_}%</span>}
      </div>
    </div>
  )
}

export default function FeeSettlementDashboard() {
  const [ledger,   setLedger]   = useState(null)
  const [compare,  setCompare]  = useState([])
  const [quote,    setQuote]    = useState(null)
  const [tab,      setTab]      = useState('ledger')
  const [notional, setNotional] = useState(10000)
  const [isTaker,  setIsTaker]  = useState(true)
  const [isPrivate,setIsPrivate]= useState(true)
  const [hasRef,   setHasRef]   = useState(false)
  const [vol30d,   setVol30d]   = useState(0)
  const [time,     setTime]     = useState('')
  const timerRef = useRef(null)

  async function fetchAll() {
    try {
      const [l, c] = await Promise.all([
        fetch('/fees/ledger'),
        fetch(`/fees/compare?notional=${notional}&type=${isTaker?'taker':'maker'}&private=${isPrivate}&referral=${hasRef}&volume30d=${vol30d}`),
      ])
      const [ld, cd] = await Promise.all([l.json(), c.json()])
      if(ld.ok) setLedger(ld.data)
      if(cd.ok) setCompare(cd.data)
    } catch(e) { console.warn(e.message) }
  }

  async function fetchQuote(source) {
    try {
      const r = await fetch(
        `/fees/quote?notional=${notional}&type=${isTaker?'taker':'maker'}&private=${isPrivate}&source=${source}&referral=${hasRef}&volume30d=${vol30d}`
      )
      const d = await r.json()
      if(d.ok) setQuote(d.data)
    } catch {}
  }

  useEffect(() => {
    const t = setInterval(() => setTime(new Date().toUTCString().slice(17,25)+' UTC'), 1000)
    setTime(new Date().toUTCString().slice(17,25)+' UTC')
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    fetchAll()
    timerRef.current = setInterval(fetchAll, 5000)
    return () => clearInterval(timerRef.current)
  }, [notional, isTaker, isPrivate, hasRef, vol30d])

  const totalSurge = ledger?.surgeRevenue || 0
  const totalMM    = Object.values(ledger?.mmRevenue || {}).reduce((s,v)=>s+v, 0)
  const totalRef   = Object.values(ledger?.referralRevenue || {}).reduce((s,v)=>s+v, 0)

  return (
    <div style={{background:BG,height:'100%',display:'flex',flexDirection:'column',fontFamily:MON,overflow:'hidden',color:TXT}}>

      {/* Top bar */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'5px 14px',background:PAN,borderBottom:`1px solid ${BDR}`,flexShrink:0}}>
        <span style={{fontSize:9,color:MUT,letterSpacing:'2px'}}>SURGE {'\u00b7'} FEE SETTLEMENT ENGINE {'\u00b7'} FSE-001</span>
        <div style={{display:'flex',gap:12,alignItems:'center'}}>
          <span style={{fontSize:10,color:G}}>{time}</span>
          <span style={{fontSize:9,padding:'2px 7px',border:'1px solid #1a5a3a',color:G}}>{'\u25cf'} LIVE</span>
        </div>
      </div>

      {/* Header revenue stats */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',borderBottom:`2px solid ${BDR}`,flexShrink:0}}>
        {[
          {l:'Total volume',  v:fmtM(ledger?.totalVolume||0),   c:TXT},
          {l:'Surge revenue', v:fmtM(totalSurge),               c:G},
          {l:'MM revenue',    v:fmtM(totalMM),                  c:PUR},
          {l:'Referral paid', v:fmtM(totalRef),                 c:BLU},
          {l:'Total fills',   v:(ledger?.totalFills||0).toLocaleString(), c:TXT},
          {l:'Pending settle',v:(ledger?.pendingSettlement||0)+' fills',  c:A},
        ].map((s,i)=>(
          <div key={i} style={{padding:'9px 14px',borderRight:i<5?`1px solid ${BDR}`:'none'}}>
            <div style={{fontSize:9,color:MUT,letterSpacing:'1.5px',marginBottom:2}}>{s.l}</div>
            <div style={{fontSize:15,fontWeight:'bold',color:s.c,fontVariantNumeric:'tabular-nums'}}>{s.v}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{display:'flex',gap:2,padding:'7px 14px',borderBottom:`1px solid ${BDR}`,flexShrink:0}}>
        {[['ledger','REVENUE LEDGER'],['sources','SOURCE ANALYSIS'],['calculator','FEE CALCULATOR'],['schedule','FEE SCHEDULE']].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)}
            style={{padding:'4px 14px',border:`1px solid ${tab===k?G:BDR}`,background:tab===k?DIM:'transparent',color:tab===k?G:MUT,cursor:'pointer',fontFamily:MON,fontSize:9,letterSpacing:'1.5px'}}>
            {l}
          </button>
        ))}
      </div>

      {/* REVENUE LEDGER */}
      {tab==='ledger' && ledger && (
        <div style={{flex:1,overflow:'auto',padding:'14px',display:'flex',flexDirection:'column',gap:12}}>

          <div>
            <div style={{fontSize:9,color:G,letterSpacing:'2px',marginBottom:8}}>REVENUE BY SOURCE {'\u2014'} SINCE GENESIS</div>
            <table style={{width:'100%',borderCollapse:'collapse'}}>
              <thead><tr style={{background:PAN}}>
                {['Source','Volume','Surge Revenue','MM Revenue','Fills','Avg BPS'].map(h=>(
                  <th key={h} style={{padding:'5px 12px',textAlign:h==='Source'?'left':'right',fontSize:9,color:MUT,letterSpacing:'1px',borderBottom:`1px solid ${BDR}`,fontWeight:'normal'}}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {Object.entries(ledger.revenueBySource||{}).map(([src,sv],i)=>{
                  const meta = SOURCE_META[src] || {label:src,color:MUT}
                  const avgBps = sv.volume > 0 ? r2(sv.surgeRevenue/sv.volume*10000) : 0
                  return(
                    <tr key={i} style={{borderBottom:`1px solid ${BDR2}`,borderLeft:`3px solid ${meta.color}`}}>
                      <td style={{padding:'8px 12px'}}>
                        <div style={{fontSize:12,fontWeight:'bold',color:meta.color}}>{meta.label}</div>
                        <div style={{fontSize:9,color:MUT}}>{meta.desc}</div>
                      </td>
                      <td style={{padding:'8px 12px',textAlign:'right',fontSize:12,color:TXT,fontVariantNumeric:'tabular-nums'}}>{fmtM(sv.volume)}</td>
                      <td style={{padding:'8px 12px',textAlign:'right',fontSize:12,fontWeight:'bold',color:meta.color,fontVariantNumeric:'tabular-nums'}}>{fmtM(sv.surgeRevenue)}</td>
                      <td style={{padding:'8px 12px',textAlign:'right',fontSize:12,color:PUR,fontVariantNumeric:'tabular-nums'}}>{fmtM(sv.mmRevenue||0)}</td>
                      <td style={{padding:'8px 12px',textAlign:'right',fontSize:12,color:MUT,fontVariantNumeric:'tabular-nums'}}>{sv.fills}</td>
                      <td style={{padding:'8px 12px',textAlign:'right',fontSize:12,color:avgBps<3?G:avgBps<8?A:R,fontVariantNumeric:'tabular-nums'}}>{avgBps.toFixed(2)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {Object.keys(ledger.mmRevenue||{}).length > 0 && (
            <div>
              <div style={{fontSize:9,color:PUR,letterSpacing:'2px',marginBottom:8}}>MM REVENUE BREAKDOWN</div>
              <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                {Object.entries(ledger.mmRevenue).map(([mmId,rev],i)=>(
                  <div key={i} style={{background:PAN,border:`1px solid ${PUR}30`,padding:'10px 14px',borderRadius:6,minWidth:140}}>
                    <div style={{fontSize:10,color:MUT,marginBottom:3}}>{mmId}</div>
                    <div style={{fontSize:16,fontWeight:'bold',color:PUR,fontVariantNumeric:'tabular-nums'}}>{fmtM(rev)}</div>
                    <div style={{fontSize:9,color:MUT}}>earned this epoch</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {ledger.lastEpoch && (
            <div style={{background:PAN,border:`1px solid ${BDR}`,padding:'12px 14px'}}>
              <div style={{fontSize:9,color:A,letterSpacing:'2px',marginBottom:8}}>LAST SETTLEMENT EPOCH</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8}}>
                {[
                  {l:'Fills settled',  v:ledger.lastEpoch.fillCount},
                  {l:'Volume',        v:fmtM(ledger.lastEpoch.totalVolume)},
                  {l:'Surge revenue', v:fmtM(ledger.lastEpoch.surgeRevenue)},
                  {l:'Epoch ID',      v:new Date(ledger.lastEpoch.epochId).toLocaleTimeString()},
                ].map((s,i)=>(
                  <div key={i} style={{background:BG,padding:'8px 10px'}}>
                    <div style={{fontSize:9,color:MUT,marginBottom:2}}>{s.l}</div>
                    <div style={{fontSize:13,fontWeight:'bold',color:TXT,fontVariantNumeric:'tabular-nums'}}>{s.v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SOURCE ANALYSIS */}
      {tab==='sources' && (
        <div style={{flex:1,overflow:'auto',padding:'14px'}}>
          <div style={{fontSize:9,color:G,letterSpacing:'2px',marginBottom:12}}>ALL LIQUIDITY SOURCES {'\u2014'} ONE CLOB, TAGGED AT ENTRY</div>
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {Object.entries(SOURCE_META).map(([src, meta],i)=>{
              const [s,m,r] = meta.split.split('/').map(Number)
              return(
                <div key={i} style={{background:PAN,border:`1px solid ${BDR}`,borderLeft:`4px solid ${meta.color}`,padding:'14px 16px'}}>
                  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:12}}>
                    <div>
                      <div style={{fontSize:14,fontWeight:'bold',color:meta.color}}>{meta.label}</div>
                      <div style={{fontSize:10,color:MUT}}>{meta.desc}</div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontSize:9,color:MUT,marginBottom:2}}>SPLIT</div>
                      <div style={{fontSize:13,fontWeight:'bold',color:meta.color}}>
                        {s}% / {m}% / {r}%
                      </div>
                      <div style={{fontSize:9,color:MUT}}>Surge / MM / Ref</div>
                    </div>
                  </div>
                  <FeeSplitBar surge={s} mm={m} ref_={r} color={meta.color}/>
                </div>
              )
            })}
          </div>
          <div style={{marginTop:12,padding:'10px 14px',background:PAN,border:`1px solid ${BDR}`,fontSize:10,color:'#8a9a8a',lineHeight:1.7}}>
            <span style={{color:G,fontWeight:'bold'}}>KEY PRINCIPLE:</span> All sources compete in one unified CLOB per market. The match engine is blind to source. Fee routing happens after the fill event based on the source tag. This maximises liquidity depth, minimises spreads, and makes the fee accounting auditable and transparent.
          </div>
        </div>
      )}

      {/* FEE CALCULATOR */}
      {tab==='calculator' && (
        <div style={{flex:1,overflow:'auto',padding:'14px',display:'flex',flexDirection:'column',gap:12}}>

          <div style={{background:PAN,border:`1px solid ${BDR}`,padding:'12px 14px'}}>
            <div style={{fontSize:9,color:G,letterSpacing:'2px',marginBottom:10}}>ORDER PARAMETERS</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,alignItems:'center'}}>
              <div>
                <div style={{fontSize:9,color:MUT,letterSpacing:'1px',marginBottom:4}}>NOTIONAL VALUE</div>
                <input type="range" min={1000} max={1000000} step={1000} value={notional}
                  onChange={e=>setNotional(+e.target.value)}
                  style={{width:'100%',accentColor:G,marginBottom:4}}/>
                <div style={{fontSize:12,fontWeight:'bold',color:TXT,fontVariantNumeric:'tabular-nums'}}>${notional.toLocaleString()}</div>
              </div>
              <div>
                <div style={{fontSize:9,color:MUT,letterSpacing:'1px',marginBottom:4}}>30D MAKER VOLUME</div>
                <input type="range" min={0} max={1e9} step={1e7} value={vol30d}
                  onChange={e=>setVol30d(+e.target.value)}
                  style={{width:'100%',accentColor:BLU,marginBottom:4}}/>
                <div style={{fontSize:12,fontWeight:'bold',color:TXT,fontVariantNumeric:'tabular-nums'}}>${(vol30d/1e6).toFixed(0)}M</div>
              </div>
            </div>
            <div style={{display:'flex',gap:8,marginTop:10,flexWrap:'wrap'}}>
              {[
                {label:'TAKER',      on:isTaker,   fn:()=>setIsTaker(true)},
                {label:'MAKER',      on:!isTaker,  fn:()=>setIsTaker(false)},
                {label:'PRIVATE',    on:isPrivate, fn:()=>setIsPrivate(!isPrivate)},
                {label:'REFERRAL',   on:hasRef,    fn:()=>setHasRef(!hasRef)},
              ].map((btn,i)=>(
                <button key={i} onClick={btn.fn}
                  style={{fontSize:9,padding:'4px 12px',border:`1px solid ${btn.on?G:BDR}`,background:btn.on?DIM:'transparent',color:btn.on?G:MUT,cursor:'pointer',fontFamily:MON,letterSpacing:'1px'}}>
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{fontSize:9,color:G,letterSpacing:'2px',marginBottom:8}}>ALL SOURCES RANKED BY COST TO TRADER</div>
            <table style={{width:'100%',borderCollapse:'collapse'}}>
              <thead><tr style={{background:PAN}}>
                {['Source','Gross fee','Priv disc','Net fee','Surge','MM','Ref','Total','Eff bps'].map(h=>(
                  <th key={h} style={{padding:'5px 10px',textAlign:h==='Source'?'left':'right',fontSize:9,color:MUT,letterSpacing:'0.5px',borderBottom:`1px solid ${BDR}`,fontWeight:'normal',whiteSpace:'nowrap'}}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {compare.map((item,i)=>{
                  const meta = SOURCE_META[item.source] || {label:item.source,color:MUT}
                  const isBest = i === 0
                  return(
                    <tr key={i}
                      onClick={()=>fetchQuote(item.source)}
                      style={{borderBottom:`1px solid ${BDR2}`,borderLeft:`3px solid ${isBest?meta.color:BDR}`,background:isBest?`${meta.color}08`:'transparent',cursor:'pointer'}}>
                      <td style={{padding:'7px 10px'}}>
                        <div style={{fontSize:12,fontWeight:'bold',color:meta.color}}>{meta.label}</div>
                        <div style={{fontSize:9,color:MUT}}>{meta.split} split</div>
                      </td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:11,color:MUT,fontVariantNumeric:'tabular-nums'}}>{fmtD(item.grossFee)}</td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:11,color:G,fontVariantNumeric:'tabular-nums'}}>{item.privateDisc>0?'-'+fmtD(item.privateDisc):'\u2014'}</td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:11,color:TXT,fontVariantNumeric:'tabular-nums'}}>{fmtD(item.netFee)}</td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:11,fontWeight:'bold',color:meta.color,fontVariantNumeric:'tabular-nums'}}>{fmtD(item.surgeCut)}</td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:11,color:PUR,fontVariantNumeric:'tabular-nums'}}>{item.mmCut>0?fmtD(item.mmCut):'\u2014'}</td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:11,color:'#475569',fontVariantNumeric:'tabular-nums'}}>{item.referralCut>0?fmtD(item.referralCut):'\u2014'}</td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:12,fontWeight:'bold',color:isBest?G:TXT,fontVariantNumeric:'tabular-nums'}}>{fmtD(item.totalCost)}</td>
                      <td style={{padding:'7px 10px',textAlign:'right',fontSize:12,fontWeight:'bold',color:item.effectiveBps<3?G:item.effectiveBps<8?A:R,fontVariantNumeric:'tabular-nums'}}>{item.effectiveBps?.toFixed(2)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {quote && (
            <div style={{background:PAN,border:`1px solid ${(SOURCE_META[quote.source]?.color||G)}44`,padding:'12px 14px'}}>
              <div style={{fontSize:9,color:SOURCE_META[quote.source]?.color||G,letterSpacing:'2px',marginBottom:8}}>
                SELECTED: {SOURCE_META[quote.source]?.label} {'\u2014'} DETAILED BREAKDOWN
              </div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:1,background:BDR}}>
                {[
                  {l:'Gross fee',    v:fmtD(quote.grossFee),        c:TXT},
                  {l:'Private disc', v:'-'+fmtD(quote.privateDisc), c:G},
                  {l:'Maker rebate', v:'-'+fmtD(quote.rebate||0),   c:G},
                  {l:'Net fee',      v:fmtD(quote.netFee),          c:TXT},
                  {l:'Surge cut',    v:fmtD(quote.surgeCut),        c:SOURCE_META[quote.source]?.color||G},
                  {l:'MM cut',       v:fmtD(quote.mmCut||0),        c:PUR},
                  {l:'Referral',     v:fmtD(quote.referralCut||0),  c:'#475569'},
                  {l:'Eff bps',      v:(quote.effectiveBps||0).toFixed(2)+' bps', c:G},
                ].map((item,i)=>(
                  <div key={i} style={{background:BG,padding:'8px 10px'}}>
                    <div style={{fontSize:9,color:MUT,letterSpacing:'1px',marginBottom:2}}>{item.l}</div>
                    <div style={{fontSize:13,fontWeight:'bold',color:item.c,fontVariantNumeric:'tabular-nums'}}>{item.v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* FEE SCHEDULE */}
      {tab==='schedule' && (
        <div style={{flex:1,overflow:'auto',padding:'14px',display:'flex',flexDirection:'column',gap:12}}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <div style={{background:PAN,border:`1px solid ${BDR}`,padding:'14px'}}>
              <div style={{fontSize:9,color:G,letterSpacing:'2px',marginBottom:10}}>BASE FEE RATES</div>
              {[
                {l:'Taker fee',         v:'4.5 bps (0.045%)',   c:R},
                {l:'Maker fee',         v:'1.5 bps (0.015%)',   c:G},
                {l:'Private discount',  v:'30% off taker fee',  c:G},
                {l:'Settlement fee',    v:'0.02 bps',           c:MUT},
              ].map((s,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:11,padding:'5px 0',borderBottom:`0.5px solid ${BDR2}`}}>
                  <span style={{color:MUT}}>{s.l}</span>
                  <span style={{color:s.c,fontWeight:'bold'}}>{s.v}</span>
                </div>
              ))}
            </div>
            <div style={{background:PAN,border:`1px solid ${BDR}`,padding:'14px'}}>
              <div style={{fontSize:9,color:BLU,letterSpacing:'2px',marginBottom:10}}>MAKER VOLUME REBATES</div>
              {[
                {l:'>$1B / 30 days',   v:'-0.5 bps rebate',   c:G},
                {l:'>$100M / 30 days', v:'-0.2 bps rebate',   c:G},
                {l:'Base',             v:'No rebate',          c:MUT},
              ].map((s,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:11,padding:'5px 0',borderBottom:`0.5px solid ${BDR2}`}}>
                  <span style={{color:MUT}}>{s.l}</span>
                  <span style={{color:s.c,fontWeight:'bold'}}>{s.v}</span>
                </div>
              ))}
            </div>
            <div style={{background:PAN,border:`1px solid ${BDR}`,padding:'14px'}}>
              <div style={{fontSize:9,color:G,letterSpacing:'2px',marginBottom:10}}>MM FEE SPLITS (of net fee)</div>
              {[
                {l:'Tier 1 ($500K+ margin)', v:'44% Surge / 44% MM / 11% Ref', c:G},
                {l:'Tier 2 ($100K+ margin)', v:'55% Surge / 33% MM / 11% Ref', c:BLU},
                {l:'Tier 3 ($10K+ margin)',  v:'70% Surge / 25% MM / 5% Ref',  c:'#86efac'},
                {l:'Public / Insurance',     v:'100% Surge',                    c:MUT},
              ].map((s,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:11,padding:'5px 0',borderBottom:`0.5px solid ${BDR2}`}}>
                  <span style={{color:MUT}}>{s.l}</span>
                  <span style={{color:s.c,fontWeight:'bold',fontSize:10}}>{s.v}</span>
                </div>
              ))}
            </div>
            <div style={{background:PAN,border:`1px solid ${BDR}`,padding:'14px'}}>
              <div style={{fontSize:9,color:A,letterSpacing:'2px',marginBottom:10}}>INSURANCE MM</div>
              {[
                {l:'Insurance premium',     v:'30 bps above index',    c:A},
                {l:'Surge cut of premium',  v:'50%',                   c:G},
                {l:'Insurance MM cut',      v:'50%',                   c:A},
                {l:'Settlement epoch',      v:'Hourly netting',        c:MUT},
              ].map((s,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:11,padding:'5px 0',borderBottom:`0.5px solid ${BDR2}`}}>
                  <span style={{color:MUT}}>{s.l}</span>
                  <span style={{color:s.c,fontWeight:'bold'}}>{s.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom strip */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',borderTop:`2px solid ${G}`,flexShrink:0}}>
        {[
          {l:'SURGE TOTAL', v:fmtM(totalSurge),                           c:G},
          {l:'MM TOTAL',    v:fmtM(totalMM),                              c:PUR},
          {l:'REFERRALS',   v:fmtM(totalRef),                             c:BLU},
          {l:'TOTAL FILLS', v:(ledger?.totalFills||0).toLocaleString(),   c:TXT},
        ].map((s,i)=>(
          <div key={i} style={{padding:'7px 14px',borderRight:i<3?`1px solid ${BDR}`:'none',display:'flex',alignItems:'baseline',gap:8}}>
            <span style={{fontSize:9,color:MUT,letterSpacing:'1px',textTransform:'uppercase',flexShrink:0}}>{s.l}</span>
            <span style={{fontSize:12,fontWeight:'bold',color:s.c,fontVariantNumeric:'tabular-nums'}}>{s.v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
