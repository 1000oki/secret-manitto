// Firestore에 방, 참가자, 뽑기 결과를 읽고 쓰는 부분.
//   rooms/{roomId}                 hostUid, group, budget, date, status, createdAt
//   rooms/{roomId}/members/{uid}   name, pub, joinedAt
//   rooms/{roomId}/draw/result     eph, base, entries, createdAt
import {
  doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp,
  query, where, limit, getDocs,
} from "firebase/firestore";
import { RoomStatus } from "../../domain/room.js";

export function createRoomRepository(db) {
  const roomRef = (roomId) => doc(db, "rooms", roomId);
  const membersRef = (roomId) => collection(db, "rooms", roomId, "members");
  const memberRef = (roomId, uid) => doc(db, "rooms", roomId, "members", uid);
  const drawRef = (roomId) => doc(db, "rooms", roomId, "draw", "result");

  const joinedMs = (m) => m.joinedAt?.toMillis?.() ?? Infinity;
  const toMember = (d) => {
    const data = d.data();
    return { uid: d.id, name: data.name, pub: data.pub, joinedAt: data.joinedAt };
  };

  return {
    // 방, 참가자, 결과를 실시간으로 받는다. 돌려준 함수를 부르면 멈춘다.
    watch(roomId, { onRoom, onMembers, onDraw, onError }) {
      const unsubs = [
        onSnapshot(roomRef(roomId), (s) => onRoom(s.exists() ? s.data() : null), onError),
        onSnapshot(membersRef(roomId), (qs) => {
          onMembers(qs.docs.map(toMember).sort((a, b) => joinedMs(a) - joinedMs(b)));
        }, onError),
        onSnapshot(drawRef(roomId), (s) => onDraw(s.exists() ? s.data() : null), onError),
      ];
      return () => unsubs.forEach((u) => u());
    },

    // 내가 방장인 방 목록. 규칙상 본인 방만 조회된다. 최근 만든 방이 앞에 온다.
    async listHostedRooms(uid) {
      const qs = await getDocs(query(collection(db, "rooms"), where("hostUid", "==", uid), limit(20)));
      return qs.docs
        .map((d) => ({ id: d.id, group: d.data().group, at: d.data().createdAt?.toMillis?.() ?? 0 }))
        .sort((a, b) => b.at - a.at)
        .map(({ id, group }) => ({ id, group }));
    },

    createRoom(roomId, { hostUid, group, budget, date }) {
      return setDoc(roomRef(roomId), {
        hostUid, group, budget, date, status: RoomStatus.OPEN, createdAt: serverTimestamp(),
      });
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
      batch.delete(roomRef(roomId));
      return batch.commit();
    },
  };
}
