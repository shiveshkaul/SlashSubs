// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  "projectId": "slashsubs",
  "appId": "1:552018046019:web:c3d6ff9c8d4a5a0f01f8f6",
  "storageBucket": "slashsubs.firebasestorage.app",
  "apiKey": "AIzaSyCDk4bv8MlBPzrt5HXHxzpbtS35zmzIrCY",
  "authDomain": "slashsubs.firebaseapp.com",
  "messagingSenderId": "552018046019"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
