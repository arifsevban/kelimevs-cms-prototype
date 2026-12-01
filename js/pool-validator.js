/**
 * KelimeVS CMS - Soru Havuzu Doğrulayıcı Modülü
 * Oyun içi cevap normalizasyonu ve havuz doğrulama kuralları.
 */

const INVALID_FIREBASE_KEY_REGEX = /[.$#\[\]\/]/;

/**
 * Oyunun cevap karşılaştırma normalizasyonu:
 * - İ -> i, I -> ı, küçük harfe çevir
 * - çğıöşüâîû -> cgiosuaiu
 * - birleştirici işaretleri sil
 * - [a-z0-9 +#] dışındaki her karakteri boşluk yap
 * - ardışık boşlukları teke indir ve trim
 */
export function normalizeGameAnswer(raw) {
    if (raw === null || raw === undefined) return '';
    let s = String(raw).normalize('NFC');
    s = s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
    s = s
        .replace(/ç/g, 'c')
        .replace(/ğ/g, 'g')
        .replace(/ı/g, 'i')
        .replace(/ö/g, 'o')
        .replace(/ş/g, 's')
        .replace(/ü/g, 'u')
        .replace(/â/g, 'a')
        .replace(/î/g, 'i')
        .replace(/û/g, 'u');
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/[^a-z0-9 +#]/g, ' ');
    s = s.replace(/\s+/g, ' ');
    return s.trim();
}

/**
 * İki string arasındaki Damerau-Levenshtein mesafesini hesaplar.
 */
export function damerauLevenshtein(a, b) {
    const lenA = a.length;
    const lenB = b.length;
    if (lenA === 0) return lenB;
    if (lenB === 0) return lenA;

    const dp = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1).fill(0));
    for (let i = 0; i <= lenA; i++) dp[i][0] = i;
    for (let j = 0; j <= lenB; j++) dp[0][j] = j;

    for (let i = 1; i <= lenA; i++) {
        for (let j = 1; j <= lenB; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            let val = Math.min(
                dp[i - 1][j] + 1,      // silme
                dp[i][j - 1] + 1,      // ekleme
                dp[i - 1][j - 1] + cost // değiştirme
            );
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                val = Math.min(val, dp[i - 2][j - 2] + cost); // bitişik yer değiştirme
            }
            dp[i][j] = val;
        }
    }
    return dp[lenA][lenB];
}

function cleanAliasWhitespace(str) {
    return str.trim().replace(/\s+/g, ' ');
}

function hasExtraWhitespace(str) {
    return str !== str.trim() || /\s{2,}/.test(str);
}

/**
 * Mesafesi 1 olan iki normalize edilmiş anahtar arasındaki farkın
 * rakam karakterinden kaynaklanıp kaynaklanmadığını kontrol eder.
 */
function isDigitOnlyDifference(s1, s2) {
    if (s1.length === s2.length) {
        const diffIndices = [];
        for (let i = 0; i < s1.length; i++) {
            if (s1[i] !== s2[i]) diffIndices.push(i);
        }
        if (diffIndices.length === 1) {
            const idx = diffIndices[0];
            return /\d/.test(s1[idx]) || /\d/.test(s2[idx]);
        }
        if (diffIndices.length === 2) {
            return diffIndices.some(idx => /\d/.test(s1[idx]) || /\d/.test(s2[idx]));
        }
        return false;
    }

    if (Math.abs(s1.length - s2.length) === 1) {
        const longer = s1.length > s2.length ? s1 : s2;
        const shorter = s1.length > s2.length ? s2 : s1;
        let diffIdx = shorter.length;
        for (let i = 0; i < shorter.length; i++) {
            if (longer[i] !== shorter[i]) {
                diffIdx = i;
                break;
            }
        }
        return /\d/.test(longer[diffIdx]);
    }

    return false;
}

/**
 * Soru havuzunu doğrular ve uyarı kapsamındaki otomatik düzeltmeleri uygular.
 * @param {Record<string, Record<string, any>>} questionsPool
 * @returns {{
 *   valid: boolean,
 *   errors: Array<{category: string, questionId: string, key: string|null, rule: number, message: string}>,
 *   warnings: Array<{category: string, questionId: string, key: string|null, rule: number, message: string}>,
 *   fixedPool: Record<string, Record<string, any>>,
 *   stats: { totalQuestions: number, totalKeys: number, errorCount: number, warningCount: number }
 * }}
 */
export function validateQuestionPool(questionsPool) {
    const errors = [];
    const warnings = [];
    const fixedPool = {};
    let totalQuestions = 0;
    let totalKeys = 0;

    if (!questionsPool || typeof questionsPool !== 'object' || Array.isArray(questionsPool)) {
        return {
            valid: false,
            errors: [{
                category: '-',
                questionId: '-',
                key: null,
                rule: 1,
                message: 'Soru havuzu geçerli bir nesne değil.'
            }],
            warnings: [],
            fixedPool: {},
            stats: { totalQuestions: 0, totalKeys: 0, errorCount: 1, warningCount: 0 }
        };
    }

    for (const [categoryId, categoryObj] of Object.entries(questionsPool)) {
        if (!categoryObj || typeof categoryObj !== 'object' || Array.isArray(categoryObj)) continue;

        fixedPool[categoryId] = {};

        for (const [questionId, qData] of Object.entries(categoryObj)) {
            totalQuestions++;

            const catTrimmed = String(categoryId || '').trim();
            const qText = qData && typeof qData.question === 'string' ? qData.question.trim() : '';

            // Kural 1: Kategori veya soru metni boş
            if (!catTrimmed) {
                errors.push({
                    category: categoryId || '(boş)',
                    questionId,
                    key: null,
                    rule: 1,
                    message: 'Kategori adı boş.'
                });
            }
            if (!qText) {
                errors.push({
                    category: categoryId || '(boş)',
                    questionId,
                    key: null,
                    rule: 1,
                    message: 'Soru metni boş.'
                });
            }

            const clonedQ = qData && typeof qData === 'object' ? JSON.parse(JSON.stringify(qData)) : {};
            const acceptable = qData && qData.acceptable_answers;

            // Kural 2: acceptable_answers boş
            if (!acceptable || typeof acceptable !== 'object' || Array.isArray(acceptable) || Object.keys(acceptable).length === 0) {
                errors.push({
                    category: categoryId || '(boş)',
                    questionId,
                    key: null,
                    rule: 2,
                    message: 'acceptable_answers nesnesi boş veya geçersiz.'
                });
                fixedPool[categoryId][questionId] = clonedQ;
                continue;
            }

            const fixedAcceptable = {};
            const normAliasOwner = new Map(); // normAlias -> first key
            const normalizedKeys = []; // { key, normKey }

            for (const [key, aliasList] of Object.entries(acceptable)) {
                totalKeys++;

                // Kural 3: Geçersiz Firebase anahtar karakterleri (. $ # [ ] /)
                if (INVALID_FIREBASE_KEY_REGEX.test(key)) {
                    errors.push({
                        category: categoryId,
                        questionId,
                        key,
                        rule: 3,
                        message: `Anahtar "${key}" geçersiz Firebase karakteri (. $ # [ ] /) içeriyor. Örneğin "f#" için alias olarak yaz, anahtarı 'f sharp' gibi ayır.`
                    });
                }

                // Kural 5 (anahtar): Normalize sonrası boş kalan anahtar
                const normKey = normalizeGameAnswer(key);
                if (!normKey) {
                    errors.push({
                        category: categoryId,
                        questionId,
                        key,
                        rule: 5,
                        message: `Anahtar "${key}" normalize sonrası boş kalıyor.`
                    });
                } else {
                    normalizedKeys.push({ key, normKey });
                }

                // Kural 2 (liste): Anahtarın alias listesi boş
                if (!Array.isArray(aliasList) || aliasList.length === 0) {
                    errors.push({
                        category: categoryId,
                        questionId,
                        key,
                        rule: 2,
                        message: `"${key}" anahtarının alias listesi boş.`
                    });
                    fixedAcceptable[key] = [];
                    continue;
                }

                const fixedList = [];
                let keyInOwnList = false;

                for (const rawAlias of aliasList) {
                    const aliasStr = rawAlias === null || rawAlias === undefined ? '' : String(rawAlias);

                    // Kural 8: Ardışık boşluk veya baş/son boşluk (uyarı + otomatik temizlik)
                    let cleanedAlias = aliasStr;
                    if (hasExtraWhitespace(aliasStr)) {
                        cleanedAlias = cleanAliasWhitespace(aliasStr);
                        warnings.push({
                            category: categoryId,
                            questionId,
                            key,
                            rule: 8,
                            message: `"${key}" anahtarındaki "${aliasStr}" alias'ında baş/son veya ardışık boşluk var (otomatik temizlendi).`
                        });
                    }

                    const normAlias = normalizeGameAnswer(cleanedAlias);

                    // Kural 5 (alias): Normalize sonrası boş kalan alias
                    if (!normAlias) {
                        errors.push({
                            category: categoryId,
                            questionId,
                            key,
                            rule: 5,
                            message: `"${key}" anahtarındaki "${aliasStr}" alias'ı normalize sonrası boş kalıyor.`
                        });
                    } else {
                        if (normKey && normAlias === normKey) {
                            keyInOwnList = true;
                        }

                        // Kural 4: Aynı soruda normalize edilmiş alias iki farklı anahtarda geçiyor
                        if (normAliasOwner.has(normAlias)) {
                            const ownerKey = normAliasOwner.get(normAlias);
                            if (ownerKey !== key) {
                                errors.push({
                                    category: categoryId,
                                    questionId,
                                    key,
                                    rule: 4,
                                    message: `Çakışan alias "${cleanedAlias}" (normalize: "${normAlias}") hem "${ownerKey}" hem "${key}" anahtarında geçiyor.`
                                });
                            }
                        } else {
                            normAliasOwner.set(normAlias, key);
                        }
                    }

                    fixedList.push(cleanedAlias);
                }

                // Kural 6: Anahtar kendi alias listesinde yok (uyarı + otomatik başa ekleme)
                if (normKey && !keyInOwnList) {
                    if (normAliasOwner.has(normKey) && normAliasOwner.get(normKey) !== key) {
                        const ownerKey = normAliasOwner.get(normKey);
                        errors.push({
                            category: categoryId,
                            questionId,
                            key,
                            rule: 4,
                            message: `"${key}" anahtarının kendisi (normalize: "${normKey}") zaten "${ownerKey}" anahtarının alias listesinde geçiyor.`
                        });
                    } else {
                        normAliasOwner.set(normKey, key);
                    }
                    fixedList.unshift(key);
                    warnings.push({
                        category: categoryId,
                        questionId,
                        key,
                        rule: 6,
                        message: `"${key}" anahtarı kendi alias listesinde yok; import sırasında listenin başına otomatik eklenecek.`
                    });
                }

                fixedAcceptable[key] = fixedList;
            }

            // Kural 7: Uzunluğu >= 7, Damerau-Levenshtein mesafesi === 1 ve farkı rakam olmayan anahtar çiftleri (soru bazında gruplanır)
            const similarPairs = [];
            for (let i = 0; i < normalizedKeys.length; i++) {
                for (let j = i + 1; j < normalizedKeys.length; j++) {
                    const a = normalizedKeys[i];
                    const b = normalizedKeys[j];
                    if (a.normKey.length < 7 || b.normKey.length < 7) continue;
                    const dist = damerauLevenshtein(a.normKey, b.normKey);
                    if (dist !== 1) continue;
                    if (isDigitOnlyDifference(a.normKey, b.normKey)) continue;
                    similarPairs.push(`"${a.key}" / "${b.key}"`);
                }
            }

            if (similarPairs.length > 0) {
                const shownPairs = similarPairs.slice(0, 5);
                const remaining = similarPairs.length - shownPairs.length;
                const moreSuffix = remaining > 0 ? ` (+${remaining} daha)` : '';
                warnings.push({
                    category: categoryId,
                    questionId,
                    key: `${shownPairs.join(', ')}${moreSuffix}`,
                    rule: 7,
                    message: `Yazım varyantı olabilecek anahtar çiftleri (mesafe 1, çift puan riski): ${shownPairs.join(', ')}${moreSuffix}.`
                });
            }

            clonedQ.acceptable_answers = fixedAcceptable;
            fixedPool[categoryId][questionId] = clonedQ;
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings,
        fixedPool,
        stats: {
            totalQuestions,
            totalKeys,
            errorCount: errors.length,
            warningCount: warnings.length
        }
    };
}
