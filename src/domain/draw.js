// 마니또 짝 정하기. 암호화나 저장은 모른다.
import { DomainError, ErrorCode } from "./errors.js";
import { findDuplicateName } from "./member.js";

export const MIN_MEMBERS = 3;

// 모두가 자기 자신이 아닌 사람을, 한 바퀴로 이어지게 뽑는다.
// randomInt(max) → 0 이상 max 미만의 정수. to[i]는 i번째 사람이 챙길 사람의 번호.
export function drawCycle(n, randomInt) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let j = n - 1; j > 0; j--) {
    const k = randomInt(j + 1);
    [order[j], order[k]] = [order[k], order[j]];
  }
  const to = new Array(n);
  for (let x = 0; x < n; x++) to[order[x]] = order[(x + 1) % n];
  return to;
}

// 뽑을 수 있는 상태인지 확인한다. 안 되면 DomainError.
export function assertDrawable(members) {
  const dup = findDuplicateName(members);
  if (dup) throw new DomainError(ErrorCode.DUPLICATE_NAME, { name: dup });
  if (members.length < MIN_MEMBERS) throw new DomainError(ErrorCode.NOT_ENOUGH_MEMBERS, { min: MIN_MEMBERS });
}

// members → [{ giver, target }] (members 순서 그대로)
export function assignTargets(members, randomInt) {
  assertDrawable(members);
  const to = drawCycle(members.length, randomInt);
  return members.map((giver, i) => ({ giver, target: members[to[i]] }));
}
