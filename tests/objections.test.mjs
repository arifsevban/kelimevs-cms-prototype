import assert from 'node:assert/strict';
import {
    OBJECTIONS_API_URL,
    fetchObjections,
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

await test('fetchObjections: Authorization header ve sorgu parametrelerini doğru gönderir', async () => {
    let calledUrl = '';
    let calledOptions = null;
    const mockFetchOk = async (url, options) => {
        calledUrl = url;
        calledOptions = options;
        return {
            ok: true,
            status: 200,
            json: async () => ({
                objections: [
                    {
                        questionId: 'q_1',
                        totalCount: 5,
                        byType: { should_accept: 3, typo_in_answer: 2 },
                        words: [{ displayWord: 'c sharp', count: 3, lastAtMs: 1700000000000 }]
                    }
                ]
            })
        };
    };

    const res = await fetchObjections(
        { token: 'secret-admin', limit: 250, type: 'should_accept', questionId: 'q_1' },
        mockFetchOk
    );

    assert.equal(res.ok, true);
    assert.equal(res.groups.length, 1);
    assert.ok(calledUrl.startsWith(OBJECTIONS_API_URL));
    assert.ok(calledUrl.includes('limit=200'));
    assert.ok(calledUrl.includes('type=should_accept'));
    assert.ok(calledUrl.includes('questionId=q_1'));
    assert.equal(calledOptions.method, 'GET');
    assert.equal(calledOptions.headers.Authorization, 'Bearer secret-admin');
});

await test('processObjectionsGroups & renderObjectionsContentHTML: liste render, fallback id, filtre ve sıralama', async () => {
    const groups = [
        {
            questionId: 'q_known',
            totalCount: 4,
            byType: { typo_in_answer: 4 },
            words: [{ displayWord: 'ankaraa', count: 4, lastAtMs: 1700000000000 }]
        },
        {
            questionId: 'q_missing',
            totalCount: 10,
            byType: { should_accept: 7, suggestion: 3 },
            words: [{ displayWord: 'izmir', count: 10, lastAtMs: 1700000500000 }]
        }
    ];
    const questionsIndex = [
        { id: 'q_known', category: 'cografya', categoryLabel: 'Coğrafya', question: 'Türkiye şehirleri?' }
    ];

    const sortedByCount = processObjectionsGroups(groups, { questionsIndex, sortBy: 'most_reported' });
    assert.equal(sortedByCount[0].questionId, 'q_missing');
    assert.equal(sortedByCount[0].questionText, 'q_missing');
    assert.equal(sortedByCount[0].hasQuestionInPool, false);
    assert.equal(sortedByCount[1].questionText, 'Türkiye şehirleri?');
    assert.equal(sortedByCount[1].hasQuestionInPool, true);

    const filteredTypo = processObjectionsGroups(groups, { questionsIndex, typeFilter: 'typo_in_answer' });
    assert.equal(filteredTypo.length, 1);
    assert.equal(filteredTypo[0].questionId, 'q_known');

    const html = renderObjectionsContentHTML({ hasFetched: true, items: sortedByCount });
    assert.ok(html.includes('Türkiye şehirleri?'));
    assert.ok(html.includes('q_missing'));
    assert.ok(html.includes('Cevapta Yazım Hatası'));
    assert.ok(html.includes('Doğru Sayılmalıydı'));
    assert.ok(html.includes('Öneri'));
    assert.ok(html.includes('ankaraa'));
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

console.log(`\nToplam ${passed} test başarıyla geçti.`);
