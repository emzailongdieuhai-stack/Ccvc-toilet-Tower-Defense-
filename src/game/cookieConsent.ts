const COOKIE_NAME = 'td3d_cookie_consent';
const STORAGE_FALLBACK_KEY = 'td3d_cookie_consent_v1';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function readBrowserCookie(name: string): string | null {
  try {
    const pairs = document.cookie ? document.cookie.split(';') : [];
    for (const pair of pairs) {
      const idx = pair.indexOf('=');
      if (idx === -1) continue;
      const k = pair.slice(0, idx).trim();
      if (k === name) {
        return decodeURIComponent(pair.slice(idx + 1).trim());
      }
    }
  } catch {
    // Ignore cookie access errors
  }
  return null;
}

export function hasAcceptedCookies(): boolean {
  if (readBrowserCookie(COOKIE_NAME) === 'accepted') {
    return true;
  }
  try {
    return localStorage.getItem(STORAGE_FALLBACK_KEY) === 'accepted';
  } catch {
    return false;
  }
}

export function acceptCookies(): void {
  try {
    const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${COOKIE_NAME}=accepted; max-age=${ONE_YEAR_SECONDS}; path=/; SameSite=Lax${secureAttr}`;
  } catch {
    // Ignore cookie write errors in restricted contexts
  }
  try {
    localStorage.setItem(STORAGE_FALLBACK_KEY, 'accepted');
  } catch {
    // Ignore storage errors
  }
}

export function clearCookieConsent(): void {
  try {
    document.cookie = `${COOKIE_NAME}=; max-age=0; path=/; SameSite=Lax`;
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(STORAGE_FALLBACK_KEY);
  } catch {
    // Ignore
  }
}
