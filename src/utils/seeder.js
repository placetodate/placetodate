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

            const gender = Math.random() > 0.5 ? 'male' : 'female';
            const age = getRandomInt(18, 45);

            batchAdd.set(userRef, {
                uid: userId,
                displayName: `User ${i}`,
                email: `user${i}@example.com`,
                photoURL: `https://i.pravatar.cc/300?u=${userId}`,
                bio: `This is a dummy bio for User ${i}. I love events!`,
                age: age,
                gender: gender,
                createdAt: new Date(),
                isDummy: true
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
