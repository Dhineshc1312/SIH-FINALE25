import { initializeApp } from "firebase/app"
import { getFirestore } from "firebase/firestore"
import { getAuth } from "firebase/auth"

const firebaseConfig = {
  apiKey: "AIzaSyDNAMz5fyGFqXjqd3VmO8Ud70U6G0mnAJI",
  authDomain: "ai-harvesters.firebaseapp.com",
  projectId: "ai-harvesters",
  storageBucket: "ai-harvesters.firebasestorage.app",
  messagingSenderId: "114669250720",
  appId: "1:114669250720:web:534e85b388c13c168741c5",
  measurementId: "G-JQQDJ0F4H5",
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)
