import assert from 'node:assert/strict';
import {
    normalizeGameAnswer,
    damerauLevenshtein,
    validateQuestionPool
} from '../js/pool-validator.js';

let passed = 0;
function test(name, fn) {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
}

test('normalizeGameAnswer kuralları', () => {
    assert.equal(normalizeGameAnswer('İSTANBUL'), 'istanbul');
    assert.equal(normalizeGameAnswer('IĞDIR'), 'igdir');
    assert.equal(normalizeGameAnswer('çğıöşüâîû'), 'cgiosuaiu');
    assert.equal(normalizeGameAnswer('cafe\u0301'), 'cafe');
    assert.equal(normalizeGameAnswer('C++'), 'c++');
    assert.equal(normalizeGameAnswer('F#'), 'f#');
    assert.equal(normalizeGameAnswer('  f -  sharp!  '), 'f sharp');
    assert.equal(normalizeGameAnswer('...'), '');
});

test('damerauLevenshtein mesafe hesaplaması', () => {
    assert.equal(damerauLevenshtein('kalem', 'kalme'), 1);
    assert.equal(damerauLevenshtein('masa', 'masaa'), 1);
    assert.equal(damerauLevenshtein('elma', 'elma'), 0);
    assert.equal(damerauLevenshtein('elma', 'armut'), 4);
});

test('Kural 1 & 2: Boş kategori, boş soru ve boş acceptable_answers/alias listesi hatası', () => {
    const res = validateQuestionPool({
        '': {
            q1: { question: '   ', acceptable_answers: {} }
        },
        genel: {
            q2: { question: 'Geçerli soru', acceptable_answers: { elma: [] } }
        }
    });
    assert.equal(res.valid, false);
    assert.ok(res.errors.some(e => e.questionId === 'q1' && e.rule === 1));
    assert.ok(res.errors.some(e => e.questionId === 'q1' && e.rule === 2));
    assert.ok(res.errors.some(e => e.questionId === 'q2' && e.rule === 2 && e.key === 'elma'));
});

test('Kural 3: Geçersiz Firebase anahtarı (f#) ve öneri mesajı', () => {
    const res = validateQuestionPool({
        muzik: {
            q_fsharp: {
                question: 'Fa diyez notası?',
                acceptable_answers: {
                    'f#': ['f#', 'fa diyez']
                }
            }
        }
    });
    assert.equal(res.valid, false);
    const err = res.errors.find(e => e.rule === 3 && e.key === 'f#');
    assert.ok(err, 'f# için Kural 3 hatası bekleniyor');
    assert.ok(err.message.includes("alias olarak yaz, anahtarı 'f sharp' gibi ayır"));
});

test('Kural 4: Aynı soruda iki farklı anahtarda çakışan alias', () => {
    const res = validateQuestionPool({
        genel: {
            q_conflict: {
                question: 'Başkentler?',
                acceptable_answers: {
                    ankara: ['ankara', 'Başkent'],
                    istanbul: ['istanbul', 'baskent']
                }
            }
        }
    });
    assert.equal(res.valid, false);
    assert.ok(res.errors.some(e => e.rule === 4 && e.questionId === 'q_conflict'));
});

test('Kural 5: Normalize sonrası boş kalan alias ve anahtar', () => {
    const res = validateQuestionPool({
        genel: {
            q_empty_norm: {
                question: 'Test?',
                acceptable_answers: {
                    '---': ['---'],
                    normal: ['normal', '!!!']
                }
            }
        }
    });
    assert.equal(res.valid, false);
    const rule5Errors = res.errors.filter(e => e.rule === 5);
    assert.equal(rule5Errors.length, 3);
});

test('Kural 6 & 8: Kendi listesinde olmayan anahtar ve çift boşluk uyarısı + otomatik düzeltme', () => {
    const res = validateQuestionPool({
        genel: {
            q_warn: {
                question: 'Meyve?',
                acceptable_answers: {
                    elma: ['  kırmızı   elma  ', 'yeşil elma']
                }
            }
        }
    });
    assert.equal(res.valid, true);
    assert.equal(res.errors.length, 0);
    assert.ok(res.warnings.some(w => w.rule === 6 && w.key === 'elma'));
    assert.ok(res.warnings.some(w => w.rule === 8 && w.key === 'elma'));

    const fixedAliases = res.fixedPool.genel.q_warn.acceptable_answers.elma;
    assert.deepEqual(fixedAliases, ['elma', 'kırmızı elma', 'yeşil elma']);
});

test('Kural 7: Uzun (>=7) ve mesafesi 1 olan anahtar çiftleri uyarısı, kısa ve rakam farklarının hariç tutulması', () => {
    const resWarn = validateQuestionPool({
        genel: {
            q_warn_dl: {
                question: 'Şirket?',
                acceptable_answers: {
                    alibaba: ['alibaba'],
                    alibabb: ['alibabb']
                }
            }
        }
    });
    assert.equal(resWarn.valid, true);
    const warn7 = resWarn.warnings.filter(w => w.rule === 7);
    assert.equal(warn7.length, 1);
    assert.ok(warn7[0].message.includes('alibaba'));
    assert.ok(warn7[0].message.includes('alibabb'));

    const resNoWarn = validateQuestionPool({
        genel: {
            q_short1: {
                question: 'İsimler?',
                acceptable_answers: {
                    ali: ['ali'],
                    ayla: ['ayla']
                }
            },
            q_short2: {
                question: 'Alan adı?',
                acceptable_answers: {
                    com: ['com'],
                    co: ['co']
                }
            },
            q_short3: {
                question: 'Tablet?',
                acceptable_answers: {
                    ipad: ['ipad'],
                    ipod: ['ipod']
                }
            },
            q_digit: {
                question: 'İşletim sistemi?',
                acceptable_answers: {
                    'windows 1': ['windows 1'],
                    'windows 10': ['windows 10'],
                    'iphone 15': ['iphone 15'],
                    'iphone 16': ['iphone 16']
                }
            }
        }
    });
    assert.equal(resNoWarn.valid, true);
    assert.equal(resNoWarn.warnings.filter(w => w.rule === 7).length, 0);
});

test('Kural 7: Soru bazında gruplama ve en fazla 5 örnek (+N daha)', () => {
    const res = validateQuestionPool({
        genel: {
            q_group: {
                question: 'Çoklu varyant?',
                acceptable_answers: {
                    aaaaaaa: ['aaaaaaa'],
                    aaaaaab: ['aaaaaab'],
                    aaaaaac: ['aaaaaac'],
                    aaaaaad: ['aaaaaad'],
                    aaaaaae: ['aaaaaae'],
                    aaaaaaf: ['aaaaaaf'],
                    aaaaaag: ['aaaaaag']
                }
            }
        }
    });
    assert.equal(res.valid, true);
    const warn7 = res.warnings.filter(w => w.rule === 7);
    assert.equal(warn7.length, 1);
    assert.ok(warn7[0].message.includes('+16 daha'));
});

test('Tamamen geçerli havuz: 0 hata, 0 uyarı', () => {
    const res = validateQuestionPool({
        bilim: {
            q_ok: {
                question: 'Su formülü?',
                acceptable_answers: {
                    h2o: ['h2o', 'su']
                }
            }
        }
    });
    assert.equal(res.valid, true);
    assert.equal(res.errors.length, 0);
    assert.equal(res.warnings.length, 0);
});

console.log(`\nToplam ${passed} test başarıyla geçti.`);
