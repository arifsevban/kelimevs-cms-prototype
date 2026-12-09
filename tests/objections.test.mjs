import assert from 'node:assert/strict';
import {
    OBJECTIONS_API_URL,
    fetchObjections,
    deleteObjection,
    removeObjectionItemFromGroups,
    processObjectionsGroups,
    renderObjectionsContentHTML
} from '../js/objections.js';

let passed = 0;
async function test(name, fn) {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
}

await test('fetchObjections: boş token veya 401 yanıtında "Token geçersiz" döner', async () => {
    const emptyRes = await fetchObjections({ token: '   ' });
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.status, 401);
    assert.equal(emptyRes.error, 'Token geçersiz');

    const mockFetch401 = async () => ({ status: 401, ok: false });
    const res401 = await fetchObjections({ token: 'bad-token' }, mockFetch401);
    assert.equal(res401.ok, false);
    assert.equal(res401.status, 401);
    assert.equal(res401.error, 'Token geçersiz');
});

await test('fetchObjections: ağ hatasını Türkçe mesajla yakalar', async () => {
    const mockFetchErr = async () => {
        throw new Error('Failed to fetch');
    };
    const res = await fetchObjections({ token: 'valid-token' }, mockFetchErr);
    assert.equal(res.ok, false);
    assert.ok(res.error.startsWith('Ağ hatası:'));
});

await test('fetchObjections: gerçek sunucu şeklini (questions, items, word) doğru okur', async () => {
    let calledUrl = '';
    let calledOptions = null;
    const mockFetchOk = async (url, options) => {
        calledUrl = url;
        calledOptions = options;
        return {
            ok: true,
            status: 200,
            json: async () => ({
                questions: [
                    {
                        questionId: 'q_1783891827689',
                        totalCount: 4,
                        byType: { typo_in_answer: 1, should_accept: 2, suggestion: 1 },
                        items: [
                            {
                                word: 'htc',
                                normalizedWord: 'htc',
                                type: 'should_accept',
                                count: 1,
                                firstAtMs: 1796768303091,
                                lastAtMs: 1796768303091
                            }
                        ]
                    }
                ],
                totalQuestions: 3,
                totalRecords: 7
            })
        };
    };

    const res = await fetchObjections(
        { token: 'secret-admin', limit: 250, type: 'should_accept', questionId: 'q_1783891827689' },
        mockFetchOk
    );

    assert.equal(res.ok, true);
    assert.equal(res.groups.length, 1);
    assert.equal(res.groups[0].questionId, 'q_1783891827689');
    assert.equal(res.groups[0].items[0].word, 'htc');
    assert.equal(res.totalQuestions, 3);
    assert.equal(res.totalRecords, 7);
    assert.ok(calledUrl.startsWith(OBJECTIONS_API_URL));
    assert.ok(calledUrl.includes('limit=200'));
    assert.ok(calledUrl.includes('type=should_accept'));
    assert.ok(calledUrl.includes('questionId=q_1783891827689'));
    assert.equal(calledOptions.method, 'GET');
    assert.equal(calledOptions.headers.Authorization, 'Bearer secret-admin');
});

await test('fetchObjections: questions alanı yoksa veya eksikse savunmacı biçimde boş döner', async () => {
    const mockFetchMissing = async () => ({
        ok: true,
        status: 200,
        json: async () => ({ totalQuestions: 0, totalRecords: 0 })
    });
    const res = await fetchObjections({ token: 'valid-token' }, mockFetchMissing);
    assert.equal(res.ok, true);
    assert.deepEqual(res.groups, []);
});

await test('processObjectionsGroups & renderObjectionsContentHTML: byType rozetleri, totalCount, items sıralaması ve fallback id', async () => {
    const groups = [
        {
            questionId: 'q_known',
            totalCount: 4,
            byType: { typo_in_answer: 1, should_accept: 2, suggestion: 1 },
            items: [
                { word: 'htc', normalizedWord: 'htc', type: 'should_accept', count: 1, firstAtMs: 1796768303091, lastAtMs: 1796768303091 },
                { word: 'nokiaa', normalizedWord: 'nokiaa', type: 'typo_in_answer', count: 3, firstAtMs: 1796768000000, lastAtMs: 1796768100000 }
            ]
        },
        {
            questionId: 'q_missing',
            totalCount: 10,
            byType: { should_accept: 7, suggestion: 3 }
            // items eksik -> savunmacı olarak [] olmalı
        }
    ];
    const questionsIndex = [
        { id: 'q_known', category: 'bilim_teknoloji', categoryLabel: 'Bilim ve Teknoloji', question: 'Telefon markası söyleyin.' }
    ];

    const sortedByCount = processObjectionsGroups(groups, { questionsIndex, sortBy: 'most_reported' });
    assert.equal(sortedByCount[0].questionId, 'q_missing');
    assert.equal(sortedByCount[0].questionText, 'q_missing');
    assert.equal(sortedByCount[0].hasQuestionInPool, false);
    assert.deepEqual(sortedByCount[0].items, []);

    assert.equal(sortedByCount[1].questionText, 'Telefon markası söyleyin.');
    assert.equal(sortedByCount[1].hasQuestionInPool, true);
    assert.equal(sortedByCount[1].items[0].word, 'nokiaa'); // count 3 > 1
    assert.equal(sortedByCount[1].items[1].word, 'htc');

    const sortedByLatest = processObjectionsGroups(groups, { questionsIndex, sortBy: 'latest' });
    const knownLatest = sortedByLatest.find(g => g.questionId === 'q_known');
    assert.equal(knownLatest.items[0].word, 'htc'); // lastAtMs 1796768303091 > 1796768100000
    assert.equal(knownLatest.items[1].word, 'nokiaa');

    const html = renderObjectionsContentHTML({ hasFetched: true, items: sortedByCount });
    assert.ok(html.includes('Telefon markası söyleyin.'));
    assert.ok(html.includes('q_missing'));
    assert.ok(html.includes('Toplam: <span class="font-mono">10</span>'));
    assert.ok(html.includes('Toplam: <span class="font-mono">4</span>'));
    assert.ok(html.includes('Cevapta Yazım Hatası'));
    assert.ok(html.includes('Doğru Sayılmalıydı'));
    assert.ok(html.includes('Öneri'));
    assert.ok(html.includes('htc'));
    assert.ok(html.includes('nokiaa'));
    assert.ok(html.includes('Soruyu Düzenle'));
    assert.ok(html.includes('Havuzda bulunamadı'));
});

await test('renderObjectionsContentHTML: yükleniyor, boş durum ve 401 hata durumları', async () => {
    const loadingHtml = renderObjectionsContentHTML({ loading: true });
    assert.ok(loadingHtml.includes('Geri bildirimler yükleniyor'));

    const emptyHtml = renderObjectionsContentHTML({ hasFetched: true, items: [] });
    assert.ok(emptyHtml.includes('Henüz geri bildirim yok'));

    const err401Html = renderObjectionsContentHTML({ hasFetched: true, error: 'Token geçersiz' });
    assert.ok(err401Html.includes('Token geçersiz'));
});

await test('deleteObjection: DELETE metodu, Authorization, Content-Type ve JSON gövdesi (URL temiz)', async () => {
    let calledUrl = '';
    let calledOptions = null;
    const mockFetchDel = async (url, options) => {
        calledUrl = url;
        calledOptions = options;
        return {
            ok: true,
            status: 200,
            json: async () => ({ ok: true, deleted: 1 })
        };
    };

    const res = await deleteObjection(
        { token: 'secret-admin', questionId: 'q_1783891827689', normalizedWord: 'htc', type: 'should_accept' },
        mockFetchDel
    );

    assert.equal(res.ok, true);
    assert.equal(res.deleted, 1);
    assert.equal(calledUrl, OBJECTIONS_API_URL);
    assert.ok(!calledUrl.includes('q_1783891827689'));
    assert.ok(!calledUrl.includes('htc'));
    assert.equal(calledOptions.method, 'DELETE');
    assert.equal(calledOptions.headers.Authorization, 'Bearer secret-admin');
    assert.equal(calledOptions.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(calledOptions.body), {
        questionId: 'q_1783891827689',
        normalizedWord: 'htc',
        type: 'should_accept'
    });
});

await test('deleteObjection: 401 ve ağ hatasında Türkçe hata döner', async () => {
    const res401 = await deleteObjection(
        { token: 'bad', questionId: 'q1', normalizedWord: 'w', type: 'suggestion' },
        async () => ({ ok: false, status: 401 })
    );
    assert.equal(res401.ok, false);
    assert.equal(res401.status, 401);
    assert.equal(res401.error, 'Token geçersiz');

    const resNet = await deleteObjection(
        { token: 'ok', questionId: 'q1', normalizedWord: 'w', type: 'suggestion' },
        async () => { throw new Error('Network error'); }
    );
    assert.equal(resNet.ok, false);
    assert.equal(resNet.error, 'Silinemedi, tekrar dene');
});

await test('removeObjectionItemFromGroups: satır ve toplamları günceller, boşalan grubu kaldırır', async () => {
    const groups = [
        {
            questionId: 'q_1',
            totalCount: 4,
            byType: { should_accept: 1, typo_in_answer: 3 },
            items: [
                { word: 'htc', normalizedWord: 'htc', type: 'should_accept', count: 1, lastAtMs: 1000 },
                { word: 'nokiaa', normalizedWord: 'nokiaa', type: 'typo_in_answer', count: 3, lastAtMs: 2000 }
            ]
        }
    ];

    const afterFirst = removeObjectionItemFromGroups(groups, {
        questionId: 'q_1',
        normalizedWord: 'htc',
        type: 'should_accept'
    });
    assert.equal(afterFirst.length, 1);
    assert.equal(afterFirst[0].totalCount, 3);
    assert.equal(afterFirst[0].byType.should_accept, undefined);
    assert.equal(afterFirst[0].byType.typo_in_answer, 3);
    assert.equal(afterFirst[0].items.length, 1);

    const afterSecond = removeObjectionItemFromGroups(afterFirst, {
        questionId: 'q_1',
        normalizedWord: 'nokiaa',
        type: 'typo_in_answer'
    });
    assert.equal(afterSecond.length, 0);

    const emptyHtml = renderObjectionsContentHTML({ hasFetched: true, items: afterSecond });
    assert.ok(emptyHtml.includes('Henüz geri bildirim yok'));
});

await test('renderObjectionsContentHTML: satır içi onay adımı ve iptalde istek atılmaması', async () => {
    const html = renderObjectionsContentHTML({
        hasFetched: true,
        items: [
            {
                questionId: 'q_1',
                questionText: 'Soru?',
                hasQuestionInPool: false,
                totalCount: 1,
                byType: { suggestion: 1 },
                items: [{ word: 'elma', normalizedWord: 'elma', type: 'suggestion', count: 1, lastAtMs: 1000 }]
            }
        ],
        confirmTarget: { questionId: 'q_1', normalizedWord: 'elma', type: 'suggestion' }
    });
    assert.ok(html.includes('Bu geri bildirim kalıcı olarak silinecek. Geri alınamaz.'));
    assert.ok(html.includes('objection-delete-cancel-btn'));
    assert.ok(html.includes('objection-delete-confirm-btn'));
});

console.log(`\nToplam ${passed} test başarıyla geçti.`);
