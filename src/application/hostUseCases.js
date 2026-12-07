// 방장이 하는 일.
import { assignTargets } from "../domain/draw.js";
import { DEFAULT_GROUP, isExpired, newRoomId } from "../domain/room.js";

export function createHostUseCases({ roomId, repo, cipher, hostedRooms, posterCache, random, shrinkImage }) {
  // 올린 사진을 이 기기 캐시에 먼저 넣어 두어, 화면이 다시 내려받지 않고 바로 보여 준다.
  function savePoster(id, data) {
    const { at, done } = repo.setPoster(id, data);
    posterCache.put(id, at, data);
    return done;
  }

  return {
    // 새 방을 만들고 이 기기의 "내가 만든 방"에 적어 둔다. 만든 방 id를 돌려준다.
    // poster(preparePoster로 줄인 사진)가 있으면 방을 만든 뒤 올린다. 사진을 못 올려도 방은 만들어진다.
    async createRoom(uid, { group, budget, date }, poster) {
      const id = newRoomId(random.randomBytes);
      const name = group.trim() || DEFAULT_GROUP;
      await repo.createRoom(id, { hostUid: uid, group: name, budget: budget.trim(), date: date.trim() });
      hostedRooms.add(id, name);
      if (poster) await savePoster(id, poster).catch(() => { /* 방장 화면에서 다시 올릴 수 있다 */ });
      return id;
    },

    // 사진을 저장할 크기로 줄인다. 방을 만들기 전에 미리보기로 쓴다.
    preparePoster(file) {
      return shrinkImage(file);
    },

    // 내가 만든 방 목록. 30일 지난 방은 지우고 남은 방만 돌려준다.
    async myRooms(uid, nowMs) {
      const rooms = await repo.listHostedRooms(uid);
      const expired = rooms.filter((r) => isExpired(r.createdAt, nowMs));
      await Promise.allSettled(expired.map(async (r) => {
        await repo.purgeRoom(r.id);
        hostedRooms.remove(r.id);
      }));
      return rooms.filter((r) => !isExpired(r.createdAt, nowMs)).map(({ id, group }) => ({ id, group }));
    },

    // 내가 만든 방을 전부 지운다 (계정 삭제 전에). 지운 방 개수를 돌려준다.
    async deleteAllRooms(uid) {
      const rooms = await repo.listHostedRooms(uid, 0);
      for (const r of rooms) {
        await repo.purgeRoom(r.id);
        hostedRooms.remove(r.id);
      }
      return rooms.length;
    },

    // 모임 사진 올리기: 작게 줄여서 저장한다.
    async setPoster(file) {
      await savePoster(roomId, await shrinkImage(file));
    },

    removePoster() {
      return repo.removePoster(roomId);
    },

    updateInfo(field, value) {
      return repo.updateRoom(roomId, { [field]: value.trim() });
    },

    removeMember(uid) {
      return repo.removeMember(roomId, uid);
    },

    // 짝을 정하고 각자의 자물쇠로 잠가서 저장한다. 방장도 결과를 볼 수 없다.
    async draw(members) {
      const assignments = assignTargets(
        members.map(({ uid, name, pub }) => ({ uid, name, pub })),
        random.randomInt,
      );
      await repo.saveDraw(roomId, cipher.seal(assignments));
    },

    reopen() {
      return repo.reopen(roomId);
    },

    reset(members) {
      return repo.reset(roomId, members.map((m) => m.uid));
    },

    // 방을 지우고 이 기기의 "내가 만든 방"에서도 뺀다.
    async deleteRoom(members) {
      await repo.deleteRoom(roomId, members.map((m) => m.uid));
      hostedRooms.remove(roomId);
    },
  };
}
