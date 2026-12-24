
function buildCardAnswersHTML(q) {
    const answersEntries = Object.entries(q.acceptable_answers || {});
    if (answersEntries.length === 0) return '';

    const itemsHTML = answersEntries.map(([key, list]) => {
        const hasAlts = list && list.length > 1;
        const altsHTML = hasAlts
            ? list.slice(1).map(alt => `<span class="px-1.5 py-0.5 bg-black border border-neutral-850 rounded text-neutral-300 font-mono">${escapeHtml(alt)}</span>`).join('')
            : `<span class="text-neutral-500 italic">Alternatif tanımlanmamış</span>`;

        return `<div class="relative inline-block">
            <button type="button" class="answer-badge px-2.5 py-1 bg-neutral-950 hover:bg-neutral-900 border border-neutral-855 hover:border-neutral-700 rounded-lg text-xs text-neutral-200 font-semibold cursor-pointer transition flex items-center gap-1.5 select-none font-sans">
                <span>${escapeHtml(key)}</span>
                ${hasAlts ? `<i data-lucide="git-branch" class="w-3 h-3 text-emerald-500"></i>` : ''}
            </button>
            <div class="alt-popover hidden absolute left-0 top-full mt-1.5 z-20 w-52 bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 shadow-2xl text-[11px] text-neutral-300 transform origin-top scale-95 opacity-0 transition-all duration-150 pointer-events-auto font-sans">
                <div class="absolute -top-1 left-4 w-2 h-2 bg-neutral-900 border-t border-l border-neutral-800 rotate-45"></div>
                <div class="font-bold text-[9px] uppercase tracking-wider text-neutral-500 mb-1 flex items-center gap-1">
                    <i data-lucide="git-branch" class="w-3 h-3 text-emerald-400"></i>
                    <span>Alternatif Cevaplar</span>
                </div>
                <div class="flex flex-wrap gap-1 mt-1.5">
                    ${altsHTML}
                </div>
            </div>
        </div>`;
    }).join('');

    return `
        <span class="text-[10px] text-neutral-500 uppercase tracking-wider block mb-1 font-bold">Kabul Edilen Cevaplar (Alternatifler için tıklayın):</span>
        <div class="flex flex-wrap gap-2">
            ${itemsHTML}
        </div>
    `;
}

function generateQuestionCardHTML(q) {
    return `<div class="question-card bg-black border border-neutral-800 rounded-2xl p-4 flex flex-col justify-between gap-3 transition hover:border-emerald-900/60 hover:shadow-[0_0_15px_rgba(16,185,129,0.02)]" data-cat="${escapeHtml(q.category)}" data-id="${escapeHtml(q.id)}">
        <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2">
                <span class="px-2 py-0.5 bg-emerald-950/20 text-emerald-400 border border-emerald-900/30 rounded-md text-[10px] font-bold uppercase tracking-wider">
                    ${escapeHtml(q.categoryLabel)}
                </span>
                <span class="text-[10px] font-mono text-neutral-500 font-medium">
                    ${escapeHtml(q.id)}
                </span>
            </div>
            <p class="text-sm font-semibold text-neutral-100 leading-snug">${escapeHtml(q.question)}</p>

            <div class="answers-wrapper hidden pt-2 border-t border-neutral-900/40 mt-1.5 space-y-1.5" data-loaded="false"></div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 border-t border-neutral-900/60 pt-3 mt-1">
            <button type="button" class="toggle-answers-btn shrink-0 px-1 py-1.5 min-[340px]:px-1.5 sm:px-2.5 sm:py-1.5 bg-neutral-950 hover:bg-neutral-900 border border-neutral-855 hover:border-neutral-800 text-neutral-400 hover:text-neutral-200 rounded-lg text-[9px] min-[340px]:text-[10px] sm:text-xs font-semibold transition cursor-pointer flex items-center gap-0.5 min-[340px]:gap-1 sm:gap-1.5 whitespace-nowrap">
                <i data-lucide="eye" class="w-3 h-3 sm:w-3.5 sm:h-3.5 eye-icon shrink-0"></i>
                <span class="btn-text whitespace-nowrap">Cevapları Gör</span>
            </button>

            <div class="flex items-center gap-1 sm:gap-2 shrink-0">
                <button type="button" class="change-cat-btn px-2 py-1.5 sm:px-2.5 sm:py-1.5 bg-neutral-950 hover:bg-emerald-950/20 border border-neutral-855 hover:border-emerald-900/30 text-neutral-400 hover:text-emerald-400 rounded-lg text-[10px] sm:text-xs font-semibold transition cursor-pointer flex items-center justify-center shrink-0" title="Kategori Değiştir">
                    <i data-lucide="folder-sync" class="w-3 h-3"></i>
                </button>
                <button type="button" class="edit-q-btn px-2 py-1.5 sm:px-3 sm:py-1.5 bg-white hover:bg-emerald-50 hover:text-emerald-950 text-black rounded-lg text-[10px] sm:text-xs font-bold transition cursor-pointer flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <i data-lucide="pencil" class="w-3 h-3"></i>
                    <span class="hidden sm:inline">Düzenle</span>
                </button>
                <button type="button" class="delete-q-btn px-2 py-1.5 sm:px-3 sm:py-1.5 bg-neutral-950 hover:bg-red-950/20 hover:text-red-400 hover:border-red-900/40 border border-neutral-855 text-neutral-500 rounded-lg text-[10px] sm:text-xs font-semibold transition cursor-pointer flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <i data-lucide="trash-2" class="w-3 h-3"></i>
                    <span class="hidden sm:inline">Sil</span>
                </button>
            </div>
        </div>
    </div>`;
}

function setupListEventDelegation() {
    const handleListClick = (e, isViewAllModal = false) => {
        const target = e.target;

        const toggleBtn = target.closest('.toggle-answers-btn');
        if (toggleBtn) {
            const card = toggleBtn.closest('.question-card');
            const answersWrapper = card.querySelector('.answers-wrapper');
            const isHidden = answersWrapper.classList.toggle('hidden');
            if (!isHidden) {
                const q = questionsIndex.find(item => item.category === card.dataset.cat && item.id === card.dataset.id);
                if (q && answersWrapper.dataset.loaded !== 'true') {
                    answersWrapper.innerHTML = buildCardAnswersHTML(q);
                    answersWrapper.dataset.loaded = 'true';
                }
            } else {
                answersWrapper.innerHTML = '';
                answersWrapper.dataset.loaded = 'false';
            }
            toggleBtn.innerHTML = isHidden
                ? '<i data-lucide="eye" class="w-3 h-3 sm:w-3.5 sm:h-3.5 eye-icon shrink-0"></i><span class="btn-text whitespace-nowrap">Cevapları Gör</span>'
                : '<i data-lucide="eye-off" class="w-3 h-3 sm:w-3.5 sm:h-3.5 eye-icon shrink-0"></i><span class="btn-text whitespace-nowrap">Cevapları Gizle</span>';
            lucide.createIcons();
            return;
        }

        const badgeBtn = target.closest('.answer-badge');
        if (badgeBtn) {
            e.stopPropagation();
            const parentContainer = badgeBtn.closest('.relative');
            const popover = parentContainer.querySelector('.alt-popover');

            document.querySelectorAll('.alt-popover').forEach(p => {
                if (p !== popover) {
                    p.classList.add('hidden', 'scale-95', 'opacity-0');
                    p.classList.remove('scale-100', 'opacity-100');
                }
            });

            const isHidden = popover.classList.contains('hidden');
            if (isHidden) {
                popover.classList.remove('hidden');
                setTimeout(() => {
                    popover.classList.remove('scale-95', 'opacity-0');
                    popover.classList.add('scale-100', 'opacity-100');
                }, 10);
            } else {
                popover.classList.remove('scale-100', 'opacity-100');
                popover.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    popover.classList.add('hidden');
                }, 150);
            }
            return;
        }

        const editBtn = target.closest('.edit-q-btn');
        if (editBtn) {
            const card = editBtn.closest('.question-card');
            if (isViewAllModal) closeViewAllModal(true);
            const q = questionsIndex.find(item => item.category === card.dataset.cat && item.id === card.dataset.id);
            if (q) startEditQuestion(q);
            return;
        }

        const deleteBtn = target.closest('.delete-q-btn');
        if (deleteBtn) {
            const card = deleteBtn.closest('.question-card');
            deleteQuestion(card.dataset.cat, card.dataset.id);
            return;
        }

        const changeCatBtn = target.closest('.change-cat-btn');
        if (changeCatBtn) {
            const card = changeCatBtn.closest('.question-card');
            const q = questionsIndex.find(item => item.category === card.dataset.cat && item.id === card.dataset.id);
            if (q) changeCategoryOfQuestion(q);
            return;
        }
    };

    if (questionsListContainer && !questionsListContainer.dataset.delegated) {
        questionsListContainer.dataset.delegated = "true";
        questionsListContainer.addEventListener('click', (e) => handleListClick(e, false));
    }

    if (viewAllListContainer && !viewAllListContainer.dataset.delegated) {
        viewAllListContainer.dataset.delegated = "true";
        viewAllListContainer.addEventListener('click', (e) => handleListClick(e, true));
    }
}


function debounce(func, wait = 60) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

import { initializeApp, deleteApp, getApp } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js';
import { getDatabase, ref, set, onValue, remove, get } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-database.js';
import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    setPersistence,
    browserLocalPersistence
} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js';
import { validateQuestionPool } from './pool-validator.js';
import {
    fetchObjections,
    deleteObjection,
    removeObjectionItemFromGroups,
    processObjectionsGroups,
    renderObjectionsContentHTML
} from './objections.js';
import {
    fetchUserReports,
    setUserPhotoBlock,
    deleteUserReports,
    updateReportPhotoBlocked,
    removeUserReportFromList,
    renderUserReportsContentHTML
} from './userReports.js';
import {
    getToken,
    setToken,
    clearToken,
    isAuthed,
    isRemembered,
    verifyStoredToken
} from './adminAuth.js';

function toTurkishLowerCase(str) {
    if (!str) return '';
    return str
        .replace(/I/g, 'ı')
        .replace(/İ/g, 'i')
        .toLowerCase()
        .trim();
}

function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function migrateQuestionToMap(qData) {
    let acceptableAnswersMap = {};

    if (qData.acceptable_answers && typeof qData.acceptable_answers === 'object' && !Array.isArray(qData.acceptable_answers)) {
        for (const [key, list] of Object.entries(qData.acceptable_answers)) {
            const normKey = toTurkishLowerCase(key.trim());
            const normList = (list || []).map(a => toTurkishLowerCase(a.trim())).filter(Boolean);
            if (normKey) {
                if (!normList.includes(normKey)) {
                    normList.unshift(normKey);
                }
                acceptableAnswersMap[normKey] = normList;
            }
        }
        return acceptableAnswersMap;
    }

    if (qData.answers && Array.isArray(qData.answers) && qData.answers.length > 0) {
        qData.answers.forEach(ans => {
            const mainAns = ans.correctAnswer || '';
            const normKey = toTurkishLowerCase(mainAns.trim());
            if (normKey) {
                const normList = (ans.acceptable_answers || []).map(a => toTurkishLowerCase(a.trim())).filter(Boolean);
                if (!normList.includes(normKey)) {
                    normList.unshift(normKey);
                }
                acceptableAnswersMap[normKey] = normList;
            }
        });
        return acceptableAnswersMap;
    }

    const oldList = qData.acceptable_answers || qData.accepted_answers || [];
    const oldCorrect = qData.correctAnswer || '';

    const used = new Set();
    const firstMain = toTurkishLowerCase(oldCorrect.trim());
    const firstAlts = [];

    if (firstMain) {
        used.add(firstMain);
        firstAlts.push(firstMain);
    }

    const flatList = oldList.map(a => toTurkishLowerCase(a.trim())).filter(Boolean);

    flatList.forEach(norm => {
        if (used.has(norm)) return;
        if (firstMain && (firstMain.includes(norm) || norm.includes(firstMain))) {
            firstAlts.push(norm);
            used.add(norm);
        }
    });

    if (firstMain) {
        acceptableAnswersMap[firstMain] = firstAlts;
    }

    flatList.forEach(norm => {
        if (used.has(norm)) return;

        const currentMain = norm;
        used.add(currentMain);
        const currentAlts = [currentMain];

        flatList.forEach(otherNorm => {
            if (used.has(otherNorm)) return;
            if (currentMain.includes(otherNorm) || otherNorm.includes(currentMain)) {
                currentAlts.push(otherNorm);
                used.add(otherNorm);
            }
        });

        acceptableAnswersMap[currentMain] = currentAlts;
    });

    return acceptableAnswersMap;
}

const PLACEHOLDERS = {
    genel_kultur: ["örn: pusula", "örn: galileo", "örn: oksijen", "örn: rönesans"],
    tarih: ["örn: 1453", "örn: osman bey", "örn: lozan antlaşması", "örn: göktürkler"],
    spor: ["örn: penaltı", "örn: maraton", "örn: olimpiyatlar", "örn: ofsayt"],
    cografya: ["örn: ege denizi", "örn: ekvator", "örn: kızılırmak", "örn: antarktika"],
    sinema_sanat: ["örn: mona lisa", "örn: nuri bilge ceylan", "örn: oscar", "örn: sürrealizm"],
    muzik: ["örn: keman", "örn: barış manço", "örn: beethoven", "örn: sol anahtarı"],
    edebiyat: ["örn: roman", "örn: halide edip adıvar", "örn: araba sevdası", "örn: nazım hikmet"],
    bilim_teknoloji: ["örn: yapay zeka", "örn: dna", "örn: karadelik", "örn: kuantum"]
};

let firebaseApp = null;
let db = null;
let auth = null;
let currentUser = null;
let isFirebaseConnected = false;
let questionsData = {}; // Stores all questions from DB
let questionsListener = null;
let categoriesListener = null;
let authUnsubscribe = null;

let isBumpPending = false;
let bumpTimer = null;

function bumpContentVersion(immediate = false) {
    if (!db || !currentUser) {
        return Promise.resolve(false);
    }

    const executeBump = async () => {
        isBumpPending = false;
        try {
            await set(ref(db, 'content_version'), Date.now());
            return true;
        } catch (err) {
            console.error('content_version bump error:', err);
            showToast("Değişiklik kaydedildi ancak oyuna yansıtılamadı. Lütfen 'Oyuna Yansıt' butonunu kullanın.", "warning");
            return false;
        }
    };

    if (immediate) {
        if (bumpTimer) {
            clearTimeout(bumpTimer);
            bumpTimer = null;
        }
        return executeBump();
    }

    isBumpPending = true;
    if (bumpTimer) {
        clearTimeout(bumpTimer);
    }

    return new Promise((resolve) => {
        bumpTimer = setTimeout(async () => {
            const success = await executeBump();
            resolve(success);
        }, 1500);
    });
}

window.addEventListener('beforeunload', (e) => {
    if (isBumpPending) {
        e.preventDefault();
        e.returnValue = '';
    }
});

let isEditMode = false;
let editQuestionId = null;
let editOriginalCategory = null;

const toastContainer = document.getElementById('toast-container');
const configPanel = document.getElementById('config-panel');
const toggleConfigBtn = document.getElementById('toggle-config-btn');
const closeConfigBtn = document.getElementById('close-config-btn');
const configForm = document.getElementById('config-form');
const resetConfigBtn = document.getElementById('reset-config-btn');
const migrateDbBtn = document.getElementById('migrate-db-btn');
const dbStatusBadge = document.getElementById('db-status-badge');
const exportBackupBtn = document.getElementById('export-backup-btn');
const importBackupInput = document.getElementById('import-backup-input');
const importOverwriteCheckbox = document.getElementById('import-overwrite-checkbox');
const validatePoolBtn = document.getElementById('validate-pool-btn');
const openObjectionsBtn = document.getElementById('open-objections-btn');
const objectionsModal = document.getElementById('objections-modal');
const objectionsCard = document.getElementById('objections-card');
const objectionsBackdrop = document.getElementById('objections-backdrop');
const objectionsCloseBtn = document.getElementById('objections-close-btn');
const objectionsCountSpan = document.getElementById('objections-count');
const objectionsTokenInput = document.getElementById('objections-token-input');
const objectionsRememberCheckbox = document.getElementById('objections-remember-checkbox');
const objectionsLogoutBtn = document.getElementById('objections-logout-btn');
const objectionsFetchBtn = document.getElementById('objections-fetch-btn');
const objectionsTypeFilter = document.getElementById('objections-type-filter');
const objectionsSortSelect = document.getElementById('objections-sort-select');
const objectionsLimitSelect = document.getElementById('objections-limit-select');
const objectionsListContainer = document.getElementById('objections-list-container');

let objectionsRawGroups = [];
let objectionsHasFetched = false;
let objectionsLoading = false;
let objectionsError = '';
let objectionsConfirmTarget = null;
let objectionsDeletingTarget = null;

const openReportsBtn = document.getElementById('open-reports-btn');
const reportsModal = document.getElementById('reports-modal');
const reportsCard = document.getElementById('reports-card');
const reportsBackdrop = document.getElementById('reports-backdrop');
const reportsCloseBtn = document.getElementById('reports-close-btn');
const reportsCountSpan = document.getElementById('reports-count');
const reportsTokenInput = document.getElementById('reports-token-input');
const reportsRememberCheckbox = document.getElementById('reports-remember-checkbox');
const reportsLogoutBtn = document.getElementById('reports-logout-btn');
const reportsFetchBtn = document.getElementById('reports-fetch-btn');
const reportsReasonFilter = document.getElementById('reports-reason-filter');
const reportsBlockedFilter = document.getElementById('reports-blocked-filter');
const reportsLimitSelect = document.getElementById('reports-limit-select');
const reportsListContainer = document.getElementById('reports-list-container');

let reportsRawList = [];
let reportsTotalCount = 0;
let reportsHasFetched = false;
let reportsLoading = false;
let reportsError = '';
let reportsConfirmAction = null;
let reportsBusyUid = null;

// Auth and Sync DOM Elements
const syncGameBtn = document.getElementById('sync-game-btn');
const authHeaderSection = document.getElementById('auth-header-section');
const headerLogoutBtn = document.getElementById('header-logout-btn');
const authLoginForm = document.getElementById('auth-login-form');
const authEmailInput = document.getElementById('auth-email');
const authPasswordInput = document.getElementById('auth-password');
const authLoginBtn = document.getElementById('auth-login-btn');
const authLoginBtnText = document.getElementById('auth-login-btn-text');
const authLoggedOutBox = document.getElementById('auth-logged-out-box');
const authLoggedInBox = document.getElementById('auth-logged-in-box');
const authCurrentUserEmail = document.getElementById('auth-current-user-email');
const panelLogoutBtn = document.getElementById('panel-logout-btn');

const questionForm = document.getElementById('question-form');
const formTitle = document.getElementById('form-title');
const categorySelect = document.getElementById('category');
const questionTextarea = document.getElementById('question');
const addAnswerBtn = document.getElementById('add-answer-btn');
const answersContainer = document.getElementById('answers-container');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

const submitBtn = document.getElementById('submit-btn');
const submitBtnText = document.getElementById('submit-btn-text');
const submitSpinner = document.getElementById('submit-spinner');

const searchInput = document.getElementById('search-input');
const filterCategory = document.getElementById('filter-category');
const questionsListContainer = document.getElementById('questions-list-container');
const listCountSpan = document.getElementById('list-count');
const newCategoryInput = document.getElementById('new-category-input');
const addCategoryBtn = document.getElementById('add-category-btn');

const viewAllQuestionsBtn = document.getElementById('view-all-questions-btn');
const viewAllModal = document.getElementById('view-all-modal');
const viewAllBackdrop = document.getElementById('view-all-backdrop');
const viewAllCard = document.getElementById('view-all-card');
const viewAllCountSpan = document.getElementById('view-all-count');
const viewAllCloseBtn = document.getElementById('view-all-close-btn');
const viewAllSearchQuestionInput = document.getElementById('view-all-search-question');
const viewAllSearchAnswerInput = document.getElementById('view-all-search-answer');
const viewAllFilterCategory = document.getElementById('view-all-filter-category');
const viewAllListContainer = document.getElementById('view-all-list-container');

const DEFAULT_CATEGORIES = [
    { value: 'genel_kultur', label: 'Genel Kültür' },
    { value: 'tarih', label: 'Tarih' },
    { value: 'spor', label: 'Spor' },
    { value: 'cografya', label: 'Coğrafya' },
    { value: 'sinema_sanat', label: 'Sinema & Sanat' },
    { value: 'muzik', label: 'Müzik' },
    { value: 'edebiyat', label: 'Edebiyat' },
    { value: 'bilim_teknoloji', label: 'Bilim & Teknoloji' },
];

let categoriesCache = null;

function loadCategories() {
    if (categoriesCache) return categoriesCache;
    const saved = localStorage.getItem('cms_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
}

let questionsIndex = [];

function extractQuestionTimestamp(id, qData) {
    if (qData && typeof qData === 'object') {
        const rawTs = qData.createdAt ?? qData.created_at ?? qData.timestamp;
        if (typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs > 0) {
            return rawTs < 1e12 ? rawTs * 1000 : rawTs;
        }
        if (typeof rawTs === 'string' && rawTs.trim()) {
            const numTs = Number(rawTs);
            if (Number.isFinite(numTs) && numTs > 0) {
                return numTs < 1e12 ? numTs * 1000 : numTs;
            }
            const parsedDate = Date.parse(rawTs);
            if (Number.isFinite(parsedDate) && parsedDate > 0) {
                return parsedDate;
            }
        }
    }

    if (typeof id === 'string') {
        const match = id.match(/(?:^|_)(\d{10,13})(?:_|$)/);
        if (match) {
            const num = Number(match[1]);
            if (Number.isFinite(num) && num > 0) {
                return match[1].length <= 10 ? num * 1000 : num;
            }
        }
    }

    return 0;
}

function compareQuestionsNewestFirst(a, b) {
    const tsA = a.sortTimestamp || 0;
    const tsB = b.sortTimestamp || 0;
    if (tsA !== tsB) {
        return tsB - tsA;
    }
    return b.id.localeCompare(a.id, undefined, { numeric: true, sensitivity: 'base' });
}

function rebuildQuestionsIndex() {
    const list = [];
    const categoryNamesMap = {};
    const cats = typeof loadCategories === 'function' ? loadCategories() : [];
    if (Array.isArray(cats)) {
        cats.forEach(c => { if (c && c.value) categoryNamesMap[c.value] = c.label; });
    }

    if (!questionsData || typeof questionsData !== 'object') {
        questionsIndex = [];
        return;
    }

    for (const categoryId in questionsData) {
        const categoryObj = questionsData[categoryId];
        if (!categoryObj || typeof categoryObj !== 'object') continue;

        for (const questionId in categoryObj) {
            const qData = categoryObj[questionId];
            if (!qData) continue;

            const acceptableAnswersMap = migrateQuestionToMap(qData);

            const answerTerms = [];
            for (const [key, altList] of Object.entries(acceptableAnswersMap)) {
                answerTerms.push(toTurkishLowerCase(key));
                if (altList && Array.isArray(altList)) {
                    for (const alt of altList) {
                        answerTerms.push(toTurkishLowerCase(alt));
                    }
                }
            }

            list.push({
                id: questionId,
                category: categoryId,
                categoryLabel: categoryNamesMap[categoryId] || categoryId,
                question: qData.question || '',
                acceptable_answers: acceptableAnswersMap,
                normQuestion: toTurkishLowerCase(qData.question || ''),
                normAnswers: answerTerms.join(' '),
                normId: toTurkishLowerCase(questionId),
                sortTimestamp: extractQuestionTimestamp(questionId, qData)
            });
        }
    }
    list.sort(compareQuestionsNewestFirst);
    questionsIndex = list;
}


function saveCategories(cats) {
    categoriesCache = cats;
    localStorage.setItem('cms_categories', JSON.stringify(cats));

    if (db) {
        const catRef = ref(db, 'cms_categories');
        set(catRef, cats).catch(err => console.error('Category sync error:', err));
    }
}

function slugify(str) {
    return str.trim()
        .toLocaleLowerCase('tr-TR')
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
        .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function populateCategoryDropdowns() {
    const cats = loadCategories();
    const currentVal = categorySelect.value;
    const currentFilter = filterCategory.value;

    categorySelect.innerHTML = '<option value="" disabled>Kategori seçiniz...</option>';
    cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.value;
        opt.textContent = `${c.label} (${c.value})`;
        categorySelect.appendChild(opt);
    });
    if (currentVal) categorySelect.value = currentVal;

    filterCategory.innerHTML = '<option value="all">Tüm Kategoriler</option>';
    cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.value;
        opt.textContent = `${c.label} (${c.value})`;
        filterCategory.appendChild(opt);
    });
    if (currentFilter) filterCategory.value = currentFilter;

    if (viewAllFilterCategory) {
        const currentViewAllFilter = viewAllFilterCategory.value;
        viewAllFilterCategory.innerHTML = '<option value="all">Tüm Kategoriler</option>';
        cats.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.value;
            opt.textContent = `${c.label} (${c.value})`;
            viewAllFilterCategory.appendChild(opt);
        });
        if (currentViewAllFilter) viewAllFilterCategory.value = currentViewAllFilter;
    }
}

populateCategoryDropdowns();

if (addCategoryBtn && newCategoryInput) {
    addCategoryBtn.onclick = () => {
        const rawName = newCategoryInput.value.trim();
        if (!rawName) return;
        const slug = slugify(rawName);
        if (!slug) { showToast('Geçerli bir kategori adı girin.', 'error'); return; }

        const cats = loadCategories();
        if (cats.some(c => c.value === slug)) {
            showToast('Bu kategori zaten mevcut.', 'error');
            return;
        }
        cats.push({ value: slug, label: rawName });
        saveCategories(cats);
        populateCategoryDropdowns();
        if (categoryManageList && !categoryManageList.classList.contains('hidden')) renderCategoryManageList();
        categorySelect.value = slug;
        newCategoryInput.value = '';
        showToast(`"${rawName}" kategorisi eklendi.`, 'success');
    };

    newCategoryInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addCategoryBtn.click(); }
    });
}

const categoryManageList = document.getElementById('category-manage-list');
const toggleManageCatsBtn = document.getElementById('toggle-manage-cats-btn');
const toggleManageCatsText = document.getElementById('toggle-manage-cats-text');

if (toggleManageCatsBtn && categoryManageList) {
    toggleManageCatsBtn.onclick = () => {
        const isHidden = categoryManageList.classList.toggle('hidden');
        if (toggleManageCatsText) {
            toggleManageCatsText.textContent = isHidden ? 'Kategorileri Yönet' : 'Yönetimi Kapat';
        }
        if (!isHidden) renderCategoryManageList();
    };
}

function renderCategoryManageList() {
    if (!categoryManageList) return;
    const cats = loadCategories();
    categoryManageList.innerHTML = '';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'w-full py-1.5 px-3 mb-2 bg-emerald-500 hover:bg-emerald-400 text-black rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-500/20';
    addBtn.innerHTML = '<i data-lucide="plus" class="w-3.5 h-3.5"></i> <span>Yeni Kategori Ekle</span>';
    addBtn.onclick = async () => {
        const rawName = await appPrompt('Yeni kategori adını girin (Örn: Bilim):');
        if (!rawName || !rawName.trim()) return;
        const trimmed = rawName.trim();
        const slug = slugify(trimmed);
        if (!slug) {
            showToast('Geçerli bir kategori adı girin.', 'error');
            return;
        }
        const currentCats = loadCategories();
        if (currentCats.some(c => c.value === slug)) {
            showToast('Bu kategori zaten mevcut.', 'error');
            return;
        }
        currentCats.push({ value: slug, label: trimmed });
        saveCategories(currentCats);
        populateCategoryDropdowns();
        renderCategoryManageList();
        categorySelect.value = slug;
        showToast(`"${trimmed}" kategorisi eklendi.`, 'success');
    };
    categoryManageList.appendChild(addBtn);

    cats.forEach((c, idx) => {
        const row = document.createElement('div');
        row.className = 'flex items-center gap-2 bg-black border border-neutral-800 rounded-lg px-3 py-1.5';

        const label = document.createElement('span');
        label.className = 'flex-1 text-xs text-neutral-300 truncate';
        label.textContent = `${c.label} (${c.value})`;

        const renameBtn = document.createElement('button');
        renameBtn.type = 'button';
        renameBtn.className = 'p-1 text-neutral-500 hover:text-emerald-400 transition cursor-pointer';
        renameBtn.title = 'Yeniden Adlandır';
        renameBtn.innerHTML = '<i data-lucide="pencil" class="w-3.5 h-3.5"></i>';
        renameBtn.onclick = () => renameCategory(idx);

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'p-1 text-neutral-500 hover:text-red-400 transition cursor-pointer';
        deleteBtn.title = 'Kategoriyi Sil';
        deleteBtn.innerHTML = '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i>';
        deleteBtn.onclick = () => deleteCategory(idx);

        row.appendChild(label);
        row.appendChild(renameBtn);
        row.appendChild(deleteBtn);
        categoryManageList.appendChild(row);
    });
    lucide.createIcons();
}

async function renameCategory(idx) {
    const cats = loadCategories();
    const cat = cats[idx];
    const newName = await appPrompt(`"${cat.label}" kategorisinin yeni adını girin:`, cat.label);
    if (!newName || newName.trim() === '' || newName.trim() === cat.label) return;
    cats[idx].label = newName.trim();
    saveCategories(cats);
    populateCategoryDropdowns();
    renderCategoryManageList();
    showToast(`Kategori "${newName.trim()}" olarak güncellendi.`, 'success');
}

async function deleteCategory(idx) {
    const cats = loadCategories();
    const cat = cats[idx];
    const confirmed = await appConfirm(`"${cat.label}" kategorisini silmek istediğinize emin misiniz?`);
    if (!confirmed) return;
    cats.splice(idx, 1);
    saveCategories(cats);
    populateCategoryDropdowns();
    renderCategoryManageList();
    showToast(`"${cat.label}" kategorisi silindi.`, 'success');
}

const toggleQuestionsBtn = document.getElementById('toggle-questions-btn');

toggleQuestionsBtn.onclick = () => {
    const isHidden = questionsListContainer.classList.toggle('hidden');
    toggleQuestionsBtn.innerHTML = isHidden
        ? '<i data-lucide="eye-off" class="w-4 h-4"></i>'
        : '<i data-lucide="eye" class="w-4 h-4"></i>';
    toggleQuestionsBtn.title = isHidden ? 'Soruları Göster' : 'Soruları Gizle';
    lucide.createIcons();
};

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `flex items-center gap-3 p-4 rounded-2xl border backdrop-blur-md shadow-lg pointer-events-auto transform translate-y-2 opacity-0 transition-all duration-300`;

    let bgClass = '', borderClass = '', textClass = '', icon = '';
    if (type === 'success') {
        bgClass = 'bg-neutral-900/95';
        borderClass = 'border-emerald-900/40';
        textClass = 'text-emerald-400';
        icon = 'check-circle';
    } else if (type === 'error') {
        bgClass = 'bg-neutral-900/95';
        borderClass = 'border-red-900/40';
        textClass = 'text-red-400';
        icon = 'alert-triangle';
    } else {
        bgClass = 'bg-neutral-900/95';
        borderClass = 'border-neutral-800';
        textClass = 'text-neutral-200';
        icon = 'info';
    }

    toast.className += ` ${bgClass} ${borderClass} ${textClass}`;
    toast.innerHTML = `
        <i data-lucide="${icon}" class="w-5 h-5 flex-shrink-0"></i>
        <div class="text-xs font-semibold flex-1 leading-relaxed">${escapeHtml(message)}</div>
        <button type="button" class="text-neutral-400 hover:text-white transition focus:outline-none cursor-pointer">
            <i data-lucide="x" class="w-4 h-4"></i>
        </button>
    `;

    toastContainer.appendChild(toast);
    lucide.createIcons();

    setTimeout(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
    }, 10);

    const closeBtn = toast.querySelector('button');
    closeBtn.onclick = () => {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-2', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    };

    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.remove('translate-y-0', 'opacity-100');
            toast.classList.add('translate-y-2', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }
    }, 4500);
}

async function exportBackupData() {
    if (!db || !currentUser) {
        showToast('Yedek indirmek için önce yönetici girişi yapmalısınız.', 'error');
        return;
    }

    exportBackupBtn.disabled = true;
    exportBackupBtn.innerHTML = '<i data-lucide="loader-circle" class="w-4 h-4 animate-spin"></i>';
    lucide.createIcons();

    try {
        const questionsSnapshot = await get(ref(db, 'questions_pool'));
        const categoriesSnapshot = await get(ref(db, 'cms_categories'));

        const questionsData = questionsSnapshot.exists() ? questionsSnapshot.val() : {};
        const categoriesData = categoriesSnapshot.exists() ? categoriesSnapshot.val() : [];

        const backup = {
            app: 'KelimeVS CMS',
            version: '1.0',
            exported_at: new Date().toISOString(),
            questions_pool: questionsData,
            cms_categories: categoriesData
        };

        const json = JSON.stringify(backup, null, 2);
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const datestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
        const filename = `kelimevs_yedek_${datestamp}.json`;

        if ('showSaveFilePicker' in window) {
            try {
                const handle = await window.showSaveFilePicker({
                    suggestedName: filename,
                    types: [{
                        description: 'JSON Dosyası',
                        accept: { 'application/json': ['.json'] }
                    }]
                });
                const writable = await handle.createWritable();
                await writable.write(json);
                await writable.close();
                showToast(`"${filename}" başarıyla kaydedildi.`, 'success');
            } catch (err) {
                if (err.name === 'AbortError') {

                    return;
                }
                throw err;
            }
        } else {
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast(`"${filename}" indirme işlemi başlatıldı.`, 'info');
        }
    } catch (err) {
        console.error('Backup export error:', err);
        showToast('Yedekleme sırasında bir hata oluştu: ' + err.message, 'error');
    } finally {
        exportBackupBtn.disabled = false;
        exportBackupBtn.innerHTML = '<i data-lucide="download" class="w-4 h-4"></i>';
        lucide.createIcons();
    }
}

// Custom Export Functions
let customExportQuestionsCache = [];
let selectedCustomQuestionIds = new Set();
let activeCustomExportTab = 'range'; // 'range' | 'manual'

const openCustomExportBtn = document.getElementById('open-custom-export-btn');
const customExportModal = document.getElementById('custom-export-modal');
const customExportBackdrop = document.getElementById('custom-export-backdrop');
const closeCustomExportModalBtn = document.getElementById('close-custom-export-modal-btn');
const closeCustomExportModalCancelBtn = document.getElementById('close-custom-export-modal-cancel-btn');
const startCustomExportBtn = document.getElementById('start-custom-export-btn');

const tabBtnRange = document.getElementById('tab-btn-range');
const tabBtnManual = document.getElementById('tab-btn-manual');
const tabContentRange = document.getElementById('tab-content-range');
const tabContentManual = document.getElementById('tab-content-manual');

const customExportLastNVal = document.getElementById('custom-export-last-n-val');
const customExportFirstNVal = document.getElementById('custom-export-first-n-val');
const customExportRangeStart = document.getElementById('custom-export-range-start');
const customExportRangeEnd = document.getElementById('custom-export-range-end');
const customExportTotalCount = document.getElementById('custom-export-total-count');
const customExportPreviewCount = document.getElementById('custom-export-preview-count');
const customExportSelectedCount = document.getElementById('custom-export-selected-count');

const customExportSearchInput = document.getElementById('custom-export-search-input');
const customExportQuestionsList = document.getElementById('custom-export-questions-list');
const customExportSelectAllBtn = document.getElementById('custom-export-select-all-btn');

async function openCustomExportModal() {
    if (!db || !currentUser) {
        showToast('Özel soru indirmek için önce yönetici girişi yapmalısınız.', 'error');
        return;
    }

    try {
        rebuildQuestionsIndex();
        customExportQuestionsCache = [...questionsIndex];

        const total = customExportQuestionsCache.length;
        customExportTotalCount.textContent = total;

        if (total > 0) {
            customExportLastNVal.value = Math.min(10, total);
            customExportFirstNVal.value = Math.min(10, total);
        }

        selectedCustomQuestionIds.clear();
        renderCustomExportQuestionsList();
        updateCustomExportPreviewCount();

        customExportModal.classList.remove('hidden');
        lucide.createIcons();
    } catch (err) {
        console.error('Custom export modal error:', err);
        showToast('Sorular yüklenirken bir hata oluştu: ' + err.message, 'error');
    }
}

function closeCustomExportModal() {
    customExportModal.classList.add('hidden');
}

function switchCustomExportTab(tab) {
    activeCustomExportTab = tab;
    if (tab === 'range') {
        tabBtnRange.classList.remove('border-transparent', 'text-neutral-400', 'hover:text-neutral-200');
        tabBtnRange.classList.add('border-emerald-500', 'text-emerald-400');

        tabBtnManual.classList.remove('border-emerald-500', 'text-emerald-400');
        tabBtnManual.classList.add('border-transparent', 'text-neutral-400', 'hover:text-neutral-200');

        tabContentRange.classList.remove('hidden');
        tabContentManual.classList.add('hidden');
    } else {
        tabBtnManual.classList.remove('border-transparent', 'text-neutral-400', 'hover:text-neutral-200');
        tabBtnManual.classList.add('border-emerald-500', 'text-emerald-400');

        tabBtnRange.classList.remove('border-emerald-500', 'text-emerald-400');
        tabBtnRange.classList.add('border-transparent', 'text-neutral-400', 'hover:text-neutral-200');

        tabContentManual.classList.remove('hidden');
        tabContentRange.classList.add('hidden');
        if (customExportSearchInput) {
            customExportSearchInput.focus();
        }
    }
    updateCustomExportPreviewCount();
}

function renderCustomExportQuestionsList() {
    const filterText = toTurkishLowerCase(customExportSearchInput ? customExportSearchInput.value : '');

    if (!filterText) {
        customExportQuestionsList.innerHTML = '<div class="text-center py-8 text-xs text-neutral-500">Lütfen aramak istediğiniz kelime veya cevabı yukarıdaki alana yazın.</div>';
        return;
    }

    const filtered = customExportQuestionsCache.filter(q => {
        const questionText = q.normQuestion || '';
        const categoryText = toTurkishLowerCase(q.categoryLabel || q.category || '');
        const answersText = q.normAnswers || '';
        const idText = q.normId || '';

        return questionText.includes(filterText) || categoryText.includes(filterText) || answersText.includes(filterText) || idText.includes(filterText);
    });

    if (filtered.length === 0) {
        customExportQuestionsList.innerHTML = '<div class="text-center py-8 text-xs text-neutral-500">Aramanıza uygun soru ve cevap bulunamadı.</div>';
        return;
    }

    customExportQuestionsList.innerHTML = filtered.map((q, idx) => {
        const isChecked = selectedCustomQuestionIds.has(q.id);
        const questionTitle = q.question || '';

        let answerSummary = [];
        if (q.acceptable_answers && typeof q.acceptable_answers === 'object') {
            answerSummary = Object.keys(q.acceptable_answers);
        }
        const answersStr = answerSummary.join(', ');

        return `
            <label class="flex items-start gap-3 p-2.5 bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-800/80 rounded-xl cursor-pointer transition">
                <input type="checkbox" data-qid="${escapeHtml(q.id)}" class="custom-export-q-check mt-1 text-emerald-500 focus:ring-emerald-500 bg-neutral-950 border-neutral-700 rounded" ${isChecked ? 'checked' : ''}>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2">
                        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">#${idx + 1}</span>
                        ${questionTitle ? `<h4 class="text-xs font-bold text-white truncate">${escapeHtml(questionTitle)}</h4>` : ''}
                        <span class="text-[10px] px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400">${escapeHtml(q.categoryLabel || q.category || 'Kategorisiz')}</span>
                    </div>
                    ${answersStr ? `<p class="text-[10px] text-emerald-400/80 truncate mt-0.5">Cevaplar: ${escapeHtml(answersStr)}</p>` : ''}
                </div>
            </label>
        `;
    }).join('');

    document.querySelectorAll('.custom-export-q-check').forEach(chk => {
        chk.addEventListener('change', (e) => {
            const qid = e.target.getAttribute('data-qid');
            if (e.target.checked) {
                selectedCustomQuestionIds.add(qid);
            } else {
                selectedCustomQuestionIds.delete(qid);
            }
            if (customExportSelectedCount) {
                customExportSelectedCount.textContent = selectedCustomQuestionIds.size;
            }
            updateCustomExportPreviewCount();
        });
    });
}

function updateCustomExportPreviewCount() {
    let count = 0;
    const total = customExportQuestionsCache.length;

    if (activeCustomExportTab === 'range') {
        const mode = document.querySelector('input[name="custom-export-mode"]:checked')?.value || 'last_n';
        if (mode === 'last_n') {
            const val = parseInt(customExportLastNVal.value, 10) || 0;
            count = Math.min(Math.max(0, val), total);
        } else if (mode === 'first_n') {
            const val = parseInt(customExportFirstNVal.value, 10) || 0;
            count = Math.min(Math.max(0, val), total);
        } else if (mode === 'range') {
            const start = parseInt(customExportRangeStart?.value, 10) || 1;
            const end = parseInt(customExportRangeEnd?.value, 10) || total;
            if (start <= end && total > 0) {
                const s = Math.max(1, start);
                const e = Math.min(total, end);
                count = Math.max(0, e - s + 1);
            } else {
                count = 0;
            }
        }
    } else {
        count = selectedCustomQuestionIds.size;
    }

    customExportPreviewCount.textContent = count;
}

async function startCustomExport() {
    if (!db) {
        showToast('Firebase bağlantısı yok.', 'error');
        return;
    }

    const total = customExportQuestionsCache.length;
    if (total === 0) {
        showToast('İndirilecek soru bulunmuyor.', 'warning');
        return;
    }

    let questionsToExport = [];

    if (activeCustomExportTab === 'range') {
        const mode = document.querySelector('input[name="custom-export-mode"]:checked')?.value || 'last_n';
        if (mode === 'last_n') {
            const n = Math.min(Math.max(1, parseInt(customExportLastNVal.value, 10) || 1), total);
            questionsToExport = customExportQuestionsCache.slice(-n);
        } else if (mode === 'first_n') {
            const n = Math.min(Math.max(1, parseInt(customExportFirstNVal.value, 10) || 1), total);
            questionsToExport = customExportQuestionsCache.slice(0, n);
        } else if (mode === 'range') {
            let start = Math.max(1, parseInt(customExportRangeStart.value, 10) || 1);
            let end = Math.min(total, parseInt(customExportRangeEnd.value, 10) || total);
            if (start > end) {
                showToast('Başlangıç sırası bitiş sırasından büyük olamaz.', 'error');
                return;
            }
            questionsToExport = customExportQuestionsCache.slice(start - 1, end);
        }
    } else {
        if (selectedCustomQuestionIds.size === 0) {
            showToast('Lütfen indirilecek en az bir soru seçin.', 'warning');
            return;
        }
        questionsToExport = customExportQuestionsCache.filter(q => selectedCustomQuestionIds.has(q.id));
    }

    if (questionsToExport.length === 0) {
        showToast('Seçilen kriterlere uygun soru bulunamadı.', 'warning');
        return;
    }

    try {
        const categoriesSnapshot = await get(ref(db, 'cms_categories'));
        const categoriesData = categoriesSnapshot.exists() ? categoriesSnapshot.val() : [];

        const questionsPoolObj = {};
        questionsToExport.forEach(q => {
            if (!questionsPoolObj[q.category]) {
                questionsPoolObj[q.category] = {};
            }
            questionsPoolObj[q.category][q.id] = {
                question: q.question,
                acceptable_answers: q.acceptable_answers
            };
        });

        const backup = {
            app: 'KelimeVS CMS',
            export_type: 'custom_selection',
            version: '1.0',
            exported_at: new Date().toISOString(),
            count: questionsToExport.length,
            questions_pool: questionsPoolObj,
            cms_categories: categoriesData
        };

        const json = JSON.stringify(backup, null, 2);
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const datestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
        const filename = `kelimevs_ozel_sorular_${questionsToExport.length}_adet_${datestamp}.json`;

        if ('showSaveFilePicker' in window) {
            try {
                const handle = await window.showSaveFilePicker({
                    suggestedName: filename,
                    types: [{
                        description: 'JSON Dosyası',
                        accept: { 'application/json': ['.json'] }
                    }]
                });
                const writable = await handle.createWritable();
                await writable.write(json);
                await writable.close();
                showToast(`"${filename}" (${questionsToExport.length} soru) kaydedildi.`, 'success');
                closeCustomExportModal();
            } catch (err) {
                if (err.name === 'AbortError') return;
                throw err;
            }
        } else {
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            showToast(`"${filename}" (${questionsToExport.length} soru) indirmesi başlatıldı.`, 'info');
            closeCustomExportModal();
        }
    } catch (err) {
        console.error('Custom export download error:', err);
        showToast('Özel indirme sırasında bir hata oluştu: ' + err.message, 'error');
    }
}

function triggerAutoBackup(questions, categories) {
    try {
        const backup = {
            app: 'KelimeVS CMS',
            version: '1.0',
            exported_at: new Date().toISOString(),
            backup_type: 'auto_pre_import',
            questions_pool: questions || {},
            cms_categories: categories || []
        };

        const json = JSON.stringify(backup, null, 2);
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const datestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
        const filename = `kelimevs_otomatik_yedek_${datestamp}.json`;

        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Mevcut havuzun güvenlik yedeği indirildi: "${filename}"`, 'info');
    } catch (e) {
        console.error('Auto backup error:', e);
    }
}

async function importBackupData(file) {
    if (!db || !currentUser) {
        showToast('Firebase bağlantısı yok veya yönetici girişi yapılmamış. Önce giriş yapın.', 'error');
        return;
    }

    if (!file || file.size === 0) {
        showToast('Seçilen dosya boş veya geçersiz.', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        const text = (e.target.result || '').trim();

        if (!text) {
            showToast('Dosya içeriği boş.', 'error');
            return;
        }

        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch {
            showToast('Geçersiz JSON formatı. Lütfen geçerli bir yedek dosyası seçin.', 'error');
            return;
        }

        let questionsPool = null;
        let categoriesData = null;

        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            if (parsed.questions_pool && typeof parsed.questions_pool === 'object') {
                questionsPool = parsed.questions_pool;
                categoriesData = Array.isArray(parsed.cms_categories) ? parsed.cms_categories : null;
            } else {
                questionsPool = parsed;
            }
        }

        if (!questionsPool || typeof questionsPool !== 'object') {
            showToast('Bu dosya KelimeVS soru şemasına uygun değil. Lütfen geçerli bir yedek dosyası seçin.', 'error');
            return;
        }

        // Normalize questionsPool structure: recursively find all valid question objects
        const normalizedImportPool = {};

        function extractQuestions(obj, categoryHint = 'genel_kultur') {
            if (!obj || typeof obj !== 'object') return;

            for (const key in obj) {
                const val = obj[key];
                if (!val || typeof val !== 'object') continue;

                // Check if val is a question object
                if ('question' in val || 'acceptable_answers' in val || 'answers' in val) {
                    const catId = val.category || categoryHint;
                    if (!normalizedImportPool[catId]) normalizedImportPool[catId] = {};

                    // Ensure question ID is preserved (key or val.id)
                    const qId = val.id || key;
                    const { category, id, ...cleanQ } = val;
                    normalizedImportPool[catId][qId] = cleanQ;
                } else {
                    // Otherwise it's a category container object
                    extractQuestions(val, key);
                }
            }
        }

        extractQuestions(questionsPool);

        const questionCount = Object.values(normalizedImportPool).reduce((sum, catObj) => sum + Object.keys(catObj).length, 0);

        if (questionCount === 0) {
            showToast('İçe aktarılacak geçerli soru bulunamadı.', 'warning');
            return;
        }

        const validation = validateQuestionPool(normalizedImportPool);

        if (!validation.valid) {
            const errorHtml = `
            <div class="space-y-3 text-left">
                <div class="flex items-center justify-between p-3 bg-red-950/30 border border-red-900/50 rounded-xl">
                    <span class="text-xs font-bold text-red-300">Doğrulama Hatası — İçe Aktarım Engellendi</span>
                    <span class="px-2 py-0.5 bg-red-950/60 text-red-300 border border-red-900/50 rounded font-mono font-bold text-xs">${validation.errors.length} hata</span>
                </div>
                <div class="max-h-64 overflow-y-auto space-y-1.5 border border-neutral-800 rounded-xl p-2 bg-black/70">
                    ${validation.errors.map((err, idx) => `
                        <div class="p-2 bg-neutral-900 border border-red-900/30 rounded-lg space-y-0.5">
                            <div class="flex items-center justify-between text-[10px] text-neutral-400">
                                <span class="text-red-400 font-bold">${idx + 1}. [${escapeHtml(err.category)}]${err.key ? ` · Anahtar: ${escapeHtml(err.key)}` : ''}</span>
                                <span class="font-mono text-neutral-500">${escapeHtml(err.questionId)}</span>
                            </div>
                            <div class="text-xs text-neutral-200">${escapeHtml(err.message)}</div>
                        </div>
                    `).join('')}
                </div>
                <p class="text-xs text-neutral-400">Veritabanına hiçbir değişiklik yazılmadı. Lütfen yukarıdaki hataları düzeltip tekrar deneyin.</p>
            </div>`;
            await appAlert(errorHtml, true, true);
            return;
        }

        const validatedImportPool = validation.fixedPool;

        const countTotalAnswerKeys = (pool) => {
            if (!pool || typeof pool !== 'object') return 0;
            let total = 0;
            for (const catObj of Object.values(pool)) {
                if (!catObj || typeof catObj !== 'object') continue;
                for (const q of Object.values(catObj)) {
                    if (q && q.acceptable_answers && typeof q.acceptable_answers === 'object' && !Array.isArray(q.acceptable_answers)) {
                        total += Object.keys(q.acceptable_answers).length;
                    }
                }
            }
            return total;
        };

        try {
            // Fetch existing data to perform merge
            const currentQuestionsSnapshot = await get(ref(db, 'questions_pool'));
            const currentQuestionsData = currentQuestionsSnapshot.exists() ? currentQuestionsSnapshot.val() : {};
            const currentCategoriesSnapshot = await get(ref(db, 'cms_categories'));
            const currentCategoriesData = currentCategoriesSnapshot.exists() ? currentCategoriesSnapshot.val() : loadCategories();

            const isOverwriteMode = Boolean(importOverwriteCheckbox && importOverwriteCheckbox.checked);
            const mergedQuestionsPool = JSON.parse(JSON.stringify(currentQuestionsData));
            let overwriteCount = 0;
            let newCount = 0;
            const overwrittenQuestions = [];

            if (isOverwriteMode) {
                // Kutu AÇIKKEN: Aynı kategori + aynı ID varsa üzerine yaz (tamamen değiştir), yoksa yeni ekle
                for (const categoryId in validatedImportPool) {
                    if (!mergedQuestionsPool[categoryId]) {
                        mergedQuestionsPool[categoryId] = {};
                    }

                    const existingCategoryQuestions = mergedQuestionsPool[categoryId];

                    for (const qId in validatedImportPool[categoryId]) {
                        const importedQ = validatedImportPool[categoryId][qId];

                        if (qId in existingCategoryQuestions) {
                            overwriteCount++;
                            overwrittenQuestions.push({
                                id: qId,
                                category: categoryId,
                                question: importedQ.question || '(Soru metni yok)'
                            });
                            existingCategoryQuestions[qId] = importedQ;
                        } else {
                            newCount++;
                            existingCategoryQuestions[qId] = importedQ;
                        }
                    }
                }
            } else {
                // Kutu KAPALIYKEN: Çakışan ID için yeni benzersiz ID üretip ekler
                for (const categoryId in validatedImportPool) {
                    if (!mergedQuestionsPool[categoryId]) {
                        mergedQuestionsPool[categoryId] = {};
                    }

                    const existingCategoryQuestions = mergedQuestionsPool[categoryId];

                    for (const qId in validatedImportPool[categoryId]) {
                        const importedQ = validatedImportPool[categoryId][qId];
                        let targetQId = qId;

                        if (targetQId in existingCategoryQuestions) {
                            targetQId = `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
                        }

                        newCount++;
                        existingCategoryQuestions[targetQId] = importedQ;
                    }
                }
            }

            const oldTotalKeys = countTotalAnswerKeys(currentQuestionsData);
            const newTotalKeys = countTotalAnswerKeys(mergedQuestionsPool);
            const warningCount = validation.warnings.length;
            const previewList = overwrittenQuestions.slice(0, 10);

            const confirmMessageHtml = `
            <div class="space-y-3 text-left">
                <div class="p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-1.5">
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-neutral-400">Eklenecek soru sayısı:</span>
                        <span class="px-2 py-0.5 bg-emerald-950/50 text-emerald-300 border border-emerald-900/50 rounded font-mono font-bold text-xs">${newCount}</span>
                    </div>
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-neutral-400">Üzerine yazılacak soru sayısı:</span>
                        <span class="px-2 py-0.5 bg-amber-950/50 text-amber-300 border border-amber-900/50 rounded font-mono font-bold text-xs">${overwriteCount}</span>
                    </div>
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-neutral-400">Toplam cevap anahtarı değişimi:</span>
                        <span class="px-2 py-0.5 bg-neutral-900 text-neutral-200 border border-neutral-700 rounded font-mono font-bold text-xs">${oldTotalKeys} &rarr; ${newTotalKeys}</span>
                    </div>
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-neutral-400">Uyarı sayısı:</span>
                        <span class="px-2 py-0.5 ${warningCount > 0 ? 'bg-amber-950/50 text-amber-300 border-amber-900/50' : 'bg-neutral-900 text-neutral-400 border-neutral-800'} border rounded font-mono font-bold text-xs">${warningCount}</span>
                    </div>
                </div>

                ${overwriteCount > 0 ? `
                <div class="space-y-1.5">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                        <span>Üzerine Yazılacaklar (İlk ${previewList.length}):</span>
                        ${overwriteCount > 10 ? `<span class="text-neutral-500 font-normal">Toplam ${overwriteCount} sorudan</span>` : ''}
                    </div>
                    <div class="max-h-36 overflow-y-auto space-y-1.5 border border-neutral-800 rounded-xl p-2 bg-black/70">
                        ${previewList.map((item, idx) => `
                            <div class="p-2 bg-neutral-900 border border-neutral-800 rounded-lg">
                                <div class="flex items-center justify-between text-[10px] text-neutral-400 mb-0.5">
                                    <span class="text-emerald-400 font-bold">${idx + 1}. [${escapeHtml(item.category)}]</span>
                                    <span class="font-mono text-neutral-500">${escapeHtml(item.id)}</span>
                                </div>
                                <div class="text-xs text-neutral-200 font-sans line-clamp-2">${escapeHtml(item.question)}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>` : ''}

                ${warningCount > 0 ? `
                <div class="space-y-1.5">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center justify-between">
                        <span>Uyarılar & Otomatik Düzeltmeler (${warningCount}):</span>
                    </div>
                    <div class="max-h-36 overflow-y-auto space-y-1.5 border border-amber-900/40 rounded-xl p-2 bg-black/70">
                        ${validation.warnings.map((w, idx) => `
                            <div class="p-2 bg-neutral-900 border border-amber-900/30 rounded-lg space-y-0.5">
                                <div class="flex items-center justify-between text-[10px] text-neutral-400">
                                    <span class="text-amber-400 font-bold">${idx + 1}. [${escapeHtml(w.category)}]${w.key ? ` · ${escapeHtml(w.key)}` : ''}</span>
                                    <span class="font-mono text-neutral-500">${escapeHtml(w.questionId)}</span>
                                </div>
                                <div class="text-xs text-neutral-300">${escapeHtml(w.message)}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>` : ''}

                <p class="text-xs text-neutral-400 leading-relaxed border-t border-neutral-800 pt-2">
                    <span class="text-emerald-400 font-semibold">Güvenlik:</span> Değişiklikler uygulanmadan önce mevcut havuzun tam yedeği otomatik olarak indirilecektir. Devam etmek istiyor musunuz?
                </p>
            </div>`;

            const confirmed = await appConfirm(confirmMessageHtml, true, true);
            if (!confirmed) return;

            // Uygulamadan önce mevcut havuzun tam yedeğini otomatik olarak indir (geri dönülebilmesi için)
            triggerAutoBackup(currentQuestionsData, currentCategoriesData);

            await set(ref(db, 'questions_pool'), mergedQuestionsPool);

            // Update local state immediately
            questionsData = mergedQuestionsPool;
            rebuildQuestionsIndex();
            renderQuestionList();

            if (categoriesData && categoriesData.length > 0) {
                const currentCats = loadCategories();
                const existingValues = new Set(currentCats.map(c => c.value));
                const mergedCategories = [...currentCats];

                categoriesData.forEach(c => {
                    if (c && c.value && !existingValues.has(c.value)) {
                        existingValues.add(c.value);
                        mergedCategories.push(c);
                    }
                });

                saveCategories(mergedCategories);
                populateCategoryDropdowns();
                if (categoryManageList && !categoryManageList.classList.contains('hidden')) {
                    renderCategoryManageList();
                }
            }

            // Toplu işlem sonunda TEK sefer içerik sürümünü artır
            await bumpContentVersion(true);

            if (isOverwriteMode) {
                showToast(`${overwriteCount} soru üzerine yazıldı, ${newCount} yeni soru başarıyla eklendi.`, 'success');
            } else {
                showToast(`${questionCount} soru var olan soruların üzerine başarıyla eklendi.`, 'success');
            }
        } catch (err) {
            console.error('Import error:', err);
            showToast('İçe aktarma sırasında bir hata oluştu: ' + err.message, 'error');
        }
    };

    reader.onerror = () => {
        showToast('Dosya okunurken bir hata oluştu.', 'error');
    };

    reader.readAsText(file);
}

function openViewAllModal() {
    if (viewAllSearchQuestionInput) viewAllSearchQuestionInput.value = '';
    if (viewAllSearchAnswerInput) viewAllSearchAnswerInput.value = '';
    if (viewAllFilterCategory) viewAllFilterCategory.value = 'all';

    viewAllModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    requestAnimationFrame(() => {
        viewAllCard.classList.remove('scale-95', 'opacity-0');
        viewAllCard.classList.add('scale-100', 'opacity-100');
    });
    renderViewAllQuestionList();
}

function closeViewAllModal(immediate = false) {
    viewAllCard.classList.remove('scale-100', 'opacity-100');
    viewAllCard.classList.add('scale-95', 'opacity-0');
    document.body.classList.remove('overflow-hidden');
    if (immediate) {
        viewAllModal.classList.add('hidden');
        if (viewAllListContainer) viewAllListContainer.innerHTML = '';
    } else {
        setTimeout(() => {
            viewAllModal.classList.add('hidden');
            if (viewAllListContainer) viewAllListContainer.innerHTML = '';
        }, 200);
    }
}

function renderObjectionsList() {
    if (!objectionsListContainer) return;

    const typeFilter = objectionsTypeFilter ? objectionsTypeFilter.value : 'all';
    const sortBy = objectionsSortSelect ? objectionsSortSelect.value : 'most_reported';

    const items = processObjectionsGroups(objectionsRawGroups, {
        questionsIndex,
        typeFilter,
        sortBy
    });

    if (objectionsCountSpan) {
        objectionsCountSpan.textContent = `${items.length} soru`;
    }

    objectionsListContainer.innerHTML = renderObjectionsContentHTML({
        loading: objectionsLoading,
        error: objectionsError,
        items,
        hasFetched: objectionsHasFetched,
        confirmTarget: objectionsConfirmTarget,
        deletingTarget: objectionsDeletingTarget
    }, escapeHtml);

    if (window.lucide) lucide.createIcons();
}

function syncAdminAuthUI() {
    const token = getToken();
    const authed = Boolean(token);
    const remembered = isRemembered();

    if (objectionsTokenInput && !objectionsTokenInput.value && token) {
        objectionsTokenInput.value = token;
    }
    if (reportsTokenInput && !reportsTokenInput.value && token) {
        reportsTokenInput.value = token;
    }
    if (!authed) {
        if (objectionsTokenInput) objectionsTokenInput.value = '';
        if (reportsTokenInput) reportsTokenInput.value = '';
    }
    if (objectionsRememberCheckbox) objectionsRememberCheckbox.checked = remembered;
    if (reportsRememberCheckbox) reportsRememberCheckbox.checked = remembered;

    if (objectionsLogoutBtn) objectionsLogoutBtn.classList.toggle('hidden', !authed);
    if (reportsLogoutBtn) reportsLogoutBtn.classList.toggle('hidden', !authed);
}

function saveAdminTokenFromInput(inputEl, rememberCheckboxEl) {
    const raw = inputEl ? inputEl.value.trim() : '';
    if (!raw) return getToken();
    const remember = Boolean(rememberCheckboxEl && rememberCheckboxEl.checked);
    setToken(raw, remember);
    if (objectionsTokenInput) objectionsTokenInput.value = raw;
    if (reportsTokenInput) reportsTokenInput.value = raw;
    syncAdminAuthUI();
    return raw;
}

function handleAdminSessionCleared(showInvalidError = false) {
    clearToken();
    objectionsRawGroups = [];
    objectionsHasFetched = false;
    objectionsLoading = false;
    objectionsConfirmTarget = null;
    objectionsDeletingTarget = null;
    objectionsError = showInvalidError ? 'Token geçersiz' : '';

    reportsRawList = [];
    reportsTotalCount = 0;
    reportsHasFetched = false;
    reportsLoading = false;
    reportsConfirmAction = null;
    reportsBusyUid = null;
    reportsError = showInvalidError ? 'Token geçersiz' : '';

    syncAdminAuthUI();

    if (objectionsModal && !objectionsModal.classList.contains('hidden')) {
        renderObjectionsList();
    }
    if (reportsModal && !reportsModal.classList.contains('hidden')) {
        renderUserReportsList();
    }
}

async function loadObjections() {
    if (!currentUser) {
        showToast('Geri bildirimleri görüntülemek için önce yönetici girişi yapmalısınız.', 'error');
        return;
    }

    if (objectionsTokenInput && objectionsTokenInput.value.trim()) {
        saveAdminTokenFromInput(objectionsTokenInput, objectionsRememberCheckbox);
    }

    const limit = objectionsLimitSelect ? objectionsLimitSelect.value : 50;
    const typeFilter = objectionsTypeFilter ? objectionsTypeFilter.value : 'all';

    objectionsLoading = true;
    objectionsError = '';
    renderObjectionsList();

    const result = await fetchObjections({
        limit,
        type: typeFilter
    });

    objectionsLoading = false;

    if (result.unauthorized || result.status === 401 || result.status === 403) {
        handleAdminSessionCleared(true);
        return;
    }

    objectionsHasFetched = true;

    if (!result.ok) {
        objectionsError = result.error || 'Geri bildirimler alınamadı.';
        objectionsRawGroups = [];
    } else {
        objectionsError = '';
        objectionsRawGroups = result.groups;
    }

    syncAdminAuthUI();
    renderObjectionsList();
}

function openObjectionsModal() {
    if (!currentUser) {
        showToast('Geri bildirimleri görüntülemek için önce yönetici girişi yapmalısınız.', 'error');
        return;
    }
    if (!objectionsModal || !objectionsCard) return;

    syncAdminAuthUI();

    objectionsModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    requestAnimationFrame(() => {
        objectionsCard.classList.remove('scale-95', 'opacity-0');
        objectionsCard.classList.add('scale-100', 'opacity-100');
    });

    if (isAuthed() && !objectionsHasFetched) {
        loadObjections();
    } else {
        renderObjectionsList();
    }
}

function closeObjectionsModal(immediate = false) {
    if (!objectionsModal || !objectionsCard) return;
    objectionsConfirmTarget = null;
    objectionsDeletingTarget = null;
    objectionsCard.classList.remove('scale-100', 'opacity-100');
    objectionsCard.classList.add('scale-95', 'opacity-0');
    document.body.classList.remove('overflow-hidden');
    if (immediate) {
        objectionsModal.classList.add('hidden');
        if (objectionsListContainer) objectionsListContainer.innerHTML = '';
    } else {
        setTimeout(() => {
            objectionsModal.classList.add('hidden');
            if (objectionsListContainer) objectionsListContainer.innerHTML = '';
        }, 200);
    }
}

function renderUserReportsList() {
    if (!reportsListContainer) return;

    const reasonFilter = reportsReasonFilter ? reportsReasonFilter.value : 'all';

    if (reportsCountSpan) {
        const countText = reportsHasFetched ? reportsTotalCount : 0;
        reportsCountSpan.textContent = `${countText} kullanıcı`;
    }

    reportsListContainer.innerHTML = renderUserReportsContentHTML({
        loading: reportsLoading,
        error: reportsError,
        reports: reportsRawList,
        hasFetched: reportsHasFetched,
        reasonFilter,
        confirmAction: reportsConfirmAction,
        busyUid: reportsBusyUid
    }, escapeHtml);

    if (window.lucide) lucide.createIcons();
}

async function loadUserReports() {
    if (!currentUser) {
        showToast('Şikayetleri görüntülemek için önce yönetici girişi yapmalısınız.', 'error');
        return;
    }

    if (reportsTokenInput && reportsTokenInput.value.trim()) {
        saveAdminTokenFromInput(reportsTokenInput, reportsRememberCheckbox);
    }

    const limit = reportsLimitSelect ? reportsLimitSelect.value : 50;
    const reason = reportsReasonFilter ? reportsReasonFilter.value : 'all';
    const blocked = reportsBlockedFilter ? reportsBlockedFilter.value : 'all';

    reportsLoading = true;
    reportsError = '';
    renderUserReportsList();

    const result = await fetchUserReports({
        limit,
        reason,
        blocked
    });

    reportsLoading = false;

    if (result.unauthorized || result.status === 401 || result.status === 403) {
        handleAdminSessionCleared(true);
        return;
    }

    reportsHasFetched = true;

    if (!result.ok) {
        reportsError = result.error || 'İşlem yapılamadı, tekrar dene';
        reportsRawList = [];
        reportsTotalCount = 0;
    } else {
        reportsError = '';
        reportsRawList = result.reports;
        reportsTotalCount = result.total;
    }

    syncAdminAuthUI();
    renderUserReportsList();
}

function openReportsModal() {
    if (!currentUser) {
        showToast('Şikayetleri görüntülemek için önce yönetici girişi yapmalısınız.', 'error');
        return;
    }
    if (!reportsModal || !reportsCard) return;

    syncAdminAuthUI();

    reportsModal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    requestAnimationFrame(() => {
        reportsCard.classList.remove('scale-95', 'opacity-0');
        reportsCard.classList.add('scale-100', 'opacity-100');
    });

    if (isAuthed() && !reportsHasFetched) {
        loadUserReports();
    } else {
        renderUserReportsList();
    }
}

function closeReportsModal(immediate = false) {
    if (!reportsModal || !reportsCard) return;
    reportsConfirmAction = null;
    reportsBusyUid = null;
    reportsCard.classList.remove('scale-100', 'opacity-100');
    reportsCard.classList.add('scale-95', 'opacity-0');
    document.body.classList.remove('overflow-hidden');
    if (immediate) {
        reportsModal.classList.add('hidden');
        if (reportsListContainer) reportsListContainer.innerHTML = '';
    } else {
        setTimeout(() => {
            reportsModal.classList.add('hidden');
            if (reportsListContainer) reportsListContainer.innerHTML = '';
        }, 200);
    }
}

function renderViewAllQuestionList() {
    setupListEventDelegation();
    const questionSearchQuery = viewAllSearchQuestionInput ? toTurkishLowerCase(viewAllSearchQuestionInput.value) : '';
    const answerSearchQuery = viewAllSearchAnswerInput ? toTurkishLowerCase(viewAllSearchAnswerInput.value) : '';
    const categoryFilter = viewAllFilterCategory ? viewAllFilterCategory.value : 'all';

    const filtered = questionsIndex.filter(item => {
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (questionSearchQuery && !item.normQuestion.includes(questionSearchQuery)) return false;
        if (answerSearchQuery && !item.normAnswers.includes(answerSearchQuery)) return false;
        return true;
    });

    if (viewAllCountSpan) {
        viewAllCountSpan.textContent = `${filtered.length} soru`;
    }

    if (!viewAllListContainer) return;

    if (filtered.length === 0) {
        viewAllListContainer.innerHTML = `
            <div class="col-span-full text-center py-20 text-neutral-500 text-sm">
                <i data-lucide="clipboard-list" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
                Arama kriterlerine uygun soru bulunamadı.
            </div>
        `;
        lucide.createIcons();
        return;
    }

    viewAllListContainer.innerHTML = filtered.map(generateQuestionCardHTML).join('');
    lucide.createIcons();
}

const appModal = document.getElementById('app-modal');
const modalCard = document.getElementById('modal-card');
const modalMessage = document.getElementById('modal-message');
const modalInput = document.getElementById('modal-input');
const modalConfirmBtn = document.getElementById('modal-confirm-btn');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalBackdrop = document.getElementById('modal-backdrop');

function showModal() {
    appModal.classList.remove('hidden');
    requestAnimationFrame(() => {
        modalCard.classList.remove('scale-95', 'opacity-0');
        modalCard.classList.add('scale-100', 'opacity-100');
    });
}

function hideModal() {
    modalCard.classList.remove('scale-100', 'opacity-100');
    modalCard.classList.add('scale-95', 'opacity-0');
    setTimeout(() => {
        appModal.classList.add('hidden');
        modalInput.classList.add('hidden');
        modalInput.value = '';
    }, 200);
}

function appConfirm(message, isHtml = false, isLarge = false) {
    return new Promise((resolve) => {
        if (isHtml) {
            modalMessage.innerHTML = message;
        } else {
            modalMessage.textContent = message;
        }
        if (isLarge) {
            modalCard.classList.remove('max-w-sm');
            modalCard.classList.add('max-w-lg');
        }
        modalInput.classList.add('hidden');
        modalConfirmBtn.textContent = 'Onayla';
        showModal();

        const cleanup = () => {
            modalConfirmBtn.onclick = null;
            modalCancelBtn.onclick = null;
            modalBackdrop.onclick = null;
            if (isLarge) {
                modalCard.classList.remove('max-w-lg');
                modalCard.classList.add('max-w-sm');
            }
            hideModal();
        };

        modalConfirmBtn.onclick = () => { cleanup(); resolve(true); };
        modalCancelBtn.onclick = () => { cleanup(); resolve(false); };
        modalBackdrop.onclick = () => { cleanup(); resolve(false); };
    });
}

function appAlert(message, isHtml = false, isLarge = false) {
    return new Promise((resolve) => {
        if (isHtml) {
            modalMessage.innerHTML = message;
        } else {
            modalMessage.textContent = message;
        }
        if (isLarge) {
            modalCard.classList.remove('max-w-sm');
            modalCard.classList.add('max-w-lg');
        }
        modalInput.classList.add('hidden');
        modalCancelBtn.classList.add('hidden');
        modalConfirmBtn.textContent = 'Kapat';
        showModal();

        const cleanup = () => {
            modalConfirmBtn.onclick = null;
            modalBackdrop.onclick = null;
            modalCancelBtn.classList.remove('hidden');
            if (isLarge) {
                modalCard.classList.remove('max-w-lg');
                modalCard.classList.add('max-w-sm');
            }
            hideModal();
        };

        modalConfirmBtn.onclick = () => { cleanup(); resolve(); };
        modalBackdrop.onclick = () => { cleanup(); resolve(); };
    });
}

function appPrompt(message, defaultValue = '') {
    return new Promise((resolve) => {
        modalMessage.textContent = message;
        modalInput.classList.remove('hidden');
        modalInput.value = defaultValue;
        modalConfirmBtn.textContent = 'Kaydet';
        showModal();
        setTimeout(() => modalInput.focus(), 100);

        const cleanup = () => {
            modalConfirmBtn.onclick = null;
            modalCancelBtn.onclick = null;
            modalBackdrop.onclick = null;
            modalInput.onkeydown = null;
            hideModal();
        };

        modalConfirmBtn.onclick = () => { const v = modalInput.value; cleanup(); resolve(v); };
        modalCancelBtn.onclick = () => { cleanup(); resolve(null); };
        modalBackdrop.onclick = () => { cleanup(); resolve(null); };
        modalInput.onkeydown = (e) => {
            if (e.key === 'Enter') { e.preventDefault(); const v = modalInput.value; cleanup(); resolve(v); }
            if (e.key === 'Escape') { cleanup(); resolve(null); }
        };
    });
}

function loadConfigFromStorage() {
    const saved = localStorage.getItem('firebase_cms_config');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            document.getElementById('cfg-apiKey').value = parsed.apiKey || '';
            document.getElementById('cfg-authDomain').value = parsed.authDomain || '';
            document.getElementById('cfg-databaseURL').value = parsed.databaseURL || '';
            document.getElementById('cfg-projectId').value = parsed.projectId || '';
            document.getElementById('cfg-storageBucket').value = parsed.storageBucket || '';
            document.getElementById('cfg-appId').value = parsed.appId || '';
            return parsed;
        } catch (e) {
            console.error("Storage config parse error", e);
        }
    }
    return null;
}

function updateConnectionBadge(status, message = '') {
    if (status === 'logged_in' || (status === true && currentUser)) {
        isFirebaseConnected = true;
        dbStatusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-950/40 text-emerald-300 border border-emerald-800/60";
        dbStatusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Bağlı`;
        if (message) showToast(message, 'success');
    } else if (status === 'logged_out' || (status === true && !currentUser)) {
        isFirebaseConnected = false;
        dbStatusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-950/40 text-amber-300 border border-amber-800/60";
        dbStatusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500"></span> Giriş Yapılmadı`;
        if (message) showToast(message, 'warning');
    } else {
        isFirebaseConnected = false;
        dbStatusBadge.className = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-neutral-900 text-neutral-400 border border-neutral-800";
        dbStatusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-500"></span> Bağlantı Yok`;
        if (message) showToast(message, 'error');
    }
}

function updateAuthUI(user) {
    if (user) {
        if (authLoggedOutBox) authLoggedOutBox.classList.add('hidden');
        if (authLoggedInBox) authLoggedInBox.classList.remove('hidden');
        if (authCurrentUserEmail) authCurrentUserEmail.textContent = user.email || 'Bilinmiyor';

        if (authHeaderSection) {
            authHeaderSection.classList.remove('hidden');
            authHeaderSection.classList.add('flex');
        }
    } else {
        if (authLoggedOutBox) authLoggedOutBox.classList.remove('hidden');
        if (authLoggedInBox) authLoggedInBox.classList.add('hidden');
        if (authHeaderSection) {
            authHeaderSection.classList.add('hidden');
            authHeaderSection.classList.remove('flex');
        }
        if (authPasswordInput) authPasswordInput.value = '';
        handleAdminSessionCleared(false);
    }
    if (window.lucide) lucide.createIcons();
}

function cleanupDatabaseListeners() {
    if (typeof questionsListener === 'function') {
        try { questionsListener(); } catch (e) { }
        questionsListener = null;
    }
    if (typeof categoriesListener === 'function') {
        try { categoriesListener(); } catch (e) { }
        categoriesListener = null;
    }
}

async function loginUser(email, password) {
    if (!auth) {
        showToast("Önce Firebase yapılandırmasını kaydedin.", "error");
        return;
    }
    if (!email || !password) {
        showToast("Lütfen e-posta ve parola giriniz.", "error");
        return;
    }

    if (authLoginBtn) {
        authLoginBtn.disabled = true;
    }
    if (authLoginBtnText) {
        authLoginBtnText.textContent = "Giriş Yapılıyor...";
    }

    try {
        await signInWithEmailAndPassword(auth, email, password);
        showToast("Yönetici girişi başarılı!", "success");
        if (authPasswordInput) authPasswordInput.value = '';
        handleAdminSessionCleared(false);
        if (configPanel && !configPanel.classList.contains('hidden')) {
            configPanel.classList.add('hidden');
        }
    } catch (err) {
        console.error("Login failure:", err);
        let msg = "Giriş başarısız oldu: " + err.message;
        if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
            msg = "E-posta veya parola hatalı.";
        } else if (err.code === 'auth/user-not-found') {
            msg = "Bu e-posta adresiyle kayıtlı kullanıcı bulunamadı.";
        } else if (err.code === 'auth/invalid-email') {
            msg = "Geçersiz e-posta adresi formatı.";
        } else if (err.code === 'auth/too-many-requests') {
            msg = "Çok fazla başarısız deneme yapıldı. Lütfen biraz bekleyin.";
        } else if (err.code === 'auth/network-request-failed') {
            msg = "Ağ bağlantı hatası. İnternetinizi kontrol edin.";
        }
        showToast(msg, "error");
    } finally {
        if (authLoginBtn) authLoginBtn.disabled = false;
        if (authLoginBtnText) authLoginBtnText.textContent = "Giriş Yap";
    }
}

async function logoutUser() {
    if (!auth) return;
    const confirmed = await appConfirm("Oturumu kapatmak istediğinize emin misiniz?");
    if (!confirmed) return;

    try {
        await signOut(auth);
        showToast("Oturum kapatıldı.", "info");
    } catch (err) {
        console.error("Logout failure:", err);
        showToast("Çıkış yapılırken bir hata oluştu: " + err.message, "error");
    }
}

async function setupFirebase(config) {
    if (!config || !config.databaseURL || !config.apiKey) {
        updateConnectionBadge(false);
        return false;
    }

    try {
        cleanupDatabaseListeners();
        if (typeof authUnsubscribe === 'function') {
            try { authUnsubscribe(); } catch (e) { }
            authUnsubscribe = null;
        }

        try {
            const currentApp = getApp();
            await deleteApp(currentApp);
        } catch (e) { }

        firebaseApp = initializeApp(config);
        db = getDatabase(firebaseApp);
        auth = getAuth(firebaseApp);

        try {
            await setPersistence(auth, browserLocalPersistence);
        } catch (pErr) {
            console.warn("Auth persistence error:", pErr);
        }

        authUnsubscribe = onAuthStateChanged(auth, (user) => {
            currentUser = user;
            updateAuthUI(user);

            if (user) {
                updateConnectionBadge('logged_in');
                listenToQuestions();
                listenToCategories();
            } else {
                cleanupDatabaseListeners();
                questionsData = {};
                questionsIndex = [];
                renderQuestionList();
                updateConnectionBadge('logged_out');
            }
        });

        return true;
    } catch (err) {
        console.error("Firebase startup failure", err);
        updateConnectionBadge(false, "Firebase bağlantısı başarısız oldu: " + err.message);
        return false;
    }
}

function listenToQuestions() {
    if (!db || !currentUser) return;

    if (typeof questionsListener === 'function') {
        try { questionsListener(); } catch (e) { }
    }

    const dbRef = ref(db, 'questions_pool');

    try {
        questionsListener = onValue(dbRef, (snapshot) => {
            if (snapshot.exists()) {
                questionsData = snapshot.val();
                rebuildQuestionsIndex();
            } else {
                questionsData = {};
                rebuildQuestionsIndex();
            }
            renderQuestionList();
        }, (error) => {
            console.error("Firebase read error:", error);
            showToast("Soru listesi yüklenemedi: " + error.message, "error");
        });
    } catch (err) {
        console.error("Error setting up listener:", err);
    }
}

function listenToCategories() {
    if (!db || !currentUser) return;

    if (typeof categoriesListener === 'function') {
        try { categoriesListener(); } catch (e) { }
    }

    const catRef = ref(db, 'cms_categories');

    try {
        categoriesListener = onValue(catRef, (snapshot) => {
            if (snapshot.exists()) {
                const firebaseCats = snapshot.val();

                if (Array.isArray(firebaseCats) && firebaseCats.length > 0) {
                    categoriesCache = firebaseCats;
                    localStorage.setItem('cms_categories', JSON.stringify(firebaseCats));
                    populateCategoryDropdowns();
                    if (!categoryManageList.classList.contains('hidden')) renderCategoryManageList();
                }
            } else {
                // cms_categories yazımı content_version TETİKLEMESİN; yalnızca giriş yapılmışken otomatik ilk yazma çalışsın
                if (currentUser) {
                    const localCats = loadCategories();
                    set(catRef, localCats).catch(err => console.error('Initial category push error:', err));
                }
            }
        }, (error) => {
            console.error("Firebase categories read error:", error);
        });
    } catch (err) {
        console.error("Error setting up categories listener:", err);
    }
}

function renderQuestionList() {
    if (questionsIndex.length === 0 && questionsData && Object.keys(questionsData).length > 0) {
        rebuildQuestionsIndex();
    }
    setupListEventDelegation();
    const searchQuery = searchInput ? toTurkishLowerCase(searchInput.value) : '';
    const categoryFilter = filterCategory ? filterCategory.value : 'all';

    const filtered = questionsIndex.filter(item => {
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (!searchQuery) return true;
        return item.normQuestion.includes(searchQuery) ||
            item.normAnswers.includes(searchQuery) ||
            item.normId.includes(searchQuery);
    });

    if (listCountSpan) {
        listCountSpan.textContent = `${filtered.length} soru`;
    }

    if (!questionsListContainer) return;

    if (filtered.length === 0) {
        questionsListContainer.innerHTML = `
            <div class="text-center py-20 text-neutral-500 text-sm">
                <i data-lucide="clipboard-list" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
                Arama kriterlerine uygun soru bulunamadı.
            </div>
        `;
        lucide.createIcons();
        return;
    }

    questionsListContainer.innerHTML = filtered.map(generateQuestionCardHTML).join('');
    lucide.createIcons();

    if (viewAllModal && !viewAllModal.classList.contains('hidden')) {
        renderViewAllQuestionList();
    }
}

function startEditQuestion(q) {
    isEditMode = true;
    editQuestionId = q.id;
    editOriginalCategory = q.category;

    categorySelect.value = q.category;
    questionTextarea.value = q.question;

    answersContainer.innerHTML = '';

    const entries = Object.entries(q.acceptable_answers || {});
    if (entries.length > 0) {
        entries.forEach(([key, list]) => {
            const mainAns = key;
            const alternatives = (list || []).filter(item => item !== key).join(', ');
            addAnswerInput(mainAns, alternatives, false, true);
        });
    } else {
        addAnswerInput('', '', false, true);
    }

    reindexAnswers();

    if (formTitle) formTitle.innerHTML = `<i data-lucide="pencil-line" class="w-5 h-5"></i> Soruyu Düzenle`;
    if (submitBtnText) submitBtnText.textContent = "Soruyu Güncelle";
    if (cancelEditBtn) cancelEditBtn.classList.remove('hidden');

    questionForm.scrollIntoView({ behavior: 'smooth' });
    showToast(`Soru düzenleme moduna alındı (${q.id})`, 'info');
    lucide.createIcons();
}

function cancelEdit() {
    isEditMode = false;
    editQuestionId = null;
    editOriginalCategory = null;

    questionForm.reset();
    answersContainer.innerHTML = '';
    addAnswerInput();

    if (formTitle) formTitle.innerHTML = `<i data-lucide="plus-circle" class="w-5 h-5"></i> Yeni Soru Ekle`;
    if (submitBtnText) submitBtnText.textContent = "Soruyu Veritabanına Gönder";
    if (cancelEditBtn) cancelEditBtn.classList.add('hidden');

    lucide.createIcons();
}

if (cancelEditBtn) {
    cancelEditBtn.onclick = () => {
        cancelEdit();
    };
}

async function deleteQuestion(category, id) {
    if (!db || !currentUser) {
        showToast("Soru silmek için önce yönetici girişi yapmalısınız.", "error");
        return;
    }
    const confirmed = await appConfirm("Bu soruyu silmek istediğinize emin misiniz?");
    if (!confirmed) {
        return;
    }

    try {
        const dbRef = ref(db, `questions_pool/${category}/${id}`);
        await remove(dbRef);
        showToast("Soru başarıyla silindi.", "success");

        // Başarılı silme sonrası içerik sürümünü güncelle (debounced)
        bumpContentVersion();

        if (isEditMode && editQuestionId === id) {
            cancelEdit();
        }
    } catch (err) {
        console.error("Error deleting question:", err);
        showToast("Soru silinirken hata oluştu: " + err.message, "error");
    }
}

async function changeCategoryOfQuestion(q) {
    if (!db || !currentUser) {
        showToast("Kategori değiştirmek için önce yönetici girişi yapmalısınız.", "error");
        return;
    }

    const cats = loadCategories();
    const categoryNames = {};
    cats.forEach(c => { categoryNames[c.value] = c.label; });
    const currentCatLabel = categoryNames[q.category] || q.category;

    const optionsHtml = cats
        .filter(c => c.value !== q.category)
        .map(c => `<option value="${escapeHtml(c.value)}">${escapeHtml(c.label)}</option>`)
        .join('');

    if (!optionsHtml) {
        showToast("Taşınacak başka kategori yok. Önce yeni bir kategori ekleyin.", "error");
        return;
    }

    return new Promise((resolve) => {
        modalMessage.textContent = `"${currentCatLabel}" kategorisindeki bu soruyu hangi kategoriye taşımak istiyorsunuz?`;
        modalInput.classList.add('hidden');
        modalConfirmBtn.textContent = 'Taşı';

        const tempSelect = document.createElement('select');
        tempSelect.className = 'w-full px-4 py-2.5 bg-black border border-neutral-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-800/40 focus:border-emerald-700 transition text-sm mb-5 appearance-none cursor-pointer';
        tempSelect.innerHTML = `<option value="" disabled selected>Kategori seçin...</option>${optionsHtml}`;
        tempSelect.id = 'modal-cat-select';

        modalMessage.after(tempSelect);
        showModal();

        const cleanup = () => {
            modalConfirmBtn.onclick = null;
            modalCancelBtn.onclick = null;
            modalBackdrop.onclick = null;
            tempSelect.remove();
            hideModal();
        };

        modalConfirmBtn.onclick = async () => {
            const newCategory = tempSelect.value;
            if (!newCategory) {
                showToast("Lütfen bir kategori seçin.", "error");
                return;
            }
            cleanup();

            try {
                const newCatLabel = categoryNames[newCategory] || newCategory;

                const questionData = {
                    category: newCatLabel,
                    question: q.question,
                    acceptable_answers: q.acceptable_answers || {}
                };
                const newRef = ref(db, `questions_pool/${newCategory}/${q.id}`);
                await set(newRef, questionData);

                const oldRef = ref(db, `questions_pool/${q.category}/${q.id}`);
                await remove(oldRef);

                // Taşıma işlemi tamamlandıktan sonra sürümü güncelle (debounced)
                bumpContentVersion();

                showToast(`Soru "${newCatLabel}" kategorisine taşındı.`, 'success');

                if (isEditMode && editQuestionId === q.id) {
                    cancelEdit();
                }
            } catch (err) {
                console.error("Error moving question:", err);
                showToast("Soru taşınırken hata oluştu: " + err.message, "error");
            }
            resolve();
        };

        modalCancelBtn.onclick = () => { cleanup(); resolve(); };
        modalBackdrop.onclick = () => { cleanup(); resolve(); };
    });
}

toggleConfigBtn.onclick = () => {
    configPanel.classList.toggle('hidden');
};
closeConfigBtn.onclick = () => {
    configPanel.classList.add('hidden');
};

resetConfigBtn.onclick = async (e) => {
    if (e) e.preventDefault();
    const confirmed = await appConfirm("Firebase yapılandırma verilerini sıfırlamak istediğinize emin misiniz?");
    if (confirmed) {
        if (auth && currentUser) {
            try { await signOut(auth); } catch (e) { }
        }
        cleanupDatabaseListeners();
        localStorage.removeItem('firebase_cms_config');
        configForm.reset();
        db = null;
        auth = null;
        firebaseApp = null;
        currentUser = null;

        questionsData = {};
        rebuildQuestionsIndex();
        renderQuestionList();

        updateAuthUI(null);
        updateConnectionBadge(false, "Firebase ayarları temizlendi.");
    }
};

migrateDbBtn.onclick = async (e) => {
    if (e) e.preventDefault();

    if (!isFirebaseConnected || !db || !currentUser) {
        showToast("Firebase veritabanı bağlı değil veya yönetici girişi yapılmamış! Önce giriş yapmalısınız.", "error");
        return;
    }

    const confirmed = await appConfirm("Eski soruları yeni şemaya senkronize etmek istediğinize emin misiniz?");
    if (!confirmed) return;

    migrateDbBtn.disabled = true;
    migrateDbBtn.classList.add('opacity-50', 'cursor-not-allowed');
    const origText = migrateDbBtn.innerHTML;
    migrateDbBtn.innerHTML = `<i data-lucide="loader" class="w-4 h-4 animate-spin mr-1"></i> Göç ettiriliyor...`;
    lucide.createIcons();

    try {
        const snapshot = await get(ref(db, 'questions_pool'));
        if (!snapshot.exists()) {
            showToast("Veritabanında soru havuzu bulunamadı.", "info");
            return;
        }

        const pool = snapshot.val();
        let migratedCount = 0;

        for (const categoryId in pool) {
            const categoryObj = pool[categoryId];
            for (const questionId in categoryObj) {
                const qData = categoryObj[questionId];

                const hasCorrectAnswer = 'correctAnswer' in qData;
                const hasAnswers = 'answers' in qData;
                const isAcceptableArray = qData.acceptable_answers && Array.isArray(qData.acceptable_answers);
                const isAcceptedArray = qData.accepted_answers && Array.isArray(qData.accepted_answers);

                if (hasCorrectAnswer || hasAnswers || isAcceptableArray || isAcceptedArray) {
                    const acceptableAnswersMap = migrateQuestionToMap(qData);

                    const migratedData = {
                        category: qData.category || categoryId,
                        question: qData.question || '',
                        acceptable_answers: acceptableAnswersMap
                    };

                    await set(ref(db, `questions_pool/${categoryId}/${questionId}`), migratedData);
                    migratedCount++;
                }
            }
        }

        if (migratedCount > 0) {
            // Toplu göç işlemi sonunda tek sefer içerik sürümünü artır
            await bumpContentVersion(true);
        }

        showToast(`${migratedCount} eski soru yeni Map şemasına başarıyla göç ettirildi!`, "success");
    } catch (err) {
        console.error("Migration failed:", err);
        showToast("Veritabanı göç ettirilirken hata oluştu: " + err.message, "error");
    } finally {
        migrateDbBtn.disabled = false;
        migrateDbBtn.classList.remove('opacity-50', 'cursor-not-allowed');
        migrateDbBtn.innerHTML = origText;
        lucide.createIcons();
    }
};

configForm.onsubmit = async (e) => {
    e.preventDefault();
    const config = {
        apiKey: document.getElementById('cfg-apiKey').value.trim(),
        authDomain: document.getElementById('cfg-authDomain').value.trim(),
        databaseURL: document.getElementById('cfg-databaseURL').value.trim(),
        projectId: document.getElementById('cfg-projectId').value.trim(),
        storageBucket: document.getElementById('cfg-storageBucket').value.trim(),
        appId: document.getElementById('cfg-appId').value.trim()
    };

    if (!config.apiKey || !config.databaseURL) {
        showToast("Lütfen en az API Key ve Database URL alanlarını doldurun.", "error");
        return;
    }

    localStorage.setItem('firebase_cms_config', JSON.stringify(config));
    const success = await setupFirebase(config);
    if (success) {
        if (!currentUser) {
            showToast("Firebase yapılandırması kaydedildi. Lütfen şimdi yönetici hesabınızla giriş yapın.", "info");
            if (authEmailInput) authEmailInput.focus();
        } else {
            configPanel.classList.add('hidden');
        }
    }
};

// Auth Form Listeners
if (authLoginForm) {
    authLoginForm.onsubmit = async (e) => {
        e.preventDefault();
        const email = authEmailInput.value.trim();
        const password = authPasswordInput.value;
        await loginUser(email, password);
    };
}

if (headerLogoutBtn) {
    headerLogoutBtn.onclick = () => logoutUser();
}

if (panelLogoutBtn) {
    panelLogoutBtn.onclick = () => logoutUser();
}

// Havuzu Doğrula Butonu (Canlı questions_pool salt okunur denetim)
if (validatePoolBtn) {
    validatePoolBtn.onclick = async () => {
        if (!db || !currentUser) {
            showToast("Havuzu doğrulamak için önce yönetici girişi yapmalısınız.", "error");
            return;
        }

        const origHTML = validatePoolBtn.innerHTML;
        validatePoolBtn.disabled = true;
        validatePoolBtn.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin text-emerald-400"></i><span>Doğrulanıyor...</span>`;
        validatePoolBtn.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>Doğrulanıyor...</span>`;
        if (window.lucide) lucide.createIcons();

        try {
            const snapshot = await get(ref(db, 'questions_pool'));
            const livePool = snapshot.exists() ? snapshot.val() : {};
            const result = validateQuestionPool(livePool);

            const renderItems = (items, isError) => items.map((item, idx) => `
                <div class="p-2 bg-neutral-900 border ${isError ? 'border-red-900/30' : 'border-amber-900/30'} rounded-lg space-y-0.5">
                    <div class="flex items-center justify-between text-[10px] text-neutral-400">
                        <span class="${isError ? 'text-red-400' : 'text-amber-400'} font-bold">${idx + 1}. [${escapeHtml(item.category)}]${item.key ? ` · ${escapeHtml(item.key)}` : ''}</span>
                        <span class="font-mono text-neutral-500">${escapeHtml(item.questionId)}</span>
                    </div>
                    <div class="text-xs text-neutral-200">${escapeHtml(item.message)}</div>
                </div>
            `).join('');

            const reportHtml = `
            <div class="space-y-3 text-left">
                <div class="p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl space-y-1.5">
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-neutral-400">Denetlenen soru / anahtar:</span>
                        <span class="font-mono font-bold text-neutral-200">${result.stats.totalQuestions} soru · ${result.stats.totalKeys} anahtar</span>
                    </div>
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-neutral-400">Hata sayısı:</span>
                        <span class="px-2 py-0.5 ${result.stats.errorCount > 0 ? 'bg-red-950/50 text-red-300 border-red-900/50' : 'bg-emerald-950/50 text-emerald-300 border-emerald-900/50'} border rounded font-mono font-bold text-xs">${result.stats.errorCount}</span>
                    </div>
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-neutral-400">Uyarı sayısı:</span>
                        <span class="px-2 py-0.5 ${result.stats.warningCount > 0 ? 'bg-amber-950/50 text-amber-300 border-amber-900/50' : 'bg-neutral-900 text-neutral-400 border-neutral-800'} border rounded font-mono font-bold text-xs">${result.stats.warningCount}</span>
                    </div>
                </div>

                ${result.errors.length > 0 ? `
                <div class="space-y-1.5">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-red-400">Hatalar (${result.errors.length}):</div>
                    <div class="max-h-44 overflow-y-auto space-y-1.5 border border-red-900/40 rounded-xl p-2 bg-black/70">
                        ${renderItems(result.errors, true)}
                    </div>
                </div>` : ''}

                ${result.warnings.length > 0 ? `
                <div class="space-y-1.5">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-amber-400">Uyarılar (${result.warnings.length}):</div>
                    <div class="max-h-44 overflow-y-auto space-y-1.5 border border-amber-900/40 rounded-xl p-2 bg-black/70">
                        ${renderItems(result.warnings, false)}
                    </div>
                </div>` : ''}

                ${result.errors.length === 0 && result.warnings.length === 0 ? `
                <div class="p-3 bg-emerald-950/25 border border-emerald-900/40 rounded-xl text-xs text-emerald-300">
                    Canlı soru havuzunda hiçbir hata veya uyarı bulunamadı.
                </div>` : ''}
            </div>`;

            await appAlert(reportHtml, true, true);
        } catch (err) {
            console.error('Live pool validation error:', err);
            showToast('Havuz doğrulanırken hata oluştu: ' + err.message, 'error');
        } finally {
            validatePoolBtn.disabled = false;
            validatePoolBtn.innerHTML = origHTML;
            if (window.lucide) lucide.createIcons();
        }
    };
}

// Oyuna Yansıt Butonu (Header Sync Button)
if (syncGameBtn) {
    syncGameBtn.onclick = async () => {
        if (!db || !currentUser) {
            showToast("Oyuna yansıtmak için önce yönetici girişi yapmalısınız.", "error");
            return;
        }

        const origHTML = syncGameBtn.innerHTML;
        syncGameBtn.disabled = true;
        syncGameBtn.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin text-amber-400"></i><span>Yansıtılıyor...</span>`;
        syncGameBtn.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>Yansıtılıyor...</span>`;
        if (window.lucide) lucide.createIcons();

        try {
            const success = await bumpContentVersion(true);
            if (success) {
                showToast("İçerik sürümü başarıyla güncellendi (Oyuna yansıtıldı).", "success");
            }
        } finally {
            syncGameBtn.disabled = false;
            syncGameBtn.innerHTML = origHTML;
            if (window.lucide) lucide.createIcons();
        }
    };
}

let answerCounter = 0;

function getPlaceholderForCategory() {
    const cat = categorySelect.value;
    if (!cat || !PLACEHOLDERS[cat]) return "Bir cevap alternatifi yazın...";
    const list = PLACEHOLDERS[cat];
    return list[Math.floor(Math.random() * list.length)];
}

function addAnswerInput(value = '', altValue = '', scrollToView = false, skipIconRefresh = false) {
    answerCounter++;
    const answerId = `ans_${Date.now()}_${answerCounter}`;

    const itemContainer = document.createElement('div');
    itemContainer.id = answerId;
    itemContainer.className = skipIconRefresh
        ? "flex flex-col gap-2 bg-neutral-950/40 border border-neutral-900 rounded-2xl p-3 transition-all duration-300 ease-out transform scale-100 opacity-100 translate-y-0"
        : "flex flex-col gap-2 bg-neutral-950/40 border border-neutral-900 rounded-2xl p-3 transition-all duration-300 ease-out transform scale-95 opacity-0 translate-y-2";

    const mainRow = document.createElement('div');
    mainRow.className = "flex items-center gap-2.5";

    const numSpan = document.createElement('span');
    numSpan.className = "text-xs font-bold text-neutral-500 w-5 text-center answer-num-index";

    const input = document.createElement('input');
    input.type = "text";
    input.required = true;
    input.value = value;
    input.placeholder = getPlaceholderForCategory();
    input.setAttribute('data-answer', 'true');
    input.className = "flex-1 px-4 py-2.5 bg-black border border-neutral-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-800/40 focus:border-emerald-700 transition placeholder-neutral-600 text-sm";

    const altBtn = document.createElement('button');
    altBtn.type = "button";
    altBtn.className = "p-2.5 bg-black hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-emerald-400 rounded-xl transition cursor-pointer flex items-center justify-center shrink-0 w-10 h-10";
    altBtn.title = "Alternatif Cevaplar Ekle/Düzenle";
    altBtn.innerHTML = `<i data-lucide="git-branch" class="w-4.5 h-4.5"></i>`;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = "button";
    deleteBtn.className = "p-2.5 bg-black hover:bg-red-950/20 border border-neutral-800 hover:border-red-900/40 text-neutral-500 hover:text-red-400 rounded-xl transition cursor-pointer flex items-center justify-center shrink-0";
    deleteBtn.innerHTML = `<i data-lucide="x" class="w-4.5 h-4.5"></i>`;
    deleteBtn.onclick = () => {
        removeAnswerInput(answerId);
    };

    const altRow = document.createElement('div');
    altRow.className = "pl-7 transition-all duration-200 hidden";

    const altInput = document.createElement('input');
    altInput.type = "text";
    altInput.value = altValue;
    altInput.placeholder = "Alternatifleri virgülle ayırarak yazın (Örn: Polat, polatalemdar)";
    altInput.setAttribute('data-alternatives', 'true');
    altInput.className = "w-full px-4 py-2 bg-neutral-950 border border-neutral-850 rounded-xl text-xs text-neutral-300 focus:outline-none focus:ring-2 focus:ring-emerald-800/40 focus:border-emerald-800/60 transition placeholder-neutral-700";

    if (altValue) {
        altRow.classList.remove('hidden');
        altBtn.classList.remove('text-neutral-400', 'border-neutral-800', 'bg-black', 'hover:bg-neutral-800');
        altBtn.classList.add('text-black', 'bg-emerald-500', 'hover:bg-emerald-400', 'border-emerald-500');
    }

    altBtn.onclick = () => {
        const isHidden = altRow.classList.toggle('hidden');
        if (!isHidden) {
            altInput.focus();
        }
    };

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            checkDuplicateAnswers();
            addAnswerInput('', '', true);
        } else if (e.key === 'Control' || (e.key === 'Enter' && e.ctrlKey)) {
            e.preventDefault();
            altRow.classList.remove('hidden');
            altBtn.classList.remove('text-neutral-400', 'border-neutral-800', 'bg-black', 'hover:bg-neutral-800');
            altBtn.classList.add('text-black', 'bg-emerald-500', 'hover:bg-emerald-400', 'border-emerald-500');
            altInput.focus();
        }
    });

    altInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            checkDuplicateAnswers();
            addAnswerInput('', '', true);
        }
    });

    altInput.addEventListener('input', () => {
        const hasContent = altInput.value.trim() !== '';
        if (hasContent) {
            altBtn.classList.remove('text-neutral-400', 'border-neutral-800', 'bg-black', 'hover:bg-neutral-800');
            altBtn.classList.add('text-black', 'bg-emerald-500', 'hover:bg-emerald-400', 'border-emerald-500');
        } else {
            altBtn.classList.add('text-neutral-400', 'border-neutral-800', 'bg-black', 'hover:bg-neutral-800');
            altBtn.classList.remove('text-black', 'bg-emerald-500', 'hover:bg-emerald-400', 'border-emerald-500');
        }
        checkDuplicateAnswers();
    });

    mainRow.appendChild(numSpan);
    mainRow.appendChild(input);
    mainRow.appendChild(altBtn);
    mainRow.appendChild(deleteBtn);

    altRow.appendChild(altInput);

    itemContainer.appendChild(mainRow);
    itemContainer.appendChild(altRow);

    answersContainer.appendChild(itemContainer);

    if (skipIconRefresh) return;

    setTimeout(() => {
        itemContainer.classList.remove('scale-95', 'opacity-0', 'translate-y-2');
        itemContainer.classList.add('scale-100', 'opacity-100', 'translate-y-0');
        reindexAnswers();
        lucide.createIcons();

        if (scrollToView) {
            input.focus({ preventScroll: true });

            setTimeout(() => {
                answersContainer.scrollTop = answersContainer.scrollHeight + 100;
            }, 50);
        }
    }, 15);
}

function removeAnswerInput(id) {
    const div = document.getElementById(id);
    if (!div) return;

    div.classList.remove('scale-100', 'opacity-100', 'translate-y-0');
    div.classList.add('scale-95', 'opacity-0', 'translate-y-2');

    setTimeout(() => {
        div.remove();
        reindexAnswers();
    }, 250);
}

function reindexAnswers() {
    const indexSpans = document.querySelectorAll('.answer-num-index');
    indexSpans.forEach((span, idx) => {
        span.textContent = idx + 1;
    });
}

function checkDuplicateAnswers() {
    const itemContainers = answersContainer.querySelectorAll('.flex-col');
    let hasGlobalDuplicate = false;

    itemContainers.forEach(container => {
        const mainInp = container.querySelector('input[data-answer]');
        const altInp = container.querySelector('input[data-alternatives]');
        if (mainInp) clearInputError(mainInp);
        if (altInp) clearInputError(altInp);
    });

    const seenAnswers = new Map(); // tracks where we saw each value

    itemContainers.forEach((container) => {
        const mainInp = container.querySelector('input[data-answer]');
        const altInp = container.querySelector('input[data-alternatives]');

        if (!mainInp) return;

        const mainVal = toTurkishLowerCase(mainInp.value.trim());
        if (mainVal) {
            if (seenAnswers.has(mainVal)) {
                markInputError(mainInp);
                markInputError(seenAnswers.get(mainVal));
                hasGlobalDuplicate = true;
            } else {
                seenAnswers.set(mainVal, mainInp);
            }
        }

        if (altInp) {
            const altVal = altInp.value.trim();
            if (altVal) {
                const parts = altVal.split(',');
                const localSeen = new Set();
                parts.forEach(part => {
                    const val = toTurkishLowerCase(part.trim());
                    if (!val) return;

                    if (val === mainVal) {
                        return;
                    }

                    if (localSeen.has(val)) {
                        markInputError(altInp);
                        hasGlobalDuplicate = true;
                    } else {
                        localSeen.add(val);
                    }

                    if (seenAnswers.has(val)) {
                        markInputError(altInp);
                        markInputError(seenAnswers.get(val));
                        hasGlobalDuplicate = true;
                    } else {
                        seenAnswers.set(val, altInp);
                    }
                });
            }
        }
    });

    return hasGlobalDuplicate;
}

function markInputError(inputEl) {
    inputEl.style.borderColor = 'rgba(239, 68, 68, 0.6)';
    inputEl.style.boxShadow = '0 0 0 2px rgba(239, 68, 68, 0.15)';
    inputEl.style.animation = 'shake 0.3s ease';
}

function clearInputError(inputEl) {
    inputEl.style.borderColor = '';
    inputEl.style.boxShadow = '';
    inputEl.style.animation = '';
}

answersContainer.addEventListener('input', (e) => {
    if (e.target && (e.target.matches('input[data-answer]') || e.target.matches('input[data-alternatives]'))) {
        checkDuplicateAnswers();
    }
});

addAnswerBtn.onclick = () => {
    addAnswerInput('', '', true);
};

categorySelect.onchange = () => {
    const inputs = answersContainer.querySelectorAll('input[data-answer]');
    inputs.forEach(input => {
        if (!input.value) {
            input.placeholder = getPlaceholderForCategory();
        }
    });
};

questionForm.onsubmit = async (e) => {
    e.preventDefault();

    if (!db || !currentUser) {
        showToast("Firebase veritabanı bağlı değil veya yönetici girişi yapılmamış! Lütfen önce giriş yapın.", "error");
        configPanel.classList.remove('hidden');
        configPanel.scrollIntoView({ behavior: 'smooth' });
        return;
    }

    if (checkDuplicateAnswers()) {
        showToast("Lütfen mükerrer (aynı) cevapları veya alternatifleri düzeltin.", "error");
        return;
    }

    const kategori = categorySelect.value;
    const soruMetni = questionTextarea.value.trim();

    const itemContainers = answersContainer.querySelectorAll('.flex-col');
    const acceptableAnswersMap = {};
    let hasAnswers = false;

    itemContainers.forEach(container => {
        const mainInp = container.querySelector('input[data-answer]');
        const altInp = container.querySelector('input[data-alternatives]');
        if (!mainInp) return;

        const mainVal = mainInp.value.trim();
        if (!mainVal) return;

        const key = toTurkishLowerCase(mainVal);
        const list = [key];

        if (altInp) {
            const altVal = altInp.value.trim();
            if (altVal) {
                altVal.split(',').forEach(part => {
                    const normPart = toTurkishLowerCase(part.trim());
                    if (normPart && !list.includes(normPart)) {
                        list.push(normPart);
                    }
                });
            }
        }

        acceptableAnswersMap[key] = list;
        hasAnswers = true;
    });

    if (!kategori) {
        showToast("Lütfen bir kategori seçin.", "error");
        return;
    }
    if (!soruMetni) {
        showToast("Lütfen soru metnini yazın.", "error");
        return;
    }
    if (!hasAnswers) {
        showToast("Lütfen en az bir kabul edilen cevap girin.", "error");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-75', 'cursor-not-allowed');
    submitSpinner.classList.remove('hidden');
    submitBtnText.textContent = isEditMode ? "Soruyu Güncelliyor..." : "Soruyu Firebase'e Gönderiyor...";

    try {
        const selectedCatObj = loadCategories().find(c => c.value === kategori);
        const categoryLabel = selectedCatObj ? selectedCatObj.label : kategori;

        const questionData = {
            category: categoryLabel,
            question: soruMetni,
            acceptable_answers: acceptableAnswersMap
        };

        if (isEditMode) {
            const oldPath = `questions_pool/${editOriginalCategory}/${editQuestionId}`;
            const newPath = `questions_pool/${kategori}/${editQuestionId}`;

            if (editOriginalCategory !== kategori) {
                await set(ref(db, newPath), questionData);
                await remove(ref(db, oldPath));
            } else {
                await set(ref(db, oldPath), questionData);
            }

            // Soru güncellendiğinde içerik sürümünü güncelle (debounced 1.5 sn)
            bumpContentVersion();

            showToast("Soru başarıyla güncellendi!", "success");
            cancelEdit();
        } else {
            const timestamp = Date.now();
            const soruId = `q_${timestamp}`;
            const dbRef = ref(db, `questions_pool/${kategori}/${soruId}`);

            await set(dbRef, questionData);

            // Yeni soru eklendiğinde içerik sürümünü güncelle (debounced 1.5 sn)
            bumpContentVersion();

            showToast("Soru başarıyla kaydedildi!", "success");

            questionForm.reset();
            answersContainer.innerHTML = '';
            addAnswerInput();
        }
    } catch (err) {
        console.error("Database save failure:", err);
        showToast(`Soru kaydedilirken hata oluştu: ${err.message}`, "error");
    } finally {

        submitBtn.disabled = false;
        submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
        submitSpinner.classList.add('hidden');
        submitBtnText.textContent = isEditMode ? "Soruyu Güncelle" : "Soruyu Veritabanına Gönder";
    }
};

if (searchInput) {
    searchInput.oninput = debounce(() => {
        renderQuestionList();
    }, 120);
}

if (filterCategory) {
    filterCategory.onchange = () => {
        renderQuestionList();
    };
}

if (viewAllQuestionsBtn) {
    viewAllQuestionsBtn.onclick = () => {
        openViewAllModal();
    };
}

if (viewAllCloseBtn) {
    viewAllCloseBtn.onclick = () => {
        closeViewAllModal();
    };
}

if (viewAllBackdrop) {
    viewAllBackdrop.onclick = () => {
        closeViewAllModal();
    };
}

if (viewAllSearchQuestionInput) {
    viewAllSearchQuestionInput.oninput = debounce(() => {
        renderViewAllQuestionList();
    }, 120);
}

if (viewAllSearchAnswerInput) {
    viewAllSearchAnswerInput.oninput = debounce(() => {
        renderViewAllQuestionList();
    }, 120);
}

if (viewAllFilterCategory) {
    viewAllFilterCategory.onchange = () => {
        renderViewAllQuestionList();
    };
}

if (exportBackupBtn) {
    exportBackupBtn.onclick = () => exportBackupData();
}

if (openCustomExportBtn) {
    openCustomExportBtn.onclick = () => openCustomExportModal();
}

if (closeCustomExportModalBtn) {
    closeCustomExportModalBtn.onclick = () => closeCustomExportModal();
}

if (closeCustomExportModalCancelBtn) {
    closeCustomExportModalCancelBtn.onclick = () => closeCustomExportModal();
}

if (customExportBackdrop) {
    customExportBackdrop.onclick = () => closeCustomExportModal();
}

if (tabBtnRange) {
    tabBtnRange.onclick = () => switchCustomExportTab('range');
}

if (tabBtnManual) {
    tabBtnManual.onclick = () => switchCustomExportTab('manual');
}

if (startCustomExportBtn) {
    startCustomExportBtn.onclick = () => startCustomExport();
}

document.querySelectorAll('input[name="custom-export-mode"]').forEach(radio => {
    radio.addEventListener('change', () => updateCustomExportPreviewCount());
});

[customExportLastNVal, customExportFirstNVal].forEach(inputEl => {
    if (inputEl) {
        inputEl.addEventListener('input', () => updateCustomExportPreviewCount());
    }
});

if (customExportSearchInput) {
    customExportSearchInput.addEventListener('input', debounce(() => {
        renderCustomExportQuestionsList();
    }, 120));
}

if (customExportSelectAllBtn) {
    customExportSelectAllBtn.onclick = () => {
        const filterText = toTurkishLowerCase(customExportSearchInput ? customExportSearchInput.value : '');
        if (!filterText) return;

        const filtered = customExportQuestionsCache.filter(q => {
            const questionText = q.normQuestion || '';
            const categoryText = toTurkishLowerCase(q.categoryLabel || q.category || '');
            const answersText = q.normAnswers || '';
            const idText = q.normId || '';

            return questionText.includes(filterText) || categoryText.includes(filterText) || answersText.includes(filterText) || idText.includes(filterText);
        });

        filtered.forEach(q => selectedCustomQuestionIds.add(q.id));

        if (customExportSelectedCount) {
            customExportSelectedCount.textContent = selectedCustomQuestionIds.size;
        }
        renderCustomExportQuestionsList();
        updateCustomExportPreviewCount();
    };
}

if (importBackupInput) {
    importBackupInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
            importBackupData(file);

            importBackupInput.value = '';
        }
    };
}

if (openObjectionsBtn) {
    openObjectionsBtn.onclick = () => openObjectionsModal();
}

if (objectionsCloseBtn) {
    objectionsCloseBtn.onclick = () => closeObjectionsModal();
}

if (objectionsBackdrop) {
    objectionsBackdrop.onclick = () => closeObjectionsModal();
}

if (objectionsFetchBtn) {
    objectionsFetchBtn.onclick = () => loadObjections();
}

if (objectionsTokenInput) {
    objectionsTokenInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            loadObjections();
        }
    });
}

if (objectionsTypeFilter) {
    objectionsTypeFilter.onchange = () => {
        if (objectionsHasFetched) {
            loadObjections();
        } else {
            renderObjectionsList();
        }
    };
}

if (objectionsSortSelect) {
    objectionsSortSelect.onchange = () => renderObjectionsList();
}

if (objectionsLimitSelect) {
    objectionsLimitSelect.onchange = () => {
        if (objectionsHasFetched || isAuthed()) {
            loadObjections();
        }
    };
}

if (objectionsLogoutBtn) {
    objectionsLogoutBtn.onclick = () => {
        handleAdminSessionCleared(false);
        showToast('Admin oturumu kapatıldı.', 'info');
    };
}

if (objectionsListContainer) {
    objectionsListContainer.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('.objection-edit-q-btn');
        if (editBtn) {
            const qId = editBtn.getAttribute('data-qid');
            const q = questionsIndex.find(item => item.id === qId);
            if (q) {
                closeObjectionsModal(true);
                startEditQuestion(q);
            }
            return;
        }

        const deleteBtn = e.target.closest('.objection-delete-btn');
        if (deleteBtn) {
            if (objectionsDeletingTarget) return;
            objectionsConfirmTarget = {
                questionId: deleteBtn.getAttribute('data-qid') || '',
                normalizedWord: deleteBtn.getAttribute('data-word') || '',
                type: deleteBtn.getAttribute('data-type') || ''
            };
            renderObjectionsList();
            return;
        }

        const cancelBtn = e.target.closest('.objection-delete-cancel-btn');
        if (cancelBtn) {
            objectionsConfirmTarget = null;
            renderObjectionsList();
            return;
        }

        const confirmBtn = e.target.closest('.objection-delete-confirm-btn');
        if (confirmBtn) {
            if (objectionsDeletingTarget) return;
            const target = {
                questionId: confirmBtn.getAttribute('data-qid') || '',
                normalizedWord: confirmBtn.getAttribute('data-word') || '',
                type: confirmBtn.getAttribute('data-type') || ''
            };

            if (objectionsTokenInput && !isAuthed()) {
                saveAdminTokenFromInput(objectionsTokenInput, objectionsRememberCheckbox);
            }

            objectionsConfirmTarget = null;
            objectionsDeletingTarget = target;
            renderObjectionsList();

            const res = await deleteObjection({
                questionId: target.questionId,
                normalizedWord: target.normalizedWord,
                type: target.type
            });

            objectionsDeletingTarget = null;

            if (res.unauthorized || res.status === 401 || res.status === 403) {
                handleAdminSessionCleared(true);
                showToast('Token geçersiz', 'error');
                return;
            }

            if (!res.ok) {
                showToast(res.error || 'Silinemedi, tekrar dene', 'error');
                renderObjectionsList();
                return;
            }

            objectionsRawGroups = removeObjectionItemFromGroups(objectionsRawGroups, target);
            renderObjectionsList();
        }
    });
}

if (openReportsBtn) {
    openReportsBtn.onclick = () => openReportsModal();
}

if (reportsCloseBtn) {
    reportsCloseBtn.onclick = () => closeReportsModal();
}

if (reportsBackdrop) {
    reportsBackdrop.onclick = () => closeReportsModal();
}

if (reportsFetchBtn) {
    reportsFetchBtn.onclick = () => loadUserReports();
}

if (reportsTokenInput) {
    reportsTokenInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            loadUserReports();
        }
    });
}

[reportsReasonFilter, reportsBlockedFilter, reportsLimitSelect].forEach((el) => {
    if (el) {
        el.onchange = () => {
            if (reportsHasFetched || isAuthed()) {
                loadUserReports();
            }
        };
    }
});

if (reportsLogoutBtn) {
    reportsLogoutBtn.onclick = () => {
        handleAdminSessionCleared(false);
        showToast('Admin oturumu kapatıldı.', 'info');
    };
}

if (reportsListContainer) {
    reportsListContainer.addEventListener('error', (e) => {
        const img = e.target;
        if (img && img.tagName === 'IMG' && img.classList && img.classList.contains('report-user-photo-img')) {
            img.classList.add('hidden');
            if (img.nextElementSibling) {
                img.nextElementSibling.classList.remove('hidden');
            }
        }
    }, true);
}

if (reportsListContainer) {
    reportsListContainer.addEventListener('click', async (e) => {
        const copyBtn = e.target.closest('.report-copy-uid-btn');
        if (copyBtn) {
            const uid = copyBtn.getAttribute('data-uid') || '';
            if (uid && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                try {
                    await navigator.clipboard.writeText(uid);
                    showToast('Kullanıcı kimliği kopyalandı.', 'success');
                } catch {
                    showToast('Kopyalanamadı.', 'error');
                }
            }
            return;
        }

        if (reportsBusyUid) return;

        const photoBtn = e.target.closest('.report-photo-block-btn');
        if (photoBtn) {
            reportsConfirmAction = {
                uid: photoBtn.getAttribute('data-uid') || '',
                kind: 'photo_block',
                blocked: photoBtn.getAttribute('data-next-blocked') === 'true'
            };
            renderUserReportsList();
            return;
        }

        const deleteReasonBtn = e.target.closest('.report-delete-reason-btn');
        if (deleteReasonBtn) {
            reportsConfirmAction = {
                uid: deleteReasonBtn.getAttribute('data-uid') || '',
                kind: 'delete_reason',
                reason: deleteReasonBtn.getAttribute('data-reason') || ''
            };
            renderUserReportsList();
            return;
        }

        const deleteAllBtn = e.target.closest('.report-delete-all-btn');
        if (deleteAllBtn) {
            reportsConfirmAction = {
                uid: deleteAllBtn.getAttribute('data-uid') || '',
                kind: 'delete_all',
                reason: ''
            };
            renderUserReportsList();
            return;
        }

        const cancelBtn = e.target.closest('.report-action-cancel-btn');
        if (cancelBtn) {
            reportsConfirmAction = null;
            renderUserReportsList();
            return;
        }

        const confirmBtn = e.target.closest('.report-action-confirm-btn');
        if (confirmBtn && reportsConfirmAction) {
            const action = reportsConfirmAction;
            if (reportsTokenInput && !isAuthed()) {
                saveAdminTokenFromInput(reportsTokenInput, reportsRememberCheckbox);
            }

            reportsConfirmAction = null;
            reportsBusyUid = action.uid;
            renderUserReportsList();

            let res;
            if (action.kind === 'photo_block') {
                res = await setUserPhotoBlock({
                    uid: action.uid,
                    blocked: action.blocked
                });
            } else {
                res = await deleteUserReports({
                    uid: action.uid,
                    reason: action.kind === 'delete_reason' ? action.reason : ''
                });
            }

            reportsBusyUid = null;

            if (res.unauthorized || res.status === 401 || res.status === 403) {
                handleAdminSessionCleared(true);
                showToast('Token geçersiz', 'error');
                return;
            }

            if (!res.ok) {
                showToast(res.error || 'İşlem yapılamadı, tekrar dene', 'error');
                if (res.status === 410) {
                    reportsRawList = removeUserReportFromList(reportsRawList, action.uid, 'all');
                    reportsTotalCount = Math.max(reportsTotalCount - 1, 0);
                }
                renderUserReportsList();
                return;
            }

            if (action.kind === 'photo_block') {
                reportsRawList = updateReportPhotoBlocked(reportsRawList, action.uid, res.photoBlocked);
                renderUserReportsList();
            } else if (action.kind === 'delete_reason') {
                await loadUserReports();
            } else {
                reportsRawList = removeUserReportFromList(reportsRawList, action.uid, 'all');
                reportsTotalCount = Math.max(reportsTotalCount - 1, 0);
                renderUserReportsList();
            }
        }
    });
}

async function initApp() {
    const activeConfig = loadConfigFromStorage();
    if (activeConfig) {
        await setupFirebase(activeConfig);
    } else {
        updateConnectionBadge(false);
        configPanel.classList.remove('hidden');
    }

    addAnswerInput();

    document.addEventListener('click', () => {
        document.querySelectorAll('.alt-popover').forEach(p => {
            p.classList.add('hidden', 'scale-95', 'opacity-0');
            p.classList.remove('scale-100', 'opacity-100');
        });
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (reportsModal && !reportsModal.classList.contains('hidden')) {
                closeReportsModal();
            } else if (objectionsModal && !objectionsModal.classList.contains('hidden')) {
                closeObjectionsModal();
            } else if (!customExportModal.classList.contains('hidden')) {
                closeCustomExportModal();
            } else if (!viewAllModal.classList.contains('hidden')) {
                closeViewAllModal();
            }
        }
    });

    if (window.lucide) {
        lucide.createIcons();
    }

    // Açılışta saklı admin token varsa hafif GET ile doğrula (401/403 -> sil, ağ hatası -> silme)
    if (isAuthed()) {
        const verifyRes = await verifyStoredToken();
        if (verifyRes.status === 'valid') {
            syncAdminAuthUI();
        } else if (verifyRes.status === 'unauthorized') {
            handleAdminSessionCleared(false);
        } else if (verifyRes.status === 'network_error') {
            syncAdminAuthUI();
            showToast('Admin sunucusuna bağlanılamadı.', 'warning');
        }
    }
}

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
