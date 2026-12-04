const consentKey = 'tc_cookie_choices'
const questionKey = 'tc_guide_prompt'

export function readCookie(key: string) {
  return document.cookie.split('; ').find((part) => part.startsWith(`${key}=`))?.slice(key.length + 1)
}

function writeCookie(key: string, value: string, days: number) {
  document.cookie = `${key}=${value}; Path=/; SameSite=Lax; Max-Age=${days * 86400}${location.protocol === 'https:' ? '; Secure' : ''}`
}

export function cookiePreference() { return readCookie(consentKey) }
export function saveCookiePreference(accepted: boolean) {
  writeCookie(consentKey, accepted ? 'preferences' : 'essential', 180)
  if (!accepted) writeCookie(questionKey, '', 0)
}

export function lastGuideSuggestion() { return cookiePreference() === 'preferences' ? readCookie(questionKey) : undefined }
export function saveGuideSuggestion(index: number) {
  if (cookiePreference() === 'preferences') writeCookie(questionKey, String(index), 30)
}
