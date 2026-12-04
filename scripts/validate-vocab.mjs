import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../src/data');

const requiredFields = ['id', 'word', 'phonetic', 'pos', 'meaning', 'example', 'exampleCn'];
const seenIds = new Set();
const seenWords = new Set();

let totalWords = 0;
let hasError = false;

for (let day = 1; day <= 7; day++) {
  const filePath = path.join(dataDir, `day${day}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`Missing file: ${filePath}`);
    hasError = true;
    continue;
  }

  const items = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  if (!Array.isArray(items)) {
    console.error(`day${day}.json is not an array`);
    hasError = true;
    continue;
  }

  if (items.length !== 50) {
    console.error(`day${day}.json has ${items.length} words (expected 50)`);
    hasError = true;
  }

  items.forEach((item, idx) => {
    for (const field of requiredFields) {
      if (typeof item[field] !== 'string' || item[field].trim() === '') {
        console.error(`day${day}.json[${idx}] missing or empty field "${field}"`);
        hasError = true;
      }
    }

    const idKey = String(item.id).trim();
    if (seenIds.has(idKey)) {
      console.error(`Duplicate id "${idKey}" in day${day}.json[${idx}]`);
      hasError = true;
    }
    seenIds.add(idKey);

    const wordKey = String(item.word).trim().toLowerCase();
    if (seenWords.has(wordKey)) {
      console.error(`Duplicate word "${item.word}" in day${day}.json[${idx}]`);
      hasError = true;
    }
    seenWords.add(wordKey);
  });

  totalWords += items.length;
  console.log(`day${day}.json: ${items.length} words OK`);
}

console.log(`Total words: ${totalWords}`);
if (totalWords !== 350) {
  console.error(`Expected 350 total words, got ${totalWords}`);
  hasError = true;
}

if (hasError) {
  process.exit(1);
}

console.log('✅ All 7 days validated: 350 unique words, 50/day, all fields complete.');
