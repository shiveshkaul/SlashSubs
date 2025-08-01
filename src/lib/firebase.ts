// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  "projectId": "slashsubs",
  "appId": "1:552018046019:web:c3d6ff9c8d4a5a0f01f8f6",
  "storageBucket": "slashsubs.firebasestorage.app",
  "apiKey": process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyCDk4bv8MlBPzrt5HXHxzpbtS35zmzIrCY",
  "authDomain": "slashsubs.firebaseapp.com",
  "messagingSenderId": "552018046019"
};

// Initialize Firebase
let app;
if (!getApps().length) {
    app = initializeApp(firebaseConfig);
} else {
    app = getApps()[0];
}

const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
