import { useEffect } from 'react'

export function useKeyboardShortcuts({
  onBuy, onSell, onCancel, onTogglePrivate,
  onOpenMarkets, onOpenSettings, setSide
}) {
  useEffect(() => {
    function handleKey(e) {
      // Ignore if typing in an input
      if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return
      if (e.metaKey || e.ctrlKey) return

      switch(e.key) {
        case 'b': case 'B':
          e.preventDefault()
          setSide?.('buy')
          break
        case 's': case 'S':
          e.preventDefault()
          setSide?.('sell')
          break
        case 'Enter':
          e.preventDefault()
          if (document.activeElement?.dataset?.side === 'buy') onBuy?.()
          else if (document.activeElement?.dataset?.side === 'sell') onSell?.()
          break
        case 'Escape':
          e.preventDefault()
          onCancel?.()
          break
        case 'p': case 'P':
          e.preventDefault()
          onTogglePrivate?.()
          break
        case 'm': case 'M':
          e.preventDefault()
          onOpenMarkets?.()
          break
        case ',':
          if (e.shiftKey) {
            e.preventDefault()
            onOpenSettings?.()
          }
          break
        default: break
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onBuy, onSell, onCancel, onTogglePrivate, onOpenMarkets, onOpenSettings, setSide])
}
