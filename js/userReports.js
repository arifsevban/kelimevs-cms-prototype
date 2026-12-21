/**
 * KelimeVS CMS - Şikayetler (User Reports) Modülü
 * Rotalar:
 * - GET    https://api.riestudio.com.tr/admin/user-reports
 * - POST   https://api.riestudio.com.tr/admin/users/:uid/photo-block
 * - DELETE https://api.riestudio.com.tr/admin/user-reports/:uid
 */

import { getToken, clearToken } from './adminAuth.js';

export const USER_REPORTS_API_URL = 'https://api.riestudio.com.tr/admin/user-reports';
export const USER_PHOTO_BLOCK_BASE_URL = 'https://api.riestudio.com.tr/admin/users';

export const REPORT_REASON_META = {
    inappropriate_nickname: {
        label: 'Uygunsuz takma ad',
        badgeClass: 'bg-amber-500 text-amber-950 border-amber-500'
    },
    cheating: {
        label: 'Hile',
        badgeClass: 'bg-red-600 text-white border-red-600'
    },
    profile_photo: {
        label: 'Uygunsuz fotoğraf',
        badgeClass: 'bg-sky-500 text-sky-950 border-sky-500'
    },
    other: {
        label: 'Diğer',
        badgeClass: 'bg-neutral-700 text-neutral-100 border-neutral-600'
    }
};

function defaultEscapeHtml(unsafe) {
    if (unsafe === null || unsafe === undefined) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatTimestampTr(ms) {
    if (!ms || typeof ms !== 'number' || !Number.isFinite(ms)) return '-';
    try {
        return new Date(ms).toLocaleString('tr-TR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return '-';
    }
}

/**
 * Yalnızca https protokolü ve googleusercontent.com (alt alanlar dahil) host'una izin verir.
 */
export function sanitizePhotoUrl(url) {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (!trimmed) return null;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:') return null;
        const host = parsed.hostname.toLowerCase();
        if (host === 'googleusercontent.com' || host.endsWith('.googleusercontent.com')) {
            return parsed.toString();
        }
        return null;
    } catch {
        return null;
    }
}

function mapAdminError(status) {
    if (status === 401 || status === 403) return 'Token geçersiz';
    if (status === 404) return 'Kullanıcı bulunamadı';
    if (status === 410) return 'Hesap silinmiş';
    return 'İşlem yapılamadı, tekrar dene';
}

/**
 * Şikayet edilen kullanıcı listesini sunucudan çeker.
 */
export async function fetchUserReports(
    { token, limit = 50, reason = 'all', blocked = 'all' } = {},
    fetchImpl = globalThis.fetch
) {
    const resolvedToken = token !== undefined ? token : getToken();
    const cleanToken = typeof resolvedToken === 'string' ? resolvedToken.trim() : '';
    if (!cleanToken) {
        return { ok: false, status: 401, error: 'Token geçersiz', unauthorized: true };
    }

    if (typeof fetchImpl !== 'function') {
        return { ok: false, status: 0, error: 'İşlem yapılamadı, tekrar dene' };
    }

    const clampedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const params = new URLSearchParams();
    params.set('limit', String(clampedLimit));
    params.set('reason', reason || 'all');
    params.set('blocked', blocked || 'all');

    const url = `${USER_REPORTS_API_URL}?${params.toString()}`;

    let response;
    try {
        response = await fetchImpl(url, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${cleanToken}`
            }
        });
    } catch {
        return { ok: false, status: 0, error: 'İşlem yapılamadı, tekrar dene' };
    }

    if (!response.ok) {
        const unauthorized = response.status === 401 || response.status === 403;
        if (unauthorized && token === undefined) clearToken();
        return {
            ok: false,
            status: response.status,
            error: mapAdminError(response.status),
            unauthorized
        };
    }

    let payload;
    try {
        payload = await response.json();
    } catch {
        return { ok: false, status: response.status, error: 'İşlem yapılamadı, tekrar dene' };
    }

    const reports = payload && Array.isArray(payload.reports) ? payload.reports : [];
    const total = payload && typeof payload.total === 'number' ? payload.total : reports.length;

    return { ok: true, status: response.status, reports, total };
}

/**
 * Kullanıcının profil fotoğrafını gizler veya geri açar.
 */
export async function setUserPhotoBlock(
    { token, uid, blocked } = {},
    fetchImpl = globalThis.fetch
) {
    const resolvedToken = token !== undefined ? token : getToken();
    const cleanToken = typeof resolvedToken === 'string' ? resolvedToken.trim() : '';
    if (!cleanToken) {
        return { ok: false, status: 401, error: 'Token geçersiz', unauthorized: true };
    }

    if (!uid || typeof fetchImpl !== 'function') {
        return { ok: false, status: 0, error: 'İşlem yapılamadı, tekrar dene' };
    }

    const url = `${USER_PHOTO_BLOCK_BASE_URL}/${encodeURIComponent(String(uid))}/photo-block`;

    let response;
    try {
        response = await fetchImpl(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${cleanToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ blocked: Boolean(blocked) })
        });
    } catch {
        return { ok: false, status: 0, error: 'İşlem yapılamadı, tekrar dene' };
    }

    if (!response.ok) {
        const unauthorized = response.status === 401 || response.status === 403;
        if (unauthorized && token === undefined) clearToken();
        return {
            ok: false,
            status: response.status,
            error: mapAdminError(response.status),
            unauthorized
        };
    }

    let payload = {};
    try {
        payload = await response.json();
    } catch {
        payload = {};
    }

    return {
        ok: true,
        status: response.status,
        photoBlocked: Boolean(payload && payload.photoBlocked)
    };
}

/**
 * Kullanıcının tüm şikayetlerini veya seçili sebebe ait şikayetlerini siler.
 */
export async function deleteUserReports(
    { token, uid, reason = '' } = {},
    fetchImpl = globalThis.fetch
) {
    const resolvedToken = token !== undefined ? token : getToken();
    const cleanToken = typeof resolvedToken === 'string' ? resolvedToken.trim() : '';
    if (!cleanToken) {
        return { ok: false, status: 401, error: 'Token geçersiz', unauthorized: true };
    }

    if (!uid || typeof fetchImpl !== 'function') {
        return { ok: false, status: 0, error: 'İşlem yapılamadı, tekrar dene' };
    }

    const baseUrl = `${USER_REPORTS_API_URL}/${encodeURIComponent(String(uid))}`;
    const url = reason && reason !== 'all'
        ? `${baseUrl}?reason=${encodeURIComponent(reason)}`
        : baseUrl;

    let response;
    try {
        response = await fetchImpl(url, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${cleanToken}`
            }
        });
    } catch {
        return { ok: false, status: 0, error: 'İşlem yapılamadı, tekrar dene' };
    }

    if (!response.ok) {
        const unauthorized = response.status === 401 || response.status === 403;
        if (unauthorized && token === undefined) clearToken();
        return {
            ok: false,
            status: response.status,
            error: mapAdminError(response.status),
            unauthorized
        };
    }

    let payload = {};
    try {
        payload = await response.json();
    } catch {
        payload = {};
    }

    return {
        ok: true,
        status: response.status,
        deleted: Number(payload && payload.deleted) || 0
    };
}

/**
 * Yerel listede fotoğraf gizli/açık durumunu günceller.
 */
export function updateReportPhotoBlocked(reports, uid, photoBlocked) {
    if (!Array.isArray(reports)) return [];
    return reports.map((r) => (r && r.uid === uid ? { ...r, photoBlocked: Boolean(photoBlocked) } : r));
}

/**
 * Yerel listeden kullanıcıyı veya yalnızca seçili sebebin sayacını kaldırır.
 */
export function removeUserReportFromList(reports, uid, reason = 'all') {
    if (!Array.isArray(reports)) return [];
    if (!reason || reason === 'all') {
        return reports.filter((r) => !r || r.uid !== uid);
    }

    const next = [];
    for (const r of reports) {
        if (!r || r.uid !== uid) {
            next.push(r);
            continue;
        }
        const nextByReason = { ...(r.byReason || {}), [reason]: 0 };
        const hasAnyRemaining = Object.values(nextByReason).some((v) => Number(v) > 0);
        if (hasAnyRemaining) {
            const updated = {
                ...r,
                byReason: nextByReason
            };
            if (reason === 'other') {
                updated.otherDetails = [];
            }
            next.push(updated);
        }
    }
    return next;
}

/**
 * Şikayetler listesi / yükleniyor / boş / hata durumlarını HTML olarak üretir.
 */
export function renderUserReportsContentHTML(
    {
        loading = false,
        error = '',
        reports = [],
        hasFetched = false,
        reasonFilter = 'all',
        confirmAction = null,
        busyUid = null
    } = {},
    escapeHtml = defaultEscapeHtml
) {
    if (loading) {
        return `
            <div class="text-center py-20 text-neutral-400 text-sm">
                <i data-lucide="loader-2" class="w-8 h-8 mx-auto mb-2 animate-spin text-neutral-400"></i>
                Şikayetler yükleniyor...
            </div>
        `;
    }

    if (error) {
        return `
            <div class="max-w-lg mx-auto my-12 p-5 bg-red-950/25 border border-red-900/50 rounded-2xl text-center space-y-2">
                <i data-lucide="alert-circle" class="w-8 h-8 mx-auto text-red-400"></i>
                <p class="text-sm font-semibold text-red-300">${escapeHtml(error)}</p>
            </div>
        `;
    }

    if (!hasFetched) {
        return `
            <div class="text-center py-20 text-neutral-500 text-sm">
                <i data-lucide="key-round" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
                Şikayetleri görüntülemek için yukarıdan Admin Token girip Getir'e tıklayın.
            </div>
        `;
    }

    if (!Array.isArray(reports) || reports.length === 0) {
        return `
            <div class="text-center py-20 text-neutral-500 text-sm">
                <i data-lucide="inbox" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
                Şikayet yok
            </div>
        `;
    }

    const reasonKeys = ['inappropriate_nickname', 'cheating', 'profile_photo', 'other'];

    return `
        <div class="space-y-4">
            ${reports.map((r) => {
                const uid = r && r.uid ? String(r.uid) : '';
                const nickname = r && r.nickname ? String(r.nickname) : 'İsimsiz';
                const safePhotoUrl = sanitizePhotoUrl(r && r.photoUrl);
                const photoBlocked = Boolean(r && r.photoBlocked);
                const useGooglePhoto = r && r.useGooglePhoto !== false;
                const reporterCount = Number(r && r.reporterCount) || 0;
                const totalReports = Number(r && r.totalReports) || 0;
                const lastDateStr = formatTimestampTr(r && r.lastReportedAtMs);
                const byReason = r && r.byReason && typeof r.byReason === 'object' ? r.byReason : {};

                const photoHtml = safePhotoUrl
                    ? `<div class="w-20 h-20 rounded-full overflow-hidden bg-neutral-950 border border-neutral-800 shrink-0 flex items-center justify-center">
                            <img src="${escapeHtml(safePhotoUrl)}" alt="${escapeHtml(nickname)}" class="report-user-photo-img w-20 h-20 rounded-full object-cover">
                            <div class="hidden w-20 h-20 rounded-full items-center justify-center text-[11px] text-neutral-500 text-center px-2 flex">Fotoğraf yok</div>
                       </div>`
                    : `<div class="w-20 h-20 rounded-full bg-neutral-950 border border-neutral-800 shrink-0 flex items-center justify-center text-[11px] text-neutral-500 text-center px-2">
                            Fotoğraf yok
                       </div>`;

                const reasonBadges = reasonKeys.map((key) => {
                    const meta = REPORT_REASON_META[key];
                    const count = Number(byReason[key]) || 0;
                    const cls = count > 0
                        ? meta.badgeClass
                        : 'bg-neutral-900/50 text-neutral-600 border-neutral-800 opacity-50';
                    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cls}">
                        <span>${escapeHtml(meta.label)}</span>
                        <span class="font-mono font-bold">${count}</span>
                    </span>`;
                }).join('');

                const otherDetails = Array.isArray(r && r.otherDetails)
                    ? r.otherDetails.filter((d) => d && typeof d.details === 'string' && d.details.trim().length > 0)
                    : [];

                const otherDetailsHtml = otherDetails.length > 0
                    ? `<details${reasonFilter === 'other' ? ' open' : ''} class="mt-2 bg-neutral-950/70 border border-neutral-800 rounded-xl p-2.5 text-xs min-w-0">
                            <summary class="cursor-pointer select-none font-semibold text-neutral-300 hover:text-white flex flex-wrap items-center justify-between gap-2">
                                <span>Diğer açıklamalar (${otherDetails.length})</span>
                                ${otherDetails.length === 10 ? '<span class="text-[10px] font-normal text-neutral-500">en yeni 10 açıklama</span>' : ''}
                            </summary>
                            <div class="mt-2 space-y-2 max-h-56 overflow-y-auto pr-1 min-w-0">
                                ${otherDetails.map((d) => {
                                    const dDate = formatTimestampTr(d.createdAt);
                                    const idAttr = d.id !== undefined && d.id !== null ? ` data-detail-id="${escapeHtml(d.id)}"` : '';
                                    return `<div${idAttr} class="p-2 bg-black/70 border border-neutral-800/80 rounded-lg space-y-1 min-w-0">
                                        <div class="text-[10px] text-neutral-500 font-mono">${escapeHtml(dDate)}</div>
                                        <p class="text-xs text-neutral-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">${escapeHtml(d.details)}</p>
                                    </div>`;
                                }).join('')}
                            </div>
                       </details>`
                    : '';

                const statusBadges = [
                    photoBlocked
                        ? '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-600 text-white border border-red-600">Fotoğraf gizli</span>'
                        : '',
                    !useGooglePhoto
                        ? '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-800 text-neutral-300 border border-neutral-700">Fotoğrafı kapattı</span>'
                        : ''
                ].filter(Boolean).join('');

                const isBusy = busyUid === uid;
                const isConfirming = Boolean(confirmAction && confirmAction.uid === uid);
                const canTogglePhoto = Boolean(safePhotoUrl || photoBlocked);
                const showReasonDelete = Boolean(reasonFilter && reasonFilter !== 'all');
                const activeReasonLabel = showReasonDelete && REPORT_REASON_META[reasonFilter]
                    ? REPORT_REASON_META[reasonFilter].label
                    : reasonFilter;

                let confirmMessage = '';
                if (isConfirming) {
                    if (confirmAction.kind === 'photo_block') {
                        confirmMessage = confirmAction.blocked
                            ? 'Bu kullanıcının fotoğrafı herkesten gizlenecek.'
                            : 'Fotoğraf yeniden görünür olacak.';
                    } else if (confirmAction.kind === 'delete_reason') {
                        confirmMessage = `Seçili sebebin (${activeReasonLabel}) şikayetleri silinecek.`;
                    } else {
                        confirmMessage = 'Bu kullanıcının TÜM şikayetleri silinecek. Fotoğrafın gizli/açık durumu değişmez.';
                    }
                }

                const actionsHtml = isBusy
                    ? `<button type="button" disabled class="px-3 py-1.5 bg-neutral-900 border border-neutral-800 text-neutral-500 rounded-lg text-xs font-semibold cursor-not-allowed inline-flex items-center gap-1.5">
                            <i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i>
                            <span>İşleniyor...</span>
                       </button>`
                    : isConfirming
                        ? `<div class="flex flex-wrap items-center gap-2 bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2">
                                <span class="text-xs text-neutral-200">${escapeHtml(confirmMessage)}</span>
                                <button type="button" class="report-action-cancel-btn px-2.5 py-1 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-lg text-xs font-semibold cursor-pointer">
                                    İptal
                                </button>
                                <button type="button" class="report-action-confirm-btn px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold cursor-pointer">
                                    Onayla
                                </button>
                           </div>`
                        : `<div class="flex flex-wrap items-center gap-2">
                                ${canTogglePhoto ? `
                                    <button type="button" data-uid="${escapeHtml(uid)}" data-next-blocked="${photoBlocked ? 'false' : 'true'}"
                                        class="report-photo-block-btn px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5">
                                        <i data-lucide="${photoBlocked ? 'eye' : 'eye-off'}" class="w-3.5 h-3.5"></i>
                                        <span>${photoBlocked ? 'Fotoğrafı geri aç' : 'Fotoğrafı gizle'}</span>
                                    </button>
                                ` : ''}
                                ${showReasonDelete ? `
                                    <button type="button" data-uid="${escapeHtml(uid)}" data-reason="${escapeHtml(reasonFilter)}"
                                        class="report-delete-reason-btn px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5">
                                        <i data-lucide="filter-x" class="w-3.5 h-3.5"></i>
                                        <span>Bu sebebin şikayetlerini kapat</span>
                                    </button>
                                ` : ''}
                                <button type="button" data-uid="${escapeHtml(uid)}"
                                    class="report-delete-all-btn px-3 py-1.5 bg-neutral-900 hover:bg-red-950/40 border border-neutral-700 hover:border-red-900/50 text-neutral-300 hover:text-red-300 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5">
                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                    <span>Şikayetleri kapat</span>
                                </button>
                           </div>`;

                return `
                    <div class="bg-black border border-neutral-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
                        <div class="flex items-start gap-4 min-w-0 flex-1">
                            ${photoHtml}
                            <div class="space-y-2 min-w-0 flex-1">
                                <div class="flex flex-wrap items-center gap-2">
                                    <h4 class="text-base font-bold text-white truncate">${escapeHtml(nickname)}</h4>
                                    ${statusBadges}
                                </div>
                                <div class="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                                    <span class="font-mono text-[11px] text-neutral-400">${escapeHtml(uid)}</span>
                                    <button type="button" data-uid="${escapeHtml(uid)}"
                                        class="report-copy-uid-btn px-1.5 py-0.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded text-[10px] text-neutral-400 hover:text-white cursor-pointer inline-flex items-center gap-1"
                                        title="UID Kopyala">
                                        <i data-lucide="copy" class="w-2.5 h-2.5"></i>
                                        <span>Kopyala</span>
                                    </button>
                                </div>
                                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-300">
                                    <span><strong class="font-mono text-white">${reporterCount}</strong> farklı kişi bildirdi</span>
                                    <span>Toplam şikayet: <strong class="font-mono text-white">${totalReports}</strong></span>
                                    <span class="text-neutral-400">Son şikayet: ${escapeHtml(lastDateStr)}</span>
                                </div>
                                <div class="flex flex-wrap gap-1.5 pt-0.5">
                                    ${reasonBadges}
                                </div>
                                ${otherDetailsHtml}
                            </div>
                        </div>

                        <div class="shrink-0 flex flex-col items-start lg:items-end gap-2">
                            ${actionsHtml}
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}
