// ── Firebase config ──────────────────────────────────────────────
// INSTRUCCIONES: Reemplaza los valores de abajo con los de tu proyecto Firebase.
// Los obtienes en: Firebase Console → Tu proyecto → ⚙️ → Configuración del proyecto → Tu app web

import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBrvItrJlTCtEKR8mjjGlY_8yi9bN02Ng8",
  authDomain: "family-tracker-c2977.firebaseapp.com",
  databaseURL: "https://family-tracker-c2977-default-rtdb.firebaseio.com",
  projectId: "family-tracker-c2977",
  storageBucket: "family-tracker-c2977.firebasestorage.app",
  messagingSenderId: "411436017331",
  appId: "1:411436017331:web:e4230d073fca4bf565f2c6",
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
