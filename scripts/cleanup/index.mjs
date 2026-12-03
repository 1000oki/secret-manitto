// 만든 지 30일이 지난 방을 하위 문서(참가자, 결과)까지 모두 지운다.
// GitHub Actions에서 하루 한 번 돈다. 공개 저장소의 실행 기록은 누구나 보므로 개수만 남긴다.
//
// 환경 변수
//   FIREBASE_SERVICE_ACCOUNT  서비스 계정 키(JSON 문자열). GitHub Secrets에 넣는다.
//   DRY_RUN=true              지울 방 개수만 세고 지우지 않는다.
//   FIRESTORE_EMULATOR_HOST   로컬 에뮬레이터로 시험할 때 (GCLOUD_PROJECT도 함께).
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const TTL_DAYS = 30; // src/domain/room.js의 ROOM_TTL_DAYS와 같게
const PAGE = 100;

function app() {
  if (process.env.FIRESTORE_EMULATOR_HOST) return initializeApp({ projectId: process.env.GCLOUD_PROJECT });
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT가 없어요. GitHub Secrets에 서비스 계정 키를 넣어 주세요.");
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}

const db = getFirestore(app());
const dryRun = process.env.DRY_RUN === "true";
const cutoff = Timestamp.fromMillis(Date.now() - TTL_DAYS * 24 * 60 * 60 * 1000);

let found = 0;
let deleted = 0;
for (;;) {
  const qs = await db.collection("rooms").where("createdAt", "<", cutoff).limit(PAGE).get();
  if (qs.empty) break;
  found += qs.size;
  if (dryRun) break; // 개수만 확인 (첫 페이지까지)
  for (const d of qs.docs) {
    await db.recursiveDelete(d.ref); // 방 + members + draw (+ 앞으로 생길 하위 문서)
    deleted += 1;
  }
  if (qs.size < PAGE) break;
}

console.log(dryRun
  ? `시험 실행: 지울 방 ${found}${found >= PAGE ? "개 이상" : "개"} (지우지 않음)`
  : `정리 끝: 방 ${deleted}개 삭제`);
