// Firebase 연결과 익명 로그인.
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export function createFirebase(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  let signingIn = null;

  return {
    db,
    // 로그인 상태가 바뀔 때마다 onUid(uid 또는 null). 돌려준 함수를 부르면 멈춘다.
    watchUser: (onUid) => onAuthStateChanged(auth, (user) => onUid(user ? user.uid : null)),
    // 익명 로그인. 여러 번 불러도 한 번만 시도한다.
    signIn: () => (signingIn ??= signInAnonymously(auth)),
  };
}
