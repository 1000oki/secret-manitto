// 도메인 규칙 테스트. 브라우저나 Firebase 없이 돈다: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { drawCycle, assignTargets, MIN_MEMBERS } from "../src/domain/draw.js";
import { isNameTaken, findDuplicateName, cleanName } from "../src/domain/member.js";
import { newRoomId, sanitizeRoomId, isHostOf, isExpired } from "../src/domain/room.js";
import { DomainError, ErrorCode } from "../src/domain/errors.js";
import { randomInt } from "../src/infrastructure/random.js";

const people = (n) => Array.from({ length: n }, (_, i) => ({ uid: `u${i}`, name: `사람${i}`, pub: "p" }));

test("뽑기: 자기 자신은 안 걸리고, 모두 정확히 한 번씩 뽑히고, 한 바퀴로 이어진다", () => {
  for (let n = MIN_MEMBERS; n <= 30; n++) {
    for (let run = 0; run < 300; run++) {
      const to = drawCycle(n, randomInt);
      assert.equal(new Set(to).size, n, "모두 한 번씩 뽑힌다");
      to.forEach((t, i) => assert.notEqual(t, i, "자기 자신은 안 뽑는다"));
      let x = 0, steps = 0;
      do { x = to[x]; steps++; } while (x !== 0);
      assert.equal(steps, n, "한 바퀴로 이어진다");
    }
  }
});

test("뽑기: 3명 미만이면 못 뽑는다", () => {
  assert.throws(() => assignTargets(people(2), randomInt),
    (e) => e instanceof DomainError && e.code === ErrorCode.NOT_ENOUGH_MEMBERS);
});

test("뽑기: 같은 이름이 두 번 있으면 못 뽑는다", () => {
  const list = [...people(3), { uid: "x", name: "사람0", pub: "p" }];
  assert.throws(() => assignTargets(list, randomInt),
    (e) => e.code === ErrorCode.DUPLICATE_NAME && e.detail.name === "사람0");
});

test("뽑기: 짝 목록은 참가자 순서 그대로다", () => {
  const list = people(5);
  const pairs = assignTargets(list, randomInt);
  assert.deepEqual(pairs.map((p) => p.giver.uid), list.map((m) => m.uid));
  pairs.forEach((p) => assert.notEqual(p.giver.uid, p.target.uid));
});

test("이름: 띄어쓰기와 대소문자는 같은 이름으로 본다, 본인은 빼고", () => {
  const list = [{ uid: "a", name: "Oki" }, { uid: "b", name: "김 민수" }];
  assert.equal(isNameTaken(list, "oki", "b"), true);
  assert.equal(isNameTaken(list, "김민수", "a"), true);
  assert.equal(isNameTaken(list, "김민수", "b"), false);
  assert.equal(isNameTaken(list, "이영희", "c"), false);
  assert.equal(findDuplicateName(list), null);
  assert.equal(cleanName("  오키 "), "오키");
});

test("방: id는 8자, 헷갈리는 글자 없음 / 주소 값 정리 / 방장 확인", () => {
  const bytes = (n) => Uint8Array.from({ length: n }, (_, i) => i * 37);
  const id = newRoomId(bytes);
  assert.match(id, /^[a-km-np-z2-9]{8}$/);
  assert.equal(sanitizeRoomId("ab<c>d/../x"), "abcdx");
  assert.equal(sanitizeRoomId(""), null);
  assert.equal(isHostOf({ hostUid: "h" }, "h"), true);
  assert.equal(isHostOf({ hostUid: "h" }, "g"), false);
  assert.equal(isHostOf(null, "h"), false);
});

test("방: 만든 지 30일이 지나면 닫힌다", () => {
  const day = 24 * 60 * 60 * 1000;
  const now = Date.UTC(2026, 11, 31);
  assert.equal(isExpired(now - 29 * day, now), false);
  assert.equal(isExpired(now - 30 * day, now), false);
  assert.equal(isExpired(now - 30 * day - 1, now), true);
  assert.equal(isExpired(0, now), false); // 만든 시각이 아직 없으면(저장 중) 닫지 않는다
});
