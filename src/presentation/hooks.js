// 화면에서 쓰는 상태 훅들.
import { useEffect, useState } from "react";
import { useServices } from "./services.js";

// 익명 로그인한 내 uid. 로그인 전이면 null.
export function useAuth() {
  const { auth } = useServices();
  const [uid, setUid] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const stop = auth.watchUser(setUid);
    auth.signIn().catch(() => setFailed(true));
    return stop;
  }, [auth]);
  return { uid, failed };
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
