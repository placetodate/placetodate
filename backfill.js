import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, updateDoc, doc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAZyz3_2b27HoaL8zNP_dgaQY17UkRy1WQ",
  authDomain: "placetodate-2a806.firebaseapp.com",
  projectId: "placetodate-2a806",
  storageBucket: "placetodate-2a806.firebasestorage.app",
  messagingSenderId: "633934299391",
  appId: "1:633934299391:web:5bd7d0ce8480c3ddc10cca"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
  const snapshot = await getDocs(collection(db, 'events'));
  let count = 0;
  for (const document of snapshot.docs) {
    const data = document.data();
    if (!data.titleLowerCase && data.title) {
      await updateDoc(doc(db, 'events', document.id), {
        titleLowerCase: data.title.toLowerCase()
      });
      count++;
    }
  }
  console.log('Updated ' + count + ' events');
  process.exit(0);
}

run().catch(err => { console.error(err); process.exit(1); });