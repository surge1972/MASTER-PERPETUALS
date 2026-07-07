import { useState, useEffect } from 'react'
import { useTranslation } from '../../i18n/LanguageContext'
import { LANGUAGES, getSavedLanguage, saveLanguage } from '../../i18n/languages'
import styles from './Modal.module.css'

export default function SettingsPanel({ onClose }) {
  const { t } = useTranslation()
  const [theme, setTheme] = useState(
    document.documentElement.getAttribute('data-theme') || 'dark'
  )
  const [orderConfirm,  setOrderConfirm]  = useState(true)
  const [reduceDefault, setReduceDefault] = useState(false)
  const [showOrderBook, setShowOrderBook] = useState(true)
  const [currentLang,   setCurrentLang]   = useState('en')
  const [langSearch,    setLangSearch]     = useState('')

  useEffect(() => {
    setCurrentLang(getSavedLanguage())
  }, [])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.setAttribute('data-theme', next)
    localStorage.setItem('surge_theme', next)
  }

  function selectLanguage(code) {
    setCurrentLang(code)
    saveLanguage(code)
    window.dispatchEvent(new CustomEvent('languageChange', { detail: { code } }))
  }

  const filteredLangs = LANGUAGES.filter(l =>
    l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
    l.native.toLowerCase().includes(langSearch.toLowerCase())
  )

  const activeLang = LANGUAGES.find(l => l.code === currentLang)

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.settingsModal}`} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className={styles.header}>
          <span>{t('settings')}</span>
          <button onClick={onClose}>{'\u2715'}</button>
        </div>

        <div className={styles.settingsBody}>

          {/* TRADE section */}
          <div className={styles.settingsSection}>
            <div className={styles.sectionTitle}>{t('trade_section')}</div>
            <label className={styles.settingRow}>
              <span>{t('order_confirmation')}</span>
              <input
                type="checkbox"
                checked={orderConfirm}
                onChange={e => setOrderConfirm(e.target.checked)}
              />
            </label>
            <label className={styles.settingRow}>
              <span>{t('reduce_only_default')}</span>
              <input
                type="checkbox"
                checked={reduceDefault}
                onChange={e => setReduceDefault(e.target.checked)}
              />
            </label>
          </div>

          {/* INTERFACE section */}
          <div className={styles.settingsSection}>
            <div className={styles.sectionTitle}>{t('interface_section')}</div>
            <div className={styles.settingRow}>
              <span>Theme</span>
              <button
                className={styles.themeToggle}
                onClick={toggleTheme}
              >
                <span className={styles.themeIcon}>{theme === 'dark' ? '🌙' : '☀️'}</span>
                <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
              </button>
            </div>
            <label className={styles.settingRow}>
              <span>{t('show_order_book')}</span>
              <input
                type="checkbox"
                checked={showOrderBook}
                onChange={e => setShowOrderBook(e.target.checked)}
              />
            </label>
          </div>

          {/* LANGUAGE section */}
          <div className={styles.settingsSection}>
            <div className={styles.sectionTitle}>{t('language_section')}</div>

            {/* Current language card */}
            <div className={styles.currentLang}>
              <span className={styles.currentLangFlag}>{activeLang?.flag}</span>
              <div className={styles.currentLangText}>
                <span className={styles.currentLangName}>{activeLang?.name}</span>
                <span className={styles.currentLangNative}>{activeLang?.native}</span>
              </div>
              <span className={styles.langCheck}>{'\u2713'}</span>
            </div>

            {/* Search */}
            <div className={styles.langSearch}>
              <input
                className={styles.langSearchInput}
                type="text"
                placeholder={t('search_language')}
                value={langSearch}
                onChange={e => setLangSearch(e.target.value)}
              />
              {langSearch && (
                <button
                  className={styles.langSearchClear}
                  onClick={() => setLangSearch('')}
                >{'\u2715'}</button>
              )}
            </div>

            {/* Language list */}
            <div className={styles.langList}>
              {filteredLangs.map(lang => (
                <button
                  key={lang.code}
                  className={`${styles.langRow} ${currentLang === lang.code ? styles.langActive : ''}`}
                  onClick={() => selectLanguage(lang.code)}
                >
                  <span className={styles.langFlag}>{lang.flag}</span>
                  <div className={styles.langText}>
                    <span className={styles.langName}>{lang.name}</span>
                    <span className={styles.langNative}>{lang.native}</span>
                  </div>
                  {currentLang === lang.code && (
                    <span className={styles.langCheck}>{'\u2713'}</span>
                  )}
                </button>
              ))}
              {filteredLangs.length === 0 && (
                <div className={styles.langEmpty}>{t('no_languages_found')}</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
