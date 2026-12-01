// 방장이 하는 일.
import { assignTargets } from "../domain/draw.js";
import { DEFAULT_GROUP, newRoomId } from "../domain/room.js";

export function createHostUseCases({ roomId, repo, cipher, hostedRooms, random }) {
  return {
    // 새 방을 만들고 이 기기의 "내가 만든 방"에 적어 둔다. 만든 방 id를 돌려준다.
    async createRoom(uid, { group, budget, date }) {
      const id = newRoomId(random.randomBytes);
      const name = group.trim() || DEFAULT_GROUP;
      await repo.createRoom(id, { hostUid: uid, group: name, budget: budget.trim(), date: date.trim() });
      hostedRooms.add(id, name);
      return id;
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
