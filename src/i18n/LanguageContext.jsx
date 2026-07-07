import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { getSavedLanguage, saveLanguage } from './languages'

const translationModules = import.meta.glob('./translations/*.js')

async function loadTranslation(code) {
  const path = `./translations/${code}.js`
  if (translationModules[path]) {
    const mod = await translationModules[path]()
    return mod.default
  }
  const fallback = await translationModules['./translations/en.js']()
  return fallback.default
}

const LanguageContext = createContext({
  lang: 'en',
  t: key => key,
  setLanguage: () => {},
})

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(getSavedLanguage)
  const [translations, setTranslations] = useState({})

  useEffect(() => {
    loadTranslation(lang).then(setTranslations)
  }, [lang])

  const setLanguage = useCallback((code) => {
    setLang(code)
    saveLanguage(code)
  }, [])

  const t = useCallback((key) => {
    return translations[key] || key
  }, [translations])

  useEffect(() => {
    const handler = (e) => setLanguage(e.detail.code)
    window.addEventListener('languageChange', handler)
    return () => window.removeEventListener('languageChange', handler)
  }, [setLanguage])

  return (
    <LanguageContext.Provider value={{ lang, t, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useTranslation() {
  return useContext(LanguageContext)
}
