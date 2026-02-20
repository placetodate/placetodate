
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.join(__dirname, '../public');
const ASSETS_DIR = path.join(__dirname, '../src/assets/avatars');

async function inspectDir(dir, pattern) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir).filter(f => f.match(pattern));

    console.log(`\nInspecting ${dir} (${files.length} files):`);

    for (const file of files.slice(0, 5)) { // Check first 5
        const filepath = path.join(dir, file);
        try {
            const metadata = await sharp(filepath).metadata();
            console.log(`  ${file}: ${metadata.width}x${metadata.height}`);
        } catch (err) {
            console.error(`  Error reading ${file}: ${err.message}`);
        }
    }
}

async function run() {
    await inspectDir(PUBLIC_DIR, /Gemini_Generated_Image_.*\.png$/);
    await inspectDir(ASSETS_DIR, /generated_avatar_.*\.png$/);
}

run();
