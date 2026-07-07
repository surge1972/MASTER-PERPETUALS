export const LANGUAGES = [
  { code: 'en',  name: 'English',            native: 'English',          flag: '\u{1F1FA}\u{1F1F8}' },
  { code: 'zh',  name: 'Mandarin',           native: '\u4E2D\u6587',              flag: '\u{1F1E8}\u{1F1F3}' },
  { code: 'ko',  name: 'Korean',             native: '\uD55C\uAD6D\uC5B4',            flag: '\u{1F1F0}\u{1F1F7}' },
  { code: 'ja',  name: 'Japanese',           native: '\u65E5\u672C\u8A9E',            flag: '\u{1F1EF}\u{1F1F5}' },
  { code: 'vi',  name: 'Vietnamese',         native: 'Ti\u1EBFng Vi\u1EC7t',       flag: '\u{1F1FB}\u{1F1F3}' },
  { code: 'tr',  name: 'Turkish',            native: 'T\u00FCrk\u00E7e',           flag: '\u{1F1F9}\u{1F1F7}' },
  { code: 'ru',  name: 'Russian',            native: '\u0420\u0443\u0441\u0441\u043A\u0438\u0439',          flag: '\u{1F1F7}\u{1F1FA}' },
  { code: 'es',  name: 'Spanish',            native: 'Espa\u00F1ol',          flag: '\u{1F1EA}\u{1F1F8}' },
  { code: 'pt',  name: 'Portuguese',         native: 'Portugu\u00EAs',        flag: '\u{1F1E7}\u{1F1F7}' },
  { code: 'ar',  name: 'Arabic',             native: '\u0627\u0644\u0639\u0631\u0628\u064A\u0629',          flag: '\u{1F1F8}\u{1F1E6}' },
  { code: 'id',  name: 'Indonesian',         native: 'Bahasa Indonesia', flag: '\u{1F1EE}\u{1F1E9}' },
  { code: 'th',  name: 'Thai',               native: '\u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22',          flag: '\u{1F1F9}\u{1F1ED}' },
  { code: 'de',  name: 'German',             native: 'Deutsch',          flag: '\u{1F1E9}\u{1F1EA}' },
  { code: 'fr',  name: 'French',             native: 'Fran\u00E7ais',         flag: '\u{1F1EB}\u{1F1F7}' },
  { code: 'tl',  name: 'Filipino',           native: 'Filipino',         flag: '\u{1F1F5}\u{1F1ED}' },
]

export function detectBrowserLanguage() {
  const browser = navigator.language?.split('-')[0] || 'en'
  const match = LANGUAGES.find(l => l.code === browser)
  return match ? match.code : 'en'
}

export function getSavedLanguage() {
  return localStorage.getItem('surge_language') || detectBrowserLanguage()
}

export function saveLanguage(code) {
  localStorage.setItem('surge_language', code)
}
