import { db } from '../firebase';
import { collection, getDocs, writeBatch, doc } from 'firebase/firestore';

// Helper to generate random integers
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Helper to pick random item from array
const getRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

const EVENT_TYPES = [
    { id: 'party', keyword: 'party' },
    { id: 'theater', keyword: 'theater' },
    { id: 'bar', keyword: 'bar' },
    { id: 'restaurant', keyword: 'restaurant' },
    { id: 'coffee_shop', keyword: 'coffee' },
    { id: 'picnic', keyword: 'picnic' },
    { id: 'place', keyword: 'park' },
    { id: 'course', keyword: 'workshop' },
    { id: 'gym', keyword: 'fitness' },
    { id: 'shop', keyword: 'shopping' },
    { id: 'rally', keyword: 'crowd' },
];

const LOCATIONS = [
    { address: "Tel Aviv-Yafo", lat: 32.0853, lng: 34.7818 },
    { address: "Jerusalem", lat: 31.7683, lng: 35.2137 },
    { address: "Haifa", lat: 32.7940, lng: 34.9896 },
    { address: "Rishon LeTsiyon", lat: 31.9730, lng: 34.7925 },
    { address: "Petah Tikva", lat: 32.0840, lng: 34.8878 },
    { address: "Ashdod", lat: 31.8044, lng: 34.6553 },
    { address: "Netanya", lat: 32.3215, lng: 34.8532 },
    { address: "Beersheba", lat: 31.2530, lng: 34.7915 },
];

// Helper to generate random date of birth (18-50 years old)
const getRandomBirthDate = () => {
    const age = getRandomInt(18, 50);
    const date = new Date();
    date.setFullYear(date.getFullYear() - age);
    return date.toISOString().split('T')[0];
};

const ISRAEL_CITIES = [
    "Tel Aviv-Yafo", "Jerusalem", "Haifa", "Rishon LeTsiyon", "Petah Tikva", "Ashdod", "Netanya", "Beersheba", "Holon", "Bnei Brak", "Ramat Gan", "Rehovot", "Bat Yam", "Ashkelon", "Herzliya", "Kfar Saba", "Hadera"
];

const MALE_NAMES = ["David", "Daniel", "Michael", "Omer", "Itay", "Yossi", "Idan", "Moshe", "Guy", "Amit", "Roei", "Matan", "Or", "Gal", "Alon"];
const FEMALE_NAMES = ["Noa", "Maya", "Tamar", "Adi", "Sarah", "Michal", "Yael", "Shir", "Tali", "Dana", "Roni", "Hila", "Mor", "Shani", "Einat"];

export const addDummyUsers = async () => {
    try {
        console.log("Adding dummy users...");
        const batch = writeBatch(db);
        const createdUserIds = [];

        // Create 20 users (10 male, 10 female roughly)
        for (let i = 0; i < 20; i++) {
            const userId = `dummy_user_${Date.now()}_${i}`;
            const userRef = doc(db, 'users', userId);

            const isMale = i < 10; // First 10 male, next 10 female
            const gender = isMale ? 'male' : 'female';
            const name = isMale ? getRandomItem(MALE_NAMES) : getRandomItem(FEMALE_NAMES);
            const city = getRandomItem(ISRAEL_CITIES);

            // Generate random interests
            const interests = ["Live Music", "Tech Events", "Art Galleries", "Wine Tasting", "Hiking", "Travel", "Foodie Tours", "Yoga"].sort(() => 0.5 - Math.random()).slice(0, 3);

            // Use different avatar services or patterns
            // randomuser.me provides realistic photos
            // The index i ensures uniqueness for some services that support it, but randomuser.me usually needs a seed or just random.
            // We can use a gendered placeholder or correct avatars.
            // https://randomuser.me/api/portraits/men/1.jpg
            const randomImgId = getRandomInt(1, 99);
            const photoUrl = `https://randomuser.me/api/portraits/${isMale ? 'men' : 'women'}/${randomImgId}.jpg`;

            // Generate multiple images (3-5)
            const numImages = getRandomInt(3, 5);
            const userImages = [photoUrl];
            for (let j = 1; j < numImages; j++) {
                const imgId = (randomImgId + j) % 99 || 1;
                userImages.push(`https://randomuser.me/api/portraits/${isMale ? 'men' : 'women'}/${imgId}.jpg`);
            }
            // Fill the rest with null to match schema if needed, or just let it be array
            // Current schema seemed to check images[0] so array is fine. 
            // The previous code had `images: [photoUrl, null...]`. I'll stick to that format if it's strict, 
            // but dynamic length is better. I'll pad to 6 with nulls to be safe.
            while (userImages.length < 6) userImages.push(null);


            const userData = {
                uid: userId,
                name: `${name} ${String.fromCharCode(65 + i)}`, // e.g. "David A", "Noa B"
                email: `dummy${i}@example.com`,
                gender: gender,
                interestedIn: 'everyone', // Make them visible to everyone for easier testing
                country: 'Israel',
                livingIn: city,
                birthDate: getRandomBirthDate(),
                bio: `I am a dummy user living in ${city}. I love ${interests.join(', ')}.`,
                interests: interests,
                images: userImages,
                imagePositions: Array(6).fill({ x: 50, y: 50 }),
                isProfileComplete: true,
                isAvatarMode: false,
                enableGeneralMatching: true, // Key for global search
                createdAt: new Date(),
                isDummy: true
            };

            batch.set(userRef, userData);
        }

        await batch.commit();
        console.log("Added 20 dummy users.");
        return { success: true, message: "Successfully added 20 dummy users from Israel." };

    } catch (error) {
        console.error("Error adding dummy users:", error);
        return { success: false, message: error.message };
    }
};

export const seedDatabase = async () => {
    try {
        console.log("Starting database seed...");
        const batch = writeBatch(db);

        // 1. DELETE EXISTING USERS
        const usersRef = collection(db, 'users');
        const usersSnapshot = await getDocs(usersRef);
        usersSnapshot.forEach((doc) => {
            batch.delete(doc.ref);
        });
        console.log(`Prepared to delete ${usersSnapshot.size} users.`);

        // 2. DELETE EXISTING EVENTS
        const eventsRef = collection(db, 'events');
        const eventsSnapshot = await getDocs(eventsRef);
        eventsSnapshot.forEach((doc) => {
            batch.delete(doc.ref);
        });
        console.log(`Prepared to delete ${eventsSnapshot.size} events.`);

        // Commit deletions first if many, but for batch we can mix. 
        // Firestore batch max is 500 operations. If we have lots of data this might fail, 
        // but for dev environment it's likely fine.
        // We'll create a new batch for additions to be safe if deletions were many.
        if (usersSnapshot.size + eventsSnapshot.size > 0) {
            await batch.commit();
            console.log("Deletion complete.");
        }

        // 3. CREATE DUMMY USERS
        // We need a new batch
        const batchAdd = writeBatch(db);
        const createdUserIds = [];

        for (let i = 1; i <= 20; i++) {
            const userId = `dummy_user_${i}_${Date.now()}`;
            createdUserIds.push(userId);
            const userRef = doc(db, 'users', userId);

            // ... existing seed logic uses different structure, we should align it or leave it if it works.
            // The existing seed logic in line 78 seems to use 'displayName' and 'age' which might match an older schema.
            // The Discover.jsx uses 'name', 'birthDate'. 
            // I should probably update this seed logic too to match schema, but for now I'll focus on addDummyUsers.
            // Actually, to avoid confusion, I'll just leave seedDatabase as is unless it's broken, 
            // but the request is specifically about "adding option to create dummy users".

            // If I reuse the new logic it would be better, but 'seedDatabase' wipes everything.
            // The user asked to "add option to create dummy users", implying an additive action or a specific tool.

            const gender = Math.random() > 0.5 ? 'male' : 'female';
            // Correcting schema for existing seed just in case, but keeping it minimal change.
            const age = getRandomInt(18, 45);
            // ... (rest of existing seed logic is preserved below in the original file content usually, but here I am rewriting the end of file)

            batchAdd.set(userRef, {
                uid: userId,
                name: `User ${i}`, // changed displayName to name to match schema likely
                email: `user${i}@example.com`,
                photoURL: `https://i.pravatar.cc/300?u=${userId}`,
                // images array is needed for profile view
                images: [`https://i.pravatar.cc/300?u=${userId}`, null, null, null, null, null],
                imagePositions: Array(6).fill({ x: 50, y: 50 }),
                bio: `This is a dummy bio for User ${i}. I love events!`,
                // age is calculated from birthDate in ProfileView usually, but having birthDate is safer
                birthDate: "2000-01-01",
                gender: gender,
                createdAt: new Date(),
                isDummy: true,
                enableGeneralMatching: true,
                country: 'Israel',
                livingIn: 'Tel Aviv-Yafo'
            });
        }

        // 4. CREATE DUMMY EVENTS
        for (let i = 1; i <= 20; i++) {
            const eventRef = doc(collection(db, 'events')); // Auto-ID
            const type = getRandomItem(EVENT_TYPES);
            const loc = getRandomItem(LOCATIONS);
            const creatorId = getRandomItem(createdUserIds);

            // Random date within next 30 days
            const date = new Date();
            date.setDate(date.getDate() + getRandomInt(1, 30));

            batchAdd.set(eventRef, {
                title: `${type.id.charAt(0).toUpperCase() + type.id.slice(1)} Event ${i}`,
                description: `Join us for an amazing ${type.id} experience! This is a dummy event description.`,
                eventType: type.id,
                date: date.toISOString(), // Events usually store as string or timestamp
                time: "19:00",
                location: loc.address,
                coordinates: { lat: loc.lat, lng: loc.lng },
                // Use loremflickr with cachebuster or specific keyword
                imageUrl: `https://loremflickr.com/640/480/${type.keyword}?lock=${i}`,
                createdBy: creatorId,
                attendees: [],
                maxAttendees: getRandomInt(5, 50),
                createdAt: new Date(),
                isDummy: true
            });
        }

        await batchAdd.commit();
        console.log("Seeding complete: 20 users and 20 events created.");
        return { success: true, message: "Successfully reset and seeded database." };

    } catch (error) {
        console.error("Error seeding database:", error);
        return { success: false, message: error.message };
    }
};
