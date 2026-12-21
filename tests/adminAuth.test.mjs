import assert from 'node:assert/strict';
import {
    ADMIN_AUTH_STORAGE_KEY,
    ADMIN_REMEMBER_TTL_MS,
    ADMIN_VERIFY_URL,
    getToken,
    setToken,
    clearToken,
    isAuthed,
    isRemembered,
    verifyStoredToken
} from '../js/adminAuth.js';
import { fetchObjections } from '../js/objections.js';
import { fetchUserReports } from '../js/userReports.js';

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem(k) { return map.has(k) ? map.get(k) : null; },
        setItem(k, v) { map.set(k, String(v)); },
        removeItem(k) { map.delete(k); },
        clear() { map.clear(); }
    };
}

let passed = 0;
async function test(name, fn) {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
}

await test('hatırla kapalı: yalnızca sessionStorage kullanılır, sekme kapanınca tekrar sorar', async () => {
    const storages = { session: createMemoryStorage(), local: createMemoryStorage() };
    const fakeToken = 'fake-session-tok-123';

    setToken(fakeToken, false, storages);
    assert.equal(getToken(storages), fakeToken);
    assert.equal(isAuthed(storages), true);
    assert.equal(isRemembered(storages), false);
    assert.equal(storages.local.getItem(ADMIN_AUTH_STORAGE_KEY), null);
    assert.equal(storages.session.getItem(ADMIN_AUTH_STORAGE_KEY), fakeToken);

    // Sekme kapanınca (sessionStorage temizlenir)
    storages.session.clear();
    assert.equal(getToken(storages), '');
    assert.equal(isAuthed(storages), false);
});

await test('hatırla açık: localStorage 14 gün süreli saklar, yeni sekmede tekrar sormaz', async () => {
    const storages = { session: createMemoryStorage(), local: createMemoryStorage() };
    const now = 1700000000000;
    const fakeToken = 'fake-remember-tok-456';

    setToken(fakeToken, true, storages, now);
    assert.equal(storages.session.getItem(ADMIN_AUTH_STORAGE_KEY), null);
    assert.ok(storages.local.getItem(ADMIN_AUTH_STORAGE_KEY));

    // Yeni sekme (sessionStorage boş), 13 gün sonra hala geçerli
    const after13Days = now + 13 * 24 * 60 * 60 * 1000;
    assert.equal(getToken(storages, after13Days), fakeToken);
    assert.equal(isAuthed(storages, after13Days), true);
    assert.equal(isRemembered(storages, after13Days), true);
});

await test('süre dolmuş localStorage token otomatik silinir', async () => {
    const storages = { session: createMemoryStorage(), local: createMemoryStorage() };
    const now = 1700000000000;
    setToken('fake-expired-tok', true, storages, now);

    const after14Days = now + ADMIN_REMEMBER_TTL_MS + 1;
    assert.equal(getToken(storages, after14Days), '');
    assert.equal(isAuthed(storages, after14Days), false);
    assert.equal(storages.local.getItem(ADMIN_AUTH_STORAGE_KEY), null);
});

await test('verifyStoredToken: 200 geçerli, 401/403 siler, ağ hatası tokenı silmez', async () => {
    const storages = { session: createMemoryStorage(), local: createMemoryStorage() };
    const fakeToken = 'fake-verify-tok-789';
    setToken(fakeToken, true, storages);

    // 200 OK
    let calledUrl = '';
    let calledAuth = '';
    const resOk = await verifyStoredToken(async (url, opts) => {
        calledUrl = url;
        calledAuth = opts.headers.Authorization;
        return { ok: true, status: 200 };
    }, storages);
    assert.equal(resOk.status, 'valid');
    assert.equal(calledUrl, ADMIN_VERIFY_URL);
    assert.ok(!calledUrl.includes(fakeToken));
    assert.equal(calledAuth, `Bearer ${fakeToken}`);
    assert.equal(isAuthed(storages), true);

    // Ağ hatası -> token SİLİNMEZ, hata mesajında token YOK
    const resNet = await verifyStoredToken(async () => {
        throw new Error('Failed to fetch');
    }, storages);
    assert.equal(resNet.status, 'network_error');
    assert.ok(!resNet.error.includes(fakeToken));
    assert.equal(isAuthed(storages), true);

    // 401 -> token silinir
    const res401 = await verifyStoredToken(async () => ({ ok: false, status: 401 }), storages);
    assert.equal(res401.status, 'unauthorized');
    assert.ok(!res401.error.includes(fakeToken));
    assert.equal(isAuthed(storages), false);
    assert.equal(storages.local.getItem(ADMIN_AUTH_STORAGE_KEY), null);

    // 403 -> token silinir
    setToken(fakeToken, false, storages);
    const res403 = await verifyStoredToken(async () => ({ ok: false, status: 403 }), storages);
    assert.equal(res403.status, 'unauthorized');
    assert.equal(isAuthed(storages), false);
    assert.equal(storages.session.getItem(ADMIN_AUTH_STORAGE_KEY), null);
});

await test('clearToken (çıkış): her iki depolamadaki tokenı siler', async () => {
    const storages = { session: createMemoryStorage(), local: createMemoryStorage() };
    storages.session.setItem(ADMIN_AUTH_STORAGE_KEY, 'fake-a');
    storages.local.setItem(ADMIN_AUTH_STORAGE_KEY, JSON.stringify({ token: 'fake-b', expiresAt: Date.now() + 10000 }));

    clearToken(storages);
    assert.equal(storages.session.getItem(ADMIN_AUTH_STORAGE_KEY), null);
    assert.equal(storages.local.getItem(ADMIN_AUTH_STORAGE_KEY), null);
    assert.equal(isAuthed(storages), false);
});

await test('API çağrıları ortak auth modülünü kullanır ve 401/403 yanıtında tokenı temizler', async () => {
    globalThis.sessionStorage = createMemoryStorage();
    globalThis.localStorage = createMemoryStorage();

    const fakeToken = 'fake-shared-tok-xyz';
    setToken(fakeToken, true);

    const obj401 = await fetchObjections({ limit: 5 }, async () => ({ ok: false, status: 401 }));
    assert.equal(obj401.ok, false);
    assert.equal(obj401.unauthorized, true);
    assert.ok(!obj401.error.includes(fakeToken));
    assert.equal(isAuthed(), false);

    setToken(fakeToken, false);
    const rep403 = await fetchUserReports({ limit: 5 }, async () => ({ ok: false, status: 403 }));
    assert.equal(rep403.ok, false);
    assert.equal(rep403.unauthorized, true);
    assert.ok(!rep403.error.includes(fakeToken));
    assert.equal(isAuthed(), false);
});

console.log(`\nToplam ${passed} test başarıyla geçti.`);
