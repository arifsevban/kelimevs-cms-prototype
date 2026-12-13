import assert from 'node:assert/strict';
import {
    USER_REPORTS_API_URL,
    USER_PHOTO_BLOCK_BASE_URL,
    sanitizePhotoUrl,
    fetchUserReports,
    setUserPhotoBlock,
    deleteUserReports,
    updateReportPhotoBlocked,
    removeUserReportFromList,
    renderUserReportsContentHTML
} from '../js/userReports.js';

let passed = 0;
async function test(name, fn) {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
}

await test('sanitizePhotoUrl: yalnızca https ve googleusercontent.com (alt alanlar dahil) kabul edilir', async () => {
    assert.equal(
        sanitizePhotoUrl('https://lh3.googleusercontent.com/a/example=s128-c'),
        'https://lh3.googleusercontent.com/a/example=s128-c'
    );
    assert.equal(
        sanitizePhotoUrl('https://googleusercontent.com/img.png'),
        'https://googleusercontent.com/img.png'
    );
    assert.equal(sanitizePhotoUrl('http://lh3.googleusercontent.com/a/example'), null);
    assert.equal(sanitizePhotoUrl('https://evil.com/photo.jpg'), null);
    assert.equal(sanitizePhotoUrl('https://fakegoogleusercontent.com/a.jpg'), null);
    assert.equal(sanitizePhotoUrl(null), null);
});

await test('fetchUserReports: boş token ve 401 yanıtında "Token geçersiz" döner', async () => {
    const emptyRes = await fetchUserReports({ token: '  ' });
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.status, 401);
    assert.equal(emptyRes.error, 'Token geçersiz');

    const res401 = await fetchUserReports(
        { token: 'wrong' },
        async () => ({ ok: false, status: 401 })
    );
    assert.equal(res401.ok, false);
    assert.equal(res401.status, 401);
    assert.equal(res401.error, 'Token geçersiz');
});

await test('fetchUserReports: filtre sorgu parametrelerini ve gerçek yanıt şeklini okur', async () => {
    let calledUrl = '';
    let calledHeaders = null;
    const mockFetch = async (url, opts) => {
        calledUrl = url;
        calledHeaders = opts.headers;
        return {
            ok: true,
            status: 200,
            json: async () => ({
                reports: [
                    {
                        uid: 'user_abc123',
                        nickname: 'KelimeUstasi',
                        photoUrl: 'https://lh3.googleusercontent.com/a/example=s128-c',
                        useGooglePhoto: true,
                        photoBlocked: false,
                        reporterCount: 4,
                        totalReports: 6,
                        byReason: { inappropriate_nickname: 1, cheating: 2, profile_photo: 3, other: 0 },
                        lastReportedAtMs: 1733800000000
                    }
                ],
                total: 1
            })
        };
    };

    const res = await fetchUserReports(
        { token: 'admin-tok', limit: 100, reason: 'cheating', blocked: 'false' },
        mockFetch
    );
    assert.equal(res.ok, true);
    assert.equal(res.total, 1);
    assert.equal(res.reports.length, 1);
    assert.ok(calledUrl.startsWith(USER_REPORTS_API_URL));
    assert.ok(calledUrl.includes('limit=100'));
    assert.ok(calledUrl.includes('reason=cheating'));
    assert.ok(calledUrl.includes('blocked=false'));
    assert.equal(calledHeaders.Authorization, 'Bearer admin-tok');
});

await test('renderUserReportsContentHTML: gerçek yanıt render, reporterCount/totalReports etiketleri ve geçersiz/null foto yedeği', async () => {
    const reports = [
        {
            uid: 'user_abc123',
            nickname: 'KelimeUstasi',
            photoUrl: 'https://lh3.googleusercontent.com/a/example=s128-c',
            useGooglePhoto: true,
            photoBlocked: false,
            reporterCount: 4,
            totalReports: 6,
            byReason: { inappropriate_nickname: 1, cheating: 2, profile_photo: 3, other: 0 },
            lastReportedAtMs: 1733800000000
        },
        {
            uid: 'user_no_photo',
            nickname: 'GizliOyuncu',
            photoUrl: 'https://evil.example.com/bad.jpg',
            useGooglePhoto: false,
            photoBlocked: true,
            reporterCount: 2,
            totalReports: 2,
            byReason: { inappropriate_nickname: 0, cheating: 0, profile_photo: 2, other: 0 },
            lastReportedAtMs: 1733800000000
        }
    ];

    const html = renderUserReportsContentHTML({ hasFetched: true, reports });
    assert.ok(html.includes('KelimeUstasi'));
    assert.ok(html.includes('user_abc123'));
    assert.ok(html.includes('https://lh3.googleusercontent.com/a/example=s128-c'));
    assert.ok(html.includes('4</strong> farklı kişi bildirdi'));
    assert.ok(html.includes('Toplam şikayet: <strong class="font-mono text-white">6</strong>'));
    assert.ok(html.includes('Uygunsuz takma ad'));
    assert.ok(html.includes('Hile'));
    assert.ok(html.includes('Uygunsuz fotoğraf'));
    assert.ok(html.includes('Diğer'));
    assert.ok(html.includes('Fotoğrafı gizle'));

    assert.ok(html.includes('GizliOyuncu'));
    assert.ok(!html.includes('https://evil.example.com/bad.jpg'));
    assert.ok(html.includes('Fotoğraf yok'));
    assert.ok(html.includes('Fotoğraf gizli'));
    assert.ok(html.includes('Fotoğrafı kapattı'));
    assert.ok(html.includes('Fotoğrafı geri aç'));

    const emptyHtml = renderUserReportsContentHTML({ hasFetched: true, reports: [] });
    assert.ok(emptyHtml.includes('Şikayet yok'));
});

await test('setUserPhotoBlock: POST gövdesi, 404/410 hataları ve yerel durum güncellemesi', async () => {
    let calledUrl = '';
    let calledOpts = null;
    const resOk = await setUserPhotoBlock(
        { token: 'tok', uid: 'user_abc123', blocked: true },
        async (url, opts) => {
            calledUrl = url;
            calledOpts = opts;
            return { ok: true, status: 200, json: async () => ({ ok: true, photoBlocked: true }) };
        }
    );
    assert.equal(resOk.ok, true);
    assert.equal(resOk.photoBlocked, true);
    assert.equal(calledUrl, `${USER_PHOTO_BLOCK_BASE_URL}/user_abc123/photo-block`);
    assert.equal(calledOpts.method, 'POST');
    assert.deepEqual(JSON.parse(calledOpts.body), { blocked: true });

    const updated = updateReportPhotoBlocked([{ uid: 'user_abc123', photoBlocked: false }], 'user_abc123', true);
    assert.equal(updated[0].photoBlocked, true);

    const res404 = await setUserPhotoBlock(
        { token: 'tok', uid: 'u1', blocked: true },
        async () => ({ ok: false, status: 404 })
    );
    assert.equal(res404.error, 'Kullanıcı bulunamadı');

    const res410 = await setUserPhotoBlock(
        { token: 'tok', uid: 'u1', blocked: true },
        async () => ({ ok: false, status: 410 })
    );
    assert.equal(res410.status, 410);
    assert.equal(res410.error, 'Hesap silinmiş');
});

await test('deleteUserReports: tümü ve tek sebep sorgusu, yerel liste kaldırma ve hata durumunda kartın kalması', async () => {
    const urls = [];
    const mockDel = async (url, opts) => {
        urls.push({ url, method: opts.method });
        return { ok: true, status: 200, json: async () => ({ ok: true, deleted: 6 }) };
    };

    const resAll = await deleteUserReports({ token: 'tok', uid: 'user_abc123' }, mockDel);
    assert.equal(resAll.ok, true);
    assert.equal(resAll.deleted, 6);
    assert.equal(urls[0].method, 'DELETE');
    assert.equal(urls[0].url, `${USER_REPORTS_API_URL}/user_abc123`);

    const resReason = await deleteUserReports({ token: 'tok', uid: 'user_abc123', reason: 'cheating' }, mockDel);
    assert.equal(resReason.ok, true);
    assert.equal(urls[1].url, `${USER_REPORTS_API_URL}/user_abc123?reason=cheating`);

    const list = [
        { uid: 'user_abc123', byReason: { cheating: 2, other: 1 } },
        { uid: 'user_other', byReason: { cheating: 1 } }
    ];
    const afterReason = removeUserReportFromList(list, 'user_abc123', 'cheating');
    assert.equal(afterReason.length, 2);
    assert.equal(afterReason[0].byReason.cheating, 0);

    const afterAll = removeUserReportFromList(afterReason, 'user_abc123', 'all');
    assert.equal(afterAll.length, 1);
    assert.equal(afterAll[0].uid, 'user_other');

    // Hata durumunda yerel liste değişmez (kart kalır)
    const errRes = await deleteUserReports(
        { token: 'tok', uid: 'user_other' },
        async () => { throw new Error('Network'); }
    );
    assert.equal(errRes.ok, false);
    assert.equal(errRes.error, 'İşlem yapılamadı, tekrar dene');
    assert.equal(afterAll.length, 1);
});

await test('otherDetails: dolu liste, XSS kaçışlama, satır sonu ve uzun metin taşma sınıfları', async () => {
    const reports = [
        {
            uid: 'u_det',
            nickname: 'TestOyuncu',
            photoUrl: null,
            useGooglePhoto: true,
            photoBlocked: false,
            reporterCount: 3,
            totalReports: 5,
            byReason: { inappropriate_nickname: 0, cheating: 0, profile_photo: 0, other: 5 },
            lastReportedAtMs: 1733800000000,
            otherDetails: [
                {
                    id: 'd1',
                    details: 'İlk satır\nİkinci satır',
                    createdAt: 1733800000000
                },
                {
                    id: 'd"2<x>',
                    details: '<script>alert(1)</script><img onerror=alert(1)>"><svg onload=alert(1)>&lt;b&gt;',
                    createdAt: 1733799000000
                },
                {
                    id: 'd3',
                    details: 'a'.repeat(120),
                    createdAt: 1733798000000
                }
            ]
        }
    ];

    const htmlAll = renderUserReportsContentHTML({ hasFetched: true, reports, reasonFilter: 'all' });
    assert.ok(htmlAll.includes('Diğer açıklamalar (3)'));
    assert.ok(!htmlAll.includes('<details open'));
    assert.ok(!htmlAll.includes('en yeni 10 açıklama'));
    assert.ok(htmlAll.includes('İlk satır\nİkinci satır'));
    assert.ok(htmlAll.includes('whitespace-pre-wrap'));
    assert.ok(htmlAll.includes('break-words'));
    assert.ok(htmlAll.includes('[overflow-wrap:anywhere]'));
    assert.ok(htmlAll.includes('max-h-56 overflow-y-auto'));

    // XSS kaçışlama kontrolü: çalışabilir etiket YOK
    assert.ok(!htmlAll.includes('<script>'));
    assert.ok(!htmlAll.includes('<img onerror='));
    assert.ok(!htmlAll.includes('<svg onload='));
    assert.ok(htmlAll.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(htmlAll.includes('&lt;img onerror=alert(1)&gt;'));
    assert.ok(htmlAll.includes('&quot;&gt;&lt;svg onload=alert(1)&gt;'));
    assert.ok(htmlAll.includes('&amp;lt;b&amp;gt;'));
    assert.ok(htmlAll.includes('data-detail-id="d&quot;2&lt;x&gt;"'));

    // reason='other' iken <details open>
    const htmlOther = renderUserReportsContentHTML({ hasFetched: true, reports, reasonFilter: 'other' });
    assert.ok(htmlOther.includes('<details open'));
});

await test('otherDetails: yok/null/boş/dizi olmayan (eski sunucu) ve 10 kayıt notu', async () => {
    const legacyReports = [
        { uid: 'u1', nickname: 'A', byReason: { other: 1 } },
        { uid: 'u2', nickname: 'B', byReason: { other: 1 }, otherDetails: null },
        { uid: 'u3', nickname: 'C', byReason: { other: 1 }, otherDetails: [] },
        { uid: 'u4', nickname: 'D', byReason: { other: 1 }, otherDetails: 'gecersiz' }
    ];
    const htmlLegacy = renderUserReportsContentHTML({ hasFetched: true, reports: legacyReports });
    assert.ok(!htmlLegacy.includes('<details'));
    assert.ok(!htmlLegacy.includes('Diğer açıklamalar'));

    const tenItems = Array.from({ length: 10 }, (_, idx) => ({
        id: `d_${idx}`,
        details: `Açıklama ${idx + 1}`,
        createdAt: 1733800000000 - idx * 1000
    }));
    const htmlTen = renderUserReportsContentHTML({
        hasFetched: true,
        reports: [{ uid: 'u10', nickname: 'Onlu', byReason: { other: 12 }, otherDetails: tenItems }]
    });
    assert.ok(htmlTen.includes('Diğer açıklamalar (10)'));
    assert.ok(htmlTen.includes('en yeni 10 açıklama'));
});

await test('removeUserReportFromList: other kapatılınca otherDetails boşalır, cheating kapatılınca korunur', async () => {
    const sampleDetails = [{ id: 'd1', details: 'Serbest açıklama', createdAt: 1733800000000 }];
    const list = [
        {
            uid: 'u_mix',
            byReason: { cheating: 2, other: 1 },
            otherDetails: sampleDetails
        }
    ];

    const afterCheating = removeUserReportFromList(list, 'u_mix', 'cheating');
    assert.equal(afterCheating.length, 1);
    assert.equal(afterCheating[0].byReason.cheating, 0);
    assert.deepEqual(afterCheating[0].otherDetails, sampleDetails);

    const afterOther = removeUserReportFromList(list, 'u_mix', 'other');
    assert.equal(afterOther.length, 1);
    assert.equal(afterOther[0].byReason.other, 0);
    assert.deepEqual(afterOther[0].otherDetails, []);
});

console.log(`\nToplam ${passed} test başarıyla geçti.`);
