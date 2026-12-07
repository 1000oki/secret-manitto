// 화면에서 쓰는 상태 훅들.
import { useEffect, useState } from "react";
import { useServices } from "./services.js";

// 내 로그인 상태. uid는 로그인 전이면 null, google은 구글 계정이 연결됐는지.
// connectGoogle()은 구글 계정을 연결(또는 그 계정으로 로그인)한다.
export function useAuth() {
  const { auth } = useServices();
  const [user, setUser] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const stop = auth.watchUser(setUser);
    auth.signIn().catch(() => setFailed(true));
    return stop;
  }, [auth]);
  const connectGoogle = async () => setUser(await auth.useGoogle());
  // 계정 삭제: 다시 확인(팝업) → 지우기. 지운 뒤에는 새 익명 계정으로 바뀐다(watchUser가 알려 준다).
  const reauthGoogle = () => auth.reauthGoogle();
  const deleteAccount = () => auth.deleteAccount();
  return { uid: user?.uid ?? null, google: !!user?.google, failed, connectGoogle, reauthGoogle, deleteAccount };
}

// 방, 참가자, 뽑기 결과를 실시간으로. 아직 못 받았으면 room/draw는 undefined.
export function useRoomData(uid) {
  const { roomId, repo } = useServices();
  const [room, setRoom] = useState(undefined);
  const [members, setMembers] = useState([]);
  const [draw, setDraw] = useState(undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!roomId || !uid) return undefined;
    return repo.watch(roomId, {
      onRoom: setRoom,
      onMembers: setMembers,
      onDraw: setDraw,
      onError: () => setFailed(true),
    });
  }, [repo, roomId, uid]);
  return { room, members, draw, failed };
}

// 이 방의 모임 사진(data URL). 없으면 null. 한 번 받은 사진은 브라우저에 두고, 바뀌었을 때만 다시 받는다.
export function usePoster(room) {
  const { roomId, repo, posterCache } = useServices();
  const at = room?.posterAt?.toMillis?.() ?? null;
  const [src, setSrc] = useState(null);
  useEffect(() => {
    if (!roomId || !at) { setSrc(null); return undefined; }
    const cached = posterCache.get(roomId, at);
    if (cached) { setSrc(cached); return undefined; }
    let alive = true;
    repo.getPoster(roomId).then((data) => {
      if (!alive) return;
      setSrc(data);
      if (data) posterCache.put(roomId, at, data);
    }).catch(() => { /* 사진을 못 받아도 기본 포스터로 */ });
    return () => { alive = false; };
  }, [roomId, at, repo, posterCache]);
  return src;
}

// 주소에 &host(또는 #host)가 있으면 방장 화면.
export function useHostMode() {
  const { hostParam } = useServices();
  const read = () => hostParam || location.hash === "#host";
  const [host, setHost] = useState(read);
  useEffect(() => {
    const onHash = () => setHost(read());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [hostParam]);
  return host;
}

// 클립보드 복사 + 결과 문구. [문구, copy(text, 성공 문구)]
export function useCopy() {
  const [msg, setMsg] = useState("");
  async function copy(text, okText) {
    setMsg(await copyToClipboard(text) ? okText : "복사가 안 돼요. 위 내용을 길게 눌러 직접 복사해 주세요.");
  }
  return [msg, copy];
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* 예전 방식으로 */ }
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { return document.execCommand("copy"); } catch { return false; } finally { ta.remove(); }
}
