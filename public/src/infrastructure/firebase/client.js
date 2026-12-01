// Firebase 연결과 익명 로그인.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function createFirebase(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);

  // 로그인되면 onUser(uid). 로그인 자체가 실패하면 onError().
  function signIn(onUser, onError) {
    onAuthStateChanged(auth, (user) => { if (user) onUser(user.uid); });
    signInAnonymously(auth).catch(onError);
  }

  return { db, signIn };
}
