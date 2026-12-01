import fs from 'node:fs';
import path from 'node:path';

// Kategori bazlı hedef soru sayıları (gerektiğinde buradan güncellenebilir)
const CATEGORY_TARGETS = {
    film_diz: 36,
    tarih: 37,
    spor: 40,
    cografya: 34,
    muzik: 30,
    genel_kultur: 63,
    yemek: 30,
    bilim_teknoloji: 30,
    gunluk_yasam: 30
};

const inputArg = process.argv[2];
const outputArg = process.argv[3] || 'mevcut_sorular.md';

if (!inputArg) {
    console.error('Kullanım: node tools/mevcut-sorular-olustur.mjs <cms_yedek.json> [cikti.md]');
    process.exit(1);
}

const inputPath = path.resolve(process.cwd(), inputArg);
const outputPath = path.resolve(process.cwd(), outputArg);

let rawText;
try {
    rawText = fs.readFileSync(inputPath, 'utf8');
} catch (err) {
    console.error(`Dosya okunamadı (${inputArg}): ${err.message}`);
    process.exit(1);
}

let parsed;
try {
    parsed = JSON.parse(rawText);
} catch (err) {
    console.error(`Geçersiz JSON (${inputArg}): ${err.message}`);
    process.exit(1);
}

if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    console.error('Geçersiz girdi: JSON kökü bir nesne olmalıdır.');
    process.exit(1);
}

const questionsPool =
    parsed.questions_pool && typeof parsed.questions_pool === 'object' && !Array.isArray(parsed.questions_pool)
        ? parsed.questions_pool
        : parsed;

const allCategories = new Set([
    ...Object.keys(CATEGORY_TARGETS),
    ...Object.keys(questionsPool)
]);

const rows = [];
let totalCurrent = 0;
let totalTarget = 0;
let totalMissing = 0;

for (const category of allCategories) {
    const catObj = questionsPool[category];
    const questions = [];

    if (catObj && typeof catObj === 'object' && !Array.isArray(catObj)) {
        for (const qData of Object.values(catObj)) {
            if (qData && typeof qData.question === 'string' && qData.question.trim()) {
                questions.push(qData.question.trim());
            }
        }
    }

    const current = questions.length;
    const target = Object.prototype.hasOwnProperty.call(CATEGORY_TARGETS, category)
        ? CATEGORY_TARGETS[category]
        : 0;
    const missing = Math.max(target - current, 0);

    totalCurrent += current;
    totalTarget += target;
    totalMissing += missing;

    rows.push({
        category,
        current,
        target,
        missing,
        questions
    });
}

// En çok eksiği olan kategori en üstte; eşitlikte hedefi büyük olan, sonra alfabetik
rows.sort((a, b) => {
    if (b.missing !== a.missing) return b.missing - a.missing;
    if (b.target !== a.target) return b.target - a.target;
    return a.category.localeCompare(b.category, 'tr');
});

const lines = [];
lines.push(`# KelimeVS - Havuzdaki Mevcut Sorular (toplam ${totalCurrent})`);
lines.push('');
lines.push('Bu listedeki konularla aynı ya da çok yakın soru ÜRETME. Yakın konu varsa farklı bir açıdan sor.');
lines.push('');
lines.push('## Kategori durumu');
lines.push('');
lines.push('| kategori | şu an | hedef | eksik |');
lines.push('|---|---:|---:|---:|');

for (const r of rows) {
    lines.push(`| ${r.category} | ${r.current} | ${r.target} | ${r.missing} |`);
}
lines.push(`| **Toplam** | **${totalCurrent}** | **${totalTarget}** | **${totalMissing}** |`);
lines.push('');

for (const r of rows) {
    lines.push(`## ${r.category} (${r.current} soru)`);
    lines.push('');
    if (r.questions.length === 0) {
        lines.push('- *(Bu kategoride henüz soru yok)*');
    } else {
        for (const qText of r.questions) {
            lines.push(`- ${qText}`);
        }
    }
    lines.push('');
}

fs.writeFileSync(outputPath, lines.join('\n'), 'utf8');
console.log(`Oluşturuldu: ${outputArg} (${totalCurrent} soru, toplam eksik: ${totalMissing})`);
