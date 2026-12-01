// 참가자가 하는 일. 저장소(repo), 암호(cipher), 열쇠 보관함(keyStore)은 밖에서 받는다.
import { DomainError, ErrorCode } from "../domain/errors.js";
import { cleanName, isNameTaken } from "../domain/member.js";
import { isOpen } from "../domain/room.js";

export function createGuestUseCases({ roomId, repo, cipher, keyStore }) {
  function validName(raw, members, uid) {
    const name = cleanName(raw);
    if (!name) throw new DomainError(ErrorCode.EMPTY_NAME);
    if (isNameTaken(members, name, uid)) throw new DomainError(ErrorCode.NAME_TAKEN, { name });
    return name;
  }

  return {
    // 지금 상태에서 참가자에게 보여 줄 화면을 정한다.
    //   reveal: 결과를 열었음 / locked: 결과는 있지만 열쇠가 없음 / wait: 참가 완료 / join: 참가 전
    resolveView({ uid, room, members, draw, typedKey }) {
      const me = members.find((m) => m.uid === uid) || null;

      if (draw) {
        const secs = keyStore.all();
        if (typedKey) secs.unshift(typedKey);
        const hit = cipher.open(draw, secs);
        if (hit) {
          if (typedKey) keyStore.add(typedKey);
          return { kind: "reveal", hit };
        }
        return { kind: "locked", joined: !!me };
      }

      const secret = me ? keyStore.findFor(me.pub) : null;
      if (me && secret) return { kind: "wait", me, keyCode: cipher.keyCode(secret), canRename: isOpen(room) };
      return { kind: "join", me, open: isOpen(room) };
    },

    // 참가: 이 기기에서 열쇠쌍을 만들고, 자물쇠(공개키)만 올린다.
    async join({ uid, members }, rawName) {
      const name = validName(rawName, members, uid);
      if (!cipher.isAvailable()) throw new DomainError(ErrorCode.CRYPTO_UNAVAILABLE);
      const kp = cipher.newKeyPair();
      keyStore.add(kp.sec);
      await repo.addMember(roomId, uid, { name, pub: kp.pub });
    },

    // 뽑기 전까지 내 이름 바꾸기. 열쇠는 그대로다.
    async rename({ uid, members }, rawName) {
      const name = validName(rawName, members, uid);
      await repo.renameMember(roomId, uid, name);
    },

    // 보관해 둔 열쇠 코드로 결과 열기. 열리면 열쇠를 돌려준다.
    unlockWithCode(draw, text) {
      const key = cipher.parseKeyCode(text);
      if (!key) throw new DomainError(ErrorCode.BAD_KEY_CODE);
      if (!cipher.open(draw, [key])) throw new DomainError(ErrorCode.KEY_NOT_MATCH);
      return key;
    },
  };
}
