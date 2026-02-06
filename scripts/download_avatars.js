
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUTPUT_DIR = path.join(__dirname, '../src/assets/avatars');
const COUNT = 10;
const DELAY_MS = 1000; // Delay to be polite

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function downloadAvatar(index) {
    try {
        const response = await fetch('https://thispersondoesnotexist.com/');
        if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);

        const buffer = await response.arrayBuffer();
        const outputPath = path.join(OUTPUT_DIR, `random_avatar_${index}.jpg`);

        fs.writeFileSync(outputPath, Buffer.from(buffer));
        console.log(`Saved ${outputPath}`);
    } catch (error) {
        console.error(`Error downloading avatar ${index}:`, error);
    }
}

async function run() {
    console.log(`Downloading ${COUNT} random avatars...`);
    for (let i = 1; i <= COUNT; i++) {
        await downloadAvatar(i);
        if (i < COUNT) {
            await new Promise(resolve => setTimeout(resolve, DELAY_MS));
        }
    }
    console.log('Done.');
}

run();
