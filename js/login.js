// js/login.js
import { auth, db, signInWithEmailAndPassword, collection, query, where, getDocs } from './firebase.js';

window.login = async function() {
  const emailInput = document.getElementById('email').value; 
  const passwordInput = document.getElementById('password').value;

  try {
    const userCredential = await signInWithEmailAndPassword(auth, emailInput, passwordInput);
    const user = userCredential.user;

    const usersRef = collection(db, "users");
    const q = query(usersRef, where("userId", "==", user.uid));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      alert("No user data found. Please contact support. Please check your Firestore `users` collection for the profile document.");
      auth.signOut(); 
      return;
    }

    const userData = querySnapshot.docs[0].data();
    const role = userData.role;

    if (role === 'teacher') {
      window.location.href = 'teacher.html';
    } else if (role === 'student') {
      window.location.href = 'student.html';
    }
  } catch (error) {
    alert("Login failed. Please check your credentials."); 
    console.error(error); 
  }
};