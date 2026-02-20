
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.join(__dirname, '../public');
const OUTPUT_DIR = path.join(__dirname, '../src/assets/avatars');

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function processImage(filename) {
    const startPath = path.join(PUBLIC_DIR, filename);
    const metadata = await sharp(startPath).metadata();

    // Base name without extension
    const baseName = path.parse(filename).name.replace(/Gemini_Generated_Image_/, 'imported_avatar_');

    if (metadata.width === 2048 && metadata.height === 2048) {
        console.log(`Splitting 2048 grid: ${filename}`);
        // Split into 4 (1024x1024)
        await sharp(startPath).extract({ left: 0, top: 0, width: 1024, height: 1024 }).toFile(path.join(OUTPUT_DIR, `${baseName}_1.png`));
        await sharp(startPath).extract({ left: 1024, top: 0, width: 1024, height: 1024 }).toFile(path.join(OUTPUT_DIR, `${baseName}_2.png`));
        await sharp(startPath).extract({ left: 0, top: 1024, width: 1024, height: 1024 }).toFile(path.join(OUTPUT_DIR, `${baseName}_3.png`));
        await sharp(startPath).extract({ left: 1024, top: 1024, width: 1024, height: 1024 }).toFile(path.join(OUTPUT_DIR, `${baseName}_4.png`));
        console.log(`  -> Created 4 images`);
    } else if (metadata.width === 1024 && metadata.height === 1024) {
        console.log(`Splitting 1024 grid: ${filename}`);
        // Split into 4 (512x512)
        await sharp(startPath).extract({ left: 0, top: 0, width: 512, height: 512 }).toFile(path.join(OUTPUT_DIR, `${baseName}_1.png`));
        await sharp(startPath).extract({ left: 512, top: 0, width: 512, height: 512 }).toFile(path.join(OUTPUT_DIR, `${baseName}_2.png`));
        await sharp(startPath).extract({ left: 0, top: 512, width: 512, height: 512 }).toFile(path.join(OUTPUT_DIR, `${baseName}_3.png`));
        await sharp(startPath).extract({ left: 512, top: 512, width: 512, height: 512 }).toFile(path.join(OUTPUT_DIR, `${baseName}_4.png`));
        console.log(`  -> Created 4 images`);
    } else {
        console.log(`Skipping ${filename}: Unexpected dimensions ${metadata.width}x${metadata.height}`);
    }
}

async function run() {
    const files = fs.readdirSync(PUBLIC_DIR).filter(f => f.match(/Gemini_Generated_Image_.*\.png$/));
    console.log(`Found ${files.length} images to process.`);

    for (const file of files) {
        try {
            await processImage(file);
        } catch (err) {
            console.error(`Error processing ${file}:`, err);
        }
    }
    console.log('Done.');
}

run();
