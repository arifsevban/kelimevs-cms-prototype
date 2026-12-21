/**
 * KelimeVS CMS - Ortak Admin Token Oturum Yönetimi
 * - Varsayılan (remember = false): yalnızca sessionStorage (sekme kapanınca silinir)
 * - Hatırla (remember = true): localStorage + 14 gün bitiş zamanı
 * Token hiçbir zaman loglanmaz, URL'ye veya hata mesajlarına yazılmaz.
 */

export const ADMIN_AUTH_STORAGE_KEY = 'cms_admin_session';
export const ADMIN_REMEMBER_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 gün
export const ADMIN_VERIFY_URL = 'https://api.riestudio.com.tr/admin/objections?limit=1';

let memoryFallbackToken = '';

function resolveStorages(customStorages) {
    if (customStorages) return customStorages;
    return {
        session: typeof globalThis.sessionStorage !== 'undefined' ? globalThis.sessionStorage : null,
        local: typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
    };
}

/**
 * Geçerli admin token'ını döner (önce sessionStorage, sonra süresi dolmamış localStorage).
 * Süresi dolmuş veya bozuk localStorage kaydını otomatik temizler.
 */
export function getToken(customStorages = null, nowMs = Date.now()) {
    const { session, local } = resolveStorages(customStorages);

    if (session) {
        try {
            const sessionVal = session.getItem(ADMIN_AUTH_STORAGE_KEY);
            if (typeof sessionVal === 'string' && sessionVal.trim()) {
                return sessionVal.trim();
            }
        } catch {
            // depolama erişim hatası yoksayılır
        }
    }

    if (local) {
        try {
            const rawLocal = local.getItem(ADMIN_AUTH_STORAGE_KEY);
            if (rawLocal) {
                const parsed = JSON.parse(rawLocal);
                if (
                    parsed &&
                    typeof parsed.token === 'string' &&
                    parsed.token.trim() &&
                    typeof parsed.expiresAt === 'number' &&
                    Number.isFinite(parsed.expiresAt) &&
                    nowMs < parsed.expiresAt
                ) {
                    return parsed.token.trim();
                }
                local.removeItem(ADMIN_AUTH_STORAGE_KEY);
            }
        } catch {
            try { local.removeItem(ADMIN_AUTH_STORAGE_KEY); } catch { /* noop */ }
        }
    }

    return memoryFallbackToken;
}

/**
 * Admin token'ını saklar.
 * remember = true -> localStorage (14 gün süreli), false -> sessionStorage.
 */
export function setToken(token, remember = false, customStorages = null, nowMs = Date.now()) {
    const clean = typeof token === 'string' ? token.trim() : '';
    clearToken(customStorages);

    if (!clean) {
        return false;
    }

    const { session, local } = resolveStorages(customStorages);

    if (remember) {
        if (local) {
            try {
                local.setItem(
                    ADMIN_AUTH_STORAGE_KEY,
                    JSON.stringify({
                        token: clean,
                        expiresAt: nowMs + ADMIN_REMEMBER_TTL_MS
                    })
                );
                return true;
            } catch {
                // fallback bellek
            }
        }
    } else if (session) {
        try {
            session.setItem(ADMIN_AUTH_STORAGE_KEY, clean);
            return true;
        } catch {
            // fallback bellek
        }
    }

    memoryFallbackToken = clean;
    return true;
}

/**
 * Her iki depolamadan ve bellek yedeğinden admin token'ını siler.
 */
export function clearToken(customStorages = null) {
    memoryFallbackToken = '';
    const { session, local } = resolveStorages(customStorages);

    if (session) {
        try { session.removeItem(ADMIN_AUTH_STORAGE_KEY); } catch { /* noop */ }
    }
    if (local) {
        try { local.removeItem(ADMIN_AUTH_STORAGE_KEY); } catch { /* noop */ }
    }
}

/**
 * Geçerli bir admin token'ı mevcut mu?
 */
export function isAuthed(customStorages = null, nowMs = Date.now()) {
    return Boolean(getToken(customStorages, nowMs));
}

/**
 * Saklı token'ın localStorage (hatırla) üzerinden gelip gelmediğini döner.
 */
export function isRemembered(customStorages = null, nowMs = Date.now()) {
    const { session, local } = resolveStorages(customStorages);
    if (session) {
        try {
            if (session.getItem(ADMIN_AUTH_STORAGE_KEY)) return false;
        } catch { /* noop */ }
    }
    if (local) {
        try {
            const raw = local.getItem(ADMIN_AUTH_STORAGE_KEY);
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            return Boolean(parsed && parsed.token && typeof parsed.expiresAt === 'number' && nowMs < parsed.expiresAt);
        } catch {
            return false;
        }
    }
    return false;
}

/**
 * Açılışta saklı token'ı hafif, salt okunur GET /admin/objections?limit=1 ile doğrular.
 * - 401/403: saklı token'ı siler, { status: 'unauthorized' } döner.
 * - Ağ hatası / 5xx: token'ı SİLMEZ, { status: 'network_error' } döner.
 * - 2xx: { status: 'valid' } döner.
 */
export async function verifyStoredToken(
    fetchImpl = globalThis.fetch,
    customStorages = null,
    nowMs = Date.now()
) {
    const token = getToken(customStorages, nowMs);
    if (!token) {
        return { status: 'none' };
    }

    if (typeof fetchImpl !== 'function') {
        return { status: 'network_error', error: 'Sunucuya bağlanılamadı' };
    }

    let response;
    try {
        response = await fetchImpl(ADMIN_VERIFY_URL, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
    } catch {
        return { status: 'network_error', error: 'Sunucuya bağlanılamadı' };
    }

    if (response.status === 401 || response.status === 403) {
        clearToken(customStorages);
        return { status: 'unauthorized', httpStatus: response.status, error: 'Token geçersiz' };
    }

    if (!response.ok) {
        return { status: 'network_error', httpStatus: response.status, error: 'Sunucuya bağlanılamadı' };
    }

    return { status: 'valid', httpStatus: response.status };
}
