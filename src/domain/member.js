// 참가자 이름 규칙.
export const NAME_MAX = 20;

export const cleanName = (raw) => String(raw ?? "").trim();

// 띄어쓰기와 대소문자는 같은 이름으로 본다.
export const normalizeName = (name) => name.replace(/\s+/g, "").toLowerCase();

// exceptUid(본인)를 빼고 같은 이름이 있는지.
export function isNameTaken(members, name, exceptUid) {
  const target = normalizeName(name);
  return members.some((m) => m.uid !== exceptUid && normalizeName(m.name) === target);
}

// 완전히 같은 이름이 두 번 이상 있으면 그 이름을 돌려준다.
export function findDuplicateName(members) {
  const seen = new Set();
  for (const m of members) {
    if (seen.has(m.name)) return m.name;
    seen.add(m.name);
  }
  return null;
}
