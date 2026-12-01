import fs from 'node:fs';
import path from 'node:path';
import { validateQuestionPool } from '../js/pool-validator.js';

const fileArg = process.argv[2];

if (!fileArg) {
    console.error('Kullanım: node tools/validate-pool.mjs <dosya.json>');
    process.exit(1);
}

const resolvedPath = path.resolve(process.cwd(), fileArg);

let rawText;
try {
    rawText = fs.readFileSync(resolvedPath, 'utf8');
} catch (err) {
    console.error(`Dosya okunamadı (${fileArg}): ${err.message}`);
    process.exit(1);
}

let parsed;
try {
    parsed = JSON.parse(rawText);
} catch (err) {
    console.error(`Geçersiz JSON (${fileArg}): ${err.message}`);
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

const result = validateQuestionPool(questionsPool);

console.log(`Denetlenen: ${result.stats.totalQuestions} soru, ${result.stats.totalKeys} anahtar`);
console.log(`Hata sayısı: ${result.stats.errorCount}`);
console.log(`Uyarı sayısı: ${result.stats.warningCount}`);

if (result.errors.length > 0) {
    console.log('\n--- HATALAR ---');
    for (const err of result.errors) {
        const keyPart = err.key ? ` | anahtar: ${err.key}` : '';
        console.log(`[HATA] [${err.category}] ${err.questionId}${keyPart} -> ${err.message}`);
    }
}

if (result.warnings.length > 0) {
    console.log('\n--- UYARILAR ---');
    for (const warn of result.warnings) {
        const keyPart = warn.key ? ` | anahtar: ${warn.key}` : '';
        console.log(`[UYARI] [${warn.category}] ${warn.questionId}${keyPart} -> ${warn.message}`);
    }
}

process.exit(result.valid ? 0 : 1);
