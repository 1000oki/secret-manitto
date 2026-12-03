// 주소에 방이 없을 때: 새 방 만들기.
import { useEffect, useRef, useState } from "react";
import { DEFAULT_GROUP } from "../../domain/room.js";
import { useServices } from "../services.js";
import { Msg } from "../components.jsx";
import { posterError } from "../messages.js";
import { GoogleCard } from "./GoogleCard.jsx";

export function HomeView({ auth, poster, onPoster: setPoster }) {
  const { uid } = auth;
  const { host, hostedRooms, roomUrl } = useServices();
  const [form, setForm] = useState({ group: DEFAULT_GROUP, budget: "", date: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState(() => hostedRooms.list());
  const [picking, setPicking] = useState(false);
  const fileRef = useRef(null);

  // 서버에서 찾은 내 방(다른 기기에서 만든 방 포함, 30일 지난 방은 이때 지운다) + 이 기기에 적어 둔 방.
  useEffect(() => {
    if (!uid || !auth.google) return undefined;
    let alive = true;
    host.myRooms(uid, Date.now()).then((remote) => {
      if (!alive) return;
      setMine(remote);
    }).catch(() => { /* 목록을 못 불러와도 이 기기 목록은 보여 준다 */ });
    return () => { alive = false; };
  }, [uid, auth.google, host]);
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setPicking(true);
    try {
      setPoster(await host.preparePoster(file));
      window.scrollTo({ top: 0, behavior: "smooth" }); // 위쪽 포스터 자리에서 바로 보이게
    } catch (x) { setErr(posterError(x)); } finally { setPicking(false); }
  }

  async function create() {
    setErr("");
    if (!uid) return;
    setBusy(true);
    try {
      const id = await host.createRoom(uid, form, poster);
      location.href = roomUrl(id, true);
    } catch {
      setErr("방을 만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
      setBusy(false);
    }
  }

  if (!auth.google) {
    return (
      <GoogleCard
        auth={auth}
        title="방장은 구글로 로그인해 주세요"
        desc="방을 만든 구글 계정으로 어느 기기에서든 방장 화면을 열 수 있어요. 참가자는 로그인 없이 이름만 넣으면 돼요."
      />
    );
  }

  return (
    <div className="stack">
      <section className="card">
        <h2>새 방 만들기</h2>
        <p className="sub">방을 만든 사람이 방장이 돼요. 같은 구글 계정으로 로그인하면 다른 기기에서도 방장 화면이 열려요.</p>
        <label htmlFor="c-group">모임 이름 <input id="c-group" maxLength={30} {...field("group")} /></label>
        <div className="row2">
          <label htmlFor="c-budget">선물 금액 <input id="c-budget" maxLength={20} placeholder="예: 3만원 이내" {...field("budget")} /></label>
          <label htmlFor="c-date">만나는 날 <input id="c-date" maxLength={20} placeholder="예: 3월 14일" {...field("date")} /></label>
        </div>
        <div className="field">
          <span className="field-label">모임 사진 (선택)</span>
          <p className="hint">고른 사진은 위쪽 포스터 자리에 보이고, 참가자 화면에도 똑같이 보여요. 방 링크를 아는 사람은 누구나 볼 수 있어요.</p>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
          <div className="row-btns">
            <button type="button" className="btn ghost small" onClick={() => fileRef.current?.click()} disabled={picking || busy}>
              {picking ? "사진 줄이는 중…" : poster ? "사진 바꾸기" : "사진 고르기"}
            </button>
            {poster && <button type="button" className="btn ghost small" onClick={() => setPoster(null)} disabled={busy}>사진 빼기</button>}
          </div>
        </div>
        <Msg>{err}</Msg>
        <button className="btn" onClick={create} disabled={busy || picking}>{busy ? "만드는 중…" : "방 만들기"}</button>
        {mine.length > 0 && (
          <div>
            <span className="label-pink">내가 만든 방</span>
            <ul className="mlist">
              {mine.map((r) => (
                <li key={r.id}><a href={roomUrl(r.id, true)}>{`${r.group || "이름 없는 방"} 방장 화면`}</a></li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
