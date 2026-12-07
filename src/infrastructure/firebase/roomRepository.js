// Firestore에 방, 참가자, 뽑기 결과를 읽고 쓰는 부분.
//   rooms/{roomId}                 hostUid, group, budget, date, status, createdAt
//   rooms/{roomId}/members/{uid}   name, pub, joinedAt
//   rooms/{roomId}/draw/result     eph, base, entries, createdAt
//   rooms/{roomId}/assets/poster   data(JPEG data URL), updatedAt   (방의 posterAt이 바뀐 시각)
import {
  doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp,
  query, where, limit, getDocs, getDoc, deleteField,
} from "firebase/firestore";
import { RoomStatus } from "../../domain/room.js";

export function createRoomRepository(db) {
  const roomRef = (roomId) => doc(db, "rooms", roomId);
  const membersRef = (roomId) => collection(db, "rooms", roomId, "members");
  const memberRef = (roomId, uid) => doc(db, "rooms", roomId, "members", uid);
  const drawRef = (roomId) => doc(db, "rooms", roomId, "draw", "result");
  const posterRef = (roomId) => doc(db, "rooms", roomId, "assets", "poster");

  const joinedMs = (m) => m.joinedAt?.toMillis?.() ?? Infinity;
  const toMember = (d) => {
    const data = d.data();
    return { uid: d.id, name: data.name, pub: data.pub, joinedAt: data.joinedAt };
  };

  return {
    // 방, 참가자, 결과를 실시간으로 받는다. 돌려준 함수를 부르면 멈춘다.
    watch(roomId, { onRoom, onMembers, onDraw, onError }) {
      // 읽기 권한이 없으면(없는 방, 30일 지난 방) 방이 없는 것으로 본다.
      const denied = (fallback) => (e) => (e?.code === "permission-denied" ? fallback() : onError(e));
      const unsubs = [
        onSnapshot(roomRef(roomId), (s) => onRoom(s.exists() ? s.data() : null), denied(() => onRoom(null))),
        onSnapshot(membersRef(roomId), (qs) => {
          onMembers(qs.docs.map(toMember).sort((a, b) => joinedMs(a) - joinedMs(b)));
        }, denied(() => onMembers([]))),
        onSnapshot(drawRef(roomId), (s) => onDraw(s.exists() ? s.data() : null), denied(() => onDraw(null))),
      ];
      return () => unsubs.forEach((u) => u());
    },

    // 내가 방장인 방 목록. 규칙상 본인 방만 조회된다. 최근 만든 방이 앞에 온다.
    // max를 빼면 전부 (계정 삭제 때).
    async listHostedRooms(uid, max = 20) {
      const mine = where("hostUid", "==", uid);
      const qs = await getDocs(max ? query(collection(db, "rooms"), mine, limit(max)) : query(collection(db, "rooms"), mine));
      return qs.docs
        .map((d) => ({ id: d.id, group: d.data().group, createdAt: d.data().createdAt?.toMillis?.() ?? 0 }))
        .sort((a, b) => b.createdAt - a.createdAt);
    },

    // 참가자 목록을 직접 불러와 방을 통째로 지운다 (지난 방 정리용).
    async purgeRoom(roomId) {
      const qs = await getDocs(membersRef(roomId));
      const batch = writeBatch(db);
      qs.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(drawRef(roomId));
      batch.delete(posterRef(roomId));
      batch.delete(roomRef(roomId));
      return batch.commit();
    },

    createRoom(roomId, { hostUid, group, budget, date }) {
      return setDoc(roomRef(roomId), {
        hostUid, group, budget, date, status: RoomStatus.OPEN, createdAt: serverTimestamp(),
      });
    },

    // 모임 사진. 방 문서의 posterAt으로 바뀐 걸 알리고, 사진은 따로 한 번만 받아 간다.
    async getPoster(roomId) {
      const s = await getDoc(posterRef(roomId));
      return s.exists() ? s.data().data : null;
    },

    // 사진 버전(posterAt)은 기기 시각으로 정해 함께 돌려준다. 저장이 끝나기 전에 캐시에 넣어 둘 수 있다.
    setPoster(roomId, data) {
      const at = Timestamp.now();
      const batch = writeBatch(db);
      batch.set(posterRef(roomId), { data, updatedAt: serverTimestamp() });
      batch.update(roomRef(roomId), { posterAt: at });
      return { at: at.toMillis(), done: batch.commit() };
    },

    removePoster(roomId) {
      const batch = writeBatch(db);
      batch.delete(posterRef(roomId));
      batch.update(roomRef(roomId), { posterAt: deleteField() });
      return batch.commit();
    },

    updateRoom(roomId, patch) {
      return updateDoc(roomRef(roomId), patch);
    },

    addMember(roomId, uid, { name, pub }) {
      return setDoc(memberRef(roomId, uid), { name, pub, joinedAt: serverTimestamp() });
    },

    renameMember(roomId, uid, name) {
      return updateDoc(memberRef(roomId, uid), { name });
    },

    removeMember(roomId, uid) {
      return deleteDoc(memberRef(roomId, uid));
    },

    // 결과 저장과 상태 변경을 한 번에.
    saveDraw(roomId, sealed) {
      const batch = writeBatch(db);
      batch.set(drawRef(roomId), { ...sealed, createdAt: serverTimestamp() });
      batch.update(roomRef(roomId), { status: RoomStatus.DRAWN });
      return batch.commit();
    },

    // 결과만 지우고 참가를 다시 받는다.
    reopen(roomId) {
      const batch = writeBatch(db);
      batch.delete(drawRef(roomId));
      batch.update(roomRef(roomId), { status: RoomStatus.OPEN });
      return batch.commit();
    },

    // 참가자와 결과를 모두 지운다. 방장과 모임 정보는 남는다.
    reset(roomId, memberUids) {
      const batch = writeBatch(db);
      memberUids.forEach((uid) => batch.delete(memberRef(roomId, uid)));
      batch.delete(drawRef(roomId));
      batch.update(roomRef(roomId), { status: RoomStatus.OPEN });
      return batch.commit();
    },

    // 방을 통째로 지운다. 하위 문서는 저절로 안 지워지니 참가자와 결과를 먼저 함께 지운다.
    deleteRoom(roomId, memberUids) {
      const batch = writeBatch(db);
      memberUids.forEach((uid) => batch.delete(memberRef(roomId, uid)));
      batch.delete(drawRef(roomId));
      batch.delete(posterRef(roomId));
      batch.delete(roomRef(roomId));
      return batch.commit();
    },
  };
}
