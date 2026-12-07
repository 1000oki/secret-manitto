// Firebase 연결과 로그인. 참가자는 익명 로그인, 방장은 구글 계정을 연결해야 방을 만들 수 있다.
import { initializeApp } from "firebase/app";
import {
  getAuth, signInAnonymously, onAuthStateChanged,
  GoogleAuthProvider, linkWithPopup, signInWithPopup, signInWithCredential,
  reauthenticateWithPopup, deleteUser,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export function createFirebase(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  let signingIn = null;
  // 저장된 로그인(익명이든 구글이든)이 없을 때만 익명 로그인. 여러 번 불러도 한 번만 시도한다.
  const signIn = () => (signingIn ??= auth.authStateReady().then(() => auth.currentUser ?? signInAnonymously(auth)));

  const toUser = (user) => (user ? {
    uid: user.uid,
    google: user.providerData.some((p) => p.providerId === "google.com"),
  } : null);

  return {
    db,
    // 로그인 상태가 바뀔 때마다 onUser({ uid, google } 또는 null). 돌려준 함수를 부르면 멈춘다.
    watchUser: (onUser) => onAuthStateChanged(auth, (user) => onUser(toUser(user))),
    signIn,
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
    // 계정 삭제 전에 지금 구글 계정이 맞는지 다시 확인한다. 로그인한 지 오래되면 Firebase가 삭제를 거부하기 때문.
    // 다른 구글 계정을 고르면 auth/user-mismatch.
    async reauthGoogle() {
      const user = auth.currentUser;
      if (!user) throw Object.assign(new Error("no user"), { code: "auth/no-current-user" });
      await reauthenticateWithPopup(user, new GoogleAuthProvider());
    },
    // 지금 계정(구글 이메일 포함)을 Firebase에서 지우고, 새 익명 계정으로 다시 들어간다.
    async deleteAccount() {
      const user = auth.currentUser;
      if (user) await deleteUser(user);
      signingIn = null;
      await signIn();
    },
  };
}
