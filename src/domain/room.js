// 방 규칙.
export const RoomStatus = Object.freeze({ OPEN: "open", DRAWN: "drawn" });
export const DEFAULT_GROUP = "우리 모임";

const ID_CHARS = "abcdefghijkmnpqrstuvwxyz23456789"; // 헷갈리는 l, o, 0, 1 제외 (32자)
const ID_LENGTH = 8;

// randomBytes(n) → Uint8Array
export function newRoomId(randomBytes) {
  return Array.from(randomBytes(ID_LENGTH), (b) => ID_CHARS[b % ID_CHARS.length]).join("");
}

// 주소에서 받은 방 id를 안전한 글자로만 남긴다.
export const sanitizeRoomId = (raw) => String(raw ?? "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 40) || null;

export const isOpen = (room) => room?.status === RoomStatus.OPEN;
export const isDrawn = (room) => room?.status === RoomStatus.DRAWN;
export const isHostOf = (room, uid) => !!room && !!uid && room.hostUid === uid;
export const groupName = (room) => room?.group || DEFAULT_GROUP;
