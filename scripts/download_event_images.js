
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUTPUT_DIR = path.join(__dirname, '../src/assets/eventTypes');

// Event types from EditEvent.jsx
const EVENT_TYPES = [
    { id: 'party', keyword: 'party' },
    { id: 'theater', keyword: 'theater' },
    { id: 'bar', keyword: 'pub,bar' },
    { id: 'restaurant', keyword: 'restaurant' },
    { id: 'coffee_shop', keyword: 'coffee,cafe' },
    { id: 'picnic', keyword: 'picnic' },
    { id: 'place', keyword: 'park,landmark' },
    { id: 'course', keyword: 'classroom,workshop' },
    { id: 'gym', keyword: 'gym,fitness' },
    { id: 'shop', keyword: 'shop,store' },
    { id: 'rally', keyword: 'crowd,protest' },
];

if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function downloadImage(eventType) {
    try {
        // loremflickr url format: https://loremflickr.com/{width}/{height}/{keywords}
        const url = `https://loremflickr.com/320/240/${eventType.keyword}`;
        console.log(`Downloading for ${eventType.id} from ${url}...`);

        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);

        const buffer = await response.arrayBuffer();
        const outputPath = path.join(OUTPUT_DIR, `${eventType.id}.jpg`);

        fs.writeFileSync(outputPath, Buffer.from(buffer));
        console.log(`Saved ${outputPath}`);

        // Polite delay
        await new Promise(resolve => setTimeout(resolve, 500));

    } catch (error) {
        console.error(`Error downloading image for ${eventType.id}:`, error);
    }
}

async function run() {
    console.log(`Downloading images for ${EVENT_TYPES.length} event types...`);
    for (const type of EVENT_TYPES) {
        await downloadImage(type);
    }
    console.log('Done.');
}

run();
