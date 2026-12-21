/**
 * KelimeVS CMS - Geri Bildirimler (Objections) Modülü
 * Salt okunur: GET https://api.riestudio.com.tr/admin/objections
 */

import { getToken, clearToken } from './adminAuth.js';

export const OBJECTIONS_API_URL = 'https://api.riestudio.com.tr/admin/objections';

export const OBJECTION_TYPE_META = {
    typo_in_answer: {
        label: 'Cevapta Yazım Hatası',
        badgeClass: 'bg-amber-500 text-amber-950 border-amber-500'
    },
    should_accept: {
        label: 'Doğru Sayılmalıydı',
        badgeClass: 'bg-sky-500 text-sky-950 border-sky-500'
    },
    suggestion: {
        label: 'Öneri',
        badgeClass: 'bg-green-600 text-white border-green-600'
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
 * Oyun sunucusundan soru itiraz/öneri listesini çeker (salt okunur).
 */
export async function fetchObjections(
    { token, limit = 50, questionId = '', type = '' } = {},
    fetchImpl = globalThis.fetch
) {
    const resolvedToken = token !== undefined ? token : getToken();
    const cleanToken = typeof resolvedToken === 'string' ? resolvedToken.trim() : '';
    if (!cleanToken) {
        return { ok: false, status: 401, error: 'Token geçersiz', unauthorized: true };
    }

    if (typeof fetchImpl !== 'function') {
        return { ok: false, status: 0, error: 'Ağ hatası: fetch kullanılamıyor.' };
    }

    const clampedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const params = new URLSearchParams();
    params.set('limit', String(clampedLimit));
    if (questionId && String(questionId).trim()) {
        params.set('questionId', String(questionId).trim());
    }
    if (type && type !== 'all') {
        params.set('type', String(type).trim());
    }

    const url = `${OBJECTIONS_API_URL}?${params.toString()}`;

    let response;
    try {
        response = await fetchImpl(url, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${cleanToken}`
            }
        });
    } catch (err) {
        const msg = err && err.message ? err.message : 'Bağlantı kurulamadı';
        return { ok: false, status: 0, error: `Ağ hatası: ${msg}` };
    }

    if (response.status === 401 || response.status === 403) {
        if (token === undefined) clearToken();
        return { ok: false, status: response.status, error: 'Token geçersiz', unauthorized: true };
    }

    if (!response.ok) {
        return {
            ok: false,
            status: response.status,
            error: `Sunucu hatası (HTTP ${response.status})`
        };
    }

    let payload;
    try {
        payload = await response.json();
    } catch {
        return { ok: false, status: response.status, error: 'Sunucu yanıtı geçersiz JSON.' };
    }

    let groups = [];
    if (Array.isArray(payload)) {
        groups = payload;
    } else if (payload && typeof payload === 'object') {
        if (Array.isArray(payload.questions)) groups = payload.questions;
    }

    return {
        ok: true,
        status: response.status,
        groups,
        totalQuestions: typeof (payload && payload.totalQuestions) === 'number' ? payload.totalQuestions : groups.length,
        totalRecords: typeof (payload && payload.totalRecords) === 'number' ? payload.totalRecords : 0
    };
}

/**
 * Tek bir geri bildirim kaydını sunucudan kalıcı olarak siler.
 * Kelime ve questionId yalnızca JSON gövdesinde gönderilir, URL'ye yazılmaz.
 */
export async function deleteObjection(
    { token, questionId, normalizedWord, type } = {},
    fetchImpl = globalThis.fetch
) {
    const resolvedToken = token !== undefined ? token : getToken();
    const cleanToken = typeof resolvedToken === 'string' ? resolvedToken.trim() : '';
    if (!cleanToken) {
        return { ok: false, status: 401, error: 'Token geçersiz', unauthorized: true };
    }

    if (typeof fetchImpl !== 'function') {
        return { ok: false, status: 0, error: 'Silinemedi, tekrar dene' };
    }

    let response;
    try {
        response = await fetchImpl(OBJECTIONS_API_URL, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${cleanToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                questionId,
                normalizedWord,
                type
            })
        });
    } catch {
        return { ok: false, status: 0, error: 'Silinemedi, tekrar dene' };
    }

    if (response.status === 401 || response.status === 403) {
        if (token === undefined) clearToken();
        return { ok: false, status: response.status, error: 'Token geçersiz', unauthorized: true };
    }

    if (!response.ok) {
        return { ok: false, status: response.status, error: 'Silinemedi, tekrar dene' };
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
 * Silinen öğeyi yerel grup listesinden çıkarır, toplamları günceller ve boşalan grubu kaldırır.
 */
export function removeObjectionItemFromGroups(groups, { questionId, normalizedWord, type } = {}) {
    if (!Array.isArray(groups)) return [];

    const next = [];
    for (const group of groups) {
        if (!group || group.questionId !== questionId) {
            next.push(group);
            continue;
        }

        const rawItems = Array.isArray(group.items) ? group.items : [];
        let removedCount = 0;
        const remainingItems = [];

        for (const item of rawItems) {
            const itemNorm = item && (item.normalizedWord || item.word);
            if (item && itemNorm === normalizedWord && item.type === type) {
                removedCount += Number(item.count) || 0;
            } else {
                remainingItems.push(item);
            }
        }

        if (remainingItems.length === 0) {
            continue;
        }

        const nextByType = { ...(group.byType || {}) };
        if (type && Object.prototype.hasOwnProperty.call(nextByType, type)) {
            const updatedTypeCount = Math.max((Number(nextByType[type]) || 0) - removedCount, 0);
            if (updatedTypeCount === 0) {
                delete nextByType[type];
            } else {
                nextByType[type] = updatedTypeCount;
            }
        }

        const nextTotalCount = typeof group.totalCount === 'number'
            ? Math.max(group.totalCount - removedCount, 0)
            : remainingItems.reduce((sum, it) => sum + (Number(it && it.count) || 0), 0);

        next.push({
            ...group,
            totalCount: nextTotalCount,
            byType: nextByType,
            items: remainingItems
        });
    }

    return next;
}

/**
 * Grupları RTDB soru indeksi ile zenginleştirir, filtreler ve sıralar.
 */
export function processObjectionsGroups(
    groups,
    { questionsIndex = [], typeFilter = 'all', sortBy = 'most_reported' } = {}
) {
    if (!Array.isArray(groups)) return [];

    const questionMap = new Map();
    if (Array.isArray(questionsIndex)) {
        for (const q of questionsIndex) {
            if (q && q.id) questionMap.set(q.id, q);
        }
    }

    const enriched = groups.map((g) => {
        const qId = g && g.questionId ? String(g.questionId) : '-';
        const qObj = questionMap.get(qId) || null;
        const rawItems = Array.isArray(g && g.items) ? g.items : [];
        const byType = g && g.byType && typeof g.byType === 'object' ? g.byType : {};
        const totalCount = typeof (g && g.totalCount) === 'number'
            ? g.totalCount
            : rawItems.reduce((sum, item) => sum + (Number(item && item.count) || 0), 0);

        const filteredItems = typeFilter && typeFilter !== 'all'
            ? rawItems.filter((item) => !item || !item.type || item.type === typeFilter)
            : rawItems;

        const sortedItems = [...filteredItems].sort((a, b) => {
            const countA = Number(a && a.count) || 0;
            const countB = Number(b && b.count) || 0;
            const lastA = Number(a && a.lastAtMs) || 0;
            const lastB = Number(b && b.lastAtMs) || 0;
            if (sortBy === 'latest') {
                if (lastB !== lastA) return lastB - lastA;
                return countB - countA;
            }
            if (countB !== countA) return countB - countA;
            return lastB - lastA;
        });

        let latestMs = typeof (g && g.lastAtMs) === 'number' ? g.lastAtMs : 0;
        for (const item of rawItems) {
            if (item && typeof item.lastAtMs === 'number' && item.lastAtMs > latestMs) {
                latestMs = item.lastAtMs;
            }
        }

        return {
            questionId: qId,
            questionText: qObj && qObj.question ? qObj.question : qId,
            hasQuestionInPool: Boolean(qObj),
            categoryLabel: qObj ? (qObj.categoryLabel || qObj.category || '') : '',
            totalCount,
            byType,
            items: sortedItems,
            lastAtMs: latestMs
        };
    });

    const filtered = typeFilter && typeFilter !== 'all'
        ? enriched.filter((group) => (Number(group.byType[typeFilter]) || 0) > 0 || group.items.length > 0)
        : enriched;

    const sorted = [...filtered].sort((a, b) => {
        if (sortBy === 'latest') {
            if (b.lastAtMs !== a.lastAtMs) return b.lastAtMs - a.lastAtMs;
            return b.totalCount - a.totalCount;
        }
        if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
        return b.lastAtMs - a.lastAtMs;
    });

    return sorted;
}

/**
 * Geri bildirimler listesi / yükleniyor / boş / hata durumlarını HTML olarak üretir.
 */
export function renderObjectionsContentHTML(
    { loading = false, error = '', items = [], hasFetched = false, confirmTarget = null, deletingTarget = null } = {},
    escapeHtml = defaultEscapeHtml
) {
    if (loading) {
        return `
            <div class="text-center py-20 text-neutral-400 text-sm">
                <i data-lucide="loader-2" class="w-8 h-8 mx-auto mb-2 animate-spin text-neutral-400"></i>
                Geri bildirimler yükleniyor...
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
                Geri bildirimleri görüntülemek için yukarıdan Admin Token girip Getir'e tıklayın.
            </div>
        `;
    }

    if (!Array.isArray(items) || items.length === 0) {
        return `
            <div class="text-center py-20 text-neutral-500 text-sm">
                <i data-lucide="inbox" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
                Henüz geri bildirim yok
            </div>
        `;
    }

    return `
        <div class="space-y-4">
            ${items.map((group) => {
                const typeBadges = Object.entries(group.byType || {})
                    .filter(([, count]) => Number(count) > 0)
                    .map(([typeKey, count]) => {
                        const meta = OBJECTION_TYPE_META[typeKey] || {
                            label: typeKey,
                            badgeClass: 'bg-neutral-900 text-neutral-300 border-neutral-800'
                        };
                        return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.badgeClass}">
                            <span>${escapeHtml(meta.label)}</span>
                            <span class="font-mono font-bold">${Number(count)}</span>
                        </span>`;
                    }).join('');

                const itemRows = (group.items || []).map((item) => {
                    const wordLabel = item && item.word ? item.word : '-';
                    const normWord = item && (item.normalizedWord || item.word) ? (item.normalizedWord || item.word) : '';
                    const itemType = item && item.type ? item.type : '';
                    const wordCount = Number(item && item.count) || 0;
                    const dateStr = formatTimestampTr(item && item.lastAtMs);
                    const typeMeta = itemType ? OBJECTION_TYPE_META[itemType] : null;
                    const typeBadge = typeMeta
                        ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${typeMeta.badgeClass}">${escapeHtml(typeMeta.label)}</span>`
                        : '';

                    const isConfirming = Boolean(
                        confirmTarget &&
                        confirmTarget.questionId === group.questionId &&
                        confirmTarget.normalizedWord === normWord &&
                        confirmTarget.type === itemType
                    );
                    const isDeleting = Boolean(
                        deletingTarget &&
                        deletingTarget.questionId === group.questionId &&
                        deletingTarget.normalizedWord === normWord &&
                        deletingTarget.type === itemType
                    );

                    let actionHtml = '';
                    if (isDeleting) {
                        actionHtml = `
                            <button type="button" disabled
                                class="p-1.5 text-neutral-500 rounded-lg cursor-not-allowed inline-flex items-center justify-center"
                                title="Siliniyor...">
                                <i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i>
                            </button>
                        `;
                    } else if (isConfirming) {
                        actionHtml = `
                            <div class="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <span class="text-[11px] text-neutral-300">Bu geri bildirim kalıcı olarak silinecek. Geri alınamaz.</span>
                                <button type="button"
                                    class="objection-delete-cancel-btn px-2 py-1 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 rounded text-[11px] font-semibold cursor-pointer">
                                    İptal
                                </button>
                                <button type="button"
                                    data-qid="${escapeHtml(group.questionId)}"
                                    data-word="${escapeHtml(normWord)}"
                                    data-type="${escapeHtml(itemType)}"
                                    class="objection-delete-confirm-btn px-2 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[11px] font-bold cursor-pointer">
                                    Sil
                                </button>
                            </div>
                        `;
                    } else {
                        actionHtml = `
                            <button type="button"
                                data-qid="${escapeHtml(group.questionId)}"
                                data-word="${escapeHtml(normWord)}"
                                data-type="${escapeHtml(itemType)}"
                                class="objection-delete-btn p-1.5 text-neutral-500 hover:text-red-400 hover:bg-neutral-900 rounded-lg transition cursor-pointer inline-flex items-center justify-center"
                                title="Sil" aria-label="Sil">
                                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                        `;
                    }

                    return `
                        <tr class="border-t border-neutral-900/70">
                            <td class="py-2 pr-3 text-xs font-medium text-neutral-200">${escapeHtml(wordLabel)}</td>
                            <td class="py-2 px-3 text-xs">${typeBadge}</td>
                            <td class="py-2 px-3 text-xs font-mono text-neutral-300 text-right">${wordCount}</td>
                            <td class="py-2 px-3 text-xs text-neutral-400 text-right whitespace-nowrap">${escapeHtml(dateStr)}</td>
                            <td class="py-2 pl-2 text-right">${actionHtml}</td>
                        </tr>
                    `;
                }).join('');

                return `
                    <div class="bg-black border border-neutral-800 rounded-2xl p-4 space-y-3">
                        <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                            <div class="space-y-1 min-w-0">
                                <div class="flex flex-wrap items-center gap-2">
                                    ${group.categoryLabel ? `<span class="px-2 py-0.5 bg-neutral-900 text-neutral-300 border border-neutral-800 rounded-md text-[10px] font-bold uppercase tracking-wider">${escapeHtml(group.categoryLabel)}</span>` : ''}
                                    <span class="text-[11px] font-mono text-neutral-500">${escapeHtml(group.questionId)}</span>
                                </div>
                                <h4 class="text-sm font-semibold text-neutral-100 leading-snug">${escapeHtml(group.questionText)}</h4>
                            </div>

                            <div class="flex flex-wrap items-center gap-2 shrink-0">
                                <span class="px-2.5 py-1 bg-neutral-900 border border-neutral-800 rounded-lg text-xs font-semibold text-neutral-200">
                                    Toplam: <span class="font-mono">${group.totalCount}</span>
                                </span>
                                ${group.hasQuestionInPool ? `
                                    <button type="button" data-qid="${escapeHtml(group.questionId)}"
                                        class="objection-edit-q-btn px-3 py-1.5 bg-white hover:bg-neutral-200 text-black rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5">
                                        <i data-lucide="pencil" class="w-3 h-3"></i>
                                        <span>Soruyu Düzenle</span>
                                    </button>
                                ` : `
                                    <span class="px-2.5 py-1 bg-neutral-950 border border-neutral-900 rounded-lg text-[11px] text-neutral-500">
                                        Havuzda bulunamadı
                                    </span>
                                `}
                            </div>
                        </div>

                        ${typeBadges ? `<div class="flex flex-wrap gap-2">${typeBadges}</div>` : ''}

                        ${itemRows ? `
                            <div class="overflow-x-auto border-t border-neutral-900/60 pt-2">
                                <table class="w-full text-left border-collapse">
                                    <thead>
                                        <tr class="text-[10px] uppercase tracking-wider text-neutral-500">
                                            <th class="py-1 pr-3 font-semibold">Kelime</th>
                                            <th class="py-1 px-3 font-semibold">Tür</th>
                                            <th class="py-1 px-3 font-semibold text-right">Adet</th>
                                            <th class="py-1 px-3 font-semibold text-right">Son Bildirim</th>
                                            <th class="py-1 pl-2 font-semibold text-right">İşlem</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${itemRows}
                                    </tbody>
                                </table>
                            </div>
                        ` : ''}
                    </div>
                `;
            }).join('')}
        </div>
    `;
}
