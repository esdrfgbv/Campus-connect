import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBaKX7DiocKtpOaTOE1nyfLqvB5NkZptS4",
  authDomain: "assignment-tracker-bbefe.firebaseapp.com",
  projectId: "assignment-tracker-bbefe",
  storageBucket: "assignment-tracker-bbefe.firebasestorage.app",
  messagingSenderId: "1058182719152",
  appId: "1:1058182719152:web:97d04cfc044ec105367d75"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// 🔥 THESE TWO EXPORTS FIX EVERYTHING
export const auth = getAuth(app);
export const db = getFirestore(app);
