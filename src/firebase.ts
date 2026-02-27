// Firebase initialization
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCQNRPqJrZY67llZSdlMZ5-Aubn9LMlqq4",
  authDomain: "artgallery-175dc.firebaseapp.com",
  projectId: "artgallery-175dc",
  storageBucket: "artgallery-175dc.firebasestorage.app",
  messagingSenderId: "965390317112",
  appId: "1:965390317112:web:52dc8e1d9d4703a1cc98cd",
  measurementId: "G-8RG7N2SEEP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);

// Initialize Analytics (only in browser environment)
let analytics;
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app);
}

export { app, auth, db, analytics };
