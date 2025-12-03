// js/firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, addDoc, onSnapshot, doc, deleteDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDav7dZ4U48V8uRFalEz27mdLmQDvyhLxY",
  authDomain: "edutask-8855e.firebaseapp.com",
  projectId: "edutask-8855e",
  storageBucket: "edutask-8855e.firebasestorage.app",
  messagingSenderId: "1097574559384",
  appId: "1:1097574559384:web:37de108f67b9418948eaed"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db, signInWithEmailAndPassword, onAuthStateChanged, signOut, collection, query, where, getDocs, addDoc, onSnapshot, doc, deleteDoc, updateDoc };