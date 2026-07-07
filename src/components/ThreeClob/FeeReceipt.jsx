import { useEffect, useState } from 'react'

const G = '#3dd68c', A = '#f5a623', BLU = '#4a9eff', PUR = '#a78bfa'
const MON = "'SF Mono','Menlo','Courier New',monospace"

const CLOB_LABELS = {
  mm_clob:        { label: 'MM CLOB',        color: G,   icon: 'MM'  },
  insurance_clob: { label: 'Insurance CLOB', color: A,   icon: 'INS' },
  public_clob:    { label: 'Public CLOB',    color: BLU, icon: 'PUB' },
}

function fmtD(v, d = 4) { return '$' + Number(v || 0).toFixed(d) }

export default function FeeReceipt({ execution, onClose }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50)
    return () => clearTimeout(t)
  }, [])

  if (!execution) return null

  const { clobUsed, source, fees, fills, orderId } = execution
  const meta = CLOB_LABELS[clobUsed] || CLOB_LABELS.public_clob
  const fill = fills?.[0]

  const rows = [
    { l: 'Order ID',       v: (orderId || '').slice(0, 24) + '...', c: '#5a6b7d' },
    { l: 'Filled via',     v: meta.label,                           c: meta.color },
    { l: 'Fill price',     v: fill ? `$${(fill.fillPrice || 0).toLocaleString()}` : 'pending', c: '#fff' },
    { l: 'Fill size',      v: fill ? `${fill.fillSize}` : 'pending', c: '#fff' },
    { l: 'Gross fee',      v: fmtD(fees?.baseFee),                  c: '#c8d8c8' },
    { l: 'Private rebate', v: '-' + fmtD(fees?.privRebate || 0),    c: G },
    { l: 'Surge earns',    v: fmtD(fees?.surgeFee),                 c: meta.color },
    fees?.mmFee > 0         && { l: 'MM earns',    v: fmtD(fees?.mmFee),         c: PUR },
    fees?.referralFee > 0   && { l: 'Referral',    v: fmtD(fees?.referralFee),   c: '#64748b' },
    fees?.insurancePremium > 0 && { l: 'Insurance premium', v: fmtD(fees?.insurancePremium), c: A },
  ].filter(Boolean)

  return (
    <div style={{
      position: 'absolute', bottom: 16, right: 16, left: 16,
      background: '#0a1520',
      border: `1px solid ${meta.color}44`,
      borderRadius: 10,
      fontFamily: MON,
      fontSize: 11,
      transform: visible ? 'translateY(0)' : 'translateY(20px)',
      opacity: visible ? 1 : 0,
      transition: 'all .3s ease',
      zIndex: 100,
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 12px',
        background: `${meta.color}12`,
        borderBottom: `1px solid ${meta.color}30`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{
            fontSize: 9, fontWeight: 'bold', padding: '2px 6px',
            background: meta.color, color: '#000', borderRadius: 3,
          }}>
            {meta.icon}
          </span>
          <span style={{ fontSize: 11, fontWeight: 'bold', color: meta.color }}>
            ORDER FILLED &middot; {source}
          </span>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', color: '#3a5a3a',
            cursor: 'pointer', fontSize: 13, fontFamily: MON,
          }}
        >
          &times;
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {rows.map((item, i) => (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between',
            padding: '2px 0',
            borderBottom: i < 4 ? '0.5px solid #0d180d' : 'none',
          }}>
            <span style={{ color: '#3a5a3a' }}>{item.l}</span>
            <span style={{ color: item.c, fontWeight: 'bold', fontVariantNumeric: 'tabular-nums' }}>
              {item.v}
            </span>
          </div>
        ))}

        {/* Summary line */}
        <div style={{
          marginTop: 4, padding: '6px 8px',
          background: `${meta.color}08`,
          border: `1px solid ${meta.color}20`,
          borderRadius: 5,
          fontSize: 10, color: '#8a9a8a', lineHeight: 1.5,
        }}>
          Effective cost:{' '}
          <strong style={{ color: meta.color }}>
            {(fees?.effectiveBps || 0).toFixed(1)} bps
          </strong>
          {fees?.mmFee > 0 && fees?.netFee > 0 && (
            <span>
              {' '}&middot; Surge/MM split:{' '}
              <strong style={{ color: PUR }}>
                {Math.round((fees.surgeFee / fees.netFee) * 100)}% / {Math.round((fees.mmFee / fees.netFee) * 100)}%
              </strong>
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
