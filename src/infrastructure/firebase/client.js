// Firebase 연결과 로그인. 참가자는 익명 로그인, 방장은 구글 계정을 연결해야 방을 만들 수 있다.
import { initializeApp } from "firebase/app";
import {
  getAuth, signInAnonymously, onAuthStateChanged,
  GoogleAuthProvider, linkWithPopup, signInWithPopup, signInWithCredential,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export function createFirebase(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  let signingIn = null;

  const toUser = (user) => (user ? {
    uid: user.uid,
    google: user.providerData.some((p) => p.providerId === "google.com"),
  } : null);

  return {
    db,
    // 로그인 상태가 바뀔 때마다 onUser({ uid, google } 또는 null). 돌려준 함수를 부르면 멈춘다.
    watchUser: (onUser) => onAuthStateChanged(auth, (user) => onUser(toUser(user))),
    // 저장된 로그인(익명이든 구글이든)이 없을 때만 익명 로그인. 여러 번 불러도 한 번만 시도한다.
    signIn: () => (signingIn ??= auth.authStateReady().then(() => auth.currentUser ?? signInAnonymously(auth))),
    // 지금 익명 계정에 구글 계정을 붙인다. uid가 그대로라 방장 권한이 유지된다.
    // 그 구글 계정이 이미 다른 uid에 붙어 있으면 그 계정으로 로그인한다(다른 기기에서 쓰던 계정).
    async useGoogle() {
      const provider = new GoogleAuthProvider();
      const current = auth.currentUser;
      let user;
      if (!current) {
        ({ user } = await signInWithPopup(auth, provider));
      } else {
        try {
          ({ user } = await linkWithPopup(current, provider));
        } catch (e) {
          const cred = e?.code === "auth/credential-already-in-use" && GoogleAuthProvider.credentialFromError(e);
          if (!cred) throw e;
          ({ user } = await signInWithCredential(auth, cred));
        }
      }
      await user.getIdToken(true); // 규칙이 구글 연결을 바로 알아보도록 토큰 갱신
      return toUser(user);
    },
  };
}
