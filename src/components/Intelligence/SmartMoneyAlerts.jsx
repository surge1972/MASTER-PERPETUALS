import { useState, useEffect, useRef } from 'react'
import styles from './SmartMoneyAlerts.module.css'

const MARKETS    = ['BTC-PERP','ETH-PERP','SOL-PERP','BNB-PERP','XRP-PERP']
const DIRECTIONS = [
  { value:'bearish', label:'Goes bearish', desc:'Masters go more short than threshold', color:'#f03f45' },
  { value:'bullish', label:'Goes bullish', desc:'Masters go more long than threshold',  color:'#3dd68c' },
  { value:'any',     label:'Any direction',desc:'Score crosses threshold either way',   color:'#f5a623' },
]

function timeSince(ts) {
  const s = Math.round((Date.now()-ts)/1000)
  if(s < 60)   return s+'s ago'
  if(s < 3600) return Math.round(s/60)+'m ago'
  return Math.round(s/3600)+'h ago'
}

export default function SmartMoneyAlerts({ walletAddr }) {
  const [alerts,     setAlerts]     = useState([])
  const [history,    setHistory]    = useState([])
  const [divergence, setDivergence] = useState(null)
  const [creating,   setCreating]   = useState(false)
  const [form, setForm] = useState({ market:'BTC-PERP', threshold:2.0, direction:'bearish', label:'' })
  const [saving,     setSaving]     = useState(false)
  const [tab,        setTab]        = useState('alerts')
  const timerRef = useRef(null)
  const userId = walletAddr || '0xdemo'

  async function fetchData() {
    try {
      const [aR, dR] = await Promise.all([
        fetch(`/api/intel/alerts/${userId}`).then(r=>r.json()),
        fetch('/api/intel/divergence').then(r=>r.json()),
      ])
      if(aR.ok) { setAlerts(aR.alerts||[]); setHistory(aR.history||[]) }
      if(dR.ok) setDivergence(dR.data)
    } catch(e) { console.warn('Alerts fetch:', e.message) }
  }

  useEffect(() => {
    fetchData()
    timerRef.current = setInterval(fetchData, 15000)
    return () => clearInterval(timerRef.current)
  }, [userId])

  async function saveAlert() {
    setSaving(true)
    try {
      const r = await fetch('/api/intel/alerts', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ userId, ...form }),
      })
      const d = await r.json()
      if(d.ok) { setAlerts(p=>[...p, d.alert]); setCreating(false); setForm({market:'BTC-PERP',threshold:2.0,direction:'bearish',label:''}) }
    } catch(e) { console.error(e) }
    setSaving(false)
  }

  async function removeAlert(id) {
    await fetch(`/api/intel/alerts/${userId}/${id}`, {method:'DELETE'}).catch(()=>{})
    setAlerts(p => p.filter(a => a.id !== id))
  }

  async function toggleAlert(id) {
    await fetch(`/api/intel/alerts/${userId}/${id}/toggle`, {method:'PATCH'}).catch(()=>{})
    setAlerts(p => p.map(a => a.id===id ? {...a, active:!a.active} : a))
  }

  const curSig    = divergence?.signals?.find(s => s.market === form.market)
  const curScore  = curSig?.divergenceScore || 0
  const wouldFire = (form.direction==='bearish'&&curScore<-form.threshold) ||
                    (form.direction==='bullish'&&curScore>form.threshold) ||
                    (form.direction==='any'&&Math.abs(curScore)>form.threshold)

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.title}>Smart Money Alerts</span>
          <span className={styles.subtitle}>Get notified when Master-tier traders flip direction</span>
        </div>
        <div className={styles.tabs}>
          {[['alerts','Alerts ('+alerts.length+')'],['history','History'],['howit','How it works']].map(([k,l])=>(
            <button key={k} className={`${styles.tab} ${tab===k?styles.tabOn:''}`}
              onClick={()=>setTab(k)}>{l}</button>
          ))}
        </div>
      </div>

      {/* ── ALERTS TAB ── */}
      {tab==='alerts' && (
        <div className={styles.alertsTab}>
          {divergence && (
            <div className={styles.signalSummary}>
              <div className={styles.signalTitle}>Current divergence scores</div>
              <div className={styles.signalGrid}>
                {(divergence.signals||[]).slice(0,5).map((sig,i)=>(
                  <div key={i} className={styles.signalChip} style={{borderColor:(sig.signalColor||'#8a8f98')+'33'}}>
                    <span className={styles.sigMarket}>{sig.market?.replace('-PERP','')}</span>
                    <span className={styles.sigScore} style={{color:sig.signalColor}}>
                      {(sig.divergenceScore||0)>0?'+':''}{(sig.divergenceScore||0).toFixed(2)}
                    </span>
                    <span className={styles.sigLabel} style={{color:sig.signalColor}}>{sig.signal}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={styles.alertList}>
            {alerts.length===0 && !creating && (
              <div className={styles.emptyState}>
                <div className={styles.emptyTitle}>No alerts set</div>
                <div className={styles.emptySub}>Create an alert to get notified when smart money crosses your threshold</div>
              </div>
            )}
            {alerts.map(alert => {
              const sig = divergence?.signals?.find(s=>s.market===alert.market)
              const sc  = sig?.divergenceScore||0
              const dirC = alert.direction==='bearish'?'#f03f45':alert.direction==='bullish'?'#3dd68c':'#f5a623'
              return (
                <div key={alert.id} className={`${styles.alertCard} ${!alert.active?styles.alertInactive:''}`}>
                  <div className={styles.alertCardLeft}>
                    <div className={styles.alertCardTitle}>{alert.label||`${alert.market} ${alert.direction} alert`}</div>
                    <div className={styles.alertCardMeta}>
                      <span className={styles.alertMarket}>{alert.market?.replace('-PERP','')}</span>
                      <span className={styles.alertSep}>&middot;</span>
                      <span style={{color:dirC}}>{DIRECTIONS.find(d=>d.value===alert.direction)?.label}</span>
                      <span className={styles.alertSep}>&middot;</span>
                      <span className={styles.alertThresh}>threshold &plusmn;{alert.threshold}</span>
                    </div>
                    {sig && (
                      <div className={styles.alertCurrent}>
                        Current: <span style={{color:sig.signalColor,fontWeight:700}}>
                          {sc>0?'+':''}{sc.toFixed(2)} ({sig.signal})
                        </span>
                        {' '}&mdash; {Math.abs(sc)>alert.threshold?
                          <span style={{color:'#3dd68c'}}>crossed</span>:
                          <span style={{color:'#3a4550'}}>not yet</span>}
                      </div>
                    )}
                  </div>
                  <div className={styles.alertCardRight}>
                    <span className={`${styles.alertStatus} ${alert.active?styles.alertActive:styles.alertPaused}`}>
                      {alert.active?'Active':alert.triggered>0?'Triggered':'Paused'}
                    </span>
                    <div className={styles.alertActions}>
                      <button className={styles.alertActionBtn} onClick={()=>toggleAlert(alert.id)}>
                        {alert.active?'Pause':'Enable'}
                      </button>
                      <button className={styles.alertActionBtn} style={{color:'#f03f45'}} onClick={()=>removeAlert(alert.id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {creating ? (
            <div className={styles.createForm}>
              <div className={styles.formTitle}>New smart money alert</div>
              <div className={styles.formRow}>
                <label className={styles.formLabel}>Market</label>
                <div className={styles.formBtns}>
                  {MARKETS.map(m=>(
                    <button key={m} className={`${styles.formBtn} ${form.market===m?styles.formBtnOn:''}`}
                      onClick={()=>setForm(f=>({...f,market:m}))}>{m.replace('-PERP','')}</button>
                  ))}
                </div>
              </div>
              <div className={styles.formRow}>
                <label className={styles.formLabel}>Condition</label>
                <div className={styles.formBtns}>
                  {DIRECTIONS.map(d=>(
                    <button key={d.value}
                      className={`${styles.formBtn} ${form.direction===d.value?styles.formBtnOn:''}`}
                      style={form.direction===d.value?{borderColor:d.color,color:d.color,background:d.color+'11'}:{}}
                      onClick={()=>setForm(f=>({...f,direction:d.value}))}>{d.label}</button>
                  ))}
                </div>
                <div className={styles.formHint}>{DIRECTIONS.find(d=>d.value===form.direction)?.desc}</div>
              </div>
              <div className={styles.formRow}>
                <label className={styles.formLabel}>
                  Threshold
                  <span className={styles.formLabelSub}>
                    Current {form.market.replace('-PERP','')}: {curScore>0?'+':''}{curScore.toFixed(2)}
                  </span>
                </label>
                <div className={styles.threshWrap}>
                  <input type="range" min="0.5" max="5" step="0.5" value={form.threshold}
                    onChange={e=>setForm(f=>({...f,threshold:parseFloat(e.target.value)}))}
                    className={styles.threshSlider} />
                  <span className={styles.threshVal}>&plusmn;{form.threshold}</span>
                </div>
                {wouldFire && <div className={styles.wouldTrigger}>This alert would trigger NOW with current signal</div>}
              </div>
              <div className={styles.formRow}>
                <label className={styles.formLabel}>Label (optional)</label>
                <input className={styles.formInput} placeholder={`${form.market.replace('-PERP','')} ${form.direction} signal`}
                  value={form.label} onChange={e=>setForm(f=>({...f,label:e.target.value}))} />
              </div>
              <div className={styles.formActions}>
                <button className={styles.saveBtn} onClick={saveAlert} disabled={saving}>
                  {saving?'Saving...':'Create Alert'}
                </button>
                <button className={styles.cancelBtn} onClick={()=>setCreating(false)}>Cancel</button>
              </div>
            </div>
          ) : alerts.length<10 && (
            <button className={styles.createBtn} onClick={()=>setCreating(true)}>+ New smart money alert</button>
          )}
        </div>
      )}

      {/* ── HISTORY TAB ── */}
      {tab==='history' && (
        <div className={styles.historyTab}>
          {history.length===0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyTitle}>No alerts triggered yet</div>
              <div className={styles.emptySub}>Create an alert and it will appear here when triggered</div>
            </div>
          ) : history.map((h,i)=>(
            <div key={i} className={styles.histItem}>
              <div className={styles.histItemLeft}>
                <div className={styles.histItemDot} style={{background:(h.score||0)<0?'#f03f45':'#3dd68c'}} />
                <div>
                  <div className={styles.histItemTitle}>{h.message}</div>
                  <div className={styles.histItemMeta}>
                    {h.market} &middot; Score {(h.score||0)>0?'+':''}{h.score} &middot; Masters {(h.masterLongPct||50).toFixed(0)}% long
                  </div>
                </div>
              </div>
              <div className={styles.histTime}>{timeSince(h.timestamp)}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── HOW IT WORKS TAB ── */}
      {tab==='howit' && (
        <div className={styles.howTab}>
          {[
            {n:'01',title:'Smart money = Master-tier traders',body:'Surge tracks traders with >80% win rate over 30 days. When they move, price tends to follow.'},
            {n:'02',title:'Divergence score shows the gap',body:'Score = (Master long%) - (Novice long%). Positive = smart money bullish. Negative = bearish.'},
            {n:'03',title:'You set the threshold',body:'Create an alert with your threshold. Get notified the moment Masters flip aggressively.'},
            {n:'04',title:'Alert delivered instantly',body:'Alert comes to your live session. No email. No third party. Your thresholds are private.'},
            {n:'05',title:'Auto-disables after trigger',body:'Each alert triggers once then pauses. Re-enable manually to prevent spam.'},
          ].map((step,i)=>(
            <div key={i} className={styles.howStep}>
              <div className={styles.howNum}>{step.n}</div>
              <div>
                <div className={styles.howTitle}>{step.title}</div>
                <div className={styles.howBody}>{step.body}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.footer}>
        <span className={styles.footerNote}>Alert thresholds are private &mdash; only you can see what you are watching</span>
        <span className={styles.footerCount}>{alerts.length}/10 alerts used</span>
      </div>
    </div>
  )
}
