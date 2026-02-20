
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUTPUT_DIR = path.join(__dirname, '../src/assets/avatars');
const DELAY_MS = 1000; // 1 second delay to be nice to the API

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Descriptive avatars to match user's previous files
const AVATARS = [
    { name: 'asian_man', desc: 'handsome young asian man' },
    { name: 'black_woman', desc: 'beautiful young black woman' },
    { name: 'blond_man', desc: 'handsome young blond man' },
    { name: 'brown_hair_man', desc: 'handsome young man with brown hair' },
    { name: 'elderly_woman', desc: 'friendly elderly woman' },
    { name: 'hijab_woman', desc: 'beautiful woman wearing a hijab' },
    { name: 'indian_woman', desc: 'beautiful young indian woman' },
    { name: 'latina_woman', desc: 'beautiful young latina woman' },
    { name: 'middle_eastern_man', desc: 'handsome young middle eastern man' },
    { name: 'redhead_woman', desc: 'beautiful young woman with red hair' }
];

const downloadFile = (url, dest) => {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
                // Handle redirect
                downloadFile(response.headers.location, dest).then(resolve).catch(reject);
                return;
            }
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download ${url}: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close(resolve);
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => reject(err));
        });
    });
};

async function downloadAvatar(avatarDef) {
    // Prompt engineered for single face, passport style/portrait
    const prompt = `close up portrait of a ${avatarDef.desc}, facing camera, single face, neutral background, photorealistic, 8k, detailed, professional headshot`;

    // Pollinations API
    // We add a random seed to vary results if run multiple times, or use name for consistency
    // Using name as seed for consistency across runs
    const seed = Math.floor(Math.random() * 100000);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=512&height=512&seed=${seed}&model=flux&nologo=true`;

    const filename = `generated_avatar_${avatarDef.name}.png`;
    const outputPath = path.join(OUTPUT_DIR, filename);

    console.log(`Generating ${filename} with prompt: "${prompt}"...`);

    try {
        await downloadFile(url, outputPath);
        console.log(`Saved ${filename}`);
    } catch (error) {
        console.error(`Error downloading ${filename}:`, error.message);
    }
}

async function run() {
    console.log(`Generating ${AVATARS.length} avatars using Pollinations AI...`);

    for (let i = 0; i < AVATARS.length; i++) {
        await downloadAvatar(AVATARS[i]);
        if (i < AVATARS.length - 1) {
            await new Promise(r => setTimeout(r, DELAY_MS));
        }
    }

    console.log('Done.');
}

run();
