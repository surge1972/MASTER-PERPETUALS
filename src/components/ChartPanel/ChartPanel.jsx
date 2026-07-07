import { useState, useEffect, useRef } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import DepthChartRecharts from '../DepthChart/DepthChartRecharts'
import styles from './ChartPanel.module.css'

// Map Surge markets to TradingView symbols
const TV_SYMBOLS = {
  'BTC-PERP': 'BINANCE:BTCUSDT',
  'ETH-PERP': 'BINANCE:ETHUSDT',
  'SOL-PERP': 'BINANCE:SOLUSDT',
}

export default function ChartPanel({ market, orderbook, markPrice }) {
  const { lang } = useTranslation()
  const [activeChart, setActiveChart] = useState('tv')
  const containerRef = useRef(null)
  const widgetRef    = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return
    if (widgetRef.current) { widgetRef.current.remove?.(); widgetRef.current = null }

    const initWidget = () => {
      if (typeof TradingView === 'undefined' || !containerRef.current) return
      containerRef.current.innerHTML = ''
      widgetRef.current = new TradingView.widget({
        container_id:    containerRef.current.id,
        autosize:        true,
        symbol:          TV_SYMBOLS[market] || 'BINANCE:BTCUSDT',
        interval:        '1',
        theme:           'dark',
        style:           '1',
        locale:          lang || 'en',
        hide_top_toolbar:false,
        hide_side_toolbar:false,
        allow_symbol_change: false,
        withdateranges:  true,
        fullscreen:      false,
        disabled_features: ['header_fullscreen_button','use_localstorage_for_settings'],
        save_image:      false,
      })
    }

    if (typeof TradingView !== 'undefined') { initWidget() }
    else {
      const s = document.createElement('script')
      s.src   = 'https://s3.tradingview.com/tv.js'
      s.onload= initWidget
      s.onerror = () => console.error('[ChartPanel] Failed to load TradingView widget script')
      document.head.appendChild(s)
    }

    return () => { widgetRef.current?.remove?.(); widgetRef.current = null }
  }, [market])

  return (
    <div className={styles.wrapper}>
      <div className={styles.chartTabs}>
        {['1m','5m','15m','1h','4h','1D'].map(t => (
          <button key={t} className={styles.chartTab}>{t}</button>
        ))}
        <button
          className={`${styles.chartTab} ${styles.depthBtn} ${activeChart==='depth'?styles.chartTabActive:''}`}
          onClick={() => setActiveChart(c => c==='depth'?'tv':'depth')}
        >
          Depth
        </button>
      </div>
      {activeChart === 'depth' ? (
        <div className={styles.chart}>
          <DepthChartRecharts orderbook={orderbook} markPrice={markPrice} />
        </div>
      ) : (
        <div id="surge_tv_chart" ref={containerRef} className={styles.chart} />
      )}
    </div>
  )
}
