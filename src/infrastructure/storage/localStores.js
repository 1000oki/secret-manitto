// 이 기기(localStorage)에만 보관하는 것들. 저장이 막혀 있어도 앱은 계속 돈다.
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 저장 못 해도 진행 */ }
}

// 방마다 이 기기가 가진 열쇠(비밀키) 목록.
export function createKeyStore(roomId, pubOf) {
  const KEY = `manitto:${roomId}:keys`;
  return {
    all: () => [...read(KEY, [])],
    add(sec) {
      const keys = read(KEY, []);
      if (!keys.includes(sec)) { keys.push(sec); write(KEY, keys); }
    },
    findFor(pub) {
      return read(KEY, []).find((s) => { try { return pubOf(s) === pub; } catch { return false; } }) || null;
    },
  };
}

// 이 기기에서 만든 방 목록 (방장 화면 바로가기용).
export function createHostedRoomsStore() {
  const KEY = "manitto:hosted";
  return {
    list: () => read(KEY, []),
    add(id, group) {
      const list = read(KEY, []).filter((r) => r.id !== id);
      list.unshift({ id, group });
      write(KEY, list.slice(0, 20));
    },
    remove(id) {
      write(KEY, read(KEY, []).filter((r) => r.id !== id));
    },
  };
}

// 받아 둔 모임 사진. 방장이 사진을 바꿨을 때(posterAt이 다를 때)만 다시 받는다. 최근 3개 방만.
export function createPosterCache() {
  const KEY = "manitto:posters";
  return {
    get(roomId, at) {
      const hit = read(KEY, []).find((p) => p.roomId === roomId);
      return hit && hit.at === at ? hit.data : null;
    },
    put(roomId, at, data) {
      const list = read(KEY, []).filter((p) => p.roomId !== roomId);
      list.unshift({ roomId, at, data });
      write(KEY, list.slice(0, 3));
    },
  };
}
